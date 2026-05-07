"""
auto-backup.py - 文件变更自动备份
使用 watchdog 监控文件变化，自动提交到 git

安装依赖: pip install watchdog
运行: python auto-backup.py
"""

import subprocess
import time
import sys
from datetime import datetime
from pathlib import Path

try:
    from watchdog.observers import Observer
    from watchdog.events import FileSystemEventHandler
except ImportError:
    print("请先安装 watchdog: pip install watchdog")
    sys.exit(1)

REPO_DIR = Path(__file__).parent
LOG_FILE = REPO_DIR / ".backup.log"
IGNORE_DIRS = {'.git', 'node_modules', '__pycache__', '.claude', 'dist', 'build', 'target', '.venv', 'venv'}
IGNORE_EXTENSIONS = {'.pyc', '.pyo', '.so', '.dll', '.exe', '.log'}


def log(msg):
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{timestamp}] {msg}"
    print(line)
    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(line + "\n")


def should_ignore(path: Path) -> bool:
    for part in path.parts:
        if part in IGNORE_DIRS:
            return True
    if path.suffix in IGNORE_EXTENSIONS:
        return True
    return False


def run_git_backup():
    """执行 git 备份"""
    try:
        # 检查是否有变更
        result = subprocess.run(
            ["git", "status", "--porcelain"],
            cwd=REPO_DIR,
            capture_output=True,
            text=True,
            encoding="utf-8"
        )
        if not result.stdout.strip():
            return False

        # 添加并提交
        subprocess.run(["git", "add", "-A"], cwd=REPO_DIR, check=True)
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        subprocess.run(
            ["git", "commit", "-m", f"Auto backup - {timestamp}"],
            cwd=REPO_DIR,
            check=True
        )
        log("Backup completed")
        return True
    except subprocess.CalledProcessError as e:
        log(f"Backup failed: {e}")
        return False


class ChangeHandler(FileSystemEventHandler):
    def __init__(self):
        self.last_backup = time.time()
        self.pending = False
        self.debounce_seconds = 5  # 5秒内合并多次变更

    def on_any_event(self, event):
        if event.is_directory:
            return
        path = Path(event.src_path)
        if should_ignore(path):
            return

        log(f"Detected change: {event.event_type} - {path.name}")
        self.pending = True
        self.last_backup = time.time()

    def check_pending(self):
        """定期检查是否需要备份"""
        if self.pending and (time.time() - self.last_backup) >= self.debounce_seconds:
            self.pending = False
            run_git_backup()


def main():
    log("=" * 50)
    log("Auto backup started")

    event_handler = ChangeHandler()
    observer = Observer()
    observer.schedule(event_handler, str(REPO_DIR), recursive=True)
    observer.start()

    log(f"Watching: {REPO_DIR}")
    log("Press Ctrl+C to stop")

    try:
        while True:
            time.sleep(1)
            event_handler.check_pending()
    except KeyboardInterrupt:
        log("Stopped")
        observer.stop()
    observer.join()


if __name__ == "__main__":
    main()