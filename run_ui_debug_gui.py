#!/usr/bin/env python3
"""启动 Auto.js UIAutomator GUI 调试器。

双击 `run_ui_debug_gui.bat` 最方便；也可以执行：
    python run_ui_debug_gui.py
"""

from pathlib import Path
import runpy
import sys


SCRIPT = Path(r"C:\Users\Administrator\.codex\skills\autojs-script-writer\scripts\autojs_ui_debug.py")


def main() -> int:
    if not SCRIPT.exists():
        print(f"找不到调试器脚本: {SCRIPT}")
        return 1
    sys.argv = [str(SCRIPT), "gui"]
    runpy.run_path(str(SCRIPT), run_name="__main__")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
