# 飞书远程编程助手 PRD

## 1. 项目概述

### 项目名称
**FeishuCode** - 飞书远程编程助手

### 项目类型
Node.js 后端服务 + 飞书Bot

### 核心功能
通过飞书Bot接收用户指令，将指令传递给本地运行的Claude Code（headless模式）执行，并把执行结果返回到飞书群聊中，实现远程编程控制。

### 目标用户
- 开发者需要在移动设备上远程触发本地Claude Code执行任务
- 希望在飞书群聊中协作编程的团队

---

## 2. 技术架构

### 整体架构

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────┐
│  飞书用户    │────▶│  飞书开放平台    │────▶│  本地服务    │
│  (群聊)     │◀────│  (消息推送)     │◀────│  (Webhook)   │
└─────────────┘     └──────────────────┘     └──────────────┘
                                                      │
                     ┌───────────────────────────────┘
                     │  内网穿透 (Cloudflare Tunnel)
                     ▼
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│  飞书Bot    │◀───▶│  公共互联网   │◀───▶│  Claude     │
│  (应用)     │     │              │     │  Code CLI   │
└─────────────┘     └──────────────┘     │  (-p 模式)  │
                                          └─────────────┘
```

### 组件说明

| 组件 | 技术选型 | 说明 |
|------|----------|------|
| 飞书Bot | 飞书开放平台应用 | 接收消息、发送消息 |
| 内网穿透 | Cloudflare Tunnel | 免费、稳定、HTTP服务穿透 |
| 本地服务端 | Node.js + Express | Webhook服务，处理消息转发 |
| Claude Code | claude -p headless模式 | 非交互式执行代码任务 |

### 通信流程

1. 用户在飞书群聊中@机器人并发送指令
2. 飞书服务器通过Webhook将消息推送到公网URL
3. Cloudflare Tunnel转发到本地服务
4. 本地服务解析消息，提取指令
5. 本地服务调用Claude Code CLI（-p模式）执行指令
6. 执行结果通过飞书API返回到群聊

---

## 3. 功能列表

### Phase 1: MVP（已实现）
- [x] Webhook服务器（接收飞书消息）
- [x] 消息接收与解析
- [x] Claude Code CLI 集成（-p headless模式）
- [x] 返回文本结果到飞书
- [x] 消息分片（处理长输出）

### Phase 2: 安全增强
- [ ] 用户白名单验证
- [ ] 危险命令检测（rm, git push等）
- [ ] 操作日志审计

### Phase 3: 完善功能
- [ ] 会话上下文保持
- [ ] Markdown 代码高亮优化
- [ ] 配置文件在线编辑

---

## 4. 项目结构

```
feishu-code/
├── config.json          # 配置文件
├── package.json         # 依赖配置
└── src/
    ├── index.js         # 主入口，Web服务器
    ├── config.js       # 配置加载模块
    ├── feishu.js       # 飞书API封装
    ├── claude.js       # Claude Code CLI调用
    ├── message.js      # 消息解析
    └── security.js     # 安全检查
```

---

## 5. 飞书配置

### 5.1 创建飞书应用
1. 访问 https://open.feishu.cn
2. 创建企业自建应用
3. 获取 App ID 和 App Secret

### 5.2 添加权限
- `im:message` - 发送和接收消息
- `im:chat:readonly` - 获取群聊信息

### 5.3 配置Webhook
- 创建版本并发布
- 填写事件订阅URL：`https://<cloudflare-tunnel-url>/webhook`
- 订阅事件：`im.message.message_received_v1`

---

## 6. 配置文件说明

```json
{
  "feishu": {
    "appId": "cli_xxxxxxxxxxxxx",
    "appSecret": "your-app-secret",
    "verificationToken": "your-verification-token"
  },
  "server": {
    "port": 8080,
    "host": "0.0.0.0"
  },
  "security": {
    "whitelist": ["user_id_1", "user_id_2"],
    "dangerousCommands": ["rm", "del", "rmdir", "format", "git push", "git force-push"]
  }
}
```

### 配置项说明

| 字段 | 说明 |
|------|------|
| feishu.appId | 飞书应用ID |
| feishu.appSecret | 飞书应用密钥 |
| feishu.verificationToken | 用于验证请求来源 |
| server.port | 本地服务端口 |
| security.whitelist | 用户白名单，为空表示允许所有 |
| security.dangerousCommands | 危险命令列表 |

---

## 7. Claude Code CLI 调用

### 使用 headless 模式

```bash
# 基本调用
claude -p "你的问题"

# 跳过权限确认（自动化用）
claude -p --dangerously-skip-permissions "你的问题"

# 流式输出
claude -p --output-format stream-json "你的问题"
```

### Node.js 调用

```javascript
const { spawn } = require('child_process');

async function callClaude(prompt) {
  const result = await new Promise((resolve, reject) => {
    const child = spawn('claude', [
      '-p',
      '--dangerously-skip-permissions',
      prompt
    ]);
    let output = '';
    child.stdout.on('data', (data) => output += data);
    child.on('close', (code) => resolve(output));
    child.on('error', reject);
  });
  return result;
}
```

---

## 8. 安全机制

### 8.1 Webhook验证
- 使用 verification_token 验证请求来源

### 8.2 用户白名单
- 只有白名单中的用户可以使用服务
- 白名单为空时允许所有用户

### 8.3 危险命令检测
自动检测并阻止以下命令：
- `rm`, `del`, `rmdir` - 文件删除
- `format` - 磁盘格式化
- `git push`, `git force-push` - 危险Git操作

### 8.4 操作日志
所有操作记录到控制台日志

---

## 9. 使用步骤

### Step 1: 安装依赖
```bash
cd feishu-code
npm install
```

### Step 2: 配置
编辑 `config.json`，填入飞书应用凭证

### Step 3: 启动内网穿透
```bash
# 安装 cloudflared
winget install cloudflare.cloudflared

# 启动隧道
cloudflared tunnel --url http://localhost:8080
```

### Step 4: 配置飞书Webhook
将 cloudflared 生成的URL填入飞书应用的事件订阅URL

### Step 5: 启动服务
```bash
npm start
```

### Step 6: 测试
在飞书群聊中@机器人发送消息，验证功能

---

## 10. 消息格式

### 接收消息
```json
{
  "type": "event_callback",
  "event": {
    "message": {
      "message_id": "om_xxx",
      "chat_id": "oc_xxx",
      "sender": {
        "sender_id": { "user_id": "u_xxx" }
      },
      "body": {
        "content": "{\"text\":\"@机器人 请帮我写一个排序算法\"}"
      }
    }
  }
}
```

### 发送消息
```json
{
  "receive_id": "oc_xxx",
  "msg_type": "interactive",
  "content": {
    "header": {
      "title": {"tag": "plain_text", "content": "Claude Code 执行结果"},
      "template": "blue"
    },
    "elements": [
      {"tag": "markdown", "content": "这里是执行结果..."}
    ]
  }
}
```

---

## 11. 开发计划

### 已完成
- [x] MVP核心功能
- [x] Webhook服务
- [x] 消息解析
- [x] Claude Code集成

### 待开发
- [ ] 白名单功能
- [ ] 危险命令确认
- [ ] 日志持久化
- [ ] 会话保持
