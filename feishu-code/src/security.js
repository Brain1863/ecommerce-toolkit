const { getSecurityConfig } = require('./config');

/**
 * 检查用户是否在白名单中
 * @param {string} userId - 用户ID
 * @returns {boolean}
 */
function isWhitelisted(userId) {
  const config = getSecurityConfig();
  const whitelist = config.whitelist || [];

  // 白名单为空时，允许所有用户
  if (whitelist.length === 0) {
    console.log('⚠ 白名单为空，允许所有用户');
    return true;
  }

  return whitelist.includes(userId);
}

/**
 * 检查消息是否包含危险命令
 * @param {string} message - 用户消息
 * @returns {Object} - { isDangerous: boolean, commands: string[] }
 */
function checkDangerousCommands(message) {
  const config = getSecurityConfig();
  const dangerousCommands = config.dangerousCommands || [];

  if (!message) {
    return { isDangerous: false, commands: [] };
  }

  const lowerMessage = message.toLowerCase();
  const foundCommands = [];

  for (const cmd of dangerousCommands) {
    if (lowerMessage.includes(cmd.toLowerCase())) {
      foundCommands.push(cmd);
    }
  }

  return {
    isDangerous: foundCommands.length > 0,
    commands: foundCommands
  };
}

/**
 * 记录操作日志
 * @param {string} userId - 用户ID
 * @param {string} action - 操作类型
 * @param {string} details - 详细信息
 */
function logOperation(userId, action, details) {
  const timestamp = new Date().toISOString();
  const logEntry = `[${timestamp}] [${action}] User: ${userId} - ${details}`;
  console.log(logEntry);

  // 可以扩展为写入文件
  // fs.appendFileSync('logs/operations.log', logEntry + '\n');
}

/**
 * 验证飞书Webhook请求
 * @param {string} verificationToken - 飞书传递的verification_token
 * @returns {boolean}
 */
function verifyWebhook(token) {
  const config = getSecurityConfig();
  const expectedToken = config.verificationToken;

  if (!expectedToken) {
    console.log('⚠ 未配置verificationToken，跳过验证');
    return true;
  }

  return token === expectedToken;
}

/**
 * 安全检查中间件
 * @param {string} userId - @param {string 用户ID
 *} message - 用户消息
 * @returns {Object} - { allowed: boolean, reason: string }
 */
function securityCheck(userId, message) {
  // 1. 检查白名单
  if (!isWhitelisted(userId)) {
    return {
      allowed: false,
      reason: '您不在白名单中，无权使用此服务'
    };
  }

  // 2. 检查危险命令
  const dangerCheck = checkDangerousCommands(message);
  if (dangerCheck.isDangerous) {
    return {
      allowed: false,
      reason: `检测到危险操作: ${dangerCheck.commands.join(', ')}。如需执行，请联系管理员。`,
      requiresConfirmation: true,
      dangerousCommands: dangerCheck.commands
    };
  }

  // 3. 记录操作
  logOperation(userId, 'ALLOWED', message.substring(0, 100));

  return {
    allowed: true,
    reason: ''
  };
}

module.exports = {
  isWhitelisted,
  checkDangerousCommands,
  logOperation,
  verifyWebhook,
  securityCheck
};
