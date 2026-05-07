"""
动态利润计算器 - Streamlit 页面
技术栈: Streamlit + Plotly
布局: 三栏式（左输入 → 中可视化 → 右结果）
"""

import base64
from datetime import datetime

import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

from utils.constants import PLATFORM_TEMPLATES, DEFAULT_EXCHANGE_RATE
from utils.template_manager import delete_custom_template, get_all_templates, save_custom_template
from utils.calculations import (
    calculate_profit,
    calculate_suggested_prices,
    get_cost_breakdown,
    calculate_break_even,
    format_profit_text,
    calculate_sensitivity,
)

# ============================================================
# 页面配置
# ============================================================
st.set_page_config(
    page_title="动态利润计算器",
    page_icon="💰",
    layout="wide",
    initial_sidebar_state="collapsed"
)

# ============================================================
# 样式（从 app.py 继承）
# ============================================================
st.markdown("""
<style>
    .main-header { font-size: 28px; font-weight: 700; color: #1f2937; margin-bottom: 4px; }
    .sub-header { font-size: 14px; color: #6b7280; margin-bottom: 20px; }
    .metric-card { background: #f9fafb; border-radius: 12px; padding: 16px; border: 1px solid #e5e7eb; }
    .metric-positive { color: #059669; font-weight: 700; font-size: 24px; }
    .metric-negative { color: #dc2626; font-weight: 700; font-size: 24px; }
    .metric-label { color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    .warning-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; border-radius: 6px; margin: 8px 0; }
    .danger-box { background: #fee2e2; border-left: 4px solid #ef4444; padding: 12px; border-radius: 6px; margin: 8px 0; }
    .info-box { background: #eff6ff; border-left: 4px solid #3b82f6; padding: 12px; border-radius: 6px; margin: 8px 0; }
    .section-title { font-size: 16px; font-weight: 600; color: #374151; margin-top: 16px; margin-bottom: 8px; border-bottom: 2px solid #e5e7eb; padding-bottom: 4px; }
    .platform-badge { display: inline-block; background: #e0e7ff; color: #3730a3; padding: 2px 10px; border-radius: 12px; font-size: 12px; font-weight: 500; }
    div[data-testid="stSlider"] { padding-top: 4px; padding-bottom: 4px; }
</style>
""", unsafe_allow_html=True)


# ============================================================
# Session State 初始化（使用前缀避免冲突）
# ============================================================
from utils.history_store import append_history, clear_history, load_history

if "profit_history" not in st.session_state:
    st.session_state.profit_history = load_history()

if "profit_params" not in st.session_state:
    st.session_state.profit_params = {}

# 显示汇率获取消息
if "rate_fetch_msg" in st.session_state:
    msg = st.session_state.pop("rate_fetch_msg")
    if msg.startswith("✅"):
        st.success(msg)
    else:
        st.error(msg)


# ============================================================
# 页面标题
# ============================================================
st.markdown('<div class="main-header">💰 动态利润计算器</div>', unsafe_allow_html=True)
st.markdown('<div class="sub-header">选品阶段快速计算真实利润率 · 支持多平台费率模板</div>', unsafe_allow_html=True)

# 返回首页按钮
if st.button("← 返回首页"):
    st.switch_page("app.py")

# ============================================================
# 三栏布局
# ============================================================
left_col, mid_col, right_col = st.columns([1.1, 1.7, 1.2])

# ===================== 左栏：输入面板 =====================
with left_col:
    st.markdown('<div class="section-title">📝 成本项录入</div>', unsafe_allow_html=True)

    # 平台模板选择
    all_templates = get_all_templates()
    platform = st.selectbox(
        "选择平台模板",
        list(all_templates.keys()),
        index=0,
        help="选择平台后自动填充默认费率，可手动覆盖"
    )
    template = all_templates[platform]

    st.markdown(f'<span class="platform-badge">{platform}</span>', unsafe_allow_html=True)
    st.caption("默认费率仅供参考，请按实际合同费率覆盖")

    # 必填项
    st.markdown("**必填项**")
    product_name = st.text_input("产品名称", value="新产品", help="用于保存历史记录")
    purchase_cny = st.number_input("采购价 (CNY/件)", min_value=0.0, value=35.0, step=1.0,
                                    help="供应商报价，人民币")
    col_rate, col_refresh = st.columns([3, 1])
    with col_rate:
        exchange_rate = st.number_input("汇率 (USD→CNY)", min_value=0.1, value=DEFAULT_EXCHANGE_RATE,
                                        step=0.1, format="%.2f",
                                        help=f"默认 {DEFAULT_EXCHANGE_RATE}，请确认实际汇率",
                                        key="exchange_rate_widget")
    with col_refresh:
        st.markdown("<br>", unsafe_allow_html=True)
        if st.button("🔄 自动获取", key="btn_fetch_rate", use_container_width=True):
            try:
                import requests
                resp = requests.get("https://api.frankfurter.app/latest?from=USD&to=CNY", timeout=10)
                resp.raise_for_status()
                data = resp.json()
                new_rate = data["rates"]["CNY"]
                st.session_state.exchange_rate_widget = new_rate
                st.session_state.rate_fetch_msg = f"✅ 汇率已更新: {new_rate:.4f} (数据日期: {data['date']})"
                st.rerun()
            except Exception as e:
                st.session_state.rate_fetch_msg = f"❌ 获取失败: {str(e)[:50]}"
                st.rerun()
    selling_price = st.number_input("目标售价 (USD)", min_value=0.01, value=19.99, step=1.0,
                                    format="%.2f")

    # 选填项
    st.markdown("**选填项（可手动覆盖模板默认值）**")

    col1, col2 = st.columns(2)
    with col1:
        shipping = st.number_input("头程运费 ($/件)", min_value=0.0, value=1.5, step=0.5)
        duty_rate = st.number_input("关税/VAT (%)", min_value=0.0, max_value=100.0, value=0.0, step=1.0)
        commission_rate = st.number_input("平台佣金 (%)", min_value=0.0, max_value=100.0,
                                          value=template["commission_rate"], step=0.5)
        fba_fee = st.number_input("FBA/履约费 ($/件)", min_value=0.0, value=template["fba_fee"], step=0.5)
    with col2:
        storage_fee = st.number_input("仓储费 ($/件)", min_value=0.0, value=template["storage_fee"], step=0.1)
        ad_rate = st.number_input("广告占比 (%)", min_value=0.0, max_value=100.0,
                                  value=template["ad_rate"], step=1.0)
        return_rate = st.number_input("退货率 (%)", min_value=0.0, max_value=100.0,
                                      value=template["return_rate"], step=0.5)
        return_cost = st.number_input("退货处理成本 ($/件)", min_value=0.0,
                                      value=template["return_cost"], step=0.5)
    other_fee = st.number_input("其他杂费 ($/件)", min_value=0.0, value=template["other_fee"], step=0.5)

    # 销量预估（用于月总利润）
    st.markdown("---")
    monthly_volume = st.number_input("预估月销量", min_value=0, value=500, step=100)

    # 敏感性分析变量选择
    st.markdown('<div class="section-title">🔬 敏感性分析</div>', unsafe_allow_html=True)
    sens_var = st.selectbox(
        "选择分析变量",
        ["汇率", "广告占比", "退货率", "采购价"],
        index=0
    )

    # 根据变量设置范围
    if sens_var == "汇率":
        sens_min = st.number_input("范围最小值", value=6.8, step=0.1, format="%.2f")
        sens_max = st.number_input("范围最大值", value=7.5, step=0.1, format="%.2f")
        sens_step = 0.1
    elif sens_var == "广告占比":
        sens_min = st.number_input("范围最小值 (%)", value=0.0, step=1.0)
        sens_max = st.number_input("范围最大值 (%)", value=40.0, step=1.0)
        sens_step = 1.0
    elif sens_var == "退货率":
        sens_min = st.number_input("范围最小值 (%)", value=0.0, step=0.5)
        sens_max = st.number_input("范围最大值 (%)", value=30.0, step=0.5)
        sens_step = 0.5
    else:  # 采购价
        sens_min = st.number_input("范围最小值 (CNY)", value=20.0, step=1.0)
        sens_max = st.number_input("范围最大值 (CNY)", value=60.0, step=1.0)
        sens_step = 1.0

    # 操作按钮
    st.markdown("---")
    btn_save = st.button("💾 保存当前测算", use_container_width=True)

    st.markdown("---")
    if st.button("📊 批量 SKU 测算", use_container_width=True):
        st.switch_page("pages/batch_profit.py")

    # ---------- 模板管理 ----------
    st.markdown("---")
    with st.expander("⚙️ 模板管理", expanded=False):
        st.markdown("**现有模板**")
        for name in all_templates.keys():
            badge = "🔒 系统" if name in PLATFORM_TEMPLATES else "📝 自定义"
            st.markdown(f"- {name} `{badge}`")

        st.markdown("---")
        st.markdown("**基于当前模板创建新模板**")
        with st.form("create_template_form"):
            new_name = st.text_input("新模板名称", placeholder="例如：Amazon UK")
            st.caption("费率默认复制当前模板，可修改后保存")
            col_t1, col_t2 = st.columns(2)
            with col_t1:
                new_commission = st.number_input("佣金 (%)", min_value=0.0, max_value=100.0, value=template["commission_rate"], step=0.5)
                new_fba = st.number_input("FBA/履约费 ($)", min_value=0.0, value=template["fba_fee"], step=0.5)
                new_storage = st.number_input("仓储费 ($)", min_value=0.0, value=template["storage_fee"], step=0.1)
                new_ad = st.number_input("广告占比 (%)", min_value=0.0, max_value=100.0, value=template["ad_rate"], step=1.0)
            with col_t2:
                new_return_rate = st.number_input("退货率 (%)", min_value=0.0, max_value=100.0, value=template["return_rate"], step=0.5)
                new_return_cost = st.number_input("退货处理成本 ($)", min_value=0.0, value=template["return_cost"], step=0.5)
                new_other = st.number_input("其他杂费 ($)", min_value=0.0, value=template["other_fee"], step=0.5)

            submitted = st.form_submit_button("💾 保存模板", use_container_width=True)
            if submitted:
                try:
                    new_template = {
                        "commission_rate": new_commission,
                        "fba_fee": new_fba,
                        "storage_fee": new_storage,
                        "ad_rate": new_ad,
                        "return_rate": new_return_rate,
                        "return_cost": new_return_cost,
                        "other_fee": new_other,
                    }
                    save_custom_template(new_name, new_template)
                    st.success(f"模板「{new_name}」已保存")
                    st.rerun()
                except Exception as e:
                    st.error(str(e))

        custom_names = [n for n in all_templates.keys() if n not in PLATFORM_TEMPLATES]
        if custom_names:
            st.markdown("---")
            st.markdown("**删除自定义模板**")
            del_name = st.selectbox("选择要删除的模板", custom_names, key="del_template_select")
            if st.button("🗑️ 删除", use_container_width=True):
                try:
                    delete_custom_template(del_name)
                    st.success(f"模板「{del_name}」已删除")
                    st.rerun()
                except Exception as e:
                    st.error(str(e))

