"""
批量 SKU 利润测算 - Streamlit 页面
"""

import pandas as pd
import streamlit as st

from utils.batch_calculator import (
    create_template_excel,
    export_results,
    process_batch,
    validate_input,
)

# ============================================================
# 页面配置
# ============================================================
st.set_page_config(
    page_title="批量利润测算",
    page_icon="📊",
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
    .metric-positive { color: #059669; font-weight: 700; font-size: 24px; }
    .metric-negative { color: #dc2626; font-weight: 700; font-size: 24px; }
    .metric-label { color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    .section-title { font-size: 16px; font-weight: 600; color: #374151; margin-top: 16px; margin-bottom: 8px; border-bottom: 2px solid #e5e7eb; padding-bottom: 4px; }
    .info-box { background: #eff6ff; border-left: 4px solid #3b82f6; padding: 12px; border-radius: 6px; margin: 8px 0; }
</style>
""", unsafe_allow_html=True)

# ============================================================
# 页面标题
# ============================================================
st.markdown('<div class="main-header">📊 批量 SKU 利润测算</div>', unsafe_allow_html=True)
st.markdown('<div class="sub-header">上传 Excel，一次性计算多 SKU 利润</div>', unsafe_allow_html=True)

col_nav1, col_nav2 = st.columns(2)
with col_nav1:
    if st.button("← 返回首页"):
        st.switch_page("app.py")
with col_nav2:
    if st.button("💰 单件测算"):
        st.switch_page("pages/profit_calculator.py")

# ============================================================
# 模板下载
# ============================================================
st.markdown('<div class="section-title">📥 第一步：下载模板</div>', unsafe_allow_html=True)

st.markdown("""
<div class="info-box">
    下载模板 Excel，按格式填写后上传。平台列支持：Amazon US / Temu / SHEIN / Shopify / TikTok Shop。<br>
    未填写的费率列将自动使用该平台的默认模板值。
</div>
""", unsafe_allow_html=True)

st.download_button(
    "📥 下载批量测算模板",
    data=create_template_excel(),
    file_name="batch_profit_template.xlsx",
    mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
)

# ============================================================
# 文件上传
# ============================================================
st.markdown('<div class="section-title">📤 第二步：上传填好的文件</div>', unsafe_allow_html=True)

uploaded_file = st.file_uploader("上传 Excel 文件", type=["xlsx", "xls"])

if uploaded_file is not None:
    try:
        df_input = pd.read_excel(uploaded_file)
        errors = validate_input(df_input)

        if errors:
            for err in errors:
                st.error(err)
        else:
            st.success(f"成功读取 {len(df_input)} 条 SKU 数据")
            st.markdown("**数据预览：**")
            st.dataframe(df_input.head(), use_container_width=True, hide_index=True)

            if st.button("🚀 开始批量计算", type="primary", use_container_width=True):
                with st.spinner("正在批量计算利润，请稍候..."):
                    df_result = process_batch(df_input)
                    st.session_state.batch_result = df_result
                    st.success("计算完成！")
                    st.rerun()

    except Exception as e:
        st.error(f"文件读取失败: {e}")

# ============================================================
# 结果展示
# ============================================================
if "batch_result" in st.session_state and st.session_state.batch_result is not None:
    df_result = st.session_state.batch_result

    st.markdown("---")
    st.markdown('<div class="section-title">📋 计算结果</div>', unsafe_allow_html=True)

    # 统计卡片
    success_count = (df_result["计算状态"] == "✅ 成功").sum()
    fail_count = len(df_result) - success_count

    col_stat1, col_stat2, col_stat3, col_stat4 = st.columns(4)
    with col_stat1:
        st.markdown(f'<div class="metric-card"><div class="metric-label">SKU 总数</div><div class="metric-positive">{len(df_result)}</div></div>', unsafe_allow_html=True)
    with col_stat2:
        st.markdown(f'<div class="metric-card"><div class="metric-label">计算成功</div><div class="metric-positive">{success_count}</div></div>', unsafe_allow_html=True)
    with col_stat3:
        st.markdown(f'<div class="metric-card"><div class="metric-label">计算失败</div><div class="metric-negative">{fail_count}</div></div>', unsafe_allow_html=True)
    with col_stat4:
        try:
            total_monthly = df_result[df_result["计算状态"] == "✅ 成功"]["月总利润($)"].sum()
            st.markdown(f'<div class="metric-card"><div class="metric-label">月总利润合计</div><div class="metric-positive">${total_monthly:,.0f}</div></div>', unsafe_allow_html=True)
        except Exception:
            st.markdown(f'<div class="metric-card"><div class="metric-label">月总利润合计</div><div class="metric-positive">—</div></div>', unsafe_allow_html=True)

    # 结果表格
    st.markdown("**详细结果：**")
    st.dataframe(df_result, use_container_width=True, hide_index=True)

    # 导出
    st.download_button(
        "📥 导出结果 Excel",
        data=export_results(df_result),
        file_name="batch_profit_result.xlsx",
        mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        use_container_width=True,
    )

# ============================================================
# 页脚
# ============================================================
st.markdown("---")
st.caption("批量利润测算 v1.0 · 默认费率仅供参考，以平台实际扣费为准")
