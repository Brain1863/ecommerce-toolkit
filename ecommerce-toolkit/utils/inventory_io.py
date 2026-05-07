"""
库存数据导入/导出工具
支持 CSV/Excel 格式，智能列映射，数据校验
"""

import io
from typing import Dict, List, Tuple

import pandas as pd


# ============ 列名配置 ============
REQUIRED_COLUMNS = ["SKU", "产品名称", "库存", "日均销量"]
OPTIONAL_COLUMNS = ["仓库", "在途", "预留", "状态"]
ALL_COLUMNS = REQUIRED_COLUMNS + OPTIONAL_COLUMNS

COLUMN_ALIASES: Dict[str, List[str]] = {
    "SKU": ["sku", "产品编码", "编码", "货号", "product_code", "item_no", "item id", "product_id", "itemid"],
    "产品名称": ["名称", "产品名", "商品名称", "品名", "product_name", "title", "name", "商品名", "product"],
    "仓库": ["warehouse", "库房", "仓储", "仓库名称", "storage", "仓", "仓库位置"],
    "库存": ["库存数量", "当前库存", "stock", "可用库存", "inventory", "quantity", "现有库存", "在库数量", "库存量"],
    "在途": ["在途数量", "运输中", "in_transit", "在途库存", "incoming", "途中", "在途", "在途量"],
    "预留": ["预留数量", "锁定", "reserved", "已预留", "占位", "锁定库存", "占库", "预留量"],
    "日均销量": ["日销量", "日均销售", "daily_sales", "平均销量", "avg_sales", "日均", "日销", "销量"],
    "状态": ["库存状态", "预警状态", "status", "状态标记", "inventory_status", "库存标记"],
}


# ============ 列映射 ============
def auto_map_columns(df_columns: List[str]) -> Dict[str, str]:
    """
    自动将 DataFrame 列名映射到标准列名

    返回: {标准列名: 原始列名}
    """
    mapping: Dict[str, str] = {}
    used_original: set = set()

    for std_col, aliases in COLUMN_ALIASES.items():
        for orig_col in df_columns:
            if orig_col in used_original:
                continue

            orig_lower = orig_col.lower().strip()
            std_lower = std_col.lower().strip()

            # 精确匹配（不区分大小写）
            if orig_lower == std_lower:
                mapping[std_col] = orig_col
                used_original.add(orig_col)
                break

            # 别名匹配
            alias_lowers = [a.lower().strip() for a in aliases]
            if orig_lower in alias_lowers:
                mapping[std_col] = orig_col
                used_original.add(orig_col)
                break

    return mapping


def get_missing_required(column_map: Dict[str, str]) -> List[str]:
    """获取未映射的必填列"""
    return [col for col in REQUIRED_COLUMNS if col not in column_map]


# ============ 数据校验与转换 ============
def calculate_status(stock: int, daily_sales: int) -> str:
    """根据库存和日均销量计算状态"""
    if daily_sales <= 0:
        return "正常"
    days = stock / daily_sales
    if days < 7:
        return "预警"
    elif days > 90:
        return "积压"
    else:
        return "正常"


def validate_and_transform(df: pd.DataFrame, column_map: Dict[str, str]) -> Tuple[pd.DataFrame, List[str]]:
    """
    校验并转换数据为库存标准格式

    返回: (转换后的 DataFrame, 消息列表)
    """
    messages: List[str] = []
    result = pd.DataFrame()

    # 映射列
    for std_col, orig_col in column_map.items():
        if orig_col in df.columns:
            result[std_col] = df[orig_col].copy()

    # 数值列处理
    numeric_cols = ["库存", "在途", "预留", "日均销量"]
    for col in numeric_cols:
        if col in result.columns:
            # 转换为数值
            result[col] = pd.to_numeric(result[col], errors="coerce")

            # 负值处理
            negative_mask = result[col] < 0
            if negative_mask.any():
                count = int(negative_mask.sum())
                result.loc[negative_mask, col] = 0
                messages.append(f"⚠️ 「{col}」中发现 {count} 条负值，已强制归零")

            # 填充空值
            nan_count = result[col].isna().sum()
            if nan_count > 0:
                result[col] = result[col].fillna(0)
                messages.append(f"ℹ️ 「{col}」中 {nan_count} 个空值已填充为 0")

            result[col] = result[col].astype(int)

    # 可选列默认值
    if "在途" not in result.columns:
        result["在途"] = 0
    if "预留" not in result.columns:
        result["预留"] = 0
    if "仓库" not in result.columns:
        result["仓库"] = "默认仓"

    # 状态处理
    if "状态" in result.columns:
        result["状态"] = result["状态"].astype(str).str.strip()
        valid_status = {"正常", "预警", "积压"}
        invalid_mask = ~result["状态"].isin(valid_status)
        if invalid_mask.any():
            count = int(invalid_mask.sum())
            messages.append(f"⚠️ 「状态」中 {count} 条非法值已自动重新计算")
            result.loc[invalid_mask, "状态"] = result.loc[invalid_mask].apply(
                lambda row: calculate_status(row["库存"], row["日均销量"]), axis=1
            )
    else:
        result["状态"] = result.apply(
            lambda row: calculate_status(row["库存"], row["日均销量"]), axis=1
        )
        messages.append("ℹ️ 未找到「状态」列，已根据库存/销量自动计算")

    # 确保所有列存在
    for col in ALL_COLUMNS:
        if col not in result.columns:
            result[col] = "" if col in ["SKU", "产品名称", "仓库"] else 0

    # 列顺序
    result = result[ALL_COLUMNS].copy()

    # 去重：以 SKU 为键
    if result["SKU"].duplicated().any():
        dup_count = result["SKU"].duplicated().sum()
        result = result.drop_duplicates(subset=["SKU"], keep="first")
        messages.append(f"⚠️ 发现 {dup_count} 条重复 SKU，已保留第一条")

    return result, messages


# ============ 导入主函数 ============
def import_inventory(file) -> Tuple[pd.DataFrame, List[str], Dict[str, str]]:
    """
    从上传的文件导入库存数据

    参数:
        file: Streamlit UploadedFile 对象

    返回:
        (DataFrame, 消息列表, 列映射字典)
    """
    file_name = file.name.lower()

    try:
        if file_name.endswith(".csv"):
            df = pd.read_csv(file)
        elif file_name.endswith((".xlsx", ".xls")):
            df = pd.read_excel(file)
        else:
            raise ValueError("不支持的文件格式，请上传 CSV 或 Excel 文件")
    except Exception as e:
        raise ValueError(f"文件读取失败: {str(e)}")

    if df.empty:
        raise ValueError("文件为空，没有可导入的数据")

    # 列映射
    column_map = auto_map_columns(list(df.columns))
    missing = get_missing_required(column_map)
    if missing:
        raise ValueError(f"缺少必填列，请检查文件是否包含: {', '.join(missing)}")

    # 校验转换
    result, messages = validate_and_transform(df, column_map)
    messages.insert(0, f"✅ 成功读取 {len(result)} 条库存记录")

    return result, messages, column_map


# ============ 导出 ============
def export_inventory(df: pd.DataFrame, format: str = "csv") -> bytes:
    """
    导出库存数据为文件字节

    参数:
        df: 库存 DataFrame
        format: "csv" 或 "excel"

    返回:
        文件字节数据
    """
    buffer = io.BytesIO()

    if format == "csv":
        df.to_csv(buffer, index=False, encoding="utf-8-sig")
    elif format in ("excel", "xlsx"):
        df.to_excel(buffer, index=False, engine="openpyxl")
    else:
        raise ValueError("不支持的导出格式，仅支持 csv 和 excel")

    return buffer.getvalue()
