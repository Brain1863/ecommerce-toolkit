"""
平台模板管理器
支持用户自定义平台模板的增删改查和持久化
"""

import json
from pathlib import Path
from typing import Dict

from utils.constants import PLATFORM_TEMPLATES

CUSTOM_TEMPLATES_FILE = Path("data/platform_templates.json")


def _ensure_dir() -> None:
    """确保数据目录存在"""
    CUSTOM_TEMPLATES_FILE.parent.mkdir(parents=True, exist_ok=True)


def load_custom_templates() -> Dict[str, dict]:
    """加载用户自定义平台模板"""
    if not CUSTOM_TEMPLATES_FILE.exists():
        return {}
    try:
        with open(CUSTOM_TEMPLATES_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        if not isinstance(data, dict):
            return {}
        # 过滤无效模板
        valid = {}
        for name, tmpl in data.items():
            if isinstance(tmpl, dict):
                valid[name] = tmpl
        return valid
    except (json.JSONDecodeError, IOError, OSError):
        return {}


def save_custom_templates(templates: Dict[str, dict]) -> None:
    """保存用户自定义平台模板"""
    _ensure_dir()
    with open(CUSTOM_TEMPLATES_FILE, "w", encoding="utf-8") as f:
        json.dump(templates, f, ensure_ascii=False, indent=2)


def get_all_templates() -> Dict[str, dict]:
    """
    获取所有模板（默认 + 自定义）

    返回:
        {模板名称: 模板数据字典}
    """
    all_templates = dict(PLATFORM_TEMPLATES)
    all_templates.update(load_custom_templates())
    return all_templates


def is_default_template(name: str) -> bool:
    """判断是否为系统默认模板"""
    return name in PLATFORM_TEMPLATES


def save_custom_template(name: str, template: dict) -> None:
    """
    保存单个自定义模板

    参数:
        name: 模板名称
        template: 模板数据字典

    异常:
        ValueError: 名称无效或与默认模板重名
    """
    if not name or not name.strip():
        raise ValueError("模板名称不能为空")
    name = name.strip()
    if name in PLATFORM_TEMPLATES:
        raise ValueError(f"「{name}」是系统默认模板，不能覆盖。请使用其他名称。")
    custom = load_custom_templates()
    custom[name] = template
    save_custom_templates(custom)


def delete_custom_template(name: str) -> None:
    """
    删除自定义模板

    参数:
        name: 模板名称

    异常:
        ValueError: 默认模板或不存在
    """
    if name in PLATFORM_TEMPLATES:
        raise ValueError("不能删除系统默认模板")
    custom = load_custom_templates()
    if name in custom:
        del custom[name]
        save_custom_templates(custom)
    else:
        raise ValueError(f"模板「{name}」不存在")