# ===================== 中栏：可视化区 =====================
with mid_col:
    st.markdown('<div class="section-title">📊 实时利润模拟</div>', unsafe_allow_html=True)

    # 核心计算
    base_params = {
        "selling_price": selling_price,
        "purchase_cny": purchase_cny,
        "exchange_rate": exchange_rate,
        "shipping": shipping,
        "duty_rate": duty_rate,
        "fba_fee": fba_fee,
        "storage_fee": storage_fee,
        "return_rate": return_rate,
        "return_cost": return_cost,
        "other_fee": other_fee,
        "commission_rate": commission_rate,
        "ad_rate": ad_rate,
    }
    result = calculate_profit(**base_params)

    # 计算成本价（用于滑块范围）
    cost_basis = result["fixed_costs"]
    slider_min = max(cost_basis * 1.2, 1.0)
    slider_max = cost_basis * 5.0 if cost_basis > 0 else selling_price * 2

    # 售价滑块
    simulated_price = st.slider(
        "拖动售价查看利润变化",
        min_value=float(slider_min),
        max_value=float(slider_max),
        value=float(selling_price),
        step=0.5,
        format="$%.2f"
    )

    # 用模拟售价重新计算
    sim_params = base_params.copy()
    sim_params["selling_price"] = simulated_price
    sim_result = calculate_profit(**sim_params)

    # 目标利润率建议售价
    target_prices = calculate_suggested_prices(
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
    sim_result["target_prices"] = target_prices

    # 利润曲线图（X=售价, Y=净利润）
    price_range = [slider_min + i * (slider_max - slider_min) / 100 for i in range(101)]
    profit_curve = []
    for p in price_range:
        sp = base_params.copy()
        sp["selling_price"] = p
        r = calculate_profit(**sp)
        profit_curve.append(r["net_profit"])

    fig_curve = go.Figure()
    fig_curve.add_trace(go.Scatter(
        x=price_range, y=profit_curve,
        mode='lines', name='净利润',
        line=dict(color='#3b82f6', width=2.5),
        fill='tozeroy', fillcolor='rgba(59,130,246,0.1)'
    ))

    # 盈亏平衡点红线
    if result["breakeven"] < slider_max:
        fig_curve.add_vline(x=result["breakeven"], line_dash="dash",
                            line_color="#ef4444", annotation_text="盈亏平衡",
                            annotation_position="top")

    # 当前售价标注
    fig_curve.add_vline(x=simulated_price, line_color="#10b981", line_width=2)
    fig_curve.add_annotation(
        x=simulated_price, y=sim_result["net_profit"],
        text=f"当前: ${simulated_price:.2f}",
        showarrow=True, arrowhead=2, ax=40, ay=-40,
        bgcolor="#10b981", font_color="white", borderpad=4
    )

    fig_curve.update_layout(
        title="利润曲线",
        xaxis_title="售价 (USD)",
        yaxis_title="净利润 (USD)",
        height=320,
        margin=dict(l=40, r=40, t=50, b=40),
        showlegend=False,
        hovermode='x unified'
    )
    st.plotly_chart(fig_curve, use_container_width=True, key="profit_curve")

    # 敏感性分析图
    st.markdown('<div class="section-title">🔬 敏感性分析</div>', unsafe_allow_html=True)

    # 构建变量范围
    var_values = [sens_min + i * sens_step for i in range(int((sens_max - sens_min) / sens_step) + 1)]
    if var_values[-1] > sens_max:
        var_values = var_values[:-1]

    # 映射变量名到参数名
    var_map = {
        "汇率": "exchange_rate",
        "广告占比": "ad_rate",
        "退货率": "return_rate",
        "采购价": "purchase_cny"
    }
    var_key = var_map[sens_var]

    sens_results = calculate_sensitivity(base_params, var_key, var_values)
    sens_x = [r["value"] for r in sens_results]
    sens_y = [r["net_profit"] for r in sens_results]

    # 标注当前值位置
    current_val = base_params[var_key]
    current_profit = result["net_profit"]

    fig_sens = go.Figure()
    fig_sens.add_trace(go.Scatter(
        x=sens_x, y=sens_y,
        mode='lines+markers', name='净利润',
        line=dict(color='#8b5cf6', width=2),
        marker=dict(size=5)
    ))
    fig_sens.add_vline(x=current_val, line_color="#f59e0b", line_dash="dot")
    fig_sens.add_annotation(
        x=current_val, y=current_profit,
        text="当前值", showarrow=True, arrowhead=2, ax=30, ay=-30,
        bgcolor="#f59e0b", font_color="white", borderpad=3
    )

    fig_sens.update_layout(
        title=f"{sens_var} 波动对净利润的影响",
        xaxis_title=sens_var,
        yaxis_title="净利润 (USD)",
        height=280,
        margin=dict(l=40, r=40, t=50, b=40),
        showlegend=False,
        hovermode='x unified'
    )
    st.plotly_chart(fig_sens, use_container_width=True, key="sensitivity_chart")

    # 敏感度提示
    if sens_var == "汇率" and len(sens_y) >= 2:
        # 每 0.1 变化
        idx = next((i for i, v in enumerate(sens_x) if v >= current_val), 0)
        if idx + 1 < len(sens_x) and sens_x[idx + 1] - sens_x[idx] > 0:
            delta_x = sens_x[idx + 1] - sens_x[idx]
            delta_y = abs(sens_y[idx + 1] - sens_y[idx])
            per_01 = delta_y / delta_x * 0.1
            st.info(f"💡 汇率每变动 0.1，利润变动约 ${per_01:.2f}")

# ===================== 右栏：结果看板 =====================
with right_col:
    st.markdown('<div class="section-title">📋 结果看板</div>', unsafe_allow_html=True)

    # 大数字
    net_profit = sim_result["net_profit"]
    gross_margin = sim_result["gross_margin"]
    net_margin = sim_result["net_margin"]
    breakeven = sim_result["breakeven"]
    total_cost = sim_result["total_cost"]
    monthly_profit = net_profit * monthly_volume

    # 盈亏平衡警告
    if simulated_price < breakeven:
        st.markdown(f'<div class="danger-box">⚠️ 当前定价亏损！<br>建议售价至少 ${breakeven:.2f}</div>',
                    unsafe_allow_html=True)
    elif simulated_price < breakeven * 1.1:
        st.markdown(f'<div class="warning-box">⚠️ 售价接近盈亏平衡点</div>',
                    unsafe_allow_html=True)

    # 退货率/广告占比警告
    if return_rate > 30:
        st.markdown('<div class="warning-box">退货率过高，建议重新评估产品或供应商</div>',
                    unsafe_allow_html=True)
    if ad_rate > 30:
        st.markdown('<div class="warning-box">广告占比偏高，利润受流量成本波动影响大</div>',
                    unsafe_allow_html=True)

    st.markdown("<br>", unsafe_allow_html=True)

    # 核心指标
    profit_color = "metric-positive" if net_profit >= 0 else "metric-negative"
    margin_color = "metric-positive" if gross_margin >= 0 else "metric-negative"

    st.markdown(f'''
    <div class="metric-card">
        <div class="metric-label">净利润 ($/件)</div>
        <div class="{profit_color}">${net_profit:.2f}</div>
    </div>
    ''', unsafe_allow_html=True)

    st.markdown(f'''
    <div class="metric-card">
        <div class="metric-label">毛利率</div>
        <div class="{margin_color}">{gross_margin:.1f}%</div>
    </div>
    ''', unsafe_allow_html=True)

    st.markdown(f'''
    <div class="metric-card">
        <div class="metric-label">净利率</div>
        <div class="{margin_color}">{net_margin:.1f}%</div>
    </div>
    ''', unsafe_allow_html=True)

    st.markdown(f'''
    <div class="metric-card">
        <div class="metric-label">月总利润 (×{monthly_volume}件)</div>
        <div class="{profit_color}">${monthly_profit:,.0f}</div>
    </div>
    ''', unsafe_allow_html=True)

    st.markdown("---")

    # 盈亏平衡售价
    st.markdown(f'<div class="metric-card"><div class="metric-label">盈亏平衡售价</div><div style="color:#ef4444; font-weight:700; font-size:20px;">${breakeven:.2f}</div></div>',
                unsafe_allow_html=True)

    # 目标利润率反推
    st.markdown("**建议售价区间（按目标净利率）**")
    for target, price in sim_result["target_prices"].items():
        if price:
            st.markdown(f"• {target}% 净利率 → **${price:.2f}**")
        else:
            st.markdown(f"• {target}% 净利率 → 不可行（费率过高）")

    st.markdown("---")

    # 成本构成饼图
    st.markdown('<div class="section-title">🥧 成本构成</div>', unsafe_allow_html=True)

    purchase_usd = sim_result["purchase_usd"]
    duty_amount = sim_result["duty_amount"]
    platform_fees = sim_result["platform_fees"]
    commission_amount = simulated_price * (commission_rate / 100)
    ad_amount = simulated_price * (ad_rate / 100)
    return_amount = simulated_price * (return_rate / 100)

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
    cost_items = {k: v for k, v in cost_items.items() if v > 0.01}

    if cost_items:
        fig_pie = px.pie(
            names=list(cost_items.keys()),
            values=list(cost_items.values()),
            hole=0.45,
            color_discrete_sequence=px.colors.qualitative.Set3
        )
        fig_pie.update_layout(
            height=280,
            margin=dict(l=10, r=10, t=10, b=10),
            showlegend=True,
            legend=dict(orientation="h", yanchor="top", y=-0.1, xanchor="center", x=0.5),
        )
        fig_pie.update_traces(textposition='inside', textinfo='percent+label', insidetextfont_size=11)
        st.plotly_chart(fig_pie, use_container_width=True, key="cost_pie")
    else:
        st.info("成本数据为空")

    st.markdown("---")

    # 导出功能
    st.markdown('<div class="section-title">📤 导出结果</div>', unsafe_allow_html=True)

    # 复制文本
    export_text = format_profit_text(
        product_name=product_name,
        platform=platform,
        simulated_price=simulated_price,
        exchange_rate=exchange_rate,
        purchase_cny=purchase_cny,
        shipping=shipping,
        duty_amount=duty_amount,
        commission_rate=commission_rate,
        commission_amount=commission_amount,
        ad_rate=ad_rate,
        ad_amount=ad_amount,
        return_rate=return_rate,
        return_amount=return_amount,
        return_cost=return_cost,
        fba_fee=fba_fee,
        storage_fee=storage_fee,
        other_fee=other_fee,
        total_cost=total_cost,
        net_profit=net_profit,
        gross_margin=gross_margin,
        net_margin=net_margin,
        monthly_volume=monthly_volume,
        monthly_profit=monthly_profit,
        breakeven=breakeven,
        target_prices=target_prices,
    )

    with st.expander("📋 点击展开可复制文本"):
        st.code(export_text, language="text")

    # 导出图片（Plotly 图表）
    col_exp1, col_exp2 = st.columns(2)
    with col_exp1:
        if st.button("📷 导出利润曲线图", use_container_width=True):
            try:
                fig_curve.write_image("profit_curve.png", scale=2)
                with open("profit_curve.png", "rb") as f:
                    img_bytes = f.read()
                b64 = base64.b64encode(img_bytes).decode()
                href = f'<a href="data:image/png;base64,{b64}" download="profit_curve.png">点击下载 PNG</a>'
                st.markdown(href, unsafe_allow_html=True)
            except Exception as e:
                st.error(f"导出失败: {e}")

    if cost_items:
        with col_exp2:
            if st.button("📷 导出成本饼图", use_container_width=True):
                try:
                    fig_pie.write_image("cost_pie.png", scale=2)
                    with open("cost_pie.png", "rb") as f:
                        img_bytes = f.read()
                    b64 = base64.b64encode(img_bytes).decode()
                    href = f'<a href="data:image/png;base64,{b64}" download="cost_pie.png">点击下载 PNG</a>'
                    st.markdown(href, unsafe_allow_html=True)
                except Exception as e:
                    st.error(f"导出失败: {e}")

# ============================================================
# 历史记录管理（底部全宽）
# ============================================================
st.markdown("---")
st.markdown('<div class="section-title">📚 历史测算记录</div>', unsafe_allow_html=True)

# 保存按钮逻辑
if btn_save:
    record = {
        "name": product_name,
        "platform": platform,
        "price": simulated_price,
        "net_profit": net_profit,
        "margin": gross_margin,
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "params": base_params,
    }
    st.session_state.profit_history.insert(0, record)
    append_history(record)
    st.success(f"已保存: {product_name} @ ${simulated_price:.2f}")
    st.rerun()

# 显示历史记录
if st.session_state.profit_history:
    hist_cols = st.columns(min(len(st.session_state.profit_history), 4))
    for idx, rec in enumerate(st.session_state.profit_history[:4]):
        with hist_cols[idx]:
            color = "#059669" if rec["net_profit"] >= 0 else "#dc2626"
            st.markdown(f"""
            <div style="border:1px solid #e5e7eb; border-radius:8px; padding:12px; background:#fff;">
                <div style="font-weight:600; font-size:14px;">{rec['name']}</div>
                <div style="font-size:12px; color:#6b7280;">{rec['platform']} · {rec['timestamp']}</div>
                <div style="margin-top:8px; font-size:18px; font-weight:700; color:{color};">
                    ${rec['net_profit']:.2f} <span style="font-size:12px; color:#6b7280;">({rec['margin']:.1f}%)</span>
                </div>
                <div style="font-size:12px; color:#6b7280; margin-top:4px;">售价 ${rec['price']:.2f}</div>
            </div>
            """, unsafe_allow_html=True)

            if st.button("加载", key=f"load_{idx}"):
                # 加载参数到 session state 并通过 query params 刷新
                p = rec["params"]
                st.query_params.update({
                    "p": str(p["purchase_cny"]),
                    "e": str(p["exchange_rate"]),
                    "s": str(p["selling_price"]),
                    "sh": str(p["shipping"]),
                    "d": str(p["duty_rate"]),
                    "c": str(p["commission_rate"]),
                    "f": str(p["fba_fee"]),
                    "st": str(p["storage_fee"]),
                    "a": str(p["ad_rate"]),
                    "r": str(p["return_rate"]),
                    "rc": str(p["return_cost"]),
                    "o": str(p["other_fee"]),
                })
                st.rerun()
else:
    st.info("暂无历史记录。点击左栏「保存当前测算」添加记录。")

# 清空历史
if st.session_state.profit_history:
    st.markdown("---")
    col_clear, _ = st.columns([1, 3])
    with col_clear:
        if st.button("🗑️ 清空历史", use_container_width=True):
            clear_history()
            st.session_state.profit_history = []
            st.success("历史记录已清空")
            st.rerun()

# ============================================================
# 页脚
# ============================================================
st.markdown("---")
st.caption("动态利润计算器 v1.0 · 默认费率仅供参考，以平台实际扣费为准")