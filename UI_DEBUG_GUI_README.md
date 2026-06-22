# Auto.js UI 调试 GUI

## 启动

双击：

```bat
run_ui_debug_gui.bat
```

或命令行：

```powershell
python .\run_ui_debug_gui.py
```

## 用法

1. 手机/模拟器停在你要分析的界面。
2. 点击 `刷新设备`，选择在线 ADB 设备。
3. 点击 `抓取当前UI`。
4. 在 `过滤` 输入关键词，例如：
   - `发送|回复`
   - `收到的招呼`
   - `tv_feed_editer`
5. 点选节点，右侧会显示控件详情和 Auto.js selector。
6. 用 `复制Selector` 或 `复制结果` 发给 AI/粘到代码里。

## 说明

- GUI 只做控件查看和复制，不修改手机。
- 写 Auto.js 代码时优先使用 `resource-id`，再考虑 `text/class/bounds`。
- 如果截图看不准，优先用这个 GUI 抓 UIAutomator 控件信息。
