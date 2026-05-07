"""
共享常量定义
"""

# 平台费率模板（佣金%、FBA履约费$/件、仓储费$/件、广告占比%、退货率%、退货处理费$/件、其他杂费$/件）
PLATFORM_TEMPLATES = {
    "Amazon US": {
        "commission_rate": 15.0,
        "fba_fee": 4.5,
        "storage_fee": 0.87,
        "ad_rate": 15.0,
        "return_rate": 8.0,
        "return_cost": 2.0,
        "other_fee": 0.0,
    },
    "Temu": {
        "commission_rate": 20.0,
        "fba_fee": 0.0,
        "storage_fee": 0.0,
        "ad_rate": 0.0,
        "return_rate": 5.0,
        "return_cost": 0.0,
        "other_fee": 0.0,
    },
    "SHEIN": {
        "commission_rate": 12.5,
        "fba_fee": 0.0,
        "storage_fee": 0.0,
        "ad_rate": 5.0,
        "return_rate": 8.0,
        "return_cost": 1.0,
        "other_fee": 0.0,
    },
    "Shopify": {
        "commission_rate": 0.0,
        "fba_fee": 0.0,
        "storage_fee": 0.0,
        "ad_rate": 25.0,
        "return_rate": 5.0,
        "return_cost": 2.0,
        "other_fee": 0.0,
    },
    "TikTok Shop": {
        "commission_rate": 7.0,
        "fba_fee": 3.0,
        "storage_fee": 0.5,
        "ad_rate": 10.0,
        "return_rate": 8.0,
        "return_cost": 2.0,
        "other_fee": 0.0,
    },
}

# 默认参数
DEFAULT_EXCHANGE_RATE = 7.2
DEFAULT_AD_RATE = 0.15
DEFAULT_RETURN_RATE = 0.08
DEFAULT_SHIPPING_COST = 1.5
DEFAULT_RETURN_COST = 2.0