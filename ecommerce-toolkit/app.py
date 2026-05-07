"""
电商工具包 - 主入口
技术栈: Streamlit
多页面应用：利润计算器、库存看板、文案生成
"""

import streamlit as st
from pathlib import Path

# 页面配置
st.set_page_config(
    page_title="电商工具包",
    page_icon="📦",
    layout="wide",
    initial_sidebar_state="expanded"
)

# ============================================================
# 统一 CSS 样式
# ============================================================
st.markdown("""
<style>
    /* 主色调 */
    :root {
        --primary: #1f77b4;
        --success: #28a745;
        --warning: #ffc107;
        --danger: #dc3545;
    }

    /* 标题样式 */
    .main-header {
        font-size: 32px;
        font-weight: 700;
        color: #1f2937;
        margin-bottom: 8px;
    }
    .sub-header {
        font-size: 16px;
        color: #6b7280;
        margin-bottom: 24px;
    }
    .section-title {
        font-size: 18px;
        font-weight: 600;
        color: #374151;
        margin-top: 20px;
        margin-bottom: 12px;
        border-bottom: 2px solid #e5e7eb;
        padding-bottom: 6px;
    }

    /* 卡片样式 */
    .metric-card {
        background: #f9fafb;
        border-radius: 12px;
        padding: 16px;
        border: 1px solid #e5e7eb;
    }
    .metric-positive {
        color: var(--success);
        font-weight: 700;
        font-size: 24px;
    }
    .metric-negative {
        color: var(--danger);
        font-weight: 700;
        font-size: 24px;
    }
    .metric-label {
        color: #6b7280;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }

    /* 工具卡片 */
    .tool-card {
        background: #ffffff;
        border-radius: 12px;
        padding: 24px;
        border: 2px solid #e5e7eb;
        transition: all 0.2s ease;
    }
    .tool-card:hover {
        border-color: var(--primary);
        box-shadow: 0 4px 12px rgba(31, 119, 180, 0.15);
    }
    .tool-icon {
        font-size: 40px;
        margin-bottom: 12px;
    }
    .tool-title {
        font-size: 18px;
        font-weight: 600;
        color: #1f2937;
        margin-bottom: 8px;
    }
    .tool-desc {
        font-size: 14px;
        color: #6b7280;
        line-height: 1.5;
    }

    /* 提示框 */
    .warning-box {
        background: #fef3c7;
        border-left: 4px solid var(--warning);
        padding: 12px;
        border-radius: 6px;
        margin: 8px 0;
    }
    .danger-box {
        background: #fee2e2;
        border-left: 4px solid var(--danger);
        padding: 12px;
        border-radius: 6px;
        margin: 8px 0;
    }
    .info-box {
        background: #eff6ff;
        border-left: 4px solid var(--primary);
        padding: 12px;
        border-radius: 6px;
        margin: 8px 0;
    }
    .success-box {
        background: #d1fae5;
        border-left: 4px solid var(--success);
        padding: 12px;
        border-radius: 6px;
        margin: 8px 0;
    }

    /* 徽章 */
    .platform-badge {
        display: inline-block;
        background: #e0e7ff;
        color: #3730a3;
        padding: 2px 10px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 500;
    }

    /* 页脚 */
    .footer {
        text-align: center;
        padding: 20px;
        color: #9ca3af;
        font-size: 12px;
        border-top: 1px solid #e5e7eb;
        margin-top: 40px;
    }

    /* 侧边栏样式 */
    .sidebar-nav {
        padding: 8px 0;
    }
    .nav-item {
        display: block;
        padding: 12px 16px;
        border-radius: 8px;
        color: #374151;
        text-decoration: none;
        font-size: 15px;
        margin-bottom: 4px;
        transition: background 0.2s;
    }
    .nav-item:hover {
        background: #f3f4f6;
    }
    .nav-item.active {
        background: #eff6ff;
        color: var(--primary);
        font-weight: 600;
    }

    /* 隐藏 Streamlit 默认元素 */
    #MainMenu {visibility: hidden;}
    footer {visibility: hidden;}
    .stDeployButton {display: none;}
</style>
""", unsafe_allow_html=True)


# ============================================================
# 共享头部
# ============================================================
def render_header():
    """渲染共享头部"""
    st.markdown('<div class="main-header">电商工具包</div>', unsafe_allow_html=True)
    st.markdown('<div class="sub-header">跨境电商一站式解决方案</div>', unsafe_allow_html=True)


# ============================================================
# 共享页脚
# ============================================================
def render_footer():
    """渲染共享页脚"""
    st.markdown("---")
    st.markdown(
        '<div class="footer">电商工具包 v1.0 · 默认费率仅供参考，以平台实际扣费为准</div>',
        unsafe_allow_html=True
    )


# ============================================================
# 侧边栏导航
# ============================================================
def render_sidebar():
    """渲染侧边栏导航"""
    with st.sidebar:
        st.markdown("### 工具导航")

        # 工具列表
        tools = [
            {"icon": "💰", "name": "利润计算器", "path": "/profit_calculator", "desc": "快速计算真实利润率"},
            {"icon": "📊", "name": "批量测算", "path": "/batch_profit", "desc": "批量 SKU 利润计算"},
            {"icon": "📊", "name": "库存看板", "path": "/inventory_dashboard", "desc": "监控库存状态"},
            {"icon": "✍️", "name": "文案生成", "path": "/copywriting", "desc": "AI 生成产品文案"},
        ]

        # 检查当前页面
        current_page = st.query_params.get("page", "")

        for tool in tools:
            # 为每个工具生成导航链接
            page_key = tool["path"].lstrip("/")
            is_active = current_page == page_key
            active_class = " active" if is_active else ""
            st.markdown(
                f'<a href="?page={page_key}" class="nav-item{active_class}">'
                f'{tool["icon"]} {tool["name"]}</a>',
                unsafe_allow_html=True
            )

        st.markdown("---")
        st.caption("跨境电商工具包 v1.0")


# ============================================================
# 首页工具卡片
# ============================================================
def render_home():
    """渲染首页"""
    render_header()

    st.markdown("### 选择工具开始")

    # 工具卡片网格
    col1, col2, col3 = st.columns(3)

    tool_cards = [
        {
            "icon": "💰",
            "title": "利润计算器",
            "desc": "快速计算真实利润率，支持多平台费率模板，选品阶段必备工具",
            "path": "profit_calculator",
            "color": "#dbeafe",
        },
        {
            "icon": "📊",
            "title": "批量测算",
            "desc": "上传 Excel 批量计算多 SKU 利润，高效选品对比",
            "path": "batch_profit",
            "color": "#e0e7ff",
        },
        {
            "icon": "📊",
            "title": "库存看板",
            "desc": "实时监控库存状态，预防断货或积压，支持多仓库数据聚合",
            "path": "inventory_dashboard",
            "color": "#dcfce7",
        },
        {
            "icon": "✍️",
            "title": "文案生成",
            "desc": "AI 驱动的产品文案生成，支持多平台风格定制",
            "path": "copywriting",
            "color": "#fef3c7",
        },
    ]

    for idx, card in enumerate(tool_cards):
        with [col1, col2, col3][idx]:
            st.markdown(
                f'''
                <div class="tool-card" style="background: {card['color']};">
                    <div class="tool-icon">{card['icon']}</div>
                    <div class="tool-title">{card['title']}</div>
                    <div class="tool-desc">{card['desc']}</div>
                </div>
                ''',
                unsafe_allow_html=True
            )
            if st.button(f"打开 {card['title']}", key=f"btn_{card['path']}"):
                st.switch_page(f"pages/{card['path']}.py")

    st.markdown("---")

    # 快速开始
    st.markdown("### 快速开始")

    st.info("💡 **提示**: 选择上方工具卡片或使用侧边栏导航开始")

    render_footer()


# ============================================================
# 主程序入口
# ============================================================
def main():
    """主程序入口"""
    # 渲染侧边栏
    render_sidebar()

    # 获取目标页面
    target_page = st.query_params.get("page", "")

    # 根据页面导航
    if target_page == "profit_calculator":
        st.switch_page("pages/profit_calculator.py")
    elif target_page == "batch_profit":
        st.switch_page("pages/batch_profit.py")
    elif target_page == "inventory_dashboard":
        st.switch_page("pages/inventory_dashboard.py")
    elif target_page == "copywriting":
        st.switch_page("pages/copywriting.py")
    else:
        # 默认首页
        render_home()


if __name__ == "__main__":
    main()