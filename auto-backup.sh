#!/bin/bash
# auto-backup.sh - 自动备份脚本
# 当检测到文件变化时自动提交备份

REPO_DIR="c:\Users\卢海山 Brian\.kimi_openclaw\workspace\vibe-coding-projects"
LOG_FILE="$REPO_DIR/.backup.log"

cd "$REPO_DIR" || exit 1

# 检查是否有变更
if git diff --quiet && git diff --cached --quiet; then
    echo "[$(date)] No changes, skip" >> "$LOG_FILE"
    exit 0
fi

# 自动添加所有变更并提交
git add -A
git commit -m "Auto backup - $(date +'%Y-%m-%d %H:%M:%S')"

echo "[$(date)] Backup completed" >> "$LOG_FILE"