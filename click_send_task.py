"""用 pyautogui 点击 ws.py 窗口中的 '一键下发任务' 按钮"""
import subprocess, time

# 用 PowerShell 激活窗口并获取位置
ps = r'''
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class WinAPI {
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
$proc = Get-Process -Id 26032
$hwnd = $proc.MainWindowHandle
[WinAPI]::SetForegroundWindow($hwnd)
$rect = New-Object WinAPI+RECT
[WinAPI]::GetWindowRect($hwnd, [ref]$rect)
"$($rect.Left),$($rect.Top),$($rect.Right),$($rect.Bottom)"
'''

result = subprocess.run(["powershell", "-Command", ps], capture_output=True, text=True)
coords = result.stdout.strip()
print(f"Window rect: {coords}")

if coords:
    left, top, right, bottom = map(int, coords.split(","))
    # "一键下发任务" 按钮在左侧面板, row=5
    # 左侧面板宽度大约 300px，按钮居中
    # 从上到下: 任务类型(row0), 设备选择(row1,2), 一些参数(row3,4), 按钮(row5)
    # 大致位置: 左面板中心 x, 距顶部约 320-380px
    import pyautogui

    # 左面板中心 x
    btn_x = left + 150
    # 按钮 y - 需要估算。frame_left 有若干行控件
    # row0: label+combo ~60px, row1: label ~25px, row2: combo ~35px, row3: label ~25px, row4: textbox 102px, row5: button ~35px
    # 大约: 60+25+35+25+102+padding ≈ 280-320px from top of frame
    btn_y = top + 340

    print(f"Clicking at ({btn_x}, {btn_y})")
    time.sleep(0.5)
    pyautogui.click(btn_x, btn_y)
    print("Clicked!")
else:
    print("Failed to get window rect")
    print("stderr:", result.stderr[:500] if result.stderr else "none")
