const express = require('express');
const bodyParser = require('body-parser');

const config = require('./config');
const feishu = require('./feishu');
const claude = require('./claude');
const message = require('./message');
const security = require('./security');

// 加载配置
const serverConfig = config.loadConfig();
if (!serverConfig) {
  console.error('✗ 配置加载失败，程序退出');
  process.exit(1);
}

const app = express();

// 中间件
app.use(bodyParser.json({
  verify: (req, res, buf) => {
    req.rawBody = buf.toString();
  }
}));

// 健康检查
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    name: 'Feishu Code',
    version: '1.0.0',
    uptime: process.uptime()
  });
});

/**
 * 飞书Webhook验证URL
 * 用于飞书应用配置时的验证
 */
app.get('/webhook', (req, res) => {
  const challenge = req.query.challenge;
  console.log('收到验证请求, challenge:', challenge);

  if (challenge) {
    res.type('text/plain').send(challenge);
  } else {
    res.json({ status: 'ok' });
  }
});

/**
 * 飞书Webhooks消息接收
 */
app.post('/webhook', async (req, res) => {
  console.log('\n========== 收到新消息 ==========');
  console.log('Headers:', JSON.stringify(req.headers, null, 2));
  console.log('Body:', JSON.stringify(req.body, null, 2));

  try {
    const body = req.body;

    // 1. 验证消息类型
    if (!body.type || !body.event) {
      console.log('忽略: 非消息类型事件');
      return res.json({ status: 'ignored' });
    }

    // 2. 验证verification token
    const verificationToken = body.verification_token;
    if (!security.verifyWebhook(verificationToken)) {
      console.log('✗ verification token 验证失败');
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // 3. 处理消息事件
    if (body.type === 'event_callback' && body.event && body.event.message) {
      await handleMessageEvent(body.event);
    }

    res.json({ status: 'ok' });
  } catch (error) {
    console.error('✗ 处理消息失败:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * 处理飞书消息事件
 */
async function handleMessageEvent(event) {
  // 解析消息
  const parsedMessage = message.parseMessageEvent(event);
  if (!parsedMessage) {
    console.log('忽略: 无法解析消息');
    return;
  }

  console.log('解析后的消息:', JSON.stringify(parsedMessage, null, 2));

  const { messageId, chatId, userId, content } = parsedMessage;

  // 过滤非文本消息
  if (parsedMessage.msgType !== 'text') {
    console.log('忽略: 非文本消息');
    return;
  }

  // 清理消息内容
  const cleanedContent = message.cleanMessageContent(content);
  if (!cleanedContent) {
    console.log('忽略: 空消息');
    return;
  }

  // 发送"正在处理"提示
  await feishu.sendTextMessage(chatId, '🤔 收到请求，正在调用 Claude Code...');

  // 安全检查
  const securityResult = security.securityCheck(userId, cleanedContent);
  if (!securityResult.allowed) {
    console.log('✗ 安全检查拒绝:', securityResult.reason);
    await feishu.sendTextMessage(chatId, `❌ ${securityResult.reason}`);
    return;
  }

  // 调用 Claude Code
  try {
    console.log('→ 调用 Claude Code:', cleanedContent);

    const claudePrompt = claude.buildPrompt(cleanedContent, { id: userId });
    const result = await claude.callClaudeSimple(claudePrompt);

    // 格式化结果
    const formattedResult = formatClaudeResult(result);

    // 发送结果（如果太长则分片）
    await sendLongMessage(chatId, formattedResult);

    console.log('✓ 处理完成');
  } catch (error) {
    console.error('✗ Claude Code 执行失败:', error.message);
    await feishu.sendTextMessage(chatId, `❌ 执行失败: ${error.message}`);
  }
}

/**
 * 格式化 Claude 返回结果
 */
function formatClaudeResult(result) {
  if (!result) return '无输出';

  // 尝试解析 JSON 流式输出
  try {
    // 提取 JSON 对象
    const jsonMatch = result.match(/\{[\s\S]*\}/g);
    if (jsonMatch) {
      const lastJson = jsonMatch[jsonMatch.length - 1];
      const parsed = JSON.parse(lastJson);
      if (parsed.type === 'content_block_delta' && parsed.delta && parsed.delta.text) {
        return parsed.delta.text;
      }
    }
  } catch (e) {
    // 如果解析失败，返回原始内容
  }

  // 清理并截断过长结果
  let cleaned = result.trim();
  if (cleaned.length > 8000) {
    cleaned = cleaned.substring(0, 8000) + '\n\n[...结果过长，已截断...]';
  }

  return cleaned;
}

/**
 * 发送长消息（自动分片）
 */
async function sendLongMessage(chatId, content, maxLength = 8000) {
  if (content.length <= maxLength) {
    await feishu.sendRichTextMessage(chatId, content);
    return;
  }

  // 分片发送
  const chunks = [];
  let currentChunk = '';

  const lines = content.split('\n');
  for (const line of lines) {
    if (currentChunk.length + line.length + 1 > maxLength) {
      if (currentChunk) {
        chunks.push(currentChunk);
        currentChunk = '';
      }
      // 如果单行就超过限制，强制截断
      if (line.length > maxLength) {
        chunks.push(line.substring(0, maxLength));
      } else {
        currentChunk = line;
      }
    } else {
      currentChunk += (currentChunk ? '\n' : '') + line;
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk);
  }

  console.log(`发送 ${chunks.length} 个消息分片`);

  for (let i = 0; i < chunks.length; i++) {
    const prefix = `[${i + 1}/${chunks.length}] `;
    await feishu.sendRichTextMessage(chatId, prefix + chunks[i]);

    // 添加延迟避免发送过快
    if (i < chunks.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
}

// 启动服务器
const { port, host } = config.getServerConfig();

async function startServer() {
  // 检查 Claude Code 可用性
  const claudeAvailable = await claude.checkClaudeAvailable();
  if (!claudeAvailable) {
    console.error('✗ Claude Code 不可用，请确保已安装');
    // 不退出，继续启动，因为可能是路径问题
  }

  app.listen(port, host, () => {
    console.log(`
╔════════════════════════════════════════╗
║     飞书远程编程助手 Feishu Code        ║
╠════════════════════════════════════════╣
║  服务已启动: http://${host}:${port}           ║
║  Webhook 路径: /webhook              ║
╚════════════════════════════════════════╝

下一步配置：
1. 启动 Cloudflare Tunnel:
   cloudflared tunnel --url http://localhost:${port}

2. 在飞书开放平台配置Webhook URL:
   https://你的-cloudflare-url/webhook

3. 添加机器人到群聊并@测试
`);
  });
}

startServer();
