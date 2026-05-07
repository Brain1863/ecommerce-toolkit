"""
库存看板 - Streamlit 页面
展示库存数据和预警信息
"""

import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

# ============================================================
# 页面配置
# ============================================================
st.set_page_config(
    page_title="库存看板",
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
    .metric-value { color: #059669; font-weight: 700; font-size: 24px; }
    .metric-label { color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    .warning-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; border-radius: 6px; margin: 8px 0; }
    .info-box { background: #eff6ff; border-left: 4px solid #3b82f6; padding: 12px; border-radius: 6px; margin: 8px 0; }
    .section-title { font-size: 16px; font-weight: 600; color: #374151; margin-top: 16px; margin-bottom: 8px; border-bottom: 2px solid #e5e7eb; padding-bottom: 4px; }
</style>
""", unsafe_allow_html=True)


# ============================================================
# 页面标题
# ============================================================
st.markdown('<div class="main-header">📊 库存看板</div>', unsafe_allow_html=True)
st.markdown('<div class="sub-header">实时监控库存状态 · 预防断货或积压</div>', unsafe_allow_html=True)

# 返回首页按钮
if st.button("← 返回首页"):
    st.switch_page("app.py")

# ============================================================
# 提示: 开发中
# ============================================================
st.markdown("""
<div class="info-box">
    ⚠️ <strong>功能开发中</strong> · 库存看板正在完善，暂提供演示数据。
</div>
""", unsafe_allow_html=True)

# ============================================================
#_mock 数据
# ============================================================
# 使用 session_state 存储模拟数据
if "inventory_data" not in st.session_state:
    st.session_state.inventory_data = pd.DataFrame([
        {"SKU": "SKU-001", "产品名称": "无线蓝牙耳机", "仓库": "美国仓", "库存": 1250, "在途": 500, "预留": 80, "日均销量": 45, "状态": "正常"},
        {"SKU": "SKU-002", "产品名称": "手机壳", "仓库": "美国仓", "库存": 3200, "在途": 0, "预留": 150, "日均销量": 120, "状态": "正常"},
        {"SKU": "SKU-003", "产品名称": "充电线", "仓库": "美国仓", "库存": 85, "在途": 1000, "预留": 30, "日均销量": 80, "状态": "预警"},
        {"SKU": "SKU-004", "产品名称": "手表表带", "仓库": "美国仓", "库存": 5600, "在途": 2000, "预留": 200, "日均销量": 35, "状态": "积压"},
        {"SKU": "SKU-005", "产品名称": "数据线", "仓库": "欧洲仓", "库存": 450, "在途": 800, "预留": 50, "日均销量": 60, "状态": "正常"},
    ])

df = st.session_state.inventory_data

# ============================================================
# 统计概览
# ============================================================
st.markdown('<div class="section-title">📈 库存概览</div>', unsafe_allow_html=True)

# 计算统计指标
total_sku = len(df)
total_stock = df["库存"].sum()
total_in_transit = df["在途"].sum()
low_stock_count = len(df[df["状态"] == "预警"])
overstock_count = len(df[df["状态"] == "积压"])

# 平均可售天数
df["可售天数"] = df["库存"] / df["日均销量"]
avg_days = df["可售天数"].mean()

# 展示指标
col1, col2, col3, col4, col5 = st.columns(5)

with col1:
    st.markdown(f'''
    <div class="metric-card">
        <div class="metric-label">SKU 总数</div>
        <div class="metric-value">{total_sku}</div>
    </div>
    ''', unsafe_allow_html=True)

with col2:
    st.markdown(f'''
    <div class="metric-card">
        <div class="metric-label">总库存</div>
        <div class="metric-value">{total_stock:,}</div>
    </div>
    ''', unsafe_allow_html=True)

with col3:
    st.markdown(f'''
    <div class="metric-card">
        <div class="metric-label">在途库存</div>
        <div class="metric-value">{total_in_transit:,}</div>
    </div>
    ''', unsafe_allow_html=True)

with col4:
    st.markdown(f'''
    <div class="metric-card">
        <div class="metric-label">预警数量</div>
        <div class="metric-value" style="color: #f59e0b;">{low_stock_count}</div>
    </div>
    ''', unsafe_allow_html=True)

with col5:
    st.markdown(f'''
    <div class="metric-card">
        <div class="metric-label">平均可售天数</div>
        <div class="metric-value">{avg_days:.0f}天</div>
    </div>
    ''', unsafe_allow_html=True)

st.markdown("---")

# ============================================================
# 图表展示
# ============================================================
col_chart1, col_chart2 = st.columns(2)

with col_chart1:
    st.markdown('<div class="section-title">📊 库存分布</div>', unsafe_allow_html=True)

    # 按仓库的库存分布
    stock_by_warehouse = df.groupby("仓库")["库存"].sum().reset_index()
    fig_bar = px.bar(
        stock_by_warehouse,
        x="仓库",
        y="库存",
        color="仓库",
        color_discrete_sequence=px.colors.qualitative.Set2
    )
    fig_bar.update_layout(
        height=300,
        showlegend=False,
        margin=dict(l=40, r=40, t=40, b=40),
    )
    st.plotly_chart(fig_bar, use_container_width=True)

with col_chart2:
    st.markdown('<div class="section-title">🚦 状态分布</div>', unsafe_allow_html=True)

    # 状态分布饼图
    status_counts = df["状态"].value_counts().reset_index()
    status_counts.columns = ["状态", "数量"]

    colors_map = {
        "正常": "#28a745",
        "预警": "#ffc107",
        "积压": "#dc3545",
    }
    fig_pie = px.pie(
        status_counts,
        names="状态",
        values="数量",
        color="状态",
        color_discrete_map=colors_map,
        hole=0.45
    )
    fig_pie.update_layout(
        height=300,
        margin=dict(l=40, r=40, t=40, b=40),
    )
    st.plotly_chart(fig_pie, use_container_width=True)

# ============================================================
# 详细数据表
# ============================================================
st.markdown('<div class="section-title">📋 库存明细</div>', unsafe_allow_html=True)

# 可编���的数据表格
edited_df = st.data_editor(
    df,
    column_config={
        "SKU": st.column_config.TextColumn("SKU", disabled=True),
        "产品名称": st.column_config.TextColumn("产品名称"),
        "仓库": st.column_config.TextColumn("仓库"),
        "库存": st.column_config.NumberColumn("库存", min_value=0),
        "在途": st.column_config.NumberColumn("在途", min_value=0),
        "预留": st.column_config.NumberColumn("预留", min_value=0),
        "日均销量": st.column_config.NumberColumn("日均销量", min_value=0),
        "状态": st.column_config.TextColumn("状态", disabled=True),
    },
    use_container_width=True,
    num_rows="dynamic",
    hide_index=True,
)

# ============================================================
# 预警列表
# ============================================================
st.markdown("---")
st.markdown('<div class="section-title">⚠️ 预警商品</div>', unsafe_allow_html=True)

# 筛选预警商品
low_stock_df = df[df["状态"] == "预警"]

if not low_stock_df.empty:
    for _, row in low_stock_df.iterrows():
        days_left = row["库存"] / row["日均销量"] if row["日均销量"] > 0 else 0
        st.markdown(f"""
        <div class="warning-box">
            <strong>{row["产品名称"]}</strong> ({row["SKU"]})<br>
            当前库存: {row["库存"]}件 | 日均销量: {row["日均销量"]}件 | 预计可售: {days_left:.0f}天
        </div>
        """, unsafe_allow_html=True)
else:
    st.info("暂无预警商品")

# ============================================================
# 页脚
# ============================================================
st.markdown("---")
st.caption("库存看板 v1.0 · 演示数据仅供参考")