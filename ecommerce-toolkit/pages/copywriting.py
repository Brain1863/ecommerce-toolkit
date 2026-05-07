"""
AI 文案生成 - Streamlit 页面
支持多平台风格定制
"""

import streamlit as st

from utils.ai_client import (
    PROVIDER_CONFIG,
    generate_copywriting,
    get_provider_base_url,
    get_provider_models,
)
from utils.copywriting_prompts import (
    LANGUAGE_CONFIG,
    LENGTH_CONFIG,
    PLATFORM_STYLES,
    build_prompt,
    split_versions,
)

# ============================================================
# 页面配置
# ============================================================
st.set_page_config(
    page_title="AI 文案生成",
    page_icon="✍️",
    layout="wide",
    initial_sidebar_state="collapsed"
)

# ============================================================
# 样式
# ============================================================
st.markdown("""
<style>
    .main-header { font-size: 28px; font-weight: 700; color: #1f2937; margin-bottom: 4px; }
    .sub-header { font-size: 14px; color: #6b7280; margin-bottom: 20px; }
    .metric-card { background: #f9fafb; border-radius: 12px; padding: 16px; border: 1px solid #e5e7eb; }
    .section-title { font-size: 16px; font-weight: 600; color: #374151; margin-top: 16px; margin-bottom: 8px; border-bottom: 2px solid #e5e7eb; padding-bottom: 4px; }
    .version-card { background: #ffffff; border-radius: 12px; padding: 16px; border: 1px solid #e5e7eb; margin-bottom: 12px; }
    .version-title { font-size: 14px; font-weight: 600; color: #374151; margin-bottom: 8px; }
    .platform-badge { display: inline-block; background: #e0e7ff; color: #3730a3; padding: 2px 10px; border-radius: 12px; font-size: 12px; font-weight: 500; }
    .word-count { font-size: 12px; color: #9ca3af; margin-top: 4px; }
    .info-box { background: #eff6ff; border-left: 4px solid #3b82f6; padding: 12px; border-radius: 6px; margin: 8px 0; }
    .warning-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; border-radius: 6px; margin: 8px 0; }
    .success-box { background: #d1fae5; border-left: 4px solid #10b981; padding: 12px; border-radius: 6px; margin: 8px 0; }
</style>
""", unsafe_allow_html=True)

# ============================================================
# Session State 初始化
# ============================================================
if "generated_versions" not in st.session_state:
    st.session_state.generated_versions = []
if "generated_meta" not in st.session_state:
    st.session_state.generated_meta = {}

# AI 配置 session state
for key, default in [
    ("cw_provider", "Kimi"),
    ("cw_api_key", ""),
    ("cw_model", ""),
    ("cw_base_url", ""),
]:
    if key not in st.session_state:
        st.session_state[key] = default

# ============================================================
# 页面标题
# ============================================================
st.markdown('<div class="main-header">✍️ AI 文案生成</div>', unsafe_allow_html=True)
st.markdown('<div class="sub-header">输入产品信息，一键生成多平台高转化文案</div>', unsafe_allow_html=True)

if st.button("← 返回首页"):
    st.switch_page("app.py")

# ============================================================
# 两栏布局
# ============================================================
left_col, right_col = st.columns([1.2, 1.8])

# ===================== 左栏：输入面板 =====================
with left_col:
    # ---------- AI 配置 ----------
    with st.expander("🔧 AI 配置", expanded=not st.session_state.cw_api_key):
        provider = st.selectbox(
            "选择 AI 提供商",
            list(PROVIDER_CONFIG.keys()),
            index=list(PROVIDER_CONFIG.keys()).index(st.session_state.cw_provider)
            if st.session_state.cw_provider in PROVIDER_CONFIG else 0,
            key="cw_provider_select",
        )
        st.session_state.cw_provider = provider

        models = get_provider_models(provider)
        model_index = 0
        if st.session_state.cw_model in models:
            model_index = models.index(st.session_state.cw_model)
        elif models:
            st.session_state.cw_model = models[0]

        model = st.selectbox(
            "选择模型",
            models,
            index=model_index if models else 0,
            key="cw_model_select",
        )
        st.session_state.cw_model = model

        api_key = st.text_input(
            "API Key",
            value=st.session_state.cw_api_key,
            type="password",
            placeholder="sk-...",
            key="cw_api_key_input",
        )
        st.session_state.cw_api_key = api_key

        if provider == "自定义":
            base_url = st.text_input(
                "API Base URL",
                value=st.session_state.cw_base_url,
                placeholder="https://api.example.com/v1",
                key="cw_base_url_input",
            )
            st.session_state.cw_base_url = base_url
        else:
            default_url = get_provider_base_url(provider)
            st.caption(f"默认地址: {default_url}")
            base_url = default_url

        st.info("💡 API Key 仅保存在当前会话中，刷新页面后需重新输入")

    # ---------- 产品信息 ----------
    st.markdown('<div class="section-title">📝 产品信息</div>', unsafe_allow_html=True)

    product_name = st.text_input(
        "产品名称 *",
        value=st.session_state.get("cw_product_name", ""),
        placeholder="例如：无线蓝牙耳机",
        key="product_name_input",
    )
    st.session_state.cw_product_name = product_name

    selling_points = st.text_area(
        "产品卖点 *",
        value=st.session_state.get("cw_selling_points", ""),
        placeholder="每条卖点换行或逗号分隔\n例如：\n降噪深度 40dB\n续航 30 小时\nIPX7 防水",
        height=100,
        key="selling_points_input",
    )
    st.session_state.cw_selling_points = selling_points

    target_audience = st.text_input(
        "目标人群",
        value=st.session_state.get("cw_target_audience", ""),
        placeholder="例如：25-35 岁都市通勤白领",
        key="target_audience_input",
    )
    st.session_state.cw_target_audience = target_audience

    category = st.selectbox(
        "产品类别",
        ["电子产品", "美妆", "家居", "服装", "食品", "其他"],
        index=0,
        key="category_select",
    )

    # ---------- 生成选项 ----------
    st.markdown('<div class="section-title">⚙️ 生成选项</div>', unsafe_allow_html=True)

    platform = st.selectbox(
        "目标平台",
        list(PLATFORM_STYLES.keys()),
        format_func=lambda x: f"{PLATFORM_STYLES[x]['name']} — {PLATFORM_STYLES[x]['description']}",
        key="platform_select",
    )

    col_lang, col_len = st.columns(2)
    with col_lang:
        language = st.selectbox(
            "文案语言",
            list(LANGUAGE_CONFIG.keys()),
            key="language_select",
        )
    with col_len:
        length = st.selectbox(
            "文案长度",
            list(LENGTH_CONFIG.keys()),
            key="length_select",
        )

    num_versions = st.slider(
        "生成数量",
        min_value=1,
        max_value=5,
        value=3,
        key="num_versions_slider",
    )

    # ---------- 生成按钮 ----------
    st.markdown("---")
    btn_generate = st.button("✨ 生成文案", use_container_width=True, type="primary")

