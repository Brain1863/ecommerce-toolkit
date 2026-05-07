const fs = require('fs');
const path = require('path');

// 配置文件路径
const configPath = path.join(__dirname, '..', 'config.json');

let config = {};

/**
 * 加载配置文件
 */
function loadConfig() {
  try {
    const data = fs.readFileSync(configPath, 'utf8');
    config = JSON.parse(data);
    console.log('✓ 配置文件加载成功');
    return config;
  } catch (error) {
    console.error('✗ 配置文件加载失败:', error.message);
    return null;
  }
}

/**
 * 获取配置
 */
function getConfig() {
  if (!config.feishu) {
    loadConfig();
  }
  return config;
}

/**
 * 获取飞书配置
 */
function getFeishuConfig() {
  return getConfig().feishu || {};
}

/**
 * 获取服务器配置
 */
function getServerConfig() {
  return getConfig().server || { port: 8080, host: '0.0.0.0' };
}

/**
 * 获取安全配置
 */
function getSecurityConfig() {
  return getConfig().security || { whitelist: [], dangerousCommands: [] };
}

/**
 * 更新配置
 */
function updateConfig(newConfig) {
  config = { ...config, ...newConfig };
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  console.log('✓ 配置已更新');
}

module.exports = {
  loadConfig,
  getConfig,
  getFeishuConfig,
  getServerConfig,
  getSecurityConfig,
  updateConfig
};
