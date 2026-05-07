const { spawn } = require('child_process');
const { Readable } = require('stream');

/**
 * 调用 Claude Code CLI 执行任务
 * @param {string} prompt - 用户输入的提示
 * @param {Function} onChunk - 流式输出的回调函数
 * @returns {Promise<string>} - 执行结果
 */
async function callClaude(prompt, onChunk = null) {
  return new Promise((resolve, reject) => {
    const args = [
      '-p',
      '--dangerously-skip-permissions',
      '--output-format', 'stream-json',
      prompt
    ];

    console.log('调用 Claude Code，参数:', args);

    const claudeProcess = spawn('claude', args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env },
      shell: true,
      windowsHide: true
    });

    let stdout = '';
    let stderr = '';

    // 处理 stdout（流式输出）
    if (claudeProcess.stdout) {
      claudeProcess.stdout.on('data', (data) => {
        const chunk = data.toString();
        stdout += chunk;

        if (onChunk) {
          onChunk(chunk);
        }
      });
    }

    // 处理 stderr（错误输出）
    if (claudeProcess.stderr) {
      claudeProcess.stderr.on('data', (data) => {
        stderr += data.toString();
        console.error('Claude stderr:', data.toString());
      });
    }

    // 处理进程结束
    claudeProcess.on('close', (code) => {
      if (code === 0) {
        console.log('✓ Claude Code 执行完成');
        resolve(stdout);
      } else {
        console.error('✗ Claude Code 执行失败，退出码:', code);
        reject(new Error(`Claude Code 执行失败，退出码: ${code}\n${stderr}`));
      }
    });

    // 处理进程错误
    claudeProcess.on('error', (error) => {
      console.error('✗ Claude Code 进程错误:', error.message);
      reject(error);
    });
  });
}

/**
 * 调用 Claude Code CLI（简化版，无流式输出）
 * @param {string} prompt - 用户输入的提示
 * @returns {Promise<string>} - 执行结果
 */
async function callClaudeSimple(prompt) {
  return callClaude(prompt, null);
}

/**
 * 检查 Claude Code 是否可用
 * @returns {Promise<boolean>}
 */
async function checkClaudeAvailable() {
  return new Promise((resolve) => {
    const process = spawn('claude', ['--version'], {
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: true,
      windowsHide: true
    });

    let stdout = '';
    let stderr = '';

    process.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    process.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    process.on('close', (code) => {
      if (code === 0) {
        console.log('✓ Claude Code 可用:', stdout.trim());
        resolve(true);
      } else {
        console.error('✗ Claude Code 不可用:', stderr);
        resolve(false);
      }
    });

    process.on('error', (error) => {
      console.error('✗ Claude Code 检查失败:', error.message);
      resolve(false);
    });

    // 超时检查
    setTimeout(() => {
      if (!process.killed) {
        process.kill();
        resolve(false);
      }
    }, 5000);
  });
}

/**
 * 构建发送给 Claude 的提示
 * @param {string} userMessage - 用户原始消息
 * @param {Object} userInfo - 用户信息
 * @returns {string} - 格式化后的提示
 */
function buildPrompt(userMessage, userInfo = null) {
  let prompt = userMessage;

  // 如果有用户信息，添加到系统提示中
  if (userInfo) {
    prompt = `[用户信息]\n姓名: ${userInfo.name}\n\n[用户请求]\n${userMessage}`;
  }

  return prompt;
}

module.exports = {
  callClaude,
  callClaudeSimple,
  checkClaudeAvailable,
  buildPrompt
};
