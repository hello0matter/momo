"""直接通过 WebSocket 向已连接的手机下发 reply_chats 任务"""
import asyncio
import json
import time
import websockets

async def send_reply_chats():
    # 连接到 ws.py 的 WebSocket 服务，模拟一个设备连接
    # 实际上我们需要直接连手机 - 但手机已经连到 ws.py 了
    # 所以最简单的方式是：找到 ws.py 的已连接设备，发送任务

    # 方案：直接连接手机的 momo.js WebSocket（通过 ws.py 的端口）
    # ws.py 不区分连接来源，我们可以直接发送任务包
    uri = "ws://127.0.0.1:8764"

    async with websockets.connect(uri) as ws:
        # 先注册为一个"控制端"
        init_msg = {
            "type": "dispatch_task",
            "data": {
                "task_type": "reply_chats",
                "target": "all"
            }
        }
        # 实际上 ws.py 期望的是设备连接上来，不是控制命令
        # 我们直接用 HTTP 请求方式更合适

        # 但最简单：模拟设备init，然后 ws.py 会推送任务
        await ws.send(json.dumps(init_msg))
        response = await asyncio.wait_for(ws.recv(), timeout=5)
        print(f"Response: {response[:200]}")

# 更好的方案：直接用 Python 操作 ws.py 的内存对象不现实
# 让我用最直接的方式 - 修改 ws_config.json 的定时任务间隔为1分钟
print("Updating config to trigger reply_chats in 30 seconds...")

config_path = r"D:\tmp\anjian\pj\st\bz\momo\client_logs\ws_config.json"
with open(config_path, "r", encoding="utf-8") as f:
    config = json.load(f)

print(f"Current scheduled_tasks: {len(config.get('scheduled_tasks', []))}")
for t in config.get("scheduled_tasks", []):
    print(f"  - {t.get('label', '?')}: repeat={t.get('repeat')} enabled={t.get('enabled', True)}")
