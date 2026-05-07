"""
批量 SKU 利润测算
"""

import io
from typing import Dict, List

import pandas as pd

from utils.calculations import calculate_profit
from utils.constants import DEFAULT_EXCHANGE_RATE, DEFAULT_SHIPPING_COST, PLATFORM_TEMPLATES
from utils.template_manager import get_all_templates

# 输入列定义
INPUT_COLUMNS = [
    "产品名称", "平台", "采购价(CNY)", "售价(USD)", "汇率",
    "头程运费", "关税(%)", "平台佣金(%)", "FBA费", "仓储费",
    "广告占比(%)", "退货率(%)", "退货处理成本", "其他杂费", "预估月销量"
]

# 必填列
REQUIRED_INPUTS = ["产品名称", "采购价(CNY)", "售价(USD)"]


def create_template_excel() -> bytes:
    """创建批量测算模板 Excel（含示例数据）"""
    df = pd.DataFrame(columns=INPUT_COLUMNS)
    # 示例数据行
    example = get_all_templates()["Amazon US"]
    df.loc[0] = [
        "无线蓝牙耳机", "Amazon US", 45.0, 29.99, DEFAULT_EXCHANGE_RATE,
        DEFAULT_SHIPPING_COST, 0.0,
        example["commission_rate"], example["fba_fee"], example["storage_fee"],
        example["ad_rate"], example["return_rate"], example["return_cost"],
        example["other_fee"], 500,
    ]
    df.loc[1] = [
        "手机壳", "Temu", 8.5, 9.99, DEFAULT_EXCHANGE_RATE,
        DEFAULT_SHIPPING_COST, 0.0,
        20.0, 0.0, 0.0,
        0.0, 5.0, 0.0,
        0.0, 1000,
    ]
    buffer = io.BytesIO()
    df.to_excel(buffer, index=False, engine="openpyxl")
    return buffer.getvalue()


def _safe_float(val, default=0.0):
    """安全转换为 float"""
    try:
        return float(val)
    except (ValueError, TypeError):
        return default


def _safe_int(val, default=0):
    """安全转换为 int"""
    try:
        return int(float(val))
    except (ValueError, TypeError):
        return default


def process_batch(df: pd.DataFrame) -> pd.DataFrame:
    """
    批量计算利润

    参数:
        df: 输入 DataFrame

    返回:
        带计算结果的 DataFrame
    """
    results = []

    for _, row in df.iterrows():
        # 平台模板
        platform = str(row.get("平台", "Amazon US")).strip()
        all_templates = get_all_templates()
        if platform not in all_templates:
            platform = "Amazon US"
        template = all_templates[platform]

        # 提取参数（Excel 值优先，否则用模板/默认值）
        purchase_cny = _safe_float(row.get("采购价(CNY)"), 0)
        selling_price = _safe_float(row.get("售价(USD)"), 0)
        exchange_rate = _safe_float(row.get("汇率"), DEFAULT_EXCHANGE_RATE)
        shipping = _safe_float(row.get("头程运费"), DEFAULT_SHIPPING_COST)
        duty_rate = _safe_float(row.get("关税(%)"), 0)
        commission_rate = _safe_float(row.get("平台佣金(%)"), template["commission_rate"])
        fba_fee = _safe_float(row.get("FBA费"), template["fba_fee"])
        storage_fee = _safe_float(row.get("仓储费"), template["storage_fee"])
        ad_rate = _safe_float(row.get("广告占比(%)"), template["ad_rate"])
        return_rate = _safe_float(row.get("退货率(%)"), template["return_rate"])
        return_cost = _safe_float(row.get("退货处理成本"), template["return_cost"])
        other_fee = _safe_float(row.get("其他杂费"), template["other_fee"])
        monthly_volume = _safe_int(row.get("预估月销量"), 0)

        record = {col: row.get(col, "") for col in INPUT_COLUMNS}

        # 计算
        if selling_price <= 0 or purchase_cny <= 0:
            record["净利润($)"] = "—"
            record["毛利率(%)"] = "—"
            record["净利率(%)"] = "—"
            record["盈亏平衡售价($)"] = "—"
            record["月总利润($)"] = "—"
            record["计算状态"] = "❌ 售价或采购价无效"
        else:
            try:
                result = calculate_profit(
                    selling_price=selling_price,
                    purchase_cny=purchase_cny,
                    exchange_rate=exchange_rate,
                    shipping=shipping,
                    duty_rate=duty_rate,
                    fba_fee=fba_fee,
                    storage_fee=storage_fee,
                    return_rate=return_rate,
                    return_cost=return_cost,
                    other_fee=other_fee,
                    commission_rate=commission_rate,
                    ad_rate=ad_rate,
                )
                record["净利润($)"] = round(result["net_profit"], 2)
                record["毛利率(%)"] = round(result["gross_margin"], 1)
                record["净利率(%)"] = round(result["net_margin"], 1)
                record["盈亏平衡售价($)"] = round(result["breakeven"], 2)
                record["月总利润($)"] = round(result["net_profit"] * monthly_volume, 2)
                record["计算状态"] = "✅ 成功"
            except Exception as e:
                record["净利润($)"] = "—"
                record["毛利率(%)"] = "—"
                record["净利率(%)"] = "—"
                record["盈亏平衡售价($)"] = "—"
                record["月总利润($)"] = "—"
                record["计算状态"] = f"❌ {str(e)[:30]}"

        results.append(record)

    return pd.DataFrame(results)


def validate_input(df: pd.DataFrame) -> List[str]:
    """校验输入 DataFrame"""
    errors = []
    missing = [col for col in REQUIRED_INPUTS if col not in df.columns]
    if missing:
        errors.append(f"缺少必填列: {', '.join(missing)}")
    if df.empty:
        errors.append("文件为空，没有数据")
    return errors


def export_results(df: pd.DataFrame) -> bytes:
    """导出结果 Excel"""
    buffer = io.BytesIO()
    df.to_excel(buffer, index=False, engine="openpyxl")
    return buffer.getvalue()
