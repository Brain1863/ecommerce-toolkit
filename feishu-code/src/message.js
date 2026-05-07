/**
 * 解析飞书消息事件
 * @param {Object} event - 飞书消息事件
 * @returns {Object} - 解析后的消息对象
 */
function parseMessageEvent(event) {
  if (!event || !event.message) {
    return null;
  }

  const message = event.message;
  const sender = message.sender || {};
  const senderId = sender.sender_id || {};
  const body = message.body || {};

  // 解析消息内容
  let content = '';
  let msgType = message.msg_type || 'text';

  try {
    if (body.content) {
      const parsed = JSON.parse(body.content);
      if (parsed.text) {
        content = parsed.text;
      } else if (parsed.content) {
        content = parsed.content;
      }
    }
  } catch (e) {
    content = body.content || '';
  }

  // 提取用户ID
  const userId = senderId.user_id || '';
  const unionId = senderId.union_id || '';
  const openId = senderId.open_id || '';

  // 提取聊天ID
  const chatId = message.chat_id || '';

  // 消息ID（用于回复）
  const messageId = message.message_id || '';

  // 提取@提及的用户
  const mentions = extractMentions(message);

  return {
    messageId,
    chatId,
    userId,
    unionId,
    openId,
    content,
    msgType,
    mentions,
    raw: message
  };
}

/**
 * 提取消息中的@提及
 * @param {Object} message - 飞书消息对象
 * @returns {Array} - 被@的用户列表
 */
function extractMentions(message) {
  const mentions = [];

  try {
    const body = message.body || {};
    if (body.content) {
      const parsed = JSON.parse(body.content);
      if (parsed.text) {
        // 匹配 @_user_xxx 格式
        const mentionRegex = /@_user_([a-zA-Z0-9_]+)/g;
        let match;
        while ((match = mentionRegex.exec(parsed.text)) !== null) {
          mentions.push(match[1]);
        }
      }
    }
  } catch (e) {
    // 忽略解析错误
  }

  return mentions;
}

/**
 * 检查消息是否是@机器人的
 * @param {Object} parsedMessage - 解析后的消息对象
 * @param {string} botUserId - 机器人的user_id
 * @returns {boolean}
 */
function isMentionedBot(parsedMessage, botUserId) {
  const mentions = parsedMessage.mentions || [];
  return mentions.includes(botUserId);
}

/**
 * 清理用户消息（移除@和多余空格）
 * @param {string} content - 原始消息内容
 * @returns {string} - 清理后的消息
 */
function cleanMessageContent(content) {
  if (!content) return '';

  // 移除 @_user_xxx 格式的提及
  let cleaned = content.replace(/@_user_[a-zA-Z0-9_]+\s*/g, '');

  // 移除多余空格
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  return cleaned;
}

/**
 * 解析指令（如果有特殊指令格式）
 * @param {string} message - 用户消息
 * @returns {Object} - { type: 'command' | 'text', value: string }
 */
function parseInstruction(message) {
  const trimmed = message.trim();

  // 检查是否是特殊指令
  if (trimmed.startsWith('/')) {
    const spaceIndex = trimmed.indexOf(' ');
    if (spaceIndex === -1) {
      return { type: 'command', command: trimmed.slice(1), value: '' };
    } else {
      return {
        type: 'command',
        command: trimmed.slice(1, spaceIndex),
        value: trimmed.slice(spaceIndex + 1)
      };
    }
  }

  return { type: 'text', value: trimmed };
}

module.exports = {
  parseMessageEvent,
  extractMentions,
  isMentionedBot,
  cleanMessageContent,
  parseInstruction
};
