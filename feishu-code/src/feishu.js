const axios = require('axios');
const { getFeishuConfig } = require('./config');

let accessToken = null;
let tokenExpireTime = 0;

/**
 * 获取飞书 access_token
 */
async function getAccessToken() {
  const now = Date.now();

  // 检查缓存的token是否有效
  if (accessToken && now < tokenExpireTime) {
    return accessToken;
  }

  const config = getFeishuConfig();
  const appId = config.appId;
  const appSecret = config.appSecret;

  if (!appId || !appSecret) {
    throw new Error('飞书应用配置不完整，请检查 config.json');
  }

  try {
    const response = await axios.post('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      app_id: appId,
      app_secret: appSecret
    });

    if (response.data.code === 0) {
      accessToken = response.data.tenant_access_token;
      // 提前5分钟过期，留出缓冲时间
      tokenExpireTime = now + (response.data.expire - 5) * 1000;
      return accessToken;
    } else {
      throw new Error(`获取token失败: ${response.data.msg}`);
    }
  } catch (error) {
    console.error('获取飞书access_token失败:', error.message);
    throw error;
  }
}

/**
 * 发送文本消息
 */
async function sendTextMessage(receiveId, text) {
  const token = await getAccessToken();

  try {
    const response = await axios.post(
      'https://open.feishu.cn/open-apis/im/v1/messages',
      {
        receive_id: receiveId,
        msg_type: 'text',
        content: JSON.stringify({ text })
      },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.data.code !== 0) {
      console.error('发送消息失败:', response.data.msg);
      return false;
    }
    return true;
  } catch (error) {
    console.error('发送消息失败:', error.message);
    return false;
  }
}

/**
 * 发送富文本消息（Markdown）
 */
async function sendRichTextMessage(receiveId, content) {
  const token = await getAccessToken();

  try {
    const response = await axios.post(
      'https://open.feishu.cn/open-apis/im/v1/messages',
      {
        receive_id: receiveId,
        msg_type: 'interactive',
        content: JSON.stringify({
          header: {
            title: {
              tag: 'plain_text',
              content: 'Claude Code 执行结果'
            },
            template: 'blue'
          },
          elements: [
            {
              tag: 'markdown',
              content: content
            }
          ]
        })
      },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.data.code !== 0) {
      console.error('发送富文本消息失败:', response.data.msg);
      return false;
    }
    return true;
  } catch (error) {
    console.error('发送富文本消息失败:', error.message);
    return false;
  }
}

/**
 * 发送卡片消息
 */
async function sendCardMessage(receiveId, cardContent) {
  const token = await getAccessToken();

  try {
    const response = await axios.post(
      'https://open.feishu.cn/open-apis/im/v1/messages',
      {
        receive_id: receiveId,
        msg_type: 'interactive',
        content: JSON.stringify(cardContent)
      },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.data.code !== 0) {
      console.error('发送卡片消息失败:', response.data.msg);
      return false;
    }
    return true;
  } catch (error) {
    console.error('发送卡片消息失败:', error.message);
    return false;
  }
}

/**
 * 回复消息（引用消息）
 */
async function replyMessage(messageId, content) {
  const token = await getAccessToken();

  try {
    const response = await axios.post(
      `https://open.feishu.cn/open-apis/im/v1/messages/${messageId}/reply`,
      {
        msg_type: 'text',
        content: JSON.stringify({ text: content })
      },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.data.code !== 0) {
      console.error('回复消息失败:', response.data.msg);
      return false;
    }
    return true;
  } catch (error) {
    console.error('回复消息失败:', error.message);
    return false;
  }
}

/**
 * 获取用户信息
 */
async function getUserInfo(userId) {
  const token = await getAccessToken();

  try {
    const response = await axios.get(
      `https://open.feishu.cn/open-apis/authen/v1/user_info`,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );

    if (response.data.code === 0) {
      return response.data.data;
    }
    return null;
  } catch (error) {
    console.error('获取用户信息失败:', error.message);
    return null;
  }
}

module.exports = {
  getAccessToken,
  sendTextMessage,
  sendRichTextMessage,
  sendCardMessage,
  replyMessage,
  getUserInfo
};
