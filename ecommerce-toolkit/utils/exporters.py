"""
共享导出函数
"""

import base64
import json
from typing import Dict, Any

import plotly.graph_objects as go
import streamlit as st


def copy_to_clipboard_text(export_text: str) -> str:
    """
    格式化报告文本用于复制

    参数:
        export_text: 报告文本内容

    返回:
        格式化的文本（可用于 st.code 显示）
    """
    return export_text


def export_to_json(data: Dict[str, Any], filename: str = "profit_data.json") -> bytes:
    """
    导出数据为 JSON

    参数:
        data: 要导出的数据字典
        filename: 默认文件名

    返回:
        JSON 字节数据
    """
    return json.dumps(data, ensure_ascii=False, indent=2).encode("utf-8")


def create_export_buttons(fig_curve: go.Figure, fig_pie: go.Figure) -> None:
    """
    创建导出按钮（利润曲线图和成本饼图）

    参数:
        fig_curve: 利润曲线图
        fig_pie: 成本饼图
    """
    col1, col2 = st.columns(2)

    with col1:
        if st.button("导出利润曲线图", use_container_width=True):
            try:
                fig_curve.write_image("profit_curve.png", scale=2)
                with open("profit_curve.png", "rb") as f:
                    img_bytes = f.read()
                b64 = base64.b64encode(img_bytes).decode()
                href = f'<a href="data:image/png;base64,{b64}" download="profit_curve.png">点击下载 PNG</a>'
                st.markdown(href, unsafe_allow_html=True)
            except Exception as e:
                st.error(f"导出失败: {e}")

    with col2:
        if st.button("导出成本饼图", use_container_width=True):
            try:
                fig_pie.write_image("cost_pie.png", scale=2)
                with open("cost_pie.png", "rb") as f:
                    img_bytes = f.read()
                b64 = base64.b64encode(img_bytes).decode()
                href = f'<a href="data:image/png;base64,{b64}" download="cost_pie.png">点击下载 PNG</a>'
                st.markdown(href, unsafe_allow_html=True)
            except Exception as e:
                st.error(f"导出失败: {e}")