"""
共享计算函数
"""

from typing import Dict, Any, Optional


def calculate_profit(
    selling_price: float,
    purchase_cny: float,
    exchange_rate: float,
    shipping: float,
    duty_rate: float,
    fba_fee: float,
    storage_fee: float,
    return_rate: float,
    return_cost: float,
    other_fee: float,
    commission_rate: float,
    ad_rate: float,
) -> Dict[str, Any]:
    """
    计算利润和其他财务指标

    参数:
        selling_price: 目标售价 (USD)
        purchase_cny: 采购价 (CNY/件)
        exchange_rate: 汇率 (USD→CNY)
        shipping: 头程运费 ($/件)
        duty_rate: 关税/VAT (%)
        fba_fee: FBA/履约费 ($/件)
        storage_fee: 仓储费 ($/件)
        return_rate: 退货率 (%)
        return_cost: 退货处理成本 ($/件)
        other_fee: 其他杂费 ($/件)
        commission_rate: 平台佣金 (%)
        ad_rate: 广告占比 (%)

    返回:
        包含所有计算结果的字典
    """
    purchase_usd = purchase_cny / exchange_rate
    duty_amount = purchase_usd * (duty_rate / 100)
    platform_fees = selling_price * ((commission_rate + ad_rate + return_rate) / 100)

    total_cost = (
        purchase_usd + shipping + duty_amount + fba_fee + storage_fee +
        return_cost + other_fee + platform_fees
    )

    net_profit = selling_price - total_cost
    gross_margin = ((selling_price - total_cost) / selling_price * 100) if selling_price > 0 else 0
    net_margin = (net_profit / selling_price * 100) if selling_price > 0 else 0

    # 盈亏平衡售价
    fixed_costs = (
        purchase_usd + shipping + duty_amount + fba_fee + storage_fee +
        return_cost + other_fee
    )
    if commission_rate < 100:
        breakeven = fixed_costs / (1 - commission_rate / 100)
    else:
        breakeven = float('inf')

    return {
        "purchase_usd": purchase_usd,
        "duty_amount": duty_amount,
        "platform_fees": platform_fees,
        "total_cost": total_cost,
        "net_profit": net_profit,
        "gross_margin": gross_margin,
        "net_margin": net_margin,
        "breakeven": breakeven,
        "fixed_costs": fixed_costs,
    }


def calculate_suggested_prices(
    purchase_cny: float,
    exchange_rate: float,
    shipping: float,
    duty_rate: float,
    fba_fee: float,
    storage_fee: float,
    return_rate: float,
    return_cost: float,
    other_fee: float,
    commission_rate: float,
    ad_rate: float,
    target_margins: list = None,
) -> Dict[Optional[float], float]:
    """
    目标利润率反推建议售价

    参数:
        purchase_cny: 采购价 (CNY/件)
        exchange_rate: 汇率
        shipping: 头程运费 ($/件)
        duty_rate: 关税 (%)
        fba_fee: FBA费 ($/件)
        storage_fee: 仓储费 ($/件)
        return_rate: 退货率 (%)
        return_cost: 退货处理费 ($/件)
        other_fee: 其他杂费 ($/件)
        commission_rate: 平台佣金 (%)
        ad_rate: 广告占比 (%)
        target_margins: 目标净利率列表，默认 [10, 20, 30]

    返回:
        目标净利率 -> 建议售价 的字典
    """
    if target_margins is None:
        target_margins = [10, 20, 30]

    purchase_usd = purchase_cny / exchange_rate
    duty_amount = purchase_usd * (duty_rate / 100)

    fixed_costs = (
        purchase_usd + shipping + duty_amount + fba_fee + storage_fee +
        return_cost + other_fee
    )

    target_prices = {}
    for target in target_margins:
        # 净利润率 = (售价 - 总成本) / 售��� = target%
        # => 售价 * (1 - target%) = fixed_costs + 售价*(commission+ad+return)/100
        # => 售价 * (1 - target% - (commission+ad+return)/100) = fixed_costs
        denom = 1 - target/100 - (commission_rate + ad_rate + return_rate)/100
        if denom > 0:
            target_prices[target] = fixed_costs / denom
        else:
            target_prices[target] = None

    return target_prices


def get_cost_breakdown(
    selling_price: float,
    purchase_cny: float,
    exchange_rate: float,
    shipping: float,
    duty_rate: float,
    fba_fee: float,
    storage_fee: float,
    return_rate: float,
    return_cost: float,
    other_fee: float,
    commission_rate: float,
    ad_rate: float,
) -> Dict[str, float]:
    """
    获取成本构成明细

    返回:
        成本项 -> 金额 的字典
    """
    purchase_usd = purchase_cny / exchange_rate
    duty_amount = purchase_usd * (duty_rate / 100)
    commission_amount = selling_price * (commission_rate / 100)
    ad_amount = selling_price * (ad_rate / 100)
    return_amount = selling_price * (return_rate / 100)

    cost_items = {
        "采购成本": purchase_usd,
        "头程运费": shipping,
        "关税": duty_amount,
        "平台佣金": commission_amount,
        "广告费": ad_amount,
        "退货损耗": return_amount + return_cost,
        "FBA/仓储": fba_fee + storage_fee,
        "其他杂费": other_fee,
    }

    # 过滤掉为0的项
    return {k: v for k, v in cost_items.items() if v > 0.01}


def calculate_break_even(
    purchase_cny: float,
    exchange_rate: float,
    shipping: float,
    duty_rate: float,
    fba_fee: float,
    storage_fee: float,
    return_rate: float,
    return_cost: float,
    other_fee: float,
    commission_rate: float,
) -> float:
    """
    计算盈亏平衡售价

    返回:
        盈亏平衡售价 (USD)
    """
    purchase_usd = purchase_cny / exchange_rate
    duty_amount = purchase_usd * (duty_rate / 100)

    fixed_costs = (
        purchase_usd + shipping + duty_amount + fba_fee + storage_fee +
        return_cost + other_fee
    )

    if commission_rate < 100:
        return fixed_costs / (1 - commission_rate / 100)
    else:
        return float('inf')


def format_profit_text(
    product_name: str,
    platform: str,
    simulated_price: float,
    exchange_rate: float,
    purchase_cny: float,
    shipping: float,
    duty_amount: float,
    commission_rate: float,
    commission_amount: float,
    ad_rate: float,
    ad_amount: float,
    return_rate: float,
    return_amount: float,
    return_cost: float,
    fba_fee: float,
    storage_fee: float,
    other_fee: float,
    total_cost: float,
    net_profit: float,
    gross_margin: float,
    net_margin: float,
    monthly_volume: int,
    monthly_profit: float,
    breakeven: float,
    target_prices: Dict[Optional[float], float],
) -> str:
    """
    格式化利润报告文本（用于复制）

    返回:
        格式化的文本报告
    """
    return f"""【动态利润计算器结果】
产品: {product_name}
平台: {platform}
售价: ${simulated_price:.2f}
汇率: {exchange_rate:.2f}

--- 成本明细 ---
采购价: ${purchase_cny / exchange_rate:.2f} (CNY {purchase_cny:.0f})
头程运费: ${shipping:.2f}
关税: ${duty_amount:.2f}
平台佣金 ({commission_rate}%): ${commission_amount:.2f}
广告费 ({ad_rate}%): ${ad_amount:.2f}
退货损耗 ({return_rate}%): ${return_amount + return_cost:.2f}
FBA/仓储: ${fba_fee + storage_fee:.2f}
其他杂费: ${other_fee:.2f}

--- 结果 ---
单件总成本: ${total_cost:.2f}
净利润: ${net_profit:.2f}
毛利率: {gross_margin:.1f}%
净利率: {net_margin:.1f}%
月总利润 (×{monthly_volume}): ${monthly_profit:,.0f}
盈亏平衡售价: ${breakeven:.2f}
建议售价(10%/20%/30%净利率): ${target_prices.get(10, 0):.2f} / ${target_prices.get(20, 0):.2f} / ${target_prices.get(30, 0):.2f}
"""


def calculate_sensitivity(base_params: Dict, variable: str, var_range: list) -> list:
    """
    单变量敏感性分析

    参数:
        base_params: 基础参数字典
        variable: 要分析的变量名
        var_range: 变量值范围列表

    返回:
        [{"value": 值, "net_profit": 净利润}, ...]
    """
    results = []
    for val in var_range:
        params = base_params.copy()
        params[variable] = val
        r = calculate_profit(**params)
        results.append({"value": val, "net_profit": r["net_profit"]})
    return results