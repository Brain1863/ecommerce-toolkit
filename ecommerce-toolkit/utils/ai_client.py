"""
AI API 调用封装
支持 OpenAI / Kimi / GLM / 自定义（OpenAI-compatible）
"""

import requests
from typing import Optional

PROVIDER_CONFIG = {
    "OpenAI": {
        "base_url": "https://api.openai.com/v1",
        "models": ["gpt-4o", "gpt-4o-mini", "gpt-3.5-turbo"],
    },
    "Kimi": {
        "base_url": "https://api.moonshot.cn/v1",
        "models": ["moonshot-v1-8k", "moonshot-v1-32k", "moonshot-v1-128k"],
    },
    "GLM": {
        "base_url": "https://open.bigmodel.cn/api/paas/v4",
        "models": ["glm-4", "glm-4-flash", "glm-4-air"],
    },
    "自定义": {
        "base_url": "",
        "models": [],
    },
}


def get_provider_models(provider: str) -> list:
    """获取指定提供商的模型列表"""
    config = PROVIDER_CONFIG.get(provider, PROVIDER_CONFIG["自定义"])
    return config.get("models", [])


def get_provider_base_url(provider: str) -> str:
    """获取指定提供商的默认 base_url"""
    config = PROVIDER_CONFIG.get(provider, PROVIDER_CONFIG["自定义"])
    return config.get("base_url", "")


def generate_copywriting(
    provider: str,
    api_key: str,
    model: str,
    prompt: str,
    base_url: Optional[str] = None,
    temperature: float = 0.7,
    timeout: int = 60,
) -> str:
    """
    调用 AI API 生成文案

    参数:
        provider: AI 提供商名称
        api_key: API Key
        model: 模型名称
        prompt: 提示词
        base_url: 自定义 API 地址（可选）
        temperature: 温度参数
        timeout: 超时时间（秒）

    返回:
        AI 生成的文案文本

    异常:
        RuntimeError: 各类 API 错误
    """
    if not api_key or not api_key.strip():
        raise RuntimeError("请先输入 API Key")

    if not model:
        raise RuntimeError("请先选择模型")

    config = PROVIDER_CONFIG.get(provider, PROVIDER_CONFIG["自定义"])
    url = (base_url or config.get("base_url", "")).strip()

    if not url:
        raise RuntimeError("请提供 API Base URL")

    api_url = f"{url.rstrip('/')}/chat/completions"

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    payload = {
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": temperature,
    }

    try:
        resp = requests.post(api_url, headers=headers, json=payload, timeout=timeout)
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"]

    except requests.exceptions.Timeout:
        raise RuntimeError("请求超时，请检查网络连接后重试")

    except requests.exceptions.ConnectionError:
        raise RuntimeError("网络连接失败，请检查 API 地址是否正确或网络是否正常")

    except requests.exceptions.HTTPError as e:
        status = e.response.status_code
        try:
            err_body = e.response.json()
            err_msg = err_body.get("error", {}).get("message", "")
        except Exception:
            err_msg = e.response.text[:200]

        if status == 401:
            raise RuntimeError(f"API Key 无效或已过期 ({err_msg})")
        elif status == 429:
            raise RuntimeError("请求过于频繁，请稍后再试")
        elif status == 402:
            raise RuntimeError("API 余额不足，请充值后重试")
        elif status >= 500:
            raise RuntimeError(f"AI 服务内部错误 ({status})，请稍后再试")
        else:
            raise RuntimeError(f"API 请求失败 [{status}]: {err_msg}")

    except (KeyError, IndexError):
        raise RuntimeError("API 返回格式异常，请联系管理员检查")

    except Exception as e:
        raise RuntimeError(f"未知错误: {str(e)}")