# ===================== 右栏：生成结果 =====================
with right_col:
    st.markdown('<div class="section-title">🎯 生成结果</div>', unsafe_allow_html=True)

    if btn_generate:
        # 校验必填项
        if not product_name.strip():
            st.error("请输入产品名称")
        elif not selling_points.strip():
            st.error("请输入产品卖点")
        elif not api_key.strip():
            st.error("请先配置 API Key（展开上方 AI 配置）")
        elif not model:
            st.error("请先选择模型")
        else:
            with st.spinner("AI 正在生成文案，请稍候..."):
                try:
                    prompt = build_prompt(
                        product_name=product_name,
                        selling_points=selling_points,
                        target_audience=target_audience or "未指定",
                        category=category,
                        platform=platform,
                        language=language,
                        length=length,
                        num_versions=num_versions,
                    )

                    result_text = generate_copywriting(
                        provider=provider,
                        api_key=api_key,
                        model=model,
                        prompt=prompt,
                        base_url=base_url if provider == "自定义" else None,
                    )

                    versions = split_versions(result_text)
                    st.session_state.generated_versions = versions
                    st.session_state.generated_meta = {
                        "product_name": product_name,
                        "platform": platform,
                        "language": language,
                        "length": length,
                        "count": len(versions),
                    }

                    st.success(f"生成完成！共 {len(versions)} 个版本")

                except RuntimeError as e:
                    st.error(f"生成失败: {e}")
                except Exception as e:
                    st.error(f"意外错误: {str(e)}")

    # ---------- 展示结果 ----------
    versions = st.session_state.generated_versions
    meta = st.session_state.generated_meta

    if versions:
        # 批量导出
        with st.expander("📋 批量导出（点击展开可复制）"):
            full_text = f"""【AI 文案生成结果】
产品：{meta.get('product_name', '')}
平台：{meta.get('platform', '')}
语言：{meta.get('language', '')}
长度：{meta.get('length', '')}

{'=' * 40}

"""
            for idx, v in enumerate(versions, 1):
                full_text += f"【版本 {idx}】\n{v}\n\n{'=' * 40}\n\n"
            st.code(full_text, language="text")

        # 分卡片展示
        for idx, version_text in enumerate(versions, 1):
            with st.container():
                st.markdown(
                    f'<div class="version-card">'
                    f'<div class="version-title">版本 {idx}</div>',
                    unsafe_allow_html=True
                )
                st.code(version_text, language="text")
                word_count = len(version_text)
                st.markdown(
                    f'<div class="word-count">字数: {word_count} | '
                    f'平台: {meta.get("platform", "")} | '
                    f'语言: {meta.get("language", "")}</div>',
                    unsafe_allow_html=True
                )
                st.markdown('</div>', unsafe_allow_html=True)

    else:
        st.info("👈 在左侧填写产品信息并点击「生成文案」开始创作")

        # 使用示例
        st.markdown("""
        <div class="info-box">
            <strong>使用提示</strong><br>
            1. 配置 AI 提供商和 API Key<br>
            2. 填写产品名称和卖点<br>
            3. 选择目标平台和文案风格<br>
            4. 点击生成，即可获得多个版本备选
        </div>
        """, unsafe_allow_html=True)

# ============================================================
# 页脚
# ============================================================
st.markdown("---")
st.caption("AI 文案生成 v1.0 · 生成结果仅供参考，请按平台规范审核后发布")
