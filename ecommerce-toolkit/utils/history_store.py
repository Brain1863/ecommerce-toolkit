"""
历史记录持久化存储
利润计算器测算记录本地 JSON 保存
"""

import json
from pathlib import Path
from typing import Any, Dict, List

HISTORY_FILE = Path("data/profit_history.json")
MAX_RECORDS = 50


def _ensure_dir() -> None:
    """确保数据目录存在"""
    HISTORY_FILE.parent.mkdir(parents=True, exist_ok=True)


def load_history() -> List[Dict[str, Any]]:
    """
    从本地 JSON 加载历史记录

    返回:
        历史记录列表（按时间倒序，最多 50 条）
    """
    if not HISTORY_FILE.exists():
        return []

    try:
        with open(HISTORY_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)

        if not isinstance(data, list):
            return []

        # 过滤无效记录
        valid = []
        for rec in data:
            if isinstance(rec, dict) and "name" in rec and "params" in rec:
                valid.append(rec)

        return valid[:MAX_RECORDS]

    except (json.JSONDecodeError, IOError, OSError):
        return []


def save_history(records: List[Dict[str, Any]]) -> None:
    """
    将完整记录列表写入本地 JSON

    参数:
        records: 历史记录列表
    """
    _ensure_dir()
    trimmed = records[:MAX_RECORDS]
    with open(HISTORY_FILE, "w", encoding="utf-8") as f:
        json.dump(trimmed, f, ensure_ascii=False, indent=2)


def append_history(record: Dict[str, Any]) -> None:
    """
    追加单条记录到本地 JSON

    参数:
        record: 单条历史记录
    """
    records = load_history()
    records.insert(0, record)
    save_history(records)


def clear_history() -> None:
    """清空历史记录（删除本地 JSON 文件）"""
    if HISTORY_FILE.exists():
        HISTORY_FILE.unlink()
