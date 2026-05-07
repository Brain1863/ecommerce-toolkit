"""
文案生成提示词模板
支持多平台风格定制
"""

from typing import Dict

# ============ 平台风格配置 ============
PLATFORM_STYLES: Dict[str, Dict[str, str]] = {
    "Amazon": {
        "name": "Amazon",
        "description": "五点描述风格（Bullet Points）",
        "prompt_addon": """请按 Amazon 产品详情页的五点描述（Bullet Points）格式输出：
- 每条以 • 开头，清晰列出产品卖点
- 突出核心功能、规格参数、使用场景
- 语言简洁有力，适合北美消费者阅读
- 避免夸张和虚假描述，符合平台规范
- 可适当融入 SEO 关键词""",
    },
    "小红书": {
        "name": "小红书",
        "description": "种草文案风格",
        "prompt_addon": """请按小红书种草笔记风格输出：
- 标题抓人眼球，可适当使用 emoji
- 正文口语化，像闺蜜推荐好物
- 多使用 emoji 增加活泼感和可读性
- 结尾带购买引导（如"戳左下角"）或互动提问（如"你们会买吗？"）
- 语气真诚、亲切，避免硬广感
- 可适当加入使用体验和个人感受""",
    },
    "TikTok Shop": {
        "name": "TikTok Shop",
        "description": "短视频脚本风格",
        "prompt_addon": """请按 TikTok 短视频带货脚本风格输出：
- 开头 3 秒必须有强钩子（Hook），一句话抓住注意力
- 节奏快，短句为主，适合口播和字幕
- 强调产品的视觉冲击力或使用前后对比
- 加入互动话术（如"评论区告诉我"）
- 结尾带明确的行动号召（CTA），如"点击购物车"
- 整体风格年轻、活泼、有网感""",
    },
    "Shopify": {
        "name": "Shopify",
        "description": "独立站产品详情页风格",
        "prompt_addon": """请按 Shopify 独立站产品详情页风格输出：
- 结构清晰：吸睛标题 → 核心卖点 → 详细描述 → 规格参数 → 使用场景
- SEO 友好，自然融入产品关键词
- 语气专业可信，建立品牌信任感
- 适合欧美独立站消费者阅读习惯
- 可适当加入品牌故事或情感连接""",
    },
    "通用": {
        "name": "通用",
        "description": "中性电商文案",
        "prompt_addon": """请按中性电商文案风格输出：
- 突出产品核心卖点和差异化优势
- 语言流畅自然，不堆砌辞藻
- 适合多平台发布（电商平台、社交媒体均可）
- 兼顾专业性和亲和力
- 信息密度适中，读起来不累""",
    },
}

# ============ 语言配置 ============
LANGUAGE_CONFIG: Dict[str, Dict[str, str]] = {
    "中文": {
        "name": "中文",
        "prompt": "使用中文撰写",
    },
    "英文": {
        "name": "英文",
        "prompt": "使用英文撰写",
    },
    "双语": {
        "name": "中英双语",
        "prompt": "先输出中文版本，再输出英文版本，两个版本之间用 --- 分隔",
    },
}

# ============ 长度配置 ============
LENGTH_CONFIG: Dict[str, str] = {
    "短": "50字以内，极度精简，只保留最核心的 1-2 个卖点",
    "中": "100-200字，适度展开，覆盖主要卖点",
    "长": "300字以上，详细描述，可加入使用场景和情感元素",
}

# ============ 产品类别提示 ============
CATEGORY_PROMPTS: Dict[str, str] = {
    "电子产品": "强调功能参数、技术亮点、兼容性",
    "美妆": "强调成分功效、使用感受、适用肤质/场合",
    "家居": "强调材质工艺、空间搭配、生活场景",
    "服装": "强调版型面料、穿搭场景、尺码建议",
    "食品": "强调原料产地、口感风味、健康卖点",
    "其他": "根据产品特点灵活发挥",
}


# ============ Prompt 构建函数 ============
def build_prompt(
    product_name: str,
    selling_points: str,
    target_audience: str,
    category: str,
    platform: str,
    language: str,
    length: str,
    num_versions: int,
) -> str:
    """
    构建文案生成的完整提示词

    参数:
        product_name: 产品名称
        selling_points: 产品卖点
        target_audience: 目标人群
        category: 产品类别
        platform: 目标平台
        language: 文案语言
        length: 文案长度
        num_versions: 生成版本数量

    返回:
        完整的 prompt 字符串
    """
    platform_style = PLATFORM_STYLES.get(platform, PLATFORM_STYLES["通用"])
    lang_config = LANGUAGE_CONFIG.get(language, LANGUAGE_CONFIG["中文"])
    length_desc = LENGTH_CONFIG.get(length, "100-200字，适度展开")
    category_hint = CATEGORY_PROMPTS.get(category, CATEGORY_PROMPTS["其他"])

    prompt = f"""你是一位资深跨境电商文案专家，擅长为不同平台撰写高转化率的电商文案。

请为以下产品撰写【{platform_style['name']}】风格的电商文案。

【产品信息】
- 产品名称：{product_name}
- 产品卖点：{selling_points}
- 目标人群：{target_audience}
- 产品类别：{category}

【写作要求】
1. 语言：{lang_config['prompt']}
2. 长度：{length_desc}
3. 生成数量：输出 {num_versions} 个不同版本的文案
4. 类别侧重：{category_hint}
5. 版本之间用 ### 分隔，方便拆分

【平台风格指引】
{platform_style['prompt_addon']}

请直接输出文案内容，不要添加额外解释。
"""
    return prompt


def split_versions(text: str) -> list:
    """
    将 AI 返回的文本按 ### 分割为多个版本

    参数:
        text: AI 生成的完整文本

    返回:
        版本列表（去除空字符串）
    """
    versions = [v.strip() for v in text.split("###") if v.strip()]
    return versions if versions else [text.strip()]
