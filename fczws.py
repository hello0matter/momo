# -*- coding: utf-8 -*-
import asyncio
import json
import time
import pandas as pd # For Excel export
import websockets
import os
from datetime import datetime
import threading
import tkinter as tk
from tkinter import filedialog, messagebox, ttk
import customtkinter as ctk
import uuid
import traceback
import subprocess
# Add openpyxl if you haven't explicitly imported it, although pandas uses it
try:
    import openpyxl # Good practice to ensure it's checked, needed by pandas for .xlsx
except ImportError:
    print("警告：未找到 'openpyxl' 库。Excel 导出功能需要它。请运行: pip install openpyxl")
    # Optionally prevent app start or disable export button later if needed
# --- 配置项 ---
HOST = "0.0.0.0"
PORT = 8764
STATE_FILE = "multi_task_state.json"
EXCEL_FLIGHT_COL = "航班号"
EXCEL_DATETIME_COL = "起飞时间"
CONFIRMATION_MSG_FINAL = "航班添加监控任务结束"
CLIENT_LOG_PATH = "client_logs/"
ADB_REVERSE_PORT = 8764

# --- 消息类型 ---
MSG_TYPE_FDJ = "fdj"                     # Server -> Client: Send FDJ task list
MSG_TYPE_FDJ_UPDATE = "fdj"              # Client -> Server: FDJ task progress/completion
MSG_TYPE_START_COLLECT = "start_collect_msg" # Server -> Client: Command to start msg collection << RENAMED FOR CLARITY
# !! Important: Type client SENDS back with msglist data. Based on user script, it's 'search'.
INCOMING_MSG_COLLECTION_TYPE = "msg"
MSG_TYPE_HEARTBEAT = "heartbeat"
MSG_TYPE_INIT = "init" # Client -> Server: Initial connection info

# --- 全局状态变量 ---
task_lists = [] # FDJ Task Lists
global_taskid_counter = 1
active_list_assignments = {} # Running FDJ TaskID -> list_id
collected_messages = [] # Store structured collected message data [{ "title": "...", "content": "...", "device": "...", "time": "..."}, ...]
asyncio_loop = None
server_instance = None
server_running = False
connected_clients = set()
app = None

# --- 状态管理 (Only saves FDJ lists) ---
def load_state_sync():
    # ... (remains the same, clears collected_messages on load)
    global task_lists, global_taskid_counter, active_list_assignments, collected_messages
    if os.path.exists(STATE_FILE):
        try:
            with open(STATE_FILE, 'r', encoding='utf-8') as f:
                state = json.load(f)
                task_lists = state.get('task_lists', [])
                global_taskid_counter = state.get('global_taskid_counter', 1)
                active_list_assignments.clear()
                for lst in task_lists:
                    if lst.get("status") == "Running": lst["status"] = "Pending"; lst["assigned_taskid"] = None; lst["current_task_index"] = -1
                print(f"FDJ状态已加载: {len(task_lists)} 个列表, 下一全局 taskid {global_taskid_counter}")
        except Exception as e: print(f"加载状态文件 '{STATE_FILE}' 出错: {e}. 从头开始."); task_lists, global_taskid_counter = [], 1
    else: print("未找到状态文件。从头开始."); task_lists, global_taskid_counter = [], 1
    collected_messages = [] # Clear runtime messages

def save_state_sync():
    # ... (remains the same, only saves FDJ state)
    global task_lists, global_taskid_counter
    try:
        state = { 'task_lists': task_lists, 'global_taskid_counter': global_taskid_counter }
        with open(STATE_FILE, 'w', encoding='utf-8') as f:
            json.dump(state, f, indent=4, ensure_ascii=False)
    except Exception as e: print(f"保存状态文件 '{STATE_FILE}' 出错: {e}")

# --- 辅助函数 ---
def save_received_log_sync(list_taskid, log_content):
    # ... (remains the same, logs FDJ task logs)
    if not log_content: return
    try:
        today_str = datetime.now().strftime("%Y-%m-%d"); log_dir = os.path.join(CLIENT_LOG_PATH, today_str)
        os.makedirs(log_dir, exist_ok=True); log_filename = os.path.join(log_dir, f"fdj_list_taskid_{list_taskid}.log")
        with open(log_filename, 'w', encoding='utf-8') as f: f.write(log_content)
    except Exception as e: print(f"保存 FDJ 任务列表 {list_taskid} 日志时出错: {e}")

# --- Excel 读取 (No changes needed) ---
def read_excel_data_sync(file_path, log_func):
    # ... (remains the same)
    new_tasks = []
    try:
        df = pd.read_excel(file_path, engine='openpyxl')
        if EXCEL_FLIGHT_COL not in df.columns or EXCEL_DATETIME_COL not in df.columns: log_func(f"错误: Excel 需含 '{EXCEL_FLIGHT_COL}', '{EXCEL_DATETIME_COL}'"); return []
        for index, row in df.iterrows():
            flight_no = row[EXCEL_FLIGHT_COL]; datetime_val = row[EXCEL_DATETIME_COL]
            if pd.isna(flight_no) or pd.isna(datetime_val): log_func(f"警告: 跳过行 {index + 2}, 数据缺失."); continue
            try:
                dt_obj = pd.to_datetime(str(datetime_val)) if not isinstance(datetime_val, (datetime, pd.Timestamp)) else pd.to_datetime(datetime_val)
                if pd.notna(dt_obj) and isinstance(dt_obj, datetime):
                    task_data = { "hb": str(flight_no).strip().upper(), "year": str(dt_obj.year), "month": str(dt_obj.month), "day": str(dt_obj.day), "starttime": dt_obj.strftime("%H:%M"), "endtime": "00:00" }
                    new_tasks.append(task_data)
                else: log_func(f"警告: 无法解析行 {index + 2} 日期: '{datetime_val}'.")
            except Exception as e: log_func(f"警告: 解析行 {index + 2} ('{datetime_val}') 时出错: {e}")
        log_func(f"成功从 '{os.path.basename(file_path)}' 读取 {len(new_tasks)} 个 FDJ 任务")
        return new_tasks
    except FileNotFoundError: log_func(f"错误: 文件未找到 '{file_path}'"); return []
    except ImportError: log_func("错误: 需要 'openpyxl' 和 'pandas' 库。运行: pip install openpyxl pandas"); return []
    except Exception as e: log_func(f"读取 Excel '{file_path}' 出错: {e}\n{traceback.format_exc()}"); return []

# --- WebSocket 逻辑 ---
async def send_task_list_async(list_id, task_list_data, task_id_to_assign):
    # ... (remains the same for sending FDJ lists)
    log_func = app.log_message; message_payload=None
    if not connected_clients: log_func(f"错误: 发送 FDJ 列表 {list_id} 失败, 无客户端。"); return False
    sent_to_any = False; disconnected_clients = set()
    fdj_message = { "type": MSG_TYPE_FDJ, "data": { "time": time.time(), "taskid": task_id_to_assign, "tasklist": task_list_data } }
    try: message_payload = json.dumps(fdj_message, ensure_ascii=False)
    except Exception as e: log_func(f"序列化 FDJ 消息时出错: {e}"); return False
    for client in connected_clients:
        try: await client.send(message_payload); log_func(f"----> SEND FDJ List (ID: {list_id}, TaskID: {task_id_to_assign}) to {client.remote_address}"); sent_to_any = True
        except websockets.exceptions.ConnectionClosed: log_func(f"发送 FDJ List {list_id} to {client.remote_address} 失败: 连接关闭。"); disconnected_clients.add(client)
        except Exception as e: log_func(f"发送 FDJ List {list_id} to {client.remote_address} 出错: {e}")
    if disconnected_clients:
        for client in disconnected_clients:
            if client in connected_clients: connected_clients.remove(client)
        if app: app.after(0, app.update_status_display)
    if not sent_to_any and connected_clients: log_func(f"错误: 向 {len(connected_clients)} 个客户端发送 FDJ List {list_id} 均失败。"); return False
    elif not connected_clients and not sent_to_any: log_func(f"错误: 发送 FDJ List {list_id} 失败, 已无客户端。"); return False
    return sent_to_any

async def send_generic_message_async(message_payload, task_id_for_log="N/A", log_prefix="通用消息"):
    # ... (remains the same, used for start_collect_msg command)
    log_func = app.log_message
    if not connected_clients: log_func(f"错误: 发送 {log_prefix} (TaskID: {task_id_for_log}) 失败, 无客户端。"); return False
    sent_to_any = False; disconnected_clients = set()
    for client in connected_clients:
        try: await client.send(message_payload); log_func(f"----> SEND {log_prefix} (TaskID: {task_id_for_log}) to {client.remote_address}"); sent_to_any = True
        except websockets.exceptions.ConnectionClosed: log_func(f"发送 {log_prefix} (TaskID: {task_id_for_log}) to {client.remote_address} 失败: 连接关闭。"); disconnected_clients.add(client)
        except Exception as e: log_func(f"发送 {log_prefix} (TaskID: {task_id_for_log}) to {client.remote_address} 出错: {e}")
    if disconnected_clients:
        for client in disconnected_clients:
            if client in connected_clients: connected_clients.remove(client)
        if app: app.after(0, app.update_status_display)
    if not sent_to_any and connected_clients: log_func(f"错误: 向 {len(connected_clients)} 个客户端发送 {log_prefix} (TaskID: {task_id_for_log}) 均失败。"); return False
    elif not connected_clients and not sent_to_any: log_func(f"错误: 发送 {log_prefix} (TaskID: {task_id_for_log}) 失败, 已无客户端。"); return False
    return sent_to_any

# WebSocket Handler
async def handler(websocket, path):
    global connected_clients, app, collected_messages # Added collected_messages
    if not app: print("错误：App 未初始化"); await websocket.close(); return

    log_func = app.log_message
    client_addr = websocket.remote_address
    client_identifier = f"{client_addr}" # Simple identifier initially

    log_func(f"客户端已连接: {client_identifier}")
    connected_clients.add(websocket)
    app.after(0, app.update_status_display)

    try:
        async for message in websocket:
            log_func(f"<---- RCV from {client_identifier}: {message[:200]}{'...' if len(message)>200 else ''}") # Log raw to general
            try:
                data = json.loads(message)
                msg_type = data.get("type")
                msg_data = data.get("data")
                # Try to get a better identifier if client sends it
                device_name = client_identifier
                if isinstance(msg_data, dict) and msg_data.get("device_name"):
                    device_name = msg_data.get("device_name")
                    client_identifier = f"{device_name}({client_addr})" # Update identifier

                # --- Handle Initial Connection Info ---
                if msg_type == MSG_TYPE_INIT and isinstance(msg_data, dict):
                    log_func(f"<---- INIT from {client_identifier}: {msg_data}")
                    # Can store more client info here if needed

                # --- Handle FDJ task updates ---
                elif msg_type == MSG_TYPE_FDJ_UPDATE and isinstance(msg_data, dict):
                    received_taskid = msg_data.get("taskid")
                    status = msg_data.get("nowfdjstatus")
                    current_index = msg_data.get("now")
                    full_status = msg_data.get("status", "")
                    log_func(f"<---- FDJ Status ({device_name}): TaskID={received_taskid}, Idx={current_index}, Status='{status}'")
                    if full_status: log_func(f"      FDJ Info: {full_status}")
                    target_list_id = active_list_assignments.get(received_taskid)
                    if target_list_id:
                        is_final = (status == CONFIRMATION_MSG_FINAL)
                        app.after(0, app.process_fdj_list_status_update, target_list_id, received_taskid, current_index, status, msg_data if is_final else None)
                    else: log_func(f"警告: 收到未知 FDJ TaskID {received_taskid} (来自 {device_name}) 更新。")

                # --- Handle incoming collected messages ---
                # Check for the type the client actually sends back (INCOMING_MSG_COLLECTION_TYPE)
                elif msg_type == INCOMING_MSG_COLLECTION_TYPE and isinstance(msg_data, dict):
                    msg_list = msg_data.get("msglist") # Key from user script
                    original_taskid = msg_data.get("taskid") # Taskid client sends (might be 0)

                    if isinstance(msg_list, list):
                        log_func(f"<---- MSG Collection Result ({device_name}): 收到 {len(msg_list)} 条消息 (原 TaskID: {original_taskid})")
                        # Process and display in the dedicated log area via the main thread
                        app.after(0, app.process_collected_messages, msg_list, device_name) # Pass data to GUI thread
                    else:
                        log_func(f"警告: 来自 {device_name} 的类型 '{INCOMING_MSG_COLLECTION_TYPE}' 消息缺少有效的 'msglist' 数组。数据: {msg_data}")

                # --- Handle heartbeat ---
                elif msg_type == MSG_TYPE_HEARTBEAT:
                    log_func(f"<---- Heartbeat from {device_name}: {msg_data}")
                else:
                    log_func(f"收到来自 {device_name} 的未知/未处理类型消息: type='{msg_type}'")

            except json.JSONDecodeError: log_func(f"错误: 来自 {client_identifier} 的无效 JSON: {message}")
            except Exception as e: log_func(f"错误: 处理 {client_identifier} 消息时出错: {e}\n{traceback.format_exc()}")

    except websockets.exceptions.ConnectionClosedOK: log_func(f"客户端 {client_identifier} 正常断开。")
    except websockets.exceptions.ConnectionClosedError as e: log_func(f"客户端 {client_identifier} 异常断开: {e}")
    except Exception as e: log_func(f"处理 {client_identifier} 时出错: {e}")
    finally:
        log_func(f"客户端 {client_identifier} 连接关闭。")
        if websocket in connected_clients: connected_clients.remove(websocket)
        # Reset FDJ tasks if last client disconnects
        tasks_to_reset = []
        if not connected_clients:
            for task_id, list_id in list(active_list_assignments.items()):
                found_list = next((lst for lst in task_lists if lst.get("id") == list_id and lst.get("assigned_taskid") == task_id), None)
                if found_list: tasks_to_reset.append((list_id, task_id, f"最后一个客户端 {client_identifier} 断开"))
        if tasks_to_reset and app:
            for list_id, task_id, reason in tasks_to_reset: app.after(0, app.mark_fdj_list_as_error, list_id, task_id, reason)
        if app: app.after(0, app.update_status_display)

async def start_server_async():
    """启动 WebSocket 服务器的异步函数"""
    global server_instance, server_running, asyncio_loop, app
    if not app:
        print("!!! CONSOLE ERROR: App 未初始化，无法启动服务器。")
        return

    log_func = app.log_message
    try:
        # Ensure we have the loop (should be set by run_asyncio_loop)
        current_loop = asyncio.get_running_loop()
        log_func(f"后台任务: 尝试在 {HOST}:{PORT} 上启动 websockets.serve...")
        print(f"--- Attempting websockets.serve on {HOST}:{PORT} ---") # Console log

        server = await websockets.serve(handler, HOST, PORT, loop=current_loop)

        # --- If serve succeeds ---
        print(f"--- websockets.serve on {HOST}:{PORT} successful ---") # Console log
        server_instance = server
        server_running = True
        success_msg = f"服务器已成功启动，监听地址 ws://{HOST}:{PORT} (ADB Reverse: {ADB_REVERSE_PORT})"
        log_func(success_msg)
        print(success_msg) # Console log
        # Schedule GUI update from this async context
        app.after(0, app.update_status_display)
        # Keep the task running until the server is closed
        await server.wait_closed()
        # --- After server closes ---
        log_func("后台任务: server.wait_closed() 完成 (服务器已关闭)。")
        print("--- server.wait_closed() completed ---")

    except OSError as e:
        # Specific handling for "Address already in use"
        error_msg = f"启动服务器失败: {e} (端口 {PORT} 可能已被占用!)"
        print(f"!!! CONSOLE ERROR (OSError): {error_msg}") # Print distinct console message
        log_func(error_msg) # Log to GUI
        server_running = False # Ensure state is updated
        app.after(0, app.update_status_display) # Update GUI status
        # Re-raise the exception so run_asyncio_loop's except block can catch it
        raise

    except Exception as e:
        # Catch other potential errors during startup
        error_msg = f"启动服务器时发生未知错误: {e}\n{traceback.format_exc()}"
        print(f"!!! CONSOLE ERROR (Exception): {error_msg}") # Print distinct console message
        log_func(error_msg) # Log to GUI
        server_running = False # Ensure state is updated
        app.after(0, app.update_status_display) # Update GUI status
        # Re-raise the exception
        raise

    finally:
        # This finally block in start_server_async runs when the task finishes
        # either normally (wait_closed completes) or due to an exception.
        log_func("后台任务: start_server_async finally 块执行。")
        print("--- start_server_async finally block executed ---")
        # State updates (like server_running=False) are primarily handled
        # by the exception handlers or when stop_server is called.

# --- GUI 应用类 ---
class App(ctk.CTk):
    def __init__(self):
        super().__init__()
        self.title("飞常准电脑软件 (航班 + 消息采集)")
        self.geometry("1200x900") # Adjusted size
        self.protocol("WM_DELETE_WINDOW", self.on_closing)

        self.asyncio_thread = None
        self.server_task = None
        self.selected_list_id = None # For FDJ list selection

        # --- Frame 布局 ---
        self.grid_columnconfigure(0, weight=1)
        # Row weights: Control=0, Status=0, FDJ_Table=1, CollectCmd=0(removed), CollectLog=1, DetailsLog=1
        self.grid_rowconfigure(2, weight=1) # FDJ Table
        # Row 3 is now the Collect Log Area
        self.grid_rowconfigure(3, weight=1) # Collect Log Area << NEW ROW INDEX
        self.grid_rowconfigure(4, weight=1) # General Log / FDJ Details Area << NEW ROW INDEX

        # -- 控制区 Frame (FDJ, Server, ADB, Collect Command) --
        self.control_frame = ctk.CTkFrame(self)
        self.control_frame.grid(row=0, column=0, padx=10, pady=(10, 5), sticky="ew")
        self.btn_load_excel = ctk.CTkButton(self.control_frame, text="加载航班 Excel", command=self.load_excel_files); self.btn_load_excel.pack(side=tk.LEFT, padx=5, pady=5)
        self.btn_start_server = ctk.CTkButton(self.control_frame, text="启动服务", command=self.start_server); self.btn_start_server.pack(side=tk.LEFT, padx=5, pady=5)
        self.btn_stop_server = ctk.CTkButton(self.control_frame, text="停止服务", command=self.stop_server, state=tk.DISABLED); self.btn_stop_server.pack(side=tk.LEFT, padx=5, pady=5)
        self.btn_connect_adb = ctk.CTkButton(self.control_frame, text="连接手机 (ADB)", command=self.connect_adb_reverse); self.btn_connect_adb.pack(side=tk.LEFT, padx=5, pady=5)
        self.btn_send_list = ctk.CTkButton(self.control_frame, text="发送选中航班任务", command=self.trigger_send_selected_fdj_list, state=tk.DISABLED); self.btn_send_list.pack(side=tk.LEFT, padx=5, pady=5)
        self.btn_clear_completed = ctk.CTkButton(self.control_frame, text="清除已完成航班", command=self.clear_completed_fdj_lists); self.btn_clear_completed.pack(side=tk.LEFT, padx=5, pady=5)
        # --- Collect Command Button ---
        self.btn_send_collect_command = ctk.CTkButton(self.control_frame, text="发送采集指令", command=self.send_collect_command, state=tk.DISABLED) # Initially disabled
        self.btn_send_collect_command.pack(side=tk.LEFT, padx=15, pady=5)


        # -- 状态显示 Frame --
        self.status_frame = ctk.CTkFrame(self)
        self.status_frame.grid(row=1, column=0, padx=10, pady=(0, 5), sticky="ew")
        self.lbl_server_status = ctk.CTkLabel(self.status_frame, text="服务状态: 未启动"); self.lbl_server_status.pack(side=tk.LEFT, padx=5)
        self.lbl_clients_count = ctk.CTkLabel(self.status_frame, text="客户端: 0"); self.lbl_clients_count.pack(side=tk.LEFT, padx=5)
        self.lbl_lists_info = ctk.CTkLabel(self.status_frame, text="航班列表: 0 P / 0 R / 0 C / 0 E / 0 Total"); self.lbl_lists_info.pack(side=tk.LEFT, padx=5)

        # -- FDJ 任务列表 Table Frame --
        self.table_frame = ctk.CTkFrame(self)
        self.table_frame.grid(row=2, column=0, padx=10, pady=5, sticky="nsew")
        self.table_frame.grid_columnconfigure(0, weight=1); self.table_frame.grid_rowconfigure(0, weight=1)
        self.tree_style = ttk.Style(); self.tree_style.theme_use("default")
        self.tree_style.configure("Treeview", rowheight=25, font=('Segoe UI', 10)); self.tree_style.configure("Treeview.Heading", font=('Segoe UI', 10, 'bold'))
        self.task_list_table = ttk.Treeview(self.table_frame, columns=("Filename", "Status", "Progress", "TaskID", "LastUpdate"), show="headings")
        self.task_list_table.heading("Filename", text="航班文件名"); self.task_list_table.heading("Status", text="状态"); self.task_list_table.heading("Progress", text="进度"); self.task_list_table.heading("TaskID", text="运行 TaskID"); self.task_list_table.heading("LastUpdate", text="最后更新")
        self.task_list_table.column("Filename", width=200, anchor=tk.W); self.task_list_table.column("Status", width=100, anchor=tk.CENTER); self.task_list_table.column("Progress", width=150, anchor=tk.CENTER); self.task_list_table.column("TaskID", width=100, anchor=tk.CENTER); self.task_list_table.column("LastUpdate", width=150, anchor=tk.CENTER)
        self.tree_scrollbar_y = ctk.CTkScrollbar(self.table_frame, command=self.task_list_table.yview); self.tree_scrollbar_y.grid(row=0, column=1, sticky="ns")
        self.task_list_table.configure(yscrollcommand=self.tree_scrollbar_y.set); self.task_list_table.grid(row=0, column=0, sticky="nsew")
        self.task_list_table.bind("<<TreeviewSelect>>", self.on_fdj_table_select)
        self.fdj_table_menu = tk.Menu(self, tearoff=0); self.fdj_table_menu.add_command(label="删除选中航班列表", command=self.delete_selected_fdj_list); self.task_list_table.bind("<Button-3>", self.show_fdj_table_menu)

        # --- Collected Messages Log Area Frame --- << NEW ROW INDEX 3 >>
        self.collect_log_frame = ctk.CTkFrame(self)
        self.collect_log_frame.grid(row=3, column=0, padx=10, pady=5, sticky="nsew")
        self.collect_log_frame.grid_columnconfigure(0, weight=1); self.collect_log_frame.grid_rowconfigure(1, weight=1)
        self.lbl_collect_log = ctk.CTkLabel(self.collect_log_frame, text="消息采集结果:", font=ctk.CTkFont(weight="bold")); self.lbl_collect_log.grid(row=0, column=0, padx=5, pady=(5,0), sticky="w")
        self.collect_log_textbox = ctk.CTkTextbox(self.collect_log_frame, wrap=tk.WORD, state=tk.DISABLED, font=('Segoe UI', 10)); self.collect_log_textbox.grid(row=1, column=0, padx=5, pady=(0,5), sticky="nsew")
        self.collect_log_scrollbar = ctk.CTkScrollbar(self.collect_log_frame, command=self.collect_log_textbox.yview); self.collect_log_scrollbar.grid(row=1, column=1, padx=(0,5), pady=(0,5), sticky="ns")
        self.collect_log_textbox.configure(yscrollcommand=self.collect_log_scrollbar.set)
        # --- Right-click menu for Collected Messages Log ---
        self.collect_log_menu = tk.Menu(self, tearoff=0); self.collect_log_menu.add_command(label="导出为 Excel (.xlsx)", command=self.export_collected_messages_to_excel); self.collect_log_textbox.bind("<Button-3>", self.show_collect_log_menu)

        # -- Detail/Log Area Frame (General Log + FDJ Details) -- << NEW ROW INDEX 4 >>
        self.detail_frame = ctk.CTkFrame(self)
        self.detail_frame.grid(row=4, column=0, padx=10, pady=(5,10), sticky="nsew")
        self.detail_frame.grid_columnconfigure(0, weight=1); self.detail_frame.grid_columnconfigure(1, weight=2); self.detail_frame.grid_rowconfigure(0, weight=1)
        # --- FDJ 任务详情 Textbox ---
        self.task_detail_frame = ctk.CTkFrame(self.detail_frame); self.task_detail_frame.grid(row=0, column=0, padx=(0,5), pady=5, sticky="nsew")
        self.task_detail_frame.grid_rowconfigure(0, weight=1); self.task_detail_frame.grid_columnconfigure(0, weight=1)
        self.task_detail_textbox = ctk.CTkTextbox(self.task_detail_frame, wrap=tk.WORD, state=tk.DISABLED, font=('Segoe UI', 10)); self.task_detail_textbox.grid(row=0, column=0, sticky="nsew")
        self.task_detail_scrollbar = ctk.CTkScrollbar(self.task_detail_frame, command=self.task_detail_textbox.yview); self.task_detail_scrollbar.grid(row=0, column=1, sticky="ns")
        self.task_detail_textbox.configure(yscrollcommand=self.task_detail_scrollbar.set)

        # --- << 新增: 航班详情文本框的右键菜单 >> ---
        self.fdj_detail_menu = tk.Menu(self, tearoff=0)
        self.fdj_detail_menu.add_command(label="导出航班详情为 Excel (.xlsx)", command=self.export_fdj_details_to_excel)
        # 将右键点击绑定到航班详情文本框
        self.task_detail_textbox.bind("<Button-3>", self.show_fdj_detail_menu)
        # --- << 新增结束 >> ---

        # --- 通用日志 Textbox ---
        self.log_frame = ctk.CTkFrame(self.detail_frame); self.log_frame.grid(row=0, column=1, padx=(5,0), pady=5, sticky="nsew")
        self.log_frame.grid_rowconfigure(0, weight=1); self.log_frame.grid_columnconfigure(0, weight=1)
        self.log_textbox = ctk.CTkTextbox(self.log_frame, wrap=tk.WORD, state=tk.DISABLED, font=('Segoe UI', 10)); self.log_textbox.grid(row=0, column=0, sticky="nsew")
        self.log_scrollbar = ctk.CTkScrollbar(self.log_frame, command=self.log_textbox.yview); self.log_scrollbar.grid(row=0, column=1, sticky="ns")
        self.log_textbox.configure(yscrollcommand=self.log_scrollbar.set)

        # --- 初始化 ---
        self.log_message("应用程序启动。")
        load_state_sync(); self.update_fdj_task_table(); self.update_status_display()

    # --- << 新增: 显示航班详情右键菜单的方法 >> ---
    def show_fdj_detail_menu(self, event):
        """显示航班详情文本框的右键菜单"""
        # 检查是否有航班列表被选中
        list_is_selected = self.selected_list_id is not None and any(lst.get("id") == self.selected_list_id for lst in task_lists)
        # 根据是否选中来启用/禁用导出菜单项
        self.fdj_detail_menu.entryconfigure("导出航班详情为 Excel (.xlsx)", state=tk.NORMAL if list_is_selected else tk.DISABLED)
        # 在鼠标点击位置弹出菜单
        self.fdj_detail_menu.tk_popup(event.x_root, event.y_root)
    # --- << 新增结束 >> ---

    # --- Context Menu Handlers ---
    def show_fdj_table_menu(self, event):
        # ... (remains the same)
        row_id = self.task_list_table.identify_row(event.y)
        if row_id:
            if row_id not in self.task_list_table.selection(): self.task_list_table.selection_set(row_id); self.on_fdj_table_select(None)
            found_list = next((lst for lst in task_lists if lst.get("id") == row_id), None); can_delete = found_list and found_list.get("status") != "Running"
            self.fdj_table_menu.entryconfigure("删除选中航班列表", state=tk.NORMAL if can_delete else tk.DISABLED); self.fdj_table_menu.tk_popup(event.x_root, event.y_root)

    def show_collect_log_menu(self, event):
        # ... (remains the same)
        can_export = bool(collected_messages); self.collect_log_menu.entryconfigure("导出为 Excel (.xlsx)", state=tk.NORMAL if can_export else tk.DISABLED)
        self.collect_log_menu.tk_popup(event.x_root, event.y_root)

    # --- << 新增: 导出航班详情的方法 >> ---
    def export_fdj_details_to_excel(self):
        """将当前选中的航班列表详情导出到 Excel 文件"""
        if not self.selected_list_id:
            messagebox.showwarning("未选中", "请先在上方表格中选择一个航班列表。")
            return
        # 再次确认选中的列表确实存在
        selected_list_data = next((lst for lst in task_lists if lst.get("id") == self.selected_list_id), None)
        if not selected_list_data:
            messagebox.showerror("错误", "找不到选中的航班列表数据。")
            return
        if not selected_list_data.get("tasks"):
            messagebox.showwarning("无任务", f"列表 '{selected_list_data.get('filename', '未知')}' 中没有航班任务可导出。")
            return

        # 弹出文件保存对话框
        default_filename = f"{selected_list_data.get('filename', '航班详情')}.xlsx"
        save_path = filedialog.asksaveasfilename(
            title="导出航班详情为 Excel",
            initialfile=default_filename, # 建议的文件名
            defaultextension=".xlsx",
            filetypes=[("Excel 文件", "*.xlsx"), ("所有文件", "*.*")]
        )

        if not save_path:
            self.log_message("航班详情导出操作已取消。")
            return

        # 在后台线程中执行导出，传递 list_id
        thread = threading.Thread(target=self._do_fdj_details_export, args=(save_path, self.selected_list_id), daemon=True)
        thread.start()

    def _do_fdj_details_export(self, save_path, list_id_to_export):
        """后台任务：执行航班详情的 Excel 导出"""
        self.log_message(f"开始导出航班列表 (ID: {list_id_to_export}) 详情到 {os.path.basename(save_path)}...")

        # 从全局变量中再次获取最新的列表数据 (以防万一在选择后数据有微小变动)
        list_data = next((lst for lst in task_lists if lst.get("id") == list_id_to_export), None)

        if not list_data:
            self.after(0, self.log_message, f"导出错误: 未能找到列表 ID {list_id_to_export} 的数据。")
            self.after(0, messagebox.showerror, "导出失败", f"未能找到列表 ID {list_id_to_export} 的数据。")
            return

        tasks = list_data.get("tasks", [])
        statuses = list_data.get("task_statuses", [])
        filename = list_data.get('filename', 'N/A')

        # 准备要写入 Excel 的数据
        export_data = []
        for i, task in enumerate(tasks):
            status = statuses[i] if i < len(statuses) and statuses[i] is not None else "Pending"
            date_str = f"{task.get('year','?')}-{task.get('month','?')}-{task.get('day','?')}"
            export_data.append({
                "序号": i + 1,
                "航班号": task.get('hb', 'N/A'),
                "日期": date_str,
                "起飞时间": task.get('starttime', '?'),
                "状态": status
            })

        try:
            # 创建 DataFrame
            df = pd.DataFrame(export_data)

            # 写入 Excel 文件
            # 可以考虑添加列表的基本信息到文件的开头或另一个 sheet，但这里先只导出任务列表
            df.to_excel(save_path, index=False, engine='openpyxl')

            # 成功后通过 self.after 更新 UI
            success_msg = f"成功将列表 '{filename}' 的 {len(export_data)} 条航班详情导出到: {save_path}"
            self.after(0, self.log_message, success_msg)
            self.after(0, messagebox.showinfo, "导出成功", success_msg)

        except ImportError:
            error_msg = "导出错误: 需要 'pandas' 和 'openpyxl' 库。\n请运行: pip install pandas openpyxl"
            self.after(0, self.log_message, error_msg)
            self.after(0, messagebox.showerror, "缺少库", error_msg)
        except Exception as e:
            error_msg = f"导出航班详情 Excel 时发生错误: {e}"
            self.after(0, self.log_message, f"{error_msg}\n{traceback.format_exc()}")
            self.after(0, messagebox.showerror, "导出失败", error_msg)
        # --- << 新增结束 >> ---

    # --- Delete/Clear Methods ---
    def delete_selected_fdj_list(self):
        # ... (remains the same)
        global task_lists; selected_items = self.task_list_table.selection()
        if not selected_items: messagebox.showwarning("提示", "请先在航班表格中选中列表。"); return
        list_id_to_delete = selected_items[0]; found_index = -1; list_to_delete_data = None
        for i, lst in enumerate(task_lists):
            if lst.get("id") == list_id_to_delete:
                if lst.get("status") == "Running": messagebox.showerror("删除错误", f"不能删除运行中的 '{lst.get('filename')}'！"); return
                found_index = i; list_to_delete_data = lst; break
        if found_index != -1 and list_to_delete_data:
            if messagebox.askyesno("确认删除", f"确定删除 '{list_to_delete_data.get('filename')}' 吗？"):
                deleted_list = task_lists.pop(found_index); self.log_message(f"已删除 '{deleted_list.get('filename')}'。")
                self.update_fdj_task_table()
                if self.selected_list_id == list_id_to_delete: self.selected_list_id = None; self._clear_fdj_details()
                save_state_sync()
        else: messagebox.showerror("错误", "未找到要删除的航班列表。")

    def _clear_fdj_details(self):
        # ... (remains the same)
        self.task_detail_textbox.configure(state=tk.NORMAL); self.task_detail_textbox.delete("1.0", tk.END); self.task_detail_textbox.insert("1.0", "选择航班列表查看详情。"); self.task_detail_textbox.configure(state=tk.DISABLED)

    # --- GUI Update Methods ---
    def log_message(self, message): self._append_to_textbox(self.log_textbox, f"[{datetime.now().strftime('%H:%M:%S')}] {message}\n")
    def log_collected_message(self, message): self._append_to_textbox(self.collect_log_textbox, f"{message}\n") # Removed timestamp prefix here as it's in the message itself now
    # This method should be at the same indentation level as __init__, log_message, etc.
    def update_fdj_task_table(self):
        """更新 FDJ 任务列表格"""
        try:
            selected_iid = self.task_list_table.selection()[0] if self.task_list_table.selection() else None
            yview_pos = self.task_list_table.yview()
            self.task_list_table.delete(*self.task_list_table.get_children())
            for lst in task_lists:  # Iterates FDJ lists
                list_id = lst.get("id")
                filename = lst.get("filename", "N/A")
                status = lst.get("status", "N/A")
                tasks = lst.get("tasks", [])
                task_statuses = lst.get("task_statuses", [])
                total = len(tasks)
                completed_count = sum(1 for s in task_statuses if s is not None and s != "Pending")
                progress = f"{completed_count} / {total}" if total > 0 else "0 / 0"
                assigned_id = lst.get("assigned_taskid") if lst.get("status") == "Running" else "N/A"
                last_update_ts = lst.get("last_update")
                last_update_str = datetime.fromtimestamp(last_update_ts).strftime(
                    '%Y-%m-%d %H:%M:%S') if last_update_ts else "N/A"

                self.task_list_table.insert("", tk.END, iid=list_id,
                                            values=(filename, status, progress, assigned_id, last_update_str))

                # --- Color logic correctly indented ---
                color = "gray"  # Default color
                if status == "Running":
                    color = "blue"
                elif status == "Completed":
                    color = "green"
                elif status == "Error":
                    color = "red"
                elif status == "Pending":
                    color = "orange"
                # --- End color logic ---

                # Configure tag with the status name and the determined color
                self.task_list_table.tag_configure(status, foreground=color)
                # Apply the tag (named after the status) to the item
                self.task_list_table.item(list_id, tags=(status,))

            # Restore selection and scroll position
            if selected_iid and self.task_list_table.exists(selected_iid):
                self.task_list_table.selection_set(selected_iid)
                self.task_list_table.focus(selected_iid)
                self.task_list_table.see(selected_iid)
            else:
                self.task_list_table.yview_moveto(yview_pos[0])  # Try restoring scroll pos

        except Exception as e:
            self.log_message(f"更新航班列表出错: {e}\n{traceback.format_exc()}")
        # Ensure status display is updated AFTER table update attempt
        self.update_status_display()
    def _append_to_textbox(self, textbox, message):
        # ... (remains the same)
        def _update():
            try: textbox.configure(state=tk.NORMAL); textbox.insert(tk.END, message); textbox.configure(state=tk.DISABLED); textbox.see(tk.END)
            except Exception as e: print(f"GUI Log Error: {e}"); print(f"Original: {message}")
        if self.winfo_exists():
            if threading.current_thread() is not threading.main_thread(): self.after(0, _update)
            else: _update()
        else: print(f"Log (Win Closed): {message.strip()}")
    def run_asyncio_loop(self):
        global asyncio_loop, server_running, server_instance
        loop = None
        try:
            self.log_message("后台线程: 正在设置新的事件循环...") # Added log
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            asyncio_loop = loop # Assign to global variable
            self.log_message("后台线程: 事件循环已设置, 准备启动服务器任务...") # Added log
            # Ensure start_server_async is created and run within this loop context
            self.server_task = loop.create_task(start_server_async())
            self.log_message("后台线程: 服务器任务已创建, 启动事件循环 (run_forever)...") # Added log
            loop.run_forever()
            # This part is reached when loop.stop() is called
            self.log_message("后台线程: 事件循环已停止 (run_forever 结束)。")

        except Exception as e:
            # Log errors that occur during loop setup or run_forever itself
            error_msg = f"Asyncio 循环或服务启动/运行出错: {e}\n{traceback.format_exc()}"
            print(f"!!! CONSOLE ERROR in run_asyncio_loop: {error_msg}") # Print to console too
            # Schedule log to GUI
            self.after(0, lambda: self.log_message(error_msg))
            # Ensure state reflects failure if loop crashes
            server_running = False
            server_instance = None
            asyncio_loop = None
            self.after(0, self.update_status_display) # Try updating GUI

        finally:
            self.log_message("进入 Asyncio 循环 finally 清理块...")
            # Loop stopping is usually handled by stop_server calling loop.stop()
            # This block handles cleanup after the loop has stopped or if an error occurred.
            if loop and loop.is_running():
                # This might happen if loop.stop() wasn't called or failed
                self.log_message("警告: 事件循环仍在 finally 块中运行，强制停止...")
                try:
                    loop.call_soon_threadsafe(loop.stop)
                except Exception as e_stop:
                    print(f"!!! CONSOLE ERROR: 强制停止循环时出错: {e_stop}")

            if loop:
                try:
                    self.log_message("后台线程: 关闭 async generators...")
                    # Check if loop is closed before running cleanup on it
                    if not loop.is_closed():
                        loop.run_until_complete(loop.shutdown_asyncgens())
                        self.log_message("后台线程: Async generators 关闭完成。")
                    else:
                        self.log_message("后台线程: 循环已关闭，跳过 async gen shutdown。")
                except RuntimeError as e_runtime: # Handle loop already closed etc.
                    self.log_message(f"关闭 async generators 时发生运行时错误 (可能已关闭): {e_runtime}")
                except Exception as e_gens:
                    self.log_message(f"关闭 async generators 时出错 (忽略): {e_gens}")
                finally:
                    # Ensure loop is closed only once
                    if not loop.is_closed():
                        loop.close()
                        self.log_message("后台线程: Asyncio 事件循环已关闭。")
                    else:
                        self.log_message("后台线程: Asyncio 事件循环先前已关闭。")

            # Definitive state cleanup
            asyncio_loop = None
            server_instance = None
            server_running = False
            # Schedule the FINAL GUI update from the main thread context
            self.after(0, lambda: self.log_message("后台服务已完全停止 (finally 块结束)。"))
            self.after(0, self.update_status_display) # Final GUI state update

    def update_status_display(self):
        # ... (remains the same, ensures collect command button state is updated)
        def _update():
            try:
                s_status = "运行中" if server_running else "未启动"; s_color = "green" if server_running else "red"
                self.lbl_server_status.configure(text=f"服务状态: {s_status}", text_color=s_color)
                clients = len(connected_clients); self.lbl_clients_count.configure(text=f"客户端: {clients}")
                counts = {"Pending": 0, "Running": 0, "Completed": 0, "Error": 0}
                for lst in task_lists: counts[lst.get("status", "Error")] = counts.get(lst.get("status", "Error"), 0) + 1
                total_lists = len(task_lists); self.lbl_lists_info.configure(text=f"航班列表: {counts['Pending']} P / {counts['Running']} R / {counts['Completed']} C / {counts['Error']} E / {total_lists} Total")
                self.btn_start_server.configure(state=tk.DISABLED if server_running else tk.NORMAL)
                self.btn_stop_server.configure(state=tk.NORMAL if server_running else tk.DISABLED)
                self.btn_connect_adb.configure(state=tk.NORMAL)
                can_send = server_running and clients > 0
                self.btn_send_list.configure(state=tk.NORMAL if can_send else tk.DISABLED) # FDJ Send
                self.btn_send_collect_command.configure(state=tk.NORMAL if can_send else tk.DISABLED) # Collect Send Cmd
            except Exception as e: print(f"Error updating status display: {e}")
        if self.winfo_exists():
            if threading.current_thread() is not threading.main_thread(): self.after(0, _update)
            else: _update()
        else: print("Status update skipped (Window Closed).")

        def update_fdj_task_table(self):
            """更新 FDJ 任务列表格"""
            try:
                selected_iid = self.task_list_table.selection()[0] if self.task_list_table.selection() else None
                yview_pos = self.task_list_table.yview()
                self.task_list_table.delete(*self.task_list_table.get_children())
                for lst in task_lists: # Iterates FDJ lists
                    list_id = lst.get("id")
                    filename = lst.get("filename", "N/A")
                    status = lst.get("status", "N/A")
                    tasks = lst.get("tasks", [])
                    task_statuses = lst.get("task_statuses", [])
                    total = len(tasks)
                    completed_count = sum(1 for s in task_statuses if s is not None and s != "Pending")
                    progress = f"{completed_count} / {total}" if total > 0 else "0 / 0"
                    assigned_id = lst.get("assigned_taskid") if lst.get("status") == "Running" else "N/A"
                    last_update_ts = lst.get("last_update")
                    last_update_str = datetime.fromtimestamp(last_update_ts).strftime('%Y-%m-%d %H:%M:%S') if last_update_ts else "N/A"

                    self.task_list_table.insert("", tk.END, iid=list_id, values=(filename, status, progress, assigned_id, last_update_str))

                    # --- CORRECTED CODE BLOCK ---
                    color = "gray" # Default color
                    if status == "Running":
                        color = "blue"
                    elif status == "Completed":
                        color = "green"
                    elif status == "Error":
                        color = "red"
                    elif status == "Pending":
                        color = "orange"
                    # --- END CORRECTION ---

                    # Configure tag with the status name and the determined color
                    self.task_list_table.tag_configure(status, foreground=color)
                    # Apply the tag (named after the status) to the item
                    self.task_list_table.item(list_id, tags=(status,))

                # Restore selection and scroll position
                if selected_iid and self.task_list_table.exists(selected_iid):
                    self.task_list_table.selection_set(selected_iid)
                    self.task_list_table.focus(selected_iid)
                    self.task_list_table.see(selected_iid)
                else:
                    self.task_list_table.yview_moveto(yview_pos[0]) # Try restoring scroll pos

            except Exception as e:
                self.log_message(f"更新航班列表出错: {e}\n{traceback.format_exc()}")
            self.update_status_display() # Always update status display

    def display_fdj_task_details(self, list_id):
        # ... (remains the same)
        try:
            self.task_detail_textbox.configure(state=tk.NORMAL); self.task_detail_textbox.delete("1.0", tk.END); found_list = next((lst for lst in task_lists if lst.get("id") == list_id), None)
            if found_list:
                self.task_detail_textbox.insert(tk.END, f"--- 航班详情: {found_list.get('filename', 'N/A')} ---\n"); self.task_detail_textbox.insert(tk.END, f"ID: {found_list.get('id')}\n"); self.task_detail_textbox.insert(tk.END, f"状态: {found_list.get('status', 'N/A')}\n")
                if found_list.get('status') == 'Running': self.task_detail_textbox.insert(tk.END, f"TaskID: {found_list.get('assigned_taskid', 'N/A')}\n")
                last_update_ts = found_list.get("last_update"); last_update_str = datetime.fromtimestamp(last_update_ts).strftime('%Y-%m-%d %H:%M:%S') if last_update_ts else "N/A"; self.task_detail_textbox.insert(tk.END, f"更新: {last_update_str}\n"); self.task_detail_textbox.insert(tk.END, "------------------------------------\n")
                tasks = found_list.get("tasks", []); statuses = found_list.get("task_statuses", [])
                if not tasks: self.task_detail_textbox.insert(tk.END, "(无航班任务)\n")
                for i, task in enumerate(tasks): status = statuses[i] if i < len(statuses) and statuses[i] is not None else "Pending"; task_str = f"{i+1:03d}. HB:{task.get('hb', 'N/A')} Date:{task.get('year','?')}-{task.get('month','?')}-{task.get('day','?')} Start:{task.get('starttime','?')} - Status: {status}\n"; self.task_detail_textbox.insert(tk.END, task_str)
                if found_list.get("error_info"): self.task_detail_textbox.insert(tk.END, f"\n--- 错误 ---\n{found_list['error_info']}\n")
            else: self._clear_fdj_details()
        except Exception as e: self.log_message(f"显示航班详情出错: {e}\n{traceback.format_exc()}"); self.task_detail_textbox.insert(tk.END, f"\n显示详情出错: {e}")
        finally: self.task_detail_textbox.configure(state=tk.DISABLED)

    # --- Event Handlers ---
    def on_fdj_table_select(self, event):
        # ... (remains the same)
        selected_items = self.task_list_table.selection()
        if selected_items: new_selected_id = selected_items[0];
        if new_selected_id != self.selected_list_id: self.selected_list_id = new_selected_id; self.display_fdj_task_details(self.selected_list_id)
        else:
            if self.selected_list_id is not None: self.selected_list_id = None; self._clear_fdj_details()

    def load_excel_files(self):
        # ... (remains the same)
        file_paths = filedialog.askopenfilenames(title="选择航班 Excel 文件", filetypes=[("Excel", "*.xlsx"), ("All", "*.*")])
        if not file_paths: self.log_message("未选择文件。"); return
        loaded_filenames = {lst.get('filename') for lst in task_lists}; new_files_to_load = []; skipped_files = []
        for fp in file_paths: fname = os.path.basename(fp);
        if fname in loaded_filenames: skipped_files.append(fname)
        else: new_files_to_load.append(fp)
        if skipped_files: messagebox.showinfo("提示", f"已跳过已加载文件：\n{', '.join(skipped_files)}")
        if not new_files_to_load: self.log_message("无新文件加载。"); return
        def _load_in_thread(f_paths):
            count = 0
            for f_path in f_paths: self.log_message(f"加载: {os.path.basename(f_path)}..."); new = read_excel_data_sync(f_path, self.log_message);
            if new: self.after(0, self.add_new_fdj_task_list, f_path, new); count += 1
            else: self.log_message(f"加载失败/无任务: {os.path.basename(f_path)}")
            self.after(0, lambda: self.log_message(f"Excel 加载完成, 成功 {count} 个。"))
        threading.Thread(target=_load_in_thread, args=(new_files_to_load,), daemon=True).start()

    def add_new_fdj_task_list(self, file_path, tasks):
        # ... (remains the same)
        global task_lists; list_id = str(uuid.uuid4())
        new = { "id": list_id, "filename": os.path.basename(file_path), "tasks": tasks, "status": "Pending", "current_task_index": -1, "task_statuses": ["Pending"] * len(tasks), "assigned_taskid": None, "last_update": time.time(), "error_info": None }
        task_lists.append(new); self.log_message(f"航班列表 '{new['filename']}' 已添加 (ID: {list_id}, {len(tasks)} 任务)"); self.update_fdj_task_table(); save_state_sync()

    # --- Server Start/Stop/ADB (No changes needed) ---
    def start_server(self): # ... (remains the same)
        if server_running: self.log_message("服务已运行。"); return
        self.log_message("启动后台服务..."); self.asyncio_thread = threading.Thread(target=self.run_asyncio_loop, daemon=True); self.asyncio_thread.start()

    def stop_server(self): # ... (remains the same)
        global server_running, asyncio_loop
        if not server_running: self.log_message("服务未运行。"); server_running = False; self.update_status_display(); return
        if not asyncio_loop or not asyncio_loop.is_running(): self.log_message("错误: 后台事件循环未运行。"); server_running = False; self.update_status_display(); return
        self.log_message("停止 WebSocket 服务 (后台)...")
        async def shutdown():
            global server_instance, active_list_assignments, task_lists, app
            if server_instance:
                try: server_instance.close(); await asyncio.wait_for(server_instance.wait_closed(), 5.0); self.log_message("后台: 服务实例关闭。")
                except Exception as e: self.log_message(f"后台: 关闭服务实例出错: {e}")
                finally: server_instance = None
            cnt = 0
            for lst in task_lists:
                if lst.get("status") == "Running": lst["status"] = "Pending"; lst["assigned_taskid"] = None; lst["current_task_index"] = -1; lst["task_statuses"] = ["Pending"] * len(lst.get("tasks", [])); lst["error_info"] = "服务停止时重置"; lst["last_update"] = time.time(); cnt += 1
            if cnt > 0: self.log_message(f"后台: {cnt} FDJ 任务已重置。"); self.after(0, self.update_fdj_task_table)
            active_list_assignments.clear(); self.log_message("后台: 活动映射清除。")
            if asyncio_loop and asyncio_loop.is_running(): asyncio_loop.call_soon_threadsafe(asyncio_loop.stop)
            self.log_message("后台: 关闭序列完成。")
        asyncio.run_coroutine_threadsafe(shutdown(), asyncio_loop); self.btn_stop_server.configure(state=tk.DISABLED); self.btn_start_server.configure(state=tk.DISABLED); self.log_message("停止请求已发送。")
    def connect_adb_reverse(self): # ... (remains the same)
        self.log_message(f"尝试 ADB reverse {ADB_REVERSE_PORT}..."); self.btn_connect_adb.configure(state=tk.DISABLED, text="连接中...")
        threading.Thread(target=self._run_adb_command, daemon=True).start()
    def _run_adb_command(self): # ... (remains the same)
        cmd = ['adb', 'reverse', f'tcp:{ADB_REVERSE_PORT}', f'tcp:{ADB_REVERSE_PORT}']
        try:
            res = subprocess.run(cmd, capture_output=True, text=True, check=False, timeout=10)
            if res.returncode == 0: msg = f"ADB Reverse 成功 (端口 {ADB_REVERSE_PORT})。"; self.after(0, self.log_message, msg); self.after(0, messagebox.showinfo, "成功", f"ADB Reverse 端口 {ADB_REVERSE_PORT} 转发成功！")
            else: msg = f"ADB Reverse 失败 ({res.returncode})。错误: {res.stderr.strip()}"; self.after(0, self.log_message, msg); self.after(0, messagebox.showerror, "ADB 错误", f"ADB Reverse 失败。\n检查ADB/设备。\n错误:\n{res.stderr.strip()}")
        except FileNotFoundError: msg = "错误: 未找到 'adb'。"; self.after(0, self.log_message, msg); self.after(0, messagebox.showerror, "错误", msg)
        except subprocess.TimeoutExpired: msg = "错误: ADB 命令超时。"; self.after(0, self.log_message, msg); self.after(0, messagebox.showerror, "超时", msg)
        except Exception as e: msg = f"ADB 命令出错: {e}"; self.after(0, self.log_message, msg); self.after(0, messagebox.showerror, "错误", msg)
        finally: self.after(0, lambda: self.btn_connect_adb.configure(state=tk.NORMAL, text="连接手机 (ADB)"))

    # --- Task Sending ---
    def trigger_send_selected_fdj_list(self):
        # ... (remains the same)
        global global_taskid_counter, active_list_assignments, asyncio_loop
        if not server_running: messagebox.showerror("错误", "服务未运行。"); return
        if not connected_clients: messagebox.showwarning("提示", "无客户端连接。"); return
        if not asyncio_loop or not asyncio_loop.is_running(): messagebox.showerror("错误", "后台循环未运行。"); return
        if not self.selected_list_id: messagebox.showinfo("提示", "请选择航班列表。"); return
        sel = next((lst for lst in task_lists if lst.get("id") == self.selected_list_id), None)
        if not sel: messagebox.showerror("错误", "未找到选中列表。"); return
        stat = sel.get("status"); fname = sel.get('filename', 'N/A'); lid = sel.get('id')
        if stat == "Running":
            tid = sel.get("assigned_taskid", "?"); msg = f"列表 '{fname}' (TID: {tid}) 运行中。\n中断并重发？"
            if messagebox.askyesno("确认", msg, icon='warning'): self.log_message(f"确认: 重发运行中 '{fname}' (旧 TID: {tid})...");
            if tid in active_list_assignments: del active_list_assignments[tid]
            else: self.log_message(f"取消重发 '{fname}'。"); return
        tasks = sel.get("tasks", [])
        if not tasks: messagebox.showwarning("警告", f"列表 '{fname}' 无任务。"); return
        new_tid = global_taskid_counter; global_taskid_counter += 1
        pfx = "重置并重发" if stat in ["Completed", "Error"] else "准备发送"
        self.log_message(f"{pfx} FDJ 列表 '{fname}' (ID: {lid}), 新 TaskID: {new_tid}...")
        sel["status"] = "Running"; sel["assigned_taskid"] = new_tid; sel["current_task_index"] = -1; sel["task_statuses"] = ["Pending"] * len(tasks); sel["last_update"] = time.time(); sel["error_info"] = None
        active_list_assignments[new_tid] = lid; self.update_fdj_task_table()
        if self.selected_list_id == lid: self.display_fdj_task_details(lid)
        save_state_sync()
        asyncio.run_coroutine_threadsafe(self.send_fdj_list_wrapper(lid, tasks, new_tid), asyncio_loop); self.log_message(f"FDJ 列表 '{fname}' (TID: {new_tid}) 已入队。")

    async def send_fdj_list_wrapper(self, list_id, tasks_data, assigned_taskid):
        # ... (remains the same)
        if not await send_task_list_async(list_id, tasks_data, assigned_taskid): self.after(0, self.mark_fdj_list_as_error, list_id, assigned_taskid, "发送失败")

    # --- Send Collect Command ---
    def send_collect_command(self):
        """Sends the command to clients to start collecting messages."""
        global asyncio_loop, global_taskid_counter
        if not server_running: messagebox.showerror("错误", "服务未运行。"); return
        if not connected_clients: messagebox.showwarning("提示", "无客户端连接。"); return
        if not asyncio_loop or not asyncio_loop.is_running(): messagebox.showerror("错误", "后台循环未运行。"); return

        task_id = global_taskid_counter; global_taskid_counter += 1 # Assign an ID for logging/tracking if needed
        message_data = { "taskid": task_id } # Simple payload
        full_message = { "type": MSG_TYPE_START_COLLECT, "data": message_data }
        try: message_payload_str = json.dumps(full_message, ensure_ascii=False)
        except Exception as e: self.log_message(f"序列化采集指令出错: {e}"); return

        self.log_message(f"准备发送采集指令 (TaskID: {task_id})...")
        asyncio.run_coroutine_threadsafe(send_generic_message_async(message_payload_str, task_id, "采集指令"), asyncio_loop)
        self.log_message(f"采集指令 (TaskID: {task_id}) 已入队。")


    # --- Result Processing ---
    def process_fdj_list_status_update(self, list_id, received_taskid, current_index, status_text, final_msg_data):
        # ... (remains the same)
        global active_list_assignments; found = next((lst for lst in task_lists if lst.get("id") == list_id), None)
        if not found: self.log_message(f"内部错误: FDJ TID {received_taskid} -> 未找到列表 {list_id}"); return
        if found.get("assigned_taskid") != received_taskid: self.log_message(f"警告: FDJ '{found.get('filename')}' 收到过时 TID {received_taskid}"); return
        final = (status_text == CONFIRMATION_MSG_FINAL)
        if not final and found.get("status") != "Running": self.log_message(f"警告: FDJ '{found['filename']}' 收到非最终更新但状态非 Running"); return
        found["last_update"] = time.time(); total = len(found.get("tasks", [])); statuses = found.get("task_statuses", [])
        if not final:
            try:
                idx = int(current_index) if current_index is not None else -1
                if 0 <= idx < total:
                    if statuses[idx] != status_text: statuses[idx] = status_text; found["current_task_index"] = idx; self.log_message(f"FDJ '{found['filename']}' 任务 {idx + 1}/{total} 状态: {status_text}")
                else: self.log_message(f"警告: FDJ '{found['filename']}' 无效索引: {current_index}")
            except (ValueError, TypeError): self.log_message(f"警告: FDJ '{found['filename']}' 索引解析错误: {current_index}")
        elif final:
            if found["status"] == "Running": found["status"] = "Completed"; self.log_message(f"FDJ '{found['filename']}' (TID: {received_taskid}) 完成。"); del active_list_assignments[received_taskid]
            elif found["status"] != "Completed": self.log_message(f"收到 FDJ '{found['filename']}' (TID: {received_taskid}) 完成消息，但状态已为 {found.get('status')}。")
            found["current_task_index"] = total;
            for i in range(total):
                if statuses[i] == "Pending": statuses[i] = "Done" # Mark remaining
            if final_msg_data: log = final_msg_data.get("log"); save_received_log_sync(received_taskid, log)
        else: self.log_message(f"警告: FDJ '{found['filename']}' 未知状态: '{status_text}' (TID: {received_taskid})")
        self.update_fdj_task_table();
        if self.selected_list_id == list_id: self.display_fdj_task_details(list_id)
        save_state_sync()

    # --- Process Collected Messages ---
    def process_collected_messages(self, msg_list, device_name):
        """Process incoming list of messages and display them."""
        global collected_messages
        now_str = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        added_count = 0
        if not isinstance(msg_list, list):
            self.log_message(f"错误: process_collected_messages 收到非列表数据 from {device_name}: {type(msg_list)}")
            return

        for item in msg_list:
            if isinstance(item, dict) and "title" in item and "content" in item:
                entry = { "time": now_str, "device": device_name, "title": item.get("title", ""), "content": item.get("content", "") }
                collected_messages.append(entry) # Store structured data
                # Format for display in the dedicated log
                display_str = f"[{now_str}] 设备: {device_name} | 标题: {entry['title']} | 内容: {entry['content']}"
                self.log_collected_message(display_str) # Log to the collection log
                added_count += 1
            else:
                self.log_message(f"警告: 来自 {device_name} 的采集结果含无效项: {item}") # Log invalid format to general log

        if added_count > 0:
            self.log_message(f"已添加 {added_count} 条来自 {device_name} 的采集结果。") # Notify in general log


    # --- Error Marking / Clearing / Export ---
    def mark_fdj_list_as_error(self, list_id, assigned_taskid, error_message):
        # ... (remains the same)
        global active_list_assignments; found = next((lst for lst in task_lists if lst.get("id") == list_id), None)
        if found:
            relevant_task = (found.get("assigned_taskid") == assigned_taskid); relevant_state = (found.get("status") in ["Running", "Pending"])
            if relevant_task and relevant_state:
                found["status"] = "Error"; found["error_info"] = error_message; found["last_update"] = time.time()
                self.log_message(f"FDJ '{found['filename']}' (TID: {assigned_taskid}) 错误: {error_message}")
                if assigned_taskid in active_list_assignments: del active_list_assignments[assigned_taskid]
                self.update_fdj_task_table();
                if self.selected_list_id == list_id: self.display_fdj_task_details(list_id)
                save_state_sync()
        else: self.log_message(f"尝试标记 FDJ 错误时未找到 ID: {list_id}")

    def clear_completed_fdj_lists(self):
        # ... (remains the same)
        global task_lists; initial = len(task_lists); keep = [lst for lst in task_lists if lst.get("status") != "Completed"]; removed = initial - len(keep)
        if removed > 0:
            if messagebox.askyesno("确认", f"清除 {removed} 个已完成航班列表吗？"):
                task_lists = keep; self.log_message(f"清除 {removed} 个已完成航班列表。"); self.update_fdj_task_table()
                if self.selected_list_id and not any(lst.get("id") == self.selected_list_id for lst in task_lists): self.selected_list_id = None; self.task_list_table.selection_remove(self.task_list_table.selection()); self._clear_fdj_details()
                save_state_sync()
            else: self.log_message("取消清除。")
        else: messagebox.showinfo("提示", "无已完成航班列表可清除。")

    def export_collected_messages_to_excel(self):
        """Exports the structured collected_messages to an Excel file."""
        if not collected_messages: messagebox.showwarning("无数据", "无采集消息可导出。"); return
        save_path = filedialog.asksaveasfilename(title="导出采集结果为 Excel", defaultextension=".xlsx", filetypes=[("Excel", "*.xlsx"), ("All", "*.*")])
        if not save_path: self.log_message("导出取消。"); return
        # Run in thread
        thread = threading.Thread(target=self._do_export, args=(save_path, collected_messages[:]), daemon=True) # Pass a copy
        thread.start()

    def _do_export(self, save_path, data_to_export):
        """Background Excel export logic."""
        self.log_message(f"开始导出 {len(data_to_export)} 条采集结果到 {os.path.basename(save_path)}...")
        try:
            # Ensure pandas/openpyxl are available
            import pandas as pd
            import openpyxl
            df = pd.DataFrame(data_to_export)
            if not df.empty: df = df[["time", "device", "title", "content"]] # Ensure column order
            df.to_excel(save_path, index=False, engine='openpyxl')
            self.after(0, self.log_message, f"成功导出到: {save_path}")
            self.after(0, messagebox.showinfo, "导出成功", f"已导出 {len(data_to_export)} 条记录到\n{save_path}")
        except ImportError: msg = "需 'pandas' 和 'openpyxl' 库。\n运行: pip install pandas openpyxl"; self.after(0, self.log_message, f"导出错误: {msg}"); self.after(0, messagebox.showerror, "缺少库", msg)
        except Exception as e: msg = f"导出 Excel 出错: {e}"; self.after(0, self.log_message, f"导出错误: {msg}\n{traceback.format_exc()}"); self.after(0, messagebox.showerror, "导出失败", msg)

    # --- Window Closing ---
    def on_closing(self): # ... (remains the same)
        self.log_message("请求关闭...");
        if server_running: self.log_message("服务运行中，尝试停止..."); self.stop_server(); self.after(2000, self._destroy_window)
        else: self._destroy_window()
    def _destroy_window(self): # ... (remains the same)
        self.log_message("关闭程序..."); save_state_sync()
        if self.asyncio_thread and self.asyncio_thread.is_alive():
            self.log_message("等待后台线程...");
            if asyncio_loop and asyncio_loop.is_running(): asyncio_loop.call_soon_threadsafe(asyncio_loop.stop)
            self.asyncio_thread.join(1.0);
            if self.asyncio_thread.is_alive(): self.log_message("警告: 后台线程未结束。")
        try: self.log_message(f"尝试移除 ADB reverse {ADB_REVERSE_PORT}..."); subprocess.run(['adb', 'reverse', '--remove', f'tcp:{ADB_REVERSE_PORT}'], capture_output=True, text=True, check=False, timeout=3)
        except Exception as e: self.log_message(f"退出时移除 ADB reverse 出错 (忽略): {e}")
        self.destroy(); print("程序窗口已关闭。")

# --- 程序入口 ---
if __name__ == "__main__":
    # Ensure required directories exist
    os.makedirs(CLIENT_LOG_PATH, exist_ok=True)
    # Setup theme
    ctk.set_appearance_mode("System"); ctk.set_default_color_theme("blue")
    # Create and run app
    app = App(); app.mainloop()
