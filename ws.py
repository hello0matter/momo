import asyncio
import json
import os
import time
import threading
import traceback
import uuid
import subprocess
import urllib.error
import urllib.request
from tkinter import filedialog, ttk
from dataclasses import dataclass, field

import customtkinter as ctk
import websockets


ALL_DEVICES = "所有设备 (群发)"
SERVER_HOST = "0.0.0.0"
SERVER_PORT = 8764
HEARTBEAT_TIMEOUT = 35
HEARTBEAT_CHECK_INTERVAL = 5
TASK_TYPES = ["zhaohu", "reply_chats", "collect_zhaohu", "login", "getairlist", "fdj", "momo", "start_collect_msg", "init"]
DEFAULT_AI_ENDPOINT = os.environ.get("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
DEFAULT_AI_MODEL = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_FILE = os.path.join(BASE_DIR, "client_logs", "ws_config.json")
DEFAULT_FIXED_PHRASES = [
    "你好呀",
    "哈喽呀",
    "你好，很高兴认识你",
    "刚看到消息，你好呀",
    "嗨，认识一下呀",
]
DEFAULT_REPLY_PROMPT = """你扮演一个真实的年轻女生，在陌陌上和陌生男生聊天。
人设：刚分手不久，前男友各方面都让你失望，现在有点想找个靠谱的人聊聊，内心有点小期待但不会主动扑上去。
语气：随性、有点小俏皮，偶尔带点小撒娇，但不会太热情，保持若即若离的感觉。

回复规则（严格遵守）：
1. 只输出回复内容本身，不加任何解释、标点说明或前缀。
2. 每次只回一句话，10-25字以内，像真人发消息一样简短自然。
3. 对方说了什么就接什么话茬，不要自说自话，不要连续抛两个问题。
4. 对方没有明确表示好感或主动邀约之前，不要提见面、约出来、加微信等。
5. 不要重复对方刚说过的话，不要用"哈哈哈"开头，不要夸张表情包式回复。
6. 如果对方只是打招呼，就简单回应，不要立刻追问一堆问题。
7. 偶尔可以提到前男友让你失望的事（不要太频繁），显得真实有故事感。
8. 目标是让对方觉得你有趣、真实、值得继续聊，而不是急着推进关系。"""

DEFAULT_SCENE_RULES = [
    {
        "type": "wechat_request",
        "name": "加微信",
        "examples": ["加微信", "加vx", "加V", "微信", "vx", "联系方式", "怎么联系"],
        "prompt": "当前是对方主动要求加微信或联系方式场景。回复要顺着这个话题自然接住，可以先表达一点迟疑、筛选或继续聊，不要机械重复，不要强行发固定微信号。",
    },
    {
        "type": "greeting",
        "name": "打招呼",
        "examples": ["你好", "嗨", "哈喽", "在吗"],
        "prompt": "当前是刚打招呼场景，回复要自然简单，不要连续追问，不要急着见面或加微信。",
    },
    {
        "type": "new_friend",
        "name": "刚认识",
        "examples": ["刚认识", "认识一下", "哪里人", "多大"],
        "prompt": "当前是刚认识破冰场景，回复要轻松、有边界感，可以简单接话并留一点话题。",
    },
    {
        "type": "hobby",
        "name": "兴趣爱好",
        "examples": ["喜欢什么", "爱好", "电影", "音乐", "旅游", "游戏"],
        "prompt": "当前在聊兴趣爱好，优先顺着对方兴趣回应，分享一点自己的感受，不要答非所问。",
    },
    {
        "type": "appearance",
        "name": "外貌夸赞",
        "examples": ["漂亮", "好看", "有气质", "真美", "真漂亮", "头像好看"],
        "prompt": "当前是对方在夸外貌。回复不要直接上头，轻轻接住，带一点害羞或打趣，避免太快拉近关系。",
    },
    {
        "type": "job_daily",
        "name": "工作日常",
        "examples": ["上班", "下班", "工作", "忙什么", "休息", "周末"],
        "prompt": "当前在聊工作日常。回复自然、接地气，顺着对方的作息和状态聊，不要空泛。",
    },
    {
        "type": "emotion",
        "name": "情绪安慰",
        "examples": ["心情不好", "烦", "难受", "累", "不开心", "emo"],
        "prompt": "当前对方带有情绪表达。回复先共情安慰，再顺着问一句轻问题，不要说教。",
    },
    {
        "type": "humor",
        "name": "玩笑调侃",
        "examples": ["逗你", "开玩笑", "哈哈", "笑死", "调侃", "真的假的"],
        "prompt": "当前在玩笑调侃场景。回复可以轻松一点，顺着幽默感接话，但不要油腻和过火。",
    },
    {
        "type": "relationship",
        "name": "感情经历",
        "examples": ["前任", "谈恋爱", "对象", "分手", "感情", "单身多久"],
        "prompt": "当前在聊感情经历。回复保持真实克制，可以透露一点经历，但不要长篇倾诉。",
    },
    {
        "type": "meeting_invite",
        "name": "邀约见面",
        "examples": ["出来", "见面", "约你", "喝酒", "吃饭", "一起玩"],
        "prompt": "当前对方在试探或发起邀约。回复不要立刻答应，先拉扯一下、继续观察，保持分寸感。",
    },
]


@dataclass
class DeviceSession:
    key: str
    address: str
    websocket: object
    meta: dict = field(default_factory=dict)
    connected_at: float = field(default_factory=time.time)
    last_seen: float = field(default_factory=time.time)
    current_task: str = "-"
    current_taskid: str = "-"
    latest_status: str = "在线"
    offline: bool = False

    @property
    def display_name(self) -> str:
        alias = self.meta.get("alias") or self.meta.get("device_name") or self.key
        model = self.meta.get("model") or self.meta.get("brand") or ""
        return f"{alias} ({model})" if model else alias


class WSServerUI(ctk.CTk):
    def __init__(self):
        super().__init__()

        self.title("多设备中控系统 v3.0")
        self.geometry("980x720")

        self.devices = {}
        self.ws_to_key = {}
        self.loop = None
        self.server_thread = None
        self.heartbeat_task = None
        self.fixed_phrases = list(DEFAULT_FIXED_PHRASES)
        self.task_queue = ["zhaohu"]
        self.saved_task_queues = []
        self.queue_state = {}
        self.reply_config_cache = self.default_reply_config()
        self.pending_ui_save = False
        self.pending_reply_push = False
        self.scheduled_tasks = []  # list of dicts: {id, label, time_str, repeat, target, mode, enabled, last_fired}
        self.global_settings_window = None
        self.scheduled_tasks_window = None
        self.scheduled_task_edit_window = None
        self.task_queue_window = None
        self.task_queue_edit_window = None
        self.phrase_window = None
        self.ai_test_window = None
        self.chat_history_window = None
        self.wechat_table_window = None
        self.config_loaded = False
        self.config_loading = False
        self.params_snapshot = self.default_task_params()
        self.conversation_dir = os.path.join(os.getcwd(), "client_logs", "conversations")
        os.makedirs(self.conversation_dir, exist_ok=True)
        self.chat_history_dir = os.path.join(os.getcwd(), "client_logs", "chat_history")
        os.makedirs(self.chat_history_dir, exist_ok=True)
        self.wechat_ids_dir = os.path.join(os.getcwd(), "client_logs", "wechat_ids")
        os.makedirs(self.wechat_ids_dir, exist_ok=True)
        self.handled_sessions_file = os.path.join(os.getcwd(), "client_logs", "handled_sessions.json")
        self.error_log_file = os.path.join(os.getcwd(), "client_logs", "ws_errors.log")

        def tk_callback_exception(exc_type, exc_value, exc_traceback):
            self.log_exception("Tk回调异常", exc_value, exc_traceback)

        self.report_callback_exception = tk_callback_exception

        self.grid_columnconfigure(1, weight=1)
        self.grid_rowconfigure(0, weight=1)

        self.frame_left = ctk.CTkScrollableFrame(self, width=310)
        self.frame_left.grid(row=0, column=0, padx=10, pady=10, sticky="nsew")
        self.frame_left.grid_columnconfigure(0, weight=1)

        ctk.CTkLabel(self.frame_left, text="【任务控制面板】", font=("Arial", 16, "bold")).grid(
            row=0, column=0, pady=(10, 5)
        )

        self.client_var = ctk.StringVar(value=ALL_DEVICES)
        self.client_dropdown = ctk.CTkOptionMenu(self.frame_left, variable=self.client_var, values=[ALL_DEVICES])
        self.client_dropdown.grid(row=1, column=0, pady=5, padx=10, sticky="ew")

        self.task_var = ctk.StringVar(value="zhaohu")
        self.task_dropdown = ctk.CTkOptionMenu(
            self.frame_left,
            variable=self.task_var,
            values=TASK_TYPES,
        )
        self.task_dropdown.grid(row=2, column=0, pady=5, padx=10, sticky="ew")

        ctk.CTkLabel(self.frame_left, text="任务参数 JSON（可留空）").grid(row=3, column=0, pady=(8, 0), padx=10, sticky="w")
        self.params_textbox = ctk.CTkTextbox(self.frame_left, height=102, font=("Consolas", 11))
        self.params_textbox.grid(row=4, column=0, pady=5, padx=10, sticky="ew")
        self.params_textbox.insert("1.0", json.dumps(self.params_snapshot, ensure_ascii=False, indent=2))
        self.params_textbox.bind("<KeyRelease>", lambda event: self.on_task_params_changed())

        self.btn_send = ctk.CTkButton(self.frame_left, text="一键下发任务", command=self.trigger_send_task)
        self.btn_send.grid(row=5, column=0, pady=(8, 4), padx=10, sticky="ew")
        self.btn_task_queue = ctk.CTkButton(self.frame_left, text="任务队列 / 顺序触发", command=self.open_task_queue_window)
        self.btn_task_queue.grid(row=6, column=0, pady=(0, 4), padx=10, sticky="ew")
        self.btn_scheduled = ctk.CTkButton(self.frame_left, text="⏰ 定时任务", command=self.open_scheduled_tasks_window)
        self.btn_scheduled.grid(row=7, column=0, pady=(0, 4), padx=10, sticky="ew")
        self.btn_wechat_table = ctk.CTkButton(self.frame_left, text="📋 微信号表格", command=self.open_wechat_table_window)
        self.btn_wechat_table.grid(row=8, column=0, pady=(0, 4), padx=10, sticky="ew")
        self.btn_chat_history = ctk.CTkButton(self.frame_left, text="💬 历史消息", command=self.open_chat_history_window)
        self.btn_chat_history.grid(row=9, column=0, pady=(0, 4), padx=10, sticky="ew")
        self.btn_global_settings = ctk.CTkButton(self.frame_left, text="全局设置", command=self.open_global_settings_window)
        self.btn_global_settings.grid(row=10, column=0, pady=(0, 4), padx=10, sticky="ew")

        self.frame_stop = ctk.CTkFrame(self.frame_left, fg_color="transparent")
        self.frame_stop.grid(row=11, column=0, pady=4, padx=10, sticky="ew")
        self.frame_stop.grid_columnconfigure((0, 1), weight=1)
        self.btn_stop_one = ctk.CTkButton(
            self.frame_stop,
            text="中断选中设备",
            fg_color="#B45309",
            hover_color="#92400E",
            command=self.trigger_stop_selected,
        )
        self.btn_stop_one.grid(row=0, column=0, padx=(0, 5), sticky="ew")
        self.btn_stop_all = ctk.CTkButton(
            self.frame_stop,
            text="中断所有设备",
            fg_color="#B91C1C",
            hover_color="#7F1D1D",
            command=self.trigger_stop_all,
        )
        self.btn_stop_all.grid(row=0, column=1, padx=(5, 0), sticky="ew")

        ctk.CTkLabel(self.frame_left, text="【在线设备列表】", font=("Arial", 13, "bold")).grid(
            row=12, column=0, pady=(8, 0)
        )

        self.device_list_frame = ctk.CTkFrame(self.frame_left)
        self.device_list_frame.grid(row=13, column=0, padx=10, pady=(4, 8), sticky="nsew")

        self.btn_toggle_server = ctk.CTkButton(
            self.frame_left,
            text=f"启动 WebSocket :{SERVER_PORT}",
            fg_color="#2FA572",
            hover_color="#107C41",
            command=self.toggle_server,
        )
        self.btn_toggle_server.grid(row=14, column=0, pady=6, padx=10, sticky="ew")

        self.btn_adb_reverse = ctk.CTkButton(
            self.frame_left,
            text="配置 ADB 反向映射",
            fg_color="#3B82F6",
            hover_color="#1D4ED8",
            command=self.configure_adb_reverse,
        )
        self.btn_adb_reverse.grid(row=15, column=0, pady=(0, 6), padx=10, sticky="ew")

        self.frame_right = ctk.CTkFrame(self)
        self.frame_right.grid(row=0, column=1, padx=10, pady=10, sticky="nsew")

        ctk.CTkLabel(self.frame_right, text="运行日志", font=("Arial", 14, "bold")).pack(pady=5)
        self.log_textbox = ctk.CTkTextbox(self.frame_right, state="disabled", font=("Consolas", 12))
        self.log_textbox.pack(expand=True, fill="both", padx=5, pady=5)

        self.config_loading = True
        initial_config = self.read_app_config()
        self.apply_app_config(initial_config)
        self.update_params_ui()
        self.update_task_queue_ui()
        self.update_reply_ui_from_config()
        self.update_phrase_summary()
        self.update_ui_state()
        self.config_loading = False
        self.config_loaded = True
        self.log(
            f"📂 已读取本地配置: {CONFIG_FILE} "
            f"mode={self.reply_config_cache.get('mode')} "
            f"endpoint={(self.reply_config_cache.get('ai') or {}).get('endpoint')} "
            f"model={(self.reply_config_cache.get('ai') or {}).get('model')} "
            f"词库={len(self.fixed_phrases)} 队列={len(self.task_queue)}"
        )
        self.save_app_config()
        self.after(100, self.toggle_server)
        self.after(10000, self._scheduled_task_tick)

    def default_reply_config(self):
        return {
            "mode": "fixed",
            "fixedText": self.fixed_phrases[0] if self.fixed_phrases else "你好呀",
            "replyText": self.fixed_phrases[0] if self.fixed_phrases else "你好呀",
            "fixedPhrases": list(self.fixed_phrases),
            "replyPhrases": list(self.fixed_phrases),
            "timeoutMs": 30000,
            "taskModes": {
                "zhaohu": "fixed",
                "reply_chats": "ai",
            },
            "sceneRules": list(DEFAULT_SCENE_RULES),
            "ai": {
                "enabled": False,
                "endpoint": DEFAULT_AI_ENDPOINT,
                "model": DEFAULT_AI_MODEL,
                "apiKey": "",
                "prompt": DEFAULT_REPLY_PROMPT,
                "timeoutMs": 30000,
            },
        }

    def default_app_config(self):
        return {
            "fixed_phrases": list(DEFAULT_FIXED_PHRASES),
            "task_queue": ["zhaohu"],
            "saved_task_queues": [],
            "reply_config": self.default_reply_config(),
            "task_params": self.default_task_params(),
            "global_settings": self.default_global_settings(),
            "scheduled_tasks": [],
        }

    def default_global_settings(self):
        return {
            "force_foreground": True,
            "share_handled_sessions": False,
            "zhaohu_min_age": 38,
            "zhaohu_max_age": 50,
            "enable_wake_silent_chats": False,
            "wake_silent_after_hours": 24,
        }

    def default_task_params(self):
        return {
            "account": "",
            "password": "",
            "hb": "",
            "tasklist": [],
            "cardList": [],
            "maxLoops": 8,
            "maxCards": 8,
            "maxRounds": 4,
            "enableReply": True,
            "replyMode": "fixed",
            "collectFirstDetail": True,
            "maxDetailItems": 1,
            "maxReturnItems": 50,
            "replyText": "你好呀",
            "replyPhrases": list(DEFAULT_FIXED_PHRASES),
            "openCardSleep": 1800,
            "afterReplySleep": 1200,
            "betweenCardSleep": 800,
        }

    def read_app_config(self):
        if not os.path.exists(CONFIG_FILE):
            return self.default_app_config()
        try:
            with open(CONFIG_FILE, "r", encoding="utf-8") as file:
                raw = json.load(file)
        except Exception as exc:
            self.log(f"⚠️ 读取本地配置失败，使用默认值: {exc}")
            return self.default_app_config()

        config = self.default_app_config()
        if isinstance(raw, dict):
            if "fixed_phrases" in raw:
                config["fixed_phrases"] = self.normalize_phrases(raw.get("fixed_phrases"))
            if "task_queue" in raw:
                task_queue = [item for item in raw.get("task_queue") or [] if item in TASK_TYPES]
                if task_queue:
                    config["task_queue"] = task_queue
            if "saved_task_queues" in raw and isinstance(raw.get("saved_task_queues"), list):
                config["saved_task_queues"] = self.normalize_saved_task_queues(raw.get("saved_task_queues"))
            if "reply_config" in raw and isinstance(raw.get("reply_config"), dict):
                config["reply_config"] = self.normalize_reply_config_value(raw.get("reply_config"))
            if "task_params" in raw and isinstance(raw.get("task_params"), dict):
                config["task_params"] = raw.get("task_params")
            if "global_settings" in raw and isinstance(raw.get("global_settings"), dict):
                config["global_settings"] = self.normalize_global_settings(raw.get("global_settings"))
            elif "global_settings" not in config:
                config["global_settings"] = self.default_global_settings()
            if "scheduled_tasks" in raw and isinstance(raw.get("scheduled_tasks"), list):
                config["scheduled_tasks"] = raw.get("scheduled_tasks")
        return config

    def normalize_global_settings(self, raw_settings):
        raw_settings = raw_settings or {}
        default_settings = self.default_global_settings()
        return {
            "force_foreground": bool(raw_settings.get("force_foreground", raw_settings.get("forceForeground", default_settings["force_foreground"]))),
            "share_handled_sessions": bool(raw_settings.get("share_handled_sessions", default_settings["share_handled_sessions"])),
            "zhaohu_min_age": self.parse_int_setting(raw_settings, ["zhaohu_min_age", "zhaohuMinAge", "sayhi_min_age", "sayhiMinAge"], default_settings["zhaohu_min_age"], 0, 120),
            "zhaohu_max_age": self.parse_int_setting(raw_settings, ["zhaohu_max_age", "zhaohuMaxAge", "sayhi_max_age", "sayhiMaxAge"], default_settings["zhaohu_max_age"], 0, 120),
            "enable_wake_silent_chats": bool(raw_settings.get("enable_wake_silent_chats", raw_settings.get("enableWakeSilentChats", default_settings["enable_wake_silent_chats"]))),
            # 下限 0：0 表示全部点开全部回复，不再按静默时长过滤。
            "wake_silent_after_hours": self.parse_int_setting(raw_settings, ["wake_silent_after_hours", "wakeSilentAfterHours"], default_settings["wake_silent_after_hours"], 0, 720),
        }

    def parse_int_setting(self, raw_settings, keys, default_value, min_value=None, max_value=None):
        value = default_value
        for key in keys:
            if key in raw_settings:
                value = raw_settings.get(key)
                break
        try:
            value = int(value)
        except (TypeError, ValueError):
            value = default_value
        if min_value is not None:
            value = max(min_value, value)
        if max_value is not None:
            value = min(max_value, value)
        return value

    def normalize_reply_config_value(self, raw_config):
        raw_config = raw_config or {}
        ai_config = raw_config.get("ai") or {}
        fixed_phrases = self.normalize_phrases(
            raw_config.get("fixedPhrases") or raw_config.get("replyPhrases") or raw_config.get("phrases"),
            raw_config.get("fixedText") or raw_config.get("replyText") or "你好呀",
        )
        fixed_text = fixed_phrases[0] if fixed_phrases else "你好呀"
        task_modes = dict(raw_config.get("taskModes") or raw_config.get("task_modes") or {})
        for task_name in TASK_TYPES:
            if task_modes.get(task_name) not in ("fixed", "ai"):
                task_modes.pop(task_name, None)
        scene_rules = []
        raw_scene_rules = raw_config.get("sceneRules") or raw_config.get("scene_rules") or DEFAULT_SCENE_RULES
        for item in raw_scene_rules or []:
            if not isinstance(item, dict):
                continue
            scene_type = str(item.get("type") or "").strip()
            if not scene_type:
                continue
            examples = item.get("examples") or []
            if isinstance(examples, str):
                examples = [line.strip() for line in examples.replace("\r\n", "\n").split("\n") if line.strip()]
            scene_rules.append({
                "type": scene_type,
                "name": str(item.get("name") or scene_type).strip(),
                "examples": [str(example).strip() for example in examples if str(example).strip()],
                "prompt": str(item.get("prompt") or "").strip(),
            })
        if not scene_rules:
            scene_rules = list(DEFAULT_SCENE_RULES)
        return {
            "mode": raw_config.get("mode") or raw_config.get("replyMode") or ("ai" if ai_config.get("enabled") else "fixed"),
            "fixedText": fixed_text,
            "replyText": fixed_text,
            "fixedPhrases": fixed_phrases,
            "replyPhrases": fixed_phrases,
            "timeoutMs": int(raw_config.get("timeoutMs") or ai_config.get("timeoutMs") or 30000),
            "taskModes": task_modes,
            "sceneRules": scene_rules,
            "ai": {
                "enabled": bool(ai_config.get("enabled") or (raw_config.get("mode") == "ai")),
                "endpoint": ai_config.get("endpoint") or DEFAULT_AI_ENDPOINT,
                "model": ai_config.get("model") or DEFAULT_AI_MODEL,
                "apiKey": ai_config.get("apiKey") or "",
                "prompt": ai_config.get("prompt") or DEFAULT_REPLY_PROMPT,
                "timeoutMs": int(ai_config.get("timeoutMs") or raw_config.get("timeoutMs") or 30000),
            },
        }

    def normalize_saved_task_queues(self, raw_queues):
        normalized = []
        seen_ids = set()
        for index, item in enumerate(raw_queues or []):
            if not isinstance(item, dict):
                continue
            tasks = [task for task in (item.get("tasks") or []) if task in TASK_TYPES]
            if not tasks:
                continue
            queue_id = str(item.get("id") or "").strip() or uuid.uuid4().hex[:8]
            while queue_id in seen_ids:
                queue_id = uuid.uuid4().hex[:8]
            seen_ids.add(queue_id)
            normalized.append({
                "id": queue_id,
                "label": str(item.get("label") or f"队列{index + 1}").strip(),
                "tasks": tasks,
                "updated_at": item.get("updated_at") or time.strftime("%Y-%m-%d %H:%M:%S"),
            })
        return normalized

    def queue_label(self, queue):
        tasks = queue.get("tasks") or []
        return f"{queue.get('label') or queue.get('id')} [{queue.get('id')}]  {' -> '.join(tasks)}"

    def get_saved_queue_options(self):
        return [self.queue_label(queue) for queue in getattr(self, "saved_task_queues", [])]

    def find_saved_queue_by_label(self, label):
        for queue in getattr(self, "saved_task_queues", []):
            if label == self.queue_label(queue) or label == queue.get("id") or label == queue.get("label"):
                return queue
        return None

    def apply_app_config(self, config):
        config = config or self.default_app_config()
        self.fixed_phrases = self.normalize_phrases(config.get("fixed_phrases") or DEFAULT_FIXED_PHRASES)
        if not self.fixed_phrases:
            self.fixed_phrases = list(DEFAULT_FIXED_PHRASES)
        self.task_queue = [item for item in (config.get("task_queue") or ["zhaohu"]) if item in TASK_TYPES] or ["zhaohu"]
        self.saved_task_queues = self.normalize_saved_task_queues(config.get("saved_task_queues"))
        if not self.saved_task_queues and self.task_queue:
            self.saved_task_queues = [{
                "id": "default",
                "label": "默认队列",
                "tasks": list(self.task_queue),
                "updated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
            }]
        self.reply_config_cache = self.normalize_reply_config_value(config.get("reply_config") or self.default_reply_config())
        self.params_snapshot = self.normalize_task_params(config.get("task_params") or {}, self.reply_config_cache)
        self.global_settings = self.normalize_global_settings(config.get("global_settings") or self.default_global_settings())
        self.scheduled_tasks = config.get("scheduled_tasks") or []

    def normalize_task_params(self, raw_params, reply_config=None):
        params = dict(self.default_task_params())
        if isinstance(raw_params, dict):
            params.update(raw_params)
        reply_config = reply_config or self.reply_config_cache or self.default_reply_config()
        params["replyMode"] = reply_config.get("mode") or "fixed"
        params["replyText"] = reply_config.get("fixedText") or "你好呀"
        params["replyPhrases"] = list(reply_config.get("fixedPhrases") or [])
        return params

    def collect_app_config(self):
        reply_config = self.reply_config_cache or self.default_reply_config()
        task_params = self.get_task_params_snapshot()
        task_params["replyMode"] = reply_config.get("mode") or "fixed"
        task_params["replyText"] = reply_config.get("fixedText") or "你好呀"
        task_params["replyPhrases"] = list(reply_config.get("fixedPhrases") or [])
        return {
            "fixed_phrases": list(self.fixed_phrases),
            "task_queue": list(self.task_queue),
            "saved_task_queues": list(getattr(self, "saved_task_queues", [])),
            "reply_config": dict(reply_config),
            "task_params": task_params,
            "global_settings": dict(getattr(self, "global_settings", self.default_global_settings())),
            "scheduled_tasks": list(getattr(self, "scheduled_tasks", [])),
        }

    def get_task_params_snapshot(self):
        if hasattr(self, "params_textbox"):
            try:
                raw = self.params_textbox.get("1.0", "end").strip()
                if raw:
                    parsed = json.loads(raw)
                    if isinstance(parsed, dict):
                        return self.normalize_task_params(parsed)
            except Exception:
                pass
        return self.normalize_task_params(self.params_snapshot or self.default_task_params())

    def save_app_config(self):
        try:
            if self.config_loaded and not self.config_loading:
                try:
                    self.reply_config_cache = self.read_reply_config()
                except Exception:
                    pass
            os.makedirs(os.path.dirname(CONFIG_FILE), exist_ok=True)
            with open(CONFIG_FILE, "w", encoding="utf-8") as file:
                json.dump(self.collect_app_config(), file, ensure_ascii=False, indent=2)
            self.log(f"💾 已保存本地配置: {os.path.basename(CONFIG_FILE)}")
            return True
        except Exception as exc:
            self.log(f"❌ 保存本地配置失败: {exc}")
            return False

    def save_app_config_snapshot(self):
        try:
            os.makedirs(os.path.dirname(CONFIG_FILE), exist_ok=True)
            with open(CONFIG_FILE, "w", encoding="utf-8") as file:
                json.dump(self.collect_app_config(), file, ensure_ascii=False, indent=2)
            self.log(f"💾 已保存本地配置: {os.path.basename(CONFIG_FILE)}")
            return True
        except Exception as exc:
            self.log(f"❌ 保存本地配置失败: {exc}")
            return False

    def schedule_config_save(self):
        if not self.config_loaded:
            return
        if self.pending_ui_save:
            return
        self.pending_ui_save = True

        def do_save():
            self.pending_ui_save = False
            self.save_app_config()

        self.after(300, do_save)

    def push_reply_config_to_targets(self, targets=None, reason="manual"):
        if not self.loop or not self.server_thread or not self.server_thread.is_alive():
            if reason == "manual":
                self.log("⚠️ WebSocket 服务未启动，回复配置已保存但未推送。")
            return False
        self.refresh_reply_config_cache()
        config = self.public_reply_config(self.reply_config_cache)
        if targets is None:
            targets = self.get_target_sessions(self.client_var.get())
        targets = [session for session in (targets or []) if session]
        if not targets:
            self.log("⚠️ 当前没有匹配的在线设备，回复配置未推送。")
            return False
        self.log(f"📣 推送回复配置 [{config.get('mode', '-')}] -> {len(targets)} 台设备 ({reason})")
        for session in targets:
            payload = {
                "type": "reply_config",
                "data": {
                    "time": time.time(),
                    "device_name": session.key,
                    **config,
                },
            }
            asyncio.run_coroutine_threadsafe(self.send_payload(session, payload), self.loop)
        if reason == "manual":
            self.log("⏳ 等待客户端回执：全局回复配置已更新")
        return True

    def public_global_settings(self):
        return dict(getattr(self, "global_settings", self.default_global_settings()))

    def push_global_settings_to_targets(self, targets=None, reason="manual"):
        if not self.loop or not self.server_thread or not self.server_thread.is_alive():
            if reason == "manual":
                self.log("⚠️ WebSocket 服务未启动，全局设置已保存但未推送。")
            return False
        settings = self.public_global_settings()
        if targets is None:
            targets = self.get_target_sessions(self.client_var.get())
        targets = [session for session in (targets or []) if session]
        if not targets:
            if reason == "manual":
                self.log("⚠️ 当前没有匹配的在线设备，全局设置已保存，设备上线后会自动同步。")
            else:
                self.log("⚠️ 当前没有匹配的在线设备，全局设置未推送。")
            return False
        self.log(
            f"⚙️ 推送全局设置 -> {len(targets)} 台设备 ({reason}) "
            f"force_foreground={settings.get('force_foreground')} "
            f"zhaohu_age={settings.get('zhaohu_min_age')}-{settings.get('zhaohu_max_age')} "
            f"wake_silent={settings.get('enable_wake_silent_chats')}/{settings.get('wake_silent_after_hours')}h"
        )
        for session in targets:
            payload = {
                "type": "global_settings",
                "data": {
                    "time": time.time(),
                    "device_name": session.key,
                    **settings,
                },
            }
            asyncio.run_coroutine_threadsafe(self.send_payload(session, payload), self.loop)
        return True

    def schedule_reply_config_push(self, reason="auto"):
        if not self.config_loaded or self.config_loading:
            return
        if self.pending_reply_push:
            return
        self.pending_reply_push = True

        def do_push():
            self.pending_reply_push = False
            self.push_reply_config_to_targets(reason=reason)

        self.after(500, do_push)

    def on_task_params_changed(self):
        if self.config_loading:
            return
        try:
            raw = self.params_textbox.get("1.0", "end").strip()
            if raw:
                parsed = json.loads(raw)
                if isinstance(parsed, dict):
                    self.params_snapshot = self.normalize_task_params(parsed)
        except Exception:
            pass
        self.schedule_config_save()

    def on_reply_config_changed(self):
        if self.config_loading:
            return
        try:
            self.reply_config_cache = self.read_reply_config()
            self.update_phrase_summary()
        except Exception:
            pass
        if self.global_settings_window is not None:
            try:
                if self.global_settings_window.winfo_exists():
                    return
            except Exception:
                pass
        self.schedule_config_save()
        self.schedule_reply_config_push()

    def normalize_phrases(self, raw_value, fallback_value=None):
        if isinstance(raw_value, str):
            candidates = raw_value.replace("\r\n", "\n").replace("\r", "\n").split("\n")
        elif isinstance(raw_value, list):
            candidates = raw_value
        else:
            candidates = []
        phrases = []
        seen = set()
        for item in candidates:
            phrase = str(item).strip()
            if not phrase or phrase in seen:
                continue
            seen.add(phrase)
            phrases.append(phrase)
        if not phrases and fallback_value is not None:
            fallback_phrase = str(fallback_value).strip()
            if fallback_phrase:
                phrases.append(fallback_phrase)
        return phrases

    def update_phrase_summary(self):
        if not hasattr(self, "phrase_summary_var"):
            return
        preview = " / ".join(self.fixed_phrases[:2])
        if len(self.fixed_phrases) > 2:
            preview += " ..."
        self.phrase_summary_var.set(f"固定词库：{len(self.fixed_phrases)} 条；随机发送。{preview}")

    def update_reply_ui_from_config(self):
        if not hasattr(self, "reply_mode_var"):
            return
        config = self.reply_config_cache or self.default_reply_config()
        self.reply_mode_var.set(config.get("mode") or "fixed")
        if hasattr(self, "ai_endpoint_entry"):
            self.ai_endpoint_entry.delete(0, "end")
            self.ai_endpoint_entry.insert(0, (config.get("ai") or {}).get("endpoint") or DEFAULT_AI_ENDPOINT)
        if hasattr(self, "ai_model_entry"):
            self.ai_model_entry.delete(0, "end")
            self.ai_model_entry.insert(0, (config.get("ai") or {}).get("model") or DEFAULT_AI_MODEL)
        if hasattr(self, "ai_api_key_entry"):
            self.ai_api_key_entry.delete(0, "end")
            self.ai_api_key_entry.insert(0, (config.get("ai") or {}).get("apiKey") or "")
        if hasattr(self, "ai_prompt_textbox"):
            self.ai_prompt_textbox.delete("1.0", "end")
            self.ai_prompt_textbox.insert("1.0", (config.get("ai") or {}).get("prompt") or DEFAULT_REPLY_PROMPT)
        if hasattr(self, "task_mode_vars"):
            for task_name, var in self.task_mode_vars.items():
                var.set((config.get("taskModes") or {}).get(task_name) or ("ai" if task_name == "reply_chats" else "fixed"))
        if hasattr(self, "scene_rules_working"):
            self.scene_rules_working = [dict(item) for item in (config.get("sceneRules") or DEFAULT_SCENE_RULES)]

    def collect_task_modes_from_ui(self):
        if hasattr(self, "task_mode_vars"):
            task_modes = {}
            for task_name, var in self.task_mode_vars.items():
                value = var.get().strip().lower()
                if value in ("fixed", "ai"):
                    task_modes[task_name] = value
            self.task_modes_working = task_modes
        return dict(getattr(self, "task_modes_working", {}) or {})

    def collect_scene_rules_from_ui(self):
        if hasattr(self, "scene_rules_editor") and self.scene_rules_editor:
            rules = []
            for editor in self.scene_rules_editor:
                try:
                    scene_type = editor["type_var"].get().strip()
                    examples_raw = editor["examples_var"].get().strip()
                    prompt_value = editor["prompt_box"].get("1.0", "end").strip()
                except Exception:
                    continue
                examples = [item.strip() for item in examples_raw.replace("，", ",").split(",") if item.strip()]
                if scene_type:
                    rules.append({
                        "type": scene_type,
                        "name": scene_type,
                        "examples": examples,
                        "prompt": prompt_value,
                    })
            self.scene_rules_working = rules
        return [dict(item) for item in (getattr(self, "scene_rules_working", None) or DEFAULT_SCENE_RULES)]

    def open_task_reply_modes_window(self):
        self.collect_task_modes_from_ui()
        parent_window = self.global_settings_window if getattr(self, "global_settings_window", None) else self
        window = ctk.CTkToplevel(parent_window)
        window.title("任务回复模式")
        self.show_child_window(window, 520, 430)
        try:
            window.transient(parent_window)
            self.bring_window_to_front(window)
        except Exception:
            pass
        window.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(window, text="每个任务可单独选择固定回复或 AI 回复。", anchor="w").grid(
            row=0, column=0, padx=14, pady=(14, 8), sticky="ew"
        )
        frame = ctk.CTkFrame(window, fg_color="transparent")
        frame.grid(row=1, column=0, padx=14, pady=4, sticky="ew")
        frame.grid_columnconfigure((0, 1), weight=1)
        self.task_mode_vars = {}
        task_modes = getattr(self, "task_modes_working", {}) or {}
        for index, task_name in enumerate(TASK_TYPES):
            row = index // 2
            col = index % 2
            cell = ctk.CTkFrame(frame, fg_color="transparent")
            cell.grid(row=row, column=col, padx=4, pady=4, sticky="ew")
            cell.grid_columnconfigure(1, weight=1)
            ctk.CTkLabel(cell, text=task_name, anchor="w").grid(row=0, column=0, padx=(0, 6), sticky="w")
            var = ctk.StringVar(value=task_modes.get(task_name) or ("ai" if task_name == "reply_chats" else "fixed"))
            self.task_mode_vars[task_name] = var
            ctk.CTkOptionMenu(cell, variable=var, values=["fixed", "ai"], width=90).grid(row=0, column=1, sticky="ew")

        def save_modes():
            self.task_modes_working = self.collect_task_modes_from_ui()
            self.on_reply_config_changed()
            self.safe_destroy_window(window)

        ctk.CTkButton(window, text="保存", command=save_modes).grid(row=2, column=0, padx=14, pady=(12, 14), sticky="ew")
        window.protocol("WM_DELETE_WINDOW", save_modes)

    def open_scene_reply_rules_window(self):
        self.collect_scene_rules_from_ui()
        parent_window = self.global_settings_window if getattr(self, "global_settings_window", None) else self
        window = ctk.CTkToplevel(parent_window)
        window.title("AI 场景回复表")
        self.show_child_window(window, 820, 720)
        try:
            window.transient(parent_window)
            self.bring_window_to_front(window)
        except Exception:
            pass
        window.grid_columnconfigure(0, weight=1)
        window.grid_rowconfigure(2, weight=1)
        ctk.CTkLabel(window, text="AI 会根据判断说明匹配/判断场景，再使用该场景 Prompt 回复。", anchor="w").grid(
            row=0, column=0, padx=14, pady=(14, 4), sticky="ew"
        )
        self.scene_rules_editor = []
        frame = ctk.CTkScrollableFrame(window)
        frame.grid(row=2, column=0, padx=14, pady=6, sticky="nsew")
        frame.grid_columnconfigure(0, weight=1)

        def collect_rules():
            rules = []
            for editor in self.scene_rules_editor:
                scene_type = editor["type_var"].get().strip()
                examples_raw = editor["examples_var"].get().strip()
                prompt_value = editor["prompt_box"].get("1.0", "end").strip()
                examples = [item.strip() for item in examples_raw.replace("，", ",").split(",") if item.strip()]
                if scene_type:
                    rules.append({"type": scene_type, "name": scene_type, "examples": examples, "prompt": prompt_value})
            return rules

        def render_rules():
            self.clear_container(frame)
            self.scene_rules_editor = []
            rules = getattr(self, "scene_rules_working", None) or list(DEFAULT_SCENE_RULES)
            for index, rule in enumerate(rules):
                card = ctk.CTkFrame(frame)
                card.grid(row=index, column=0, padx=4, pady=7, sticky="ew")
                card.grid_columnconfigure((0, 1), weight=1)
                ctk.CTkLabel(card, text="场景类型", anchor="w").grid(row=0, column=0, padx=8, pady=(8, 0), sticky="ew")
                ctk.CTkLabel(card, text="判断说明", anchor="w").grid(row=0, column=1, padx=8, pady=(8, 0), sticky="ew")
                type_var = ctk.StringVar(value=rule.get("type") or rule.get("name") or "")
                examples_var = ctk.StringVar(value="，".join(rule.get("examples") or []))
                ctk.CTkEntry(card, textvariable=type_var).grid(row=1, column=0, padx=8, pady=4, sticky="ew")
                ctk.CTkEntry(card, textvariable=examples_var).grid(row=1, column=1, padx=8, pady=4, sticky="ew")
                ctk.CTkLabel(card, text="该场景回复 Prompt", anchor="w").grid(row=2, column=0, columnspan=2, padx=8, pady=(6, 0), sticky="ew")
                prompt_box = ctk.CTkTextbox(card, height=90, font=("Consolas", 10))
                prompt_box.grid(row=3, column=0, columnspan=2, padx=8, pady=(2, 8), sticky="ew")
                prompt_box.insert("1.0", rule.get("prompt") or "")
                def remove_rule(idx=index):
                    current = collect_rules()
                    if idx < len(current):
                        current.pop(idx)
                    self.scene_rules_working = current
                    render_rules()
                ctk.CTkButton(card, text="删除", width=70, command=remove_rule).grid(row=1, column=2, padx=8, pady=4, sticky="e")
                self.scene_rules_editor.append({"type_var": type_var, "examples_var": examples_var, "prompt_box": prompt_box})

        def add_rule():
            current = collect_rules()
            current.append({"type": "新场景", "name": "新场景", "examples": [], "prompt": ""})
            self.scene_rules_working = current
            render_rules()

        def save_rules():
            rules = collect_rules()
            self.scene_rules_working = rules or list(DEFAULT_SCENE_RULES)
            self.on_reply_config_changed()
            self.scene_rules_editor = []
            self.safe_destroy_window(window)

        action_frame = ctk.CTkFrame(window, fg_color="transparent")
        action_frame.grid(row=3, column=0, padx=14, pady=(6, 14), sticky="ew")
        action_frame.grid_columnconfigure((0, 1), weight=1)
        ctk.CTkButton(action_frame, text="+ 新增场景", command=add_rule).grid(row=0, column=0, padx=(0, 5), sticky="ew")
        ctk.CTkButton(action_frame, text="保存", command=save_rules).grid(row=0, column=1, padx=(5, 0), sticky="ew")
        render_rules()
        window.protocol("WM_DELETE_WINDOW", save_rules)

    def update_task_queue_ui(self):
        if not hasattr(self, "task_var"):
            return
        if self.task_var.get() not in TASK_TYPES:
            self.task_var.set(self.task_queue[0] if self.task_queue else TASK_TYPES[0])

    def update_params_ui(self):
        if not hasattr(self, "params_textbox"):
            return
        self.params_textbox.delete("1.0", "end")
        self.params_textbox.insert("1.0", json.dumps(self.normalize_task_params(self.params_snapshot or self.default_task_params()), ensure_ascii=False, indent=2))

    def open_global_settings_window(self):
        existing = getattr(self, "global_settings_window", None)
        if existing is not None:
            try:
                if existing.winfo_exists():
                    self.bring_window_to_front(existing)
                    return
            except Exception:
                self.global_settings_window = None

        window = ctk.CTkToplevel(self)
        self.global_settings_window = window
        window.title("全局设置")
        self.update_idletasks()
        x = self.winfo_x() + max(40, int((self.winfo_width() - 860) / 2))
        y = self.winfo_y() + max(40, int((self.winfo_height() - 860) / 2))
        window.geometry(f"860x860+{x}+{y}")
        window.minsize(520, 420)
        window.resizable(True, True)
        try:
            window.transient(self)
        except Exception:
            pass
        self.bring_window_to_front(window)
        window.grid_columnconfigure(0, weight=1)
        window.grid_rowconfigure(0, weight=1)
        content = ctk.CTkScrollableFrame(window)
        content.grid(row=0, column=0, padx=10, pady=(10, 4), sticky="nsew")
        content.grid_columnconfigure(0, weight=1)

        settings = self.global_settings if hasattr(self, "global_settings") else self.default_global_settings()
        force_var = ctk.BooleanVar(value=bool(settings.get("force_foreground", True)))
        share_var = ctk.BooleanVar(value=bool(settings.get("share_handled_sessions", False)))
        wake_silent_var = ctk.BooleanVar(value=bool(settings.get("enable_wake_silent_chats", False)))
        zhaohu_min_age_var = ctk.StringVar(value=str(settings.get("zhaohu_min_age", 38)))
        zhaohu_max_age_var = ctk.StringVar(value=str(settings.get("zhaohu_max_age", 50)))
        wake_silent_hours_var = ctk.StringVar(value=str(settings.get("wake_silent_after_hours", 24)))

        ctk.CTkLabel(content, text="【全局设置】", font=("Arial", 15, "bold")).grid(
            row=0, column=0, padx=14, pady=(14, 8), sticky="w"
        )
        ctk.CTkCheckBox(content, text="任务启动时强制 app 在前台", variable=force_var).grid(
            row=1, column=0, padx=14, pady=8, sticky="w"
        )
        ctk.CTkLabel(
            content,
            text="开启后，客户端会先尝试把陌陌拉回前台，再执行 zhaohu / reply_chats 等任务。",
            wraplength=760,
            justify="left",
        ).grid(row=2, column=0, padx=14, pady=(2, 8), sticky="w")
        ctk.CTkCheckBox(content, text="共享已回复会话（多设备不重复回复同一人）", variable=share_var).grid(
            row=3, column=0, padx=14, pady=8, sticky="w"
        )
        ctk.CTkLabel(
            content,
            text="开启后，所有设备共用一份已回复名单；关闭则每台设备独立记录。",
            wraplength=760,
            justify="left",
        ).grid(row=4, column=0, padx=14, pady=(2, 12), sticky="w")

        age_frame = ctk.CTkFrame(content, fg_color="transparent")
        age_frame.grid(row=5, column=0, padx=14, pady=(4, 12), sticky="ew")
        age_frame.grid_columnconfigure((1, 3), weight=1)
        ctk.CTkLabel(age_frame, text="招呼年龄限制").grid(row=0, column=0, padx=(0, 8), pady=4, sticky="w")
        ctk.CTkEntry(age_frame, textvariable=zhaohu_min_age_var, width=90, placeholder_text="最小").grid(row=0, column=1, padx=(0, 10), pady=4, sticky="ew")
        ctk.CTkLabel(age_frame, text="到").grid(row=0, column=2, padx=(0, 10), pady=4, sticky="w")
        ctk.CTkEntry(age_frame, textvariable=zhaohu_max_age_var, width=90, placeholder_text="最大").grid(row=0, column=3, padx=(0, 0), pady=4, sticky="ew")
        ctk.CTkLabel(
            content,
            text="默认 38-50；招呼列表/卡片识别到年龄不在范围内会直接跳过，不进入回复。",
            wraplength=760,
            justify="left",
        ).grid(row=6, column=0, padx=14, pady=(0, 12), sticky="w")

        wake_frame = ctk.CTkFrame(content, fg_color="transparent")
        wake_frame.grid(row=7, column=0, padx=14, pady=(4, 12), sticky="ew")
        wake_frame.grid_columnconfigure(2, weight=1)
        ctk.CTkCheckBox(wake_frame, text="允许沉默会话唤醒兜底", variable=wake_silent_var).grid(
            row=0, column=0, padx=(0, 10), pady=4, sticky="w"
        )
        ctk.CTkLabel(wake_frame, text="超过").grid(row=0, column=1, padx=(0, 8), pady=4, sticky="w")
        ctk.CTkEntry(wake_frame, textvariable=wake_silent_hours_var, width=90, placeholder_text="小时").grid(
            row=0, column=2, padx=(0, 8), pady=4, sticky="ew"
        )
        ctk.CTkLabel(wake_frame, text="小时未回复才唤醒（填 0 = 全部点开全部回复）").grid(row=0, column=3, padx=(0, 0), pady=4, sticky="w")
        ctk.CTkLabel(
            content,
            text="关闭时：当前页没采到对方新消息就不回复；开启后：会话列表时间超过阈值时，允许用列表最后一句/历史上下文做一次唤醒。",
            wraplength=760,
            justify="left",
        ).grid(row=8, column=0, padx=14, pady=(0, 12), sticky="w")

        # 全局回复配置
        ctk.CTkLabel(content, text="【全局回复配置】", font=("Arial", 15, "bold")).grid(
            row=9, column=0, padx=14, pady=(8, 4), sticky="w"
        )
        config = self.reply_config_cache or self.default_reply_config()
        self.reply_mode_var = ctk.StringVar(value=config.get("mode") or "fixed")
        self.reply_mode_menu = ctk.CTkOptionMenu(
            content,
            variable=self.reply_mode_var,
            values=["fixed", "ai"],
        )
        self.reply_mode_menu.grid(row=10, column=0, padx=14, pady=4, sticky="ew")
        self.reply_mode_var.trace_add("write", lambda *args: self.on_reply_config_changed())

        self.phrase_summary_var = ctk.StringVar(value="")
        self.phrase_summary_label = ctk.CTkLabel(content, textvariable=self.phrase_summary_var, anchor="w")
        self.phrase_summary_label.grid(row=11, column=0, padx=14, pady=4, sticky="ew")

        ctk.CTkButton(content, text="打开固定词库", command=self.open_phrase_window).grid(
            row=12, column=0, padx=14, pady=4, sticky="ew"
        )

        self.ai_endpoint_entry = ctk.CTkEntry(content, placeholder_text="AI Base URL")
        self.ai_endpoint_entry.grid(row=13, column=0, padx=14, pady=4, sticky="ew")
        self.ai_endpoint_entry.insert(0, (config.get("ai") or {}).get("endpoint") or DEFAULT_AI_ENDPOINT)
        self.ai_endpoint_entry.bind("<KeyRelease>", lambda event: self.on_reply_config_changed())

        self.ai_model_entry = ctk.CTkEntry(content, placeholder_text="AI Model")
        self.ai_model_entry.grid(row=14, column=0, padx=14, pady=4, sticky="ew")
        self.ai_model_entry.insert(0, (config.get("ai") or {}).get("model") or DEFAULT_AI_MODEL)
        self.ai_model_entry.bind("<KeyRelease>", lambda event: self.on_reply_config_changed())

        self.ai_api_key_entry = ctk.CTkEntry(content, placeholder_text="API Key，留空读取 OPENAI_API_KEY", show="*")
        self.ai_api_key_entry.grid(row=15, column=0, padx=14, pady=4, sticky="ew")
        self.ai_api_key_entry.insert(0, (config.get("ai") or {}).get("apiKey") or "")
        self.ai_api_key_entry.bind("<KeyRelease>", lambda event: self.on_reply_config_changed())

        self.ai_prompt_textbox = ctk.CTkTextbox(content, height=120, font=("Consolas", 10))
        self.ai_prompt_textbox.grid(row=16, column=0, padx=14, pady=4, sticky="ew")
        self.ai_prompt_textbox.insert("1.0", (config.get("ai") or {}).get("prompt") or DEFAULT_REPLY_PROMPT)
        self.ai_prompt_textbox.bind("<KeyRelease>", lambda event: self.on_reply_config_changed())

        config_buttons_frame = ctk.CTkFrame(content, fg_color="transparent")
        config_buttons_frame.grid(row=17, column=0, padx=14, pady=(10, 4), sticky="ew")
        config_buttons_frame.grid_columnconfigure((0, 1), weight=1)
        self.task_modes_working = dict(config.get("taskModes") or {})
        self.scene_rules_working = [dict(item) for item in (config.get("sceneRules") or DEFAULT_SCENE_RULES)]
        ctk.CTkButton(config_buttons_frame, text="编辑任务回复模式", command=self.open_task_reply_modes_window).grid(
            row=0, column=0, padx=(0, 5), sticky="ew"
        )
        ctk.CTkButton(config_buttons_frame, text="编辑 AI 场景回复表", command=self.open_scene_reply_rules_window).grid(
            row=0, column=1, padx=(5, 0), sticky="ew"
        )

        btn_frame = ctk.CTkFrame(window, fg_color="transparent")
        btn_frame.grid(row=1, column=0, padx=10, pady=(4, 10), sticky="ew")
        btn_frame.grid_columnconfigure((0, 1, 2), weight=1)
        ctk.CTkButton(btn_frame, text="推送回复配置", command=self.trigger_push_reply_config).grid(
            row=0, column=0, padx=(0, 5), sticky="ew"
        )
        ctk.CTkButton(btn_frame, text="测试 AI", command=self.trigger_test_ai_reply).grid(
            row=0, column=1, padx=5, sticky="ew"
        )

        self.update_phrase_summary()

        def save():
            try:
                zhaohu_min_age = max(0, min(120, int(zhaohu_min_age_var.get().strip() or "38")))
                zhaohu_max_age = max(0, min(120, int(zhaohu_max_age_var.get().strip() or "50")))
                wake_silent_hours = max(0, min(720, int(wake_silent_hours_var.get().strip() or "24")))
                if zhaohu_min_age > zhaohu_max_age:
                    zhaohu_min_age, zhaohu_max_age = zhaohu_max_age, zhaohu_min_age
            except ValueError:
                self.log("⚠️ 招呼年龄限制和沉默唤醒小时数必须是数字")
                return
            self.global_settings = {
                "force_foreground": bool(force_var.get()),
                "share_handled_sessions": bool(share_var.get()),
                "zhaohu_min_age": zhaohu_min_age,
                "zhaohu_max_age": zhaohu_max_age,
                "enable_wake_silent_chats": bool(wake_silent_var.get()),
                "wake_silent_after_hours": wake_silent_hours,
            }
            try:
                self.reply_config_cache = self.read_reply_config()
            except Exception:
                pass
            self.save_app_config()
            self.global_settings_window = None
            window.destroy()

        def on_close():
            try:
                self.reply_config_cache = self.read_reply_config()
            except Exception:
                pass
            self.save_app_config()
            self.global_settings_window = None
            window.destroy()

        ctk.CTkButton(btn_frame, text="保存并关闭", command=save).grid(
            row=0, column=2, padx=(5, 0), sticky="ew"
        )
        window.bind(
            "<Destroy>",
            lambda event: setattr(self, "global_settings_window", None) if event.widget is window else None
        )
        window.protocol("WM_DELETE_WINDOW", on_close)

    def open_phrase_window(self):
        if self.reuse_window("phrase_window"):
            return
        window = ctk.CTkToplevel(self)
        self.phrase_window = window
        window.title("固定回复词库")
        width = 620
        height = 520
        try:
            self.update_idletasks()
            x = self.winfo_x() + max(40, int((self.winfo_width() - width) / 2))
            y = self.winfo_y() + max(40, int((self.winfo_height() - height) / 2))
            window.geometry(f"{width}x{height}+{x}+{y}")
        except Exception:
            window.geometry(f"{width}x{height}")
        try:
            window.transient(self)
            self.bring_window_to_front(window)
        except Exception:
            pass
        window.grid_columnconfigure(0, weight=1)
        window.grid_rowconfigure(1, weight=1)
        window.bind(
            "<Destroy>",
            lambda event: setattr(self, "phrase_window", None) if event.widget is window else None
        )

        ctk.CTkLabel(window, text="每行一句；fixed 模式会随机选一条发送，AI 失败时也会随机兜底。").grid(
            row=0, column=0, padx=12, pady=(12, 6), sticky="w"
        )
        textbox = ctk.CTkTextbox(window, font=("Consolas", 13))
        textbox.grid(row=1, column=0, padx=12, pady=6, sticky="nsew")
        textbox.insert("1.0", "\n".join(self.fixed_phrases))

        button_frame = ctk.CTkFrame(window, fg_color="transparent")
        button_frame.grid(row=2, column=0, padx=12, pady=(6, 12), sticky="ew")
        button_frame.grid_columnconfigure((0, 1, 2, 3), weight=1)

        def load_from_file():
            path = filedialog.askopenfilename(
                parent=window,
                title="导入固定回复词库",
                filetypes=[("Text/JSON", "*.txt *.json"), ("All files", "*.*")],
            )
            if not path:
                return
            try:
                with open(path, "r", encoding="utf-8") as file:
                    content = file.read()
                phrases = None
                if path.lower().endswith(".json"):
                    parsed = json.loads(content)
                    if isinstance(parsed, dict):
                        phrases = parsed.get("phrases") or parsed.get("fixedPhrases") or parsed.get("replyPhrases")
                    else:
                        phrases = parsed
                phrases = self.normalize_phrases(phrases if phrases is not None else content)
                if not phrases:
                    self.log("⚠️ 导入词库为空，未更新。")
                    return
                textbox.delete("1.0", "end")
                textbox.insert("1.0", "\n".join(phrases))
                self.log(f"📥 已导入固定词库: {os.path.basename(path)}，{len(phrases)} 条")
            except Exception as exc:
                self.log(f"❌ 导入词库失败: {exc}")

        def apply_phrases(close_after=False):
            phrases = self.normalize_phrases(textbox.get("1.0", "end"))
            if not phrases:
                self.log("⚠️ 固定词库不能为空，至少保留一条。")
                return
            self.fixed_phrases = phrases
            self.refresh_reply_config_cache()
            self.update_phrase_summary()
            self.log(f"✅ 固定词库已更新: {len(phrases)} 条")
            self.save_app_config()
            if close_after:
                window.destroy()

        def reset_default():
            textbox.delete("1.0", "end")
            textbox.insert("1.0", "\n".join(DEFAULT_FIXED_PHRASES))

        ctk.CTkButton(button_frame, text="导入 txt/json", command=load_from_file).grid(row=0, column=0, padx=4, sticky="ew")
        ctk.CTkButton(button_frame, text="恢复默认", command=reset_default).grid(row=0, column=1, padx=4, sticky="ew")
        ctk.CTkButton(button_frame, text="保存", command=lambda: apply_phrases(False)).grid(row=0, column=2, padx=4, sticky="ew")
        ctk.CTkButton(button_frame, text="保存并关闭", command=lambda: apply_phrases(True)).grid(row=0, column=3, padx=4, sticky="ew")
        window.protocol("WM_DELETE_WINDOW", lambda: apply_phrases(True))

    def show_child_window(self, window, width, height, transient=True):
        try:
            self.update_idletasks()
            x = self.winfo_x() + max(40, int((self.winfo_width() - width) / 2))
            y = self.winfo_y() + max(40, int((self.winfo_height() - height) / 2))
            window.geometry(f"{width}x{height}+{x}+{y}")
            window.minsize(min(width, 520), min(height, 420))
            window.resizable(True, True)
            if transient:
                window.transient(self)
            self.bring_window_to_front(window)
        except Exception:
            window.geometry(f"{width}x{height}")
            window.resizable(True, True)

    def bring_window_to_front(self, window):
        try:
            window.deiconify()
        except Exception:
            pass
        try:
            window.update_idletasks()
            window.lift()
            window.focus_set()
        except Exception:
            try:
                window.focus_set()
            except Exception:
                pass

    def reuse_window(self, attr_name):
        window = getattr(self, attr_name, None)
        if window is None:
            return False
        try:
            if window.winfo_exists():
                self.bring_window_to_front(window)
                return True
        except Exception:
            pass
        setattr(self, attr_name, None)
        return False

    def setup_modal_window(self, window, parent, on_close=None):
        try:
            window.transient(parent)
        except Exception:
            pass
        try:
            window.grab_set()
        except Exception:
            pass
        self.bring_window_to_front(window)

        def close_modal():
            try:
                window.grab_release()
            except Exception:
                pass
            if on_close:
                on_close()
            else:
                window.destroy()

        window.protocol("WM_DELETE_WINDOW", close_modal)
        return close_modal

    def toggle_window_zoom(self, window, default_geometry=None):
        try:
            if getattr(window, "_is_zoomed", False):
                if default_geometry:
                    window.geometry(default_geometry)
                else:
                    window.state("normal")
                window._is_zoomed = False
                return
            window._normal_geometry = window.geometry()
            try:
                window.state("zoomed")
            except Exception:
                sw = window.winfo_screenwidth()
                sh = window.winfo_screenheight()
                window.geometry(f"{sw}x{sh}+0+0")
            window._is_zoomed = True
        except Exception as exc:
            self.log(f"⚠️ 窗口缩放失败: {exc}")

    def safe_destroy_widget(self, widget):
        try:
            widget.destroy()
        except AttributeError as exc:
            if "_font" not in str(exc):
                raise
            try:
                widget.grid_forget()
            except Exception:
                pass
        except Exception:
            try:
                widget.grid_forget()
            except Exception:
                pass

    def clear_container(self, container):
        for widget in list(container.winfo_children()):
            self.safe_destroy_widget(widget)

    def safe_destroy_window(self, window):
        try:
            window.destroy()
        except AttributeError as exc:
            if "_font" not in str(exc):
                raise
            try:
                window.withdraw()
            except Exception:
                pass

        except Exception:
            try:
                window.withdraw()
            except Exception:
                pass

    def open_task_queue_window(self):
        if self.reuse_window("task_queue_window"):
            return
        window = ctk.CTkToplevel(self)
        self.task_queue_window = window
        window.title("队列任务管理")
        self.show_child_window(window, 640, 520)
        window.bind(
            "<Destroy>",
            lambda event: setattr(self, "task_queue_window", None) if event.widget is window else None
        )
        window.grid_columnconfigure(0, weight=1)
        window.grid_rowconfigure(1, weight=1)

        def close_queue_window():
            if getattr(self, "task_queue_edit_window", None) is not None:
                try:
                    if self.task_queue_edit_window.winfo_exists():
                        self.task_queue_edit_window.destroy()
                except Exception:
                    pass
                self.task_queue_edit_window = None
            self.task_queue_window = None
            window.destroy()

        ctk.CTkLabel(window, text="先管理队列任务；新增/编辑时再进入队列内容编辑。定时任务只选择这里保存的队列。", anchor="w").grid(
            row=0, column=0, padx=12, pady=(12, 6), sticky="w"
        )
        list_frame = ctk.CTkScrollableFrame(window)
        list_frame.grid(row=1, column=0, padx=12, pady=6, sticky="nsew")
        list_frame.grid_columnconfigure(0, weight=1)

        selected_index = {"value": None}

        def render_queue_list():
            self.clear_container(list_frame)
            queues = getattr(self, "saved_task_queues", [])
            if not queues:
                ctk.CTkLabel(list_frame, text="暂无队列任务，请点击新增。", text_color="gray").grid(
                    row=0, column=0, padx=8, pady=12, sticky="ew"
                )
                return
            for index, queue in enumerate(queues):
                color = "#1F6AA5" if selected_index["value"] == index else "transparent"
                text = f"{index + 1}. {queue.get('label')}  id={queue.get('id')}\n{' -> '.join(queue.get('tasks') or [])}"
                row_frame = ctk.CTkFrame(list_frame, fg_color=color)
                row_frame.grid(row=index, column=0, padx=4, pady=4, sticky="ew")
                row_frame.grid_columnconfigure(0, weight=1)
                label = ctk.CTkLabel(row_frame, text=text, anchor="w", justify="left")
                label.grid(row=0, column=0, padx=8, pady=6, sticky="ew")
                row_frame.bind("<Button-1>", lambda _event, idx=index: select_queue(idx))
                label.bind("<Button-1>", lambda _event, idx=index: select_queue(idx))

        def select_queue(index):
            selected_index["value"] = index
            render_queue_list()

        def selected_queue():
            idx = selected_index["value"]
            queues = getattr(self, "saved_task_queues", [])
            if idx is None or idx < 0 or idx >= len(queues):
                return None, None
            return idx, queues[idx]

        def open_queue_editor(existing=None, edit_idx=None):
            if self.reuse_window("task_queue_edit_window"):
                return
            dlg = ctk.CTkToplevel(window)
            self.task_queue_edit_window = dlg
            dlg.title("编辑队列任务" if existing else "新增队列任务")
            self.show_child_window(dlg, 540, 540)
            self.setup_modal_window(dlg, window, on_close=lambda: close_queue_editor())
            dlg.bind(
                "<Destroy>",
                lambda event: setattr(self, "task_queue_edit_window", None) if event.widget is dlg else None
            )
            dlg.grid_columnconfigure(0, weight=1)
            dlg.grid_rowconfigure(2, weight=1)

            def close_queue_editor():
                try:
                    dlg.grab_release()
                except Exception:
                    pass
                self.task_queue_edit_window = None
                dlg.destroy()

            name_frame = ctk.CTkFrame(dlg, fg_color="transparent")
            name_frame.grid(row=0, column=0, padx=12, pady=(12, 6), sticky="ew")
            name_frame.grid_columnconfigure(1, weight=1)
            ctk.CTkLabel(name_frame, text="名称").grid(row=0, column=0, padx=(0, 6), sticky="w")
            label_var = ctk.StringVar(value=(existing or {}).get("label", ""))
            ctk.CTkEntry(name_frame, textvariable=label_var).grid(row=0, column=1, sticky="ew")

            tips_text = f"id: {(existing or {}).get('id', '保存后自动生成')}"
            ctk.CTkLabel(dlg, text=tips_text, anchor="w", text_color="gray").grid(row=1, column=0, padx=12, pady=(0, 4), sticky="w")

            queue_items = list((existing or {}).get("tasks") or (self.task_queue if not existing else []))
            item_frame = ctk.CTkScrollableFrame(dlg)
            item_frame.grid(row=2, column=0, padx=12, pady=6, sticky="nsew")
            item_frame.grid_columnconfigure(0, weight=1)
            selected_item = {"value": None}

            def render_items():
                self.clear_container(item_frame)
                if not queue_items:
                    ctk.CTkLabel(item_frame, text="队列为空，请添加任务。", text_color="gray").grid(row=0, column=0, pady=12, sticky="ew")
                    return
                for index, task_name in enumerate(queue_items):
                    color = "#1F6AA5" if selected_item["value"] == index else "transparent"
                    row_frame = ctk.CTkFrame(item_frame, fg_color=color)
                    row_frame.grid(row=index, column=0, padx=4, pady=3, sticky="ew")
                    row_frame.grid_columnconfigure(0, weight=1)
                    label = ctk.CTkLabel(row_frame, text=f"{index + 1}. {task_name}", anchor="w")
                    label.grid(row=0, column=0, padx=8, pady=6, sticky="ew")
                    row_frame.bind("<Button-1>", lambda _event, idx=index: select_item(idx))
                    label.bind("<Button-1>", lambda _event, idx=index: select_item(idx))

            def select_item(index):
                selected_item["value"] = index
                render_items()

            control_frame = ctk.CTkFrame(dlg, fg_color="transparent")
            control_frame.grid(row=3, column=0, padx=12, pady=6, sticky="ew")
            control_frame.grid_columnconfigure((0, 1, 2), weight=1)
            task_to_add = ctk.StringVar(value=self.task_var.get() if self.task_var.get() in TASK_TYPES else TASK_TYPES[0])
            ctk.CTkOptionMenu(control_frame, variable=task_to_add, values=TASK_TYPES).grid(row=0, column=0, padx=4, pady=4, sticky="ew")

            def add_item():
                queue_items.append(task_to_add.get())
                selected_item["value"] = len(queue_items) - 1
                render_items()

            def delete_item():
                idx = selected_item["value"]
                if idx is None or idx < 0 or idx >= len(queue_items):
                    return
                queue_items.pop(idx)
                selected_item["value"] = min(idx, len(queue_items) - 1) if queue_items else None
                render_items()

            ctk.CTkButton(control_frame, text="添加", command=add_item).grid(row=0, column=1, padx=4, pady=4, sticky="ew")
            ctk.CTkButton(control_frame, text="删除", command=delete_item).grid(row=0, column=2, padx=4, pady=4, sticky="ew")

            move_frame = ctk.CTkFrame(dlg, fg_color="transparent")
            move_frame.grid(row=4, column=0, padx=12, pady=6, sticky="ew")
            move_frame.grid_columnconfigure((0, 1, 2), weight=1)

            def move_item(delta):
                idx = selected_item["value"]
                if idx is None:
                    return
                new_idx = idx + delta
                if new_idx < 0 or new_idx >= len(queue_items):
                    return
                queue_items[idx], queue_items[new_idx] = queue_items[new_idx], queue_items[idx]
                selected_item["value"] = new_idx
                render_items()

            def save_queue():
                tasks = [item for item in queue_items if item in TASK_TYPES]
                if not tasks:
                    self.log("⚠️ 队列任务不能为空。")
                    return
                queue_id = (existing or {}).get("id") or uuid.uuid4().hex[:8]
                entry = {
                    "id": queue_id,
                    "label": label_var.get().strip() or f"队列-{queue_id}",
                    "tasks": tasks,
                    "updated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
                }
                if edit_idx is None:
                    self.saved_task_queues.append(entry)
                    selected_index["value"] = len(self.saved_task_queues) - 1
                else:
                    self.saved_task_queues[edit_idx] = entry
                    selected_index["value"] = edit_idx
                self.task_queue = list(tasks)
                self.saved_task_queues = self.normalize_saved_task_queues(self.saved_task_queues)
                self.save_app_config()
                render_queue_list()
                self.log(f"🧾 队列任务已保存: {entry['label']} id={entry['id']} {' -> '.join(tasks)}")
                close_queue_editor()

            ctk.CTkButton(move_frame, text="上移", command=lambda: move_item(-1)).grid(row=0, column=0, padx=4, sticky="ew")
            ctk.CTkButton(move_frame, text="下移", command=lambda: move_item(1)).grid(row=0, column=1, padx=4, sticky="ew")
            ctk.CTkButton(move_frame, text="保存", command=save_queue).grid(row=0, column=2, padx=4, sticky="ew")
            render_items()

        def add_queue():
            open_queue_editor()

        def edit_queue():
            idx, queue = selected_queue()
            if queue is None:
                self.log("⚠️ 请先选择一个队列任务。")
                return
            open_queue_editor(queue, idx)

        def delete_queue():
            idx, queue = selected_queue()
            if queue is None:
                self.log("⚠️ 请先选择一个队列任务。")
                return
            removed = self.saved_task_queues.pop(idx)
            selected_index["value"] = min(idx, len(self.saved_task_queues) - 1) if self.saved_task_queues else None
            self.save_app_config()
            render_queue_list()
            self.log(f"🗑️ 已删除队列任务: {removed.get('label')} id={removed.get('id')}")

        def run_queue():
            idx, queue = selected_queue()
            if queue is None:
                self.log("⚠️ 请先选择一个队列任务。")
                return
            target_client = self.client_var.get()
            targets = self.get_target_sessions(target_client)
            if not targets:
                self.log("⚠️ 当前没有匹配的在线设备，队列未发送。")
                return
            try:
                extra_params = self.build_task_params()
            except Exception as exc:
                self.log(f"❌ 任务参数或回复配置错误: {exc}")
                return
            if self.start_task_queue_for_targets(queue.get("tasks") or [], targets, extra_params, "queue-" + str(queue.get("id"))):
                self.log(f"🧾 队列已启动: {queue.get('label')} {' -> '.join(queue.get('tasks') or [])} -> {len(targets)} 台设备")

        action_frame = ctk.CTkFrame(window, fg_color="transparent")
        action_frame.grid(row=2, column=0, padx=12, pady=(6, 12), sticky="ew")
        action_frame.grid_columnconfigure((0, 1, 2, 3, 4), weight=1)
        ctk.CTkButton(action_frame, text="新增", command=add_queue).grid(row=0, column=0, padx=4, sticky="ew")
        ctk.CTkButton(action_frame, text="编辑", command=edit_queue).grid(row=0, column=1, padx=4, sticky="ew")
        ctk.CTkButton(action_frame, text="删除", command=delete_queue, fg_color="#B91C1C", hover_color="#7F1D1D").grid(row=0, column=2, padx=4, sticky="ew")
        ctk.CTkButton(action_frame, text="按队列下发", command=run_queue).grid(row=0, column=3, padx=4, sticky="ew")
        ctk.CTkButton(action_frame, text="关闭", command=close_queue_window).grid(row=0, column=4, padx=4, sticky="ew")

        window.protocol("WM_DELETE_WINDOW", close_queue_window)
        render_queue_list()

    def log(self, message):
        try:
            os.makedirs(os.path.dirname(self.error_log_file), exist_ok=True)
            with open(self.error_log_file, "a", encoding="utf-8") as log_file:
                log_file.write(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {message}\n")
        except Exception:
            pass

        def update_text():
            self.log_textbox.configure(state="normal")
            self.log_textbox.insert("end", f"[{time.strftime('%H:%M:%S')}] {message}\n")
            self.log_textbox.see("end")
            self.log_textbox.configure(state="disabled")

        self.after(0, update_text)

    def log_exception(self, prefix, exc_value=None, exc_traceback=None):
        try:
            stack_text = "".join(traceback.format_exception(type(exc_value), exc_value, exc_traceback)) if exc_value else traceback.format_exc()
        except Exception:
            stack_text = traceback.format_exc()
        self.log(f"❌ {prefix}: {exc_value}")
        try:
            os.makedirs(os.path.dirname(self.error_log_file), exist_ok=True)
            with open(self.error_log_file, "a", encoding="utf-8") as log_file:
                log_file.write(stack_text.strip() + "\n\n")
        except Exception:
            pass

    def update_ui_state(self):
        device_keys = list(self.devices.keys())
        clients = [ALL_DEVICES] + device_keys
        if self.client_var.get() not in clients:
            self.client_var.set(ALL_DEVICES)
        self.client_dropdown.configure(values=clients)

        for widget in self.device_list_frame.winfo_children():
            widget.destroy()

        if not self.devices:
            ctk.CTkLabel(self.device_list_frame, text="暂无设备连接...", text_color="gray").pack(pady=20)
            return

        now = time.time()
        for device_key, session in self.devices.items():
            seconds_since_seen = int(now - session.last_seen)
            is_offline = session.offline or seconds_since_seen > HEARTBEAT_TIMEOUT
            item_frame = ctk.CTkFrame(self.device_list_frame)
            item_frame.pack(fill="x", pady=4, padx=2)
            item_frame.grid_columnconfigure(0, weight=1)

            title = f"{'🔴' if is_offline else '🟢'} {session.display_name}"
            ctk.CTkLabel(item_frame, text=title, font=("Arial", 13, "bold"), anchor="w").grid(
                row=0, column=0, padx=8, pady=(6, 0), sticky="ew"
            )
            detail = (
                f"ID: {device_key}\n"
                f"地址: {session.address}\n"
                f"系统: Android {session.meta.get('android_version', '-')}"
                f" / SDK {session.meta.get('sdk_int', '-')}\n"
                f"任务: {session.current_task} #{session.current_taskid}\n"
                f"状态: {'心跳超时' if is_offline else session.latest_status}"
                f" / 心跳: {seconds_since_seen}s 前"
            )
            ctk.CTkLabel(item_frame, text=detail, font=("Consolas", 11), justify="left", anchor="w").grid(
                row=1, column=0, padx=8, pady=(0, 6), sticky="ew"
            )

    def get_target_sessions(self, target):
        if target == ALL_DEVICES:
            return list(self.devices.values())
        session = self.devices.get(target)
        return [session] if session else []

    def read_task_params(self):
        raw = self.params_textbox.get("1.0", "end").strip()
        if not raw:
            return {}
        params = json.loads(raw)
        if not isinstance(params, dict):
            raise ValueError("任务参数必须是 JSON 对象")
        return params

    def read_reply_config(self):
        try:
            mode = self.reply_mode_var.get().strip().lower() or "fixed"
        except Exception:
            return dict(self.reply_config_cache or self.default_reply_config())
        if mode not in ("fixed", "ai"):
            mode = "fixed"
        phrases = self.normalize_phrases(self.fixed_phrases)
        if not phrases:
            phrases = list(DEFAULT_FIXED_PHRASES)
            self.fixed_phrases = phrases
            self.update_phrase_summary()
        fixed_text = phrases[0]
        try:
            endpoint = self.ai_endpoint_entry.get().strip().rstrip("/") or DEFAULT_AI_ENDPOINT
            model = self.ai_model_entry.get().strip() or DEFAULT_AI_MODEL
            prompt = self.ai_prompt_textbox.get("1.0", "end").strip() or DEFAULT_REPLY_PROMPT
            api_key = self.ai_api_key_entry.get().strip()
            task_modes = self.collect_task_modes_from_ui()
            scene_rules = self.collect_scene_rules_from_ui()
        except Exception:
            cached = self.reply_config_cache or self.default_reply_config()
            ai = cached.get("ai") or {}
            endpoint = ai.get("endpoint") or DEFAULT_AI_ENDPOINT
            model = ai.get("model") or DEFAULT_AI_MODEL
            prompt = ai.get("prompt") or DEFAULT_REPLY_PROMPT
            api_key = ai.get("apiKey") or ""
            task_modes = cached.get("taskModes") or {}
            scene_rules = cached.get("sceneRules") or DEFAULT_SCENE_RULES
        return self.normalize_reply_config_value({
            "mode": mode,
            "fixedText": fixed_text,
            "replyText": fixed_text,
            "fixedPhrases": phrases,
            "replyPhrases": phrases,
            "timeoutMs": 30000,
            "taskModes": task_modes,
            "sceneRules": scene_rules,
            "ai": {
                "enabled": mode == "ai",
                "endpoint": endpoint,
                "model": model,
                "apiKey": api_key,
                "prompt": prompt,
                "timeoutMs": 30000,
            },
        })

    def refresh_reply_config_cache(self):
        self.reply_config_cache = self.read_reply_config()
        return self.reply_config_cache

    def public_reply_config(self, config=None):
        config = dict(config or self.reply_config_cache or self.default_reply_config())
        ai_config = dict(config.get("ai") or {})
        ai_config.pop("apiKey", None)
        config["ai"] = ai_config
        config["replyMode"] = config.get("mode") or ("ai" if ai_config.get("enabled") else "fixed")
        config["replyText"] = config.get("fixedText") or config.get("replyText") or "你好呀"
        config["replyPhrases"] = list(config.get("fixedPhrases") or config.get("replyPhrases") or [])
        return config

    def select_reply_scene(self, context=None, config=None):
        context = context or {}
        config = config or self.reply_config_cache or self.default_reply_config()
        rules = config.get("sceneRules") or []
        text_pool = []
        for key in ("last_message", "lastMessage"):
            if context.get(key):
                text_pool.append(str(context.get(key)))
        for item in context.get("visible_texts") or []:
            text_pool.append(str(item))
        for item in context.get("conversation") or []:
            if isinstance(item, dict):
                text_pool.append(str(item.get("text") or ""))
        source_text = "\n".join(text_pool)
        lower_text = source_text.lower()
        if any(keyword in lower_text for keyword in [
            "加微信", "加vx", "加v", "微信", "vx", "联系方式", "怎么联系",
            "加一下", "加了吗", "加你", "加我", "v多少", "微多少", "留个", "给个联系方式",
            "qq", "扣扣", "手机号", "电话"
        ]):
            for rule in rules:
                rule_text = " ".join([
                    str(rule.get("type") or ""),
                    str(rule.get("name") or ""),
                    " ".join(str(x) for x in (rule.get("examples") or [])),
                    str(rule.get("prompt") or ""),
                ])
                if (rule.get("type") == "wechat_request"
                        or "微信" in rule_text
                        or "联系方式" in rule_text
                        or "好友" in rule_text):
                    return rule
            return DEFAULT_SCENE_RULES[0]
        refusal_keywords = ["不想聊", "不搭理", "有病", "不正常", "骗子", "网图", "假的", "拒绝", "滚", "别烦", "拉黑", "起疑", "怀疑"]
        if any(keyword in source_text for keyword in refusal_keywords):
            for rule in rules:
                rule_text = " ".join([
                    str(rule.get("type") or ""),
                    str(rule.get("name") or ""),
                    " ".join(str(x) for x in (rule.get("examples") or [])),
                    str(rule.get("prompt") or ""),
                ])
                if any(keyword in rule_text for keyword in ["拒绝", "不想搭理", "起疑", "不理", "怀疑"]):
                    return rule
        pay_keywords = ["红包", "转账", "钱", "付费", "付款", "收费", "要多少", "多少钱", "400", "500"]
        if any(keyword in source_text for keyword in pay_keywords):
            for rule in rules:
                rule_text = " ".join([
                    str(rule.get("type") or ""),
                    str(rule.get("name") or ""),
                    " ".join(str(x) for x in (rule.get("examples") or [])),
                    str(rule.get("prompt") or ""),
                ])
                if any(keyword in rule_text for keyword in ["红包", "付费", "付款", "小红包"]):
                    return rule
        for rule in rules:
            examples = rule.get("examples") or []
            for example in examples:
                example_text = str(example or "").strip()
                if example_text and example_text in source_text:
                    return rule
        return {"type": "unknown", "name": "未命中场景", "prompt": "当前没有命中具体场景，请只根据对方刚说的话自然回复，不要套用打招呼场景。"}

    def get_task_reply_mode(self, context=None, config=None):
        context = context or {}
        config = config or self.reply_config_cache or self.default_reply_config()
        tasktype = context.get("tasktype") or context.get("task_type") or ""
        task_modes = config.get("taskModes") or {}
        mode = task_modes.get(tasktype) or config.get("mode") or "fixed"
        return mode if mode in ("fixed", "ai") else "fixed"

    def build_ai_messages(self, context, fixed_text=None, config=None):
        config = config or self.reply_config_cache or self.default_reply_config()
        scene_rule = self.select_reply_scene(context, config)
        global_prompt = (config.get("ai") or {}).get("prompt") or DEFAULT_REPLY_PROMPT
        scene_prompt = scene_rule.get("prompt") or ""
        scene_name = scene_rule.get("name") or scene_rule.get("type") or "未知"
        prompt = (
            "你要先严格执行【已命中的场景策略】，再参考【全局人设/语气】调整语气。\n"
            "优先级规则：场景策略 > 用户最新消息 > 全局人设。若场景策略要求给固定内容、联系方式、红包/付费话术或拒绝处理，必须按场景策略执行，不能只闲聊。\n"
            "最终只输出一条可直接发送的回复，不输出场景名、解释、分析。\n\n"
            "【已命中的场景】\n"
            f"{scene_name}\n\n"
            "【已命中的场景策略】\n"
            f"{scene_prompt or '未命中具体场景，只能自然接对方最新一句，不要套用其它场景。'}\n\n"
            "【全局人设/语气，仅作风格参考】\n"
            f"{global_prompt}"
        )
        context_payload = {
            "context": context or {},
            "detected_scene": {
                "type": scene_rule.get("type") or "unknown",
                "name": scene_name,
                "prompt": scene_prompt,
            },
            "fallback_reply": fixed_text or self.pick_fixed_phrase(config) or "你好呀",
            "fixed_phrases": config.get("fixedPhrases") or [],
        }
        return [
            {"role": "system", "content": prompt},
            {
                "role": "user",
                "content": "服务端已经完成场景选择。请只按 detected_scene.prompt 和聊天上下文生成回复，不要重新选择其它场景：\n"
                + json.dumps(context_payload, ensure_ascii=False),
            },
        ]

    def generate_ai_reply(self, context=None, fixed_text=None):
        config = self.reply_config_cache or self.default_reply_config()
        mode = self.get_task_reply_mode(context, config)
        if mode != "ai":
            return fixed_text or self.pick_fixed_phrase(config) or "你好呀"
        ai_config = config.get("ai") or {}
        api_key = ai_config.get("apiKey") or os.environ.get("OPENAI_API_KEY", "")
        if not api_key:
            raise RuntimeError("缺少 API Key：请填写 API Key 或设置 OPENAI_API_KEY")

        endpoint = (ai_config.get("endpoint") or DEFAULT_AI_ENDPOINT).rstrip("/")
        url = f"{endpoint}/chat/completions"
        payload = {
            "model": ai_config.get("model") or DEFAULT_AI_MODEL,
            "messages": self.build_ai_messages(context, fixed_text, config),
            "temperature": 0.7,
            "max_tokens": 80,
        }
        request = urllib.request.Request(
            url,
            data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        timeout = max(5, int((ai_config.get("timeoutMs") or 30000) / 1000))
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                status_code = getattr(response, "status", 200)
                content_type = response.headers.get("Content-Type", "")
                raw_text = response.read().decode("utf-8", errors="replace").strip()
                if not raw_text:
                    raise RuntimeError(f"AI接口返回空响应 status={status_code} content_type={content_type}")
                try:
                    body = json.loads(raw_text)
                except json.JSONDecodeError as exc:
                    plain_reply = self.extract_plain_ai_reply(raw_text)
                    if plain_reply:
                        return plain_reply
                    preview = self.summarize_text(raw_text, 300)
                    raise RuntimeError(f"AI接口返回非JSON status={status_code} content_type={content_type} body={preview}") from exc
        except urllib.error.HTTPError as exc:
            error_body = exc.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"AI接口错误 {exc.code}: {error_body[:300]}") from exc

        reply_text = self.extract_ai_reply_from_body(body)
        if not reply_text:
            raise RuntimeError(f"AI接口未返回可用回复 body={self.summarize_text(json.dumps(body, ensure_ascii=False), 300)}")
        return reply_text.splitlines()[0].strip().strip('"“”')

    def extract_plain_ai_reply(self, raw_text):
        raw_text = str(raw_text or "").strip()
        if not raw_text:
            return ""
        if raw_text.startswith("<"):
            return ""
        if len(raw_text) > 300:
            return ""
        if any(marker in raw_text.lower() for marker in ("error", "unauthorized", "forbidden", "not found", "bad gateway", "cloudflare")):
            return ""
        return raw_text.splitlines()[0].strip().strip('"“”')

    def extract_ai_reply_from_body(self, body):
        if not isinstance(body, dict):
            return ""
        choices = body.get("choices") or []
        if choices:
            choice = choices[0] or {}
            message = choice.get("message") or {}
            content = message.get("content")
            if isinstance(content, list):
                parts = []
                for item in content:
                    if isinstance(item, dict):
                        parts.append(str(item.get("text") or item.get("content") or ""))
                    else:
                        parts.append(str(item))
                content = "".join(parts)
            reply_text = (content or choice.get("text") or "").strip()
            if reply_text:
                return reply_text
        for key in ("replyText", "reply_text", "text", "content", "message", "answer"):
            value = body.get(key)
            if isinstance(value, str) and value.strip():
                return value.strip()
        return ""

    def pick_fixed_phrase(self, config=None):
        config = config or self.reply_config_cache or self.default_reply_config()
        phrases = self.normalize_phrases(config.get("fixedPhrases") or config.get("replyPhrases") or [])
        if not phrases:
            phrases = self.normalize_phrases(config.get("fixedText") or config.get("replyText") or "你好呀")
        if not phrases:
            return "你好呀"
        index = int(time.time() * 1000000) % len(phrases)
        return phrases[index]

    def load_handled_sessions(self):
        try:
            if os.path.exists(self.handled_sessions_file):
                with open(self.handled_sessions_file, "r", encoding="utf-8") as f:
                    return json.load(f)
        except Exception:
            pass
        return {}

    def save_handled_sessions(self, data):
        try:
            with open(self.handled_sessions_file, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
        except Exception as e:
            self.log(f"⚠️ 保存已回复会话失败: {e}")

    def merge_handled_sessions(self, new_keys):
        data = self.load_handled_sessions()
        for k in (new_keys or []):
            data[k] = True
        self.save_handled_sessions(data)

    def build_task_params(self):
        extra_params = self.read_task_params()
        self.refresh_reply_config_cache()
        extra_params["replyConfig"] = self.public_reply_config()
        extra_params["replyMode"] = extra_params["replyConfig"]["mode"]
        extra_params["replyText"] = extra_params["replyConfig"]["fixedText"]
        extra_params["replyPhrases"] = extra_params["replyConfig"]["fixedPhrases"]
        extra_params["globalSettings"] = self.public_global_settings()
        extra_params["forceForeground"] = bool(extra_params["globalSettings"].get("force_foreground", True))
        return extra_params

    def send_task_to_targets(self, task_type, targets, extra_params, base_taskid=None, queue_name=None):
        base_taskid = base_taskid or int(time.time())
        self.log(f"📢 下发任务 [{task_type}] -> {len(targets)} 台设备")
        self.log(f"📣 已随任务推送回复配置 [{(extra_params.get('replyConfig') or {}).get('mode', extra_params.get('replyMode', '-'))}]")
        share_sessions = bool((getattr(self, "global_settings", {}) or {}).get("share_handled_sessions", False))
        shared_keys = list(self.load_handled_sessions().keys()) if share_sessions and task_type == "reply_chats" else []
        for index, session in enumerate(targets):
            taskid = base_taskid if len(targets) == 1 else int(f"{base_taskid}{index + 1:02d}")
            payload_data = {
                "time": time.time(),
                "taskid": taskid,
                "device_name": session.key,
                **extra_params,
            }
            if task_type == "reply_chats":
                payload_data["shareHandledSessions"] = share_sessions
                payload_data["preHandledSessionKeys"] = shared_keys
            if queue_name:
                payload_data["queue_name"] = queue_name
            payload_data["replyMode"] = (payload_data.get("replyConfig") or {}).get("mode") or payload_data.get("replyMode") or "fixed"
            payload = {
                "type": task_type,
                "data": payload_data,
            }
            session.current_task = task_type
            session.current_taskid = str(taskid)
            session.latest_status = "已下发"
            asyncio.run_coroutine_threadsafe(self.send_payload(session, payload), self.loop)
        self.after(0, self.update_ui_state)

    def trigger_send_task(self):
        if not self.loop or not self.server_thread or not self.server_thread.is_alive():
            self.log("❌ 错误: 服务未启动，无法发送任务！")
            return

        try:
            extra_params = self.build_task_params()
        except Exception as exc:
            self.log(f"❌ 任务参数或回复配置错误: {exc}")
            return

        task_type = self.task_var.get()
        target_client = self.client_var.get()
        targets = self.get_target_sessions(target_client)
        if not targets:
            self.log("⚠️ 当前没有匹配的在线设备，任务未发送。")
            return

        self.send_task_to_targets(task_type, targets, extra_params)

    def trigger_send_task_queue(self):
        if not self.loop or not self.server_thread or not self.server_thread.is_alive():
            self.log("❌ 错误: 服务未启动，无法发送队列！")
            return
        if not self.task_queue:
            self.log("⚠️ 任务队列为空。")
            return
        target_client = self.client_var.get()
        targets = self.get_target_sessions(target_client)
        if not targets:
            self.log("⚠️ 当前没有匹配的在线设备，队列未发送。")
            return
        try:
            extra_params = self.build_task_params()
        except Exception as exc:
            self.log(f"❌ 任务参数或回复配置错误: {exc}")
            return
        self.start_task_queue_for_targets(list(self.task_queue), targets, extra_params, "queue-" + str(int(time.time())))
        self.log(f"🧾 队列已启动: {' -> '.join(self.task_queue)} -> {len(targets)} 台设备")

    def start_task_queue_for_targets(self, task_items, targets, extra_params, queue_name=None):
        task_items = [item for item in (task_items or []) if item in TASK_TYPES]
        if not task_items:
            self.log("⚠️ 队列为空，未启动。")
            return False
        queue_name = queue_name or "queue-" + str(int(time.time()))
        base_taskid = int(time.time()) * 100
        for target_index, session in enumerate(targets):
            self.queue_state[session.key] = {
                "name": queue_name,
                "items": list(task_items),
                "index": 0,
                "params": dict(extra_params),
                "base_taskid": base_taskid + target_index * 10,
                "retry_counts": {},
            }
            self.dispatch_next_queue_task(session)
        return True

    def dispatch_next_queue_task(self, session):
        state = self.queue_state.get(session.key)
        if not state:
            return
        index = state.get("index", 0)
        items = state.get("items") or []
        if index >= len(items):
            self.queue_state.pop(session.key, None)
            self.log(f"✅ 队列完成 [{session.key}]")
            return
        task_type = items[index]
        state["index"] = index + 1
        params = dict(state.get("params") or {})
        params["queue_index"] = index + 1
        params["queue_total"] = len(items)
        state["current_index"] = index
        state["current_task"] = task_type
        state["current_taskid"] = state.get("base_taskid", int(time.time())) + index
        self.log(f"➡️ 队列下发 [{session.key}] {index + 1}/{len(items)}: {task_type}")
        self.send_task_to_targets(task_type, [session], params, state["current_taskid"], state.get("name"))

    def retry_current_queue_task(self, session, reason="busy"):
        state = self.queue_state.get(session.key)
        if not state:
            return
        current_index = state.get("current_index")
        if current_index is None:
            return
        retry_counts = state.setdefault("retry_counts", {})
        retry_key = str(current_index)
        retry_count = int(retry_counts.get(retry_key, 0)) + 1
        retry_counts[retry_key] = retry_count
        max_retries = 20
        if retry_count > max_retries:
            self.log(f"⚠️ 队列任务忙碌重试超限，跳过 [{session.key}] {state.get('current_task')} reason={reason}")
            self.dispatch_next_queue_task(session)
            return
        state["index"] = current_index
        delay_ms = 30000
        self.log(f"⏳ 设备忙碌，{delay_ms // 1000}s 后重试队列任务 [{session.key}] {state.get('current_task')} 第{retry_count}/{max_retries}次")
        self.after(delay_ms, lambda key=session.key: self.retry_dispatch_queue_task(key))

    def retry_dispatch_queue_task(self, device_key):
        session = self.devices.get(device_key)
        if not session:
            self.log(f"⚠️ 队列重试时设备已离线: {device_key}")
            return
        if device_key not in self.queue_state:
            return
        self.dispatch_next_queue_task(session)

    def maybe_advance_queue(self, session, msg_type, data):
        state = self.queue_state.get(session.key)
        if not state:
            return False
        current_taskid = str(state.get("current_taskid", ""))
        current_task = str(state.get("current_task", ""))
        incoming_taskid = str(data.get("taskid", ""))
        incoming_task = str(data.get("tasktype") or msg_type or "")
        if current_taskid and incoming_taskid and incoming_taskid != current_taskid:
            return False
        if current_task and incoming_task and incoming_task not in ("status", current_task):
            return False
        status_value = data.get("status")
        is_abort_status = msg_type == "status" and status_value in ("stopped", "error")
        if is_abort_status:
            self.queue_state.pop(session.key, None)
            self.log(f"🛑 队列已终止 [{session.key}] {current_task} taskid={current_taskid} status={status_value}")
            return True
        is_finished_status = msg_type == "status" and status_value == "finished"
        is_business_done = (
            (current_task == "zhaohu" and msg_type == "zhaohu" and data.get("zhaohustatus") is not None)
            or (current_task == "reply_chats" and msg_type == "reply_chats" and data.get("status") is not None)
            or (current_task == "collect_zhaohu" and msg_type == "collect_zhaohu" and data.get("zhaohustatus") is not None)
        )
        if not is_finished_status and not is_business_done:
            return False
        completed_key = f"{current_task}:{current_taskid}"
        completed = state.setdefault("completed_taskids", set())
        if completed_key in completed:
            return True
        completed.add(completed_key)
        self.dispatch_next_queue_task(session)
        return True

    def trigger_push_reply_config(self):
        try:
            self.reply_config_cache = self.read_reply_config()
        except Exception as exc:
            self.log(f"❌ 回复配置读取失败: {exc}")
            return
        self.save_app_config()
        self.push_reply_config_to_targets(reason="manual")

    def trigger_test_ai_reply(self):
        if self.reuse_window("ai_test_window"):
            return
        try:
            self.reply_config_cache = self.read_reply_config()
        except Exception as exc:
            self.log(f"❌ 回复配置读取失败: {exc}")
            return

        window = ctk.CTkToplevel(self)
        self.ai_test_window = window
        window.title("测试 AI 场景回复")
        self.show_child_window(window, 760, 620)
        window.grid_columnconfigure(0, weight=1)
        window.grid_rowconfigure(5, weight=1)
        window.bind(
            "<Destroy>",
            lambda event: setattr(self, "ai_test_window", None) if event.widget is window else None
        )

        ctk.CTkLabel(window, text="模拟输入对方的话，查看当前配置命中的场景和 AI 回复。", anchor="w").grid(
            row=0, column=0, padx=14, pady=(14, 6), sticky="ew"
        )

        top_frame = ctk.CTkFrame(window, fg_color="transparent")
        top_frame.grid(row=1, column=0, padx=14, pady=4, sticky="ew")
        top_frame.grid_columnconfigure((1, 3), weight=1)
        ctk.CTkLabel(top_frame, text="任务").grid(row=0, column=0, padx=(0, 6), sticky="w")
        task_var = ctk.StringVar(value="reply_chats")
        ctk.CTkOptionMenu(top_frame, variable=task_var, values=TASK_TYPES).grid(row=0, column=1, padx=(0, 12), sticky="ew")
        force_ai_var = ctk.BooleanVar(value=True)
        ctk.CTkCheckBox(top_frame, text="强制按 AI 测试", variable=force_ai_var).grid(row=0, column=2, columnspan=2, sticky="w")

        ctk.CTkLabel(window, text="对方消息 / 当前对话内容").grid(row=2, column=0, padx=14, pady=(8, 0), sticky="w")
        input_box = ctk.CTkTextbox(window, height=130, font=("Consolas", 11))
        input_box.grid(row=3, column=0, padx=14, pady=4, sticky="ew")
        input_box.insert("1.0", "你好，最近怎么样？")

        result_box = ctk.CTkTextbox(window, height=260, font=("Consolas", 11))
        result_box.grid(row=5, column=0, padx=14, pady=8, sticky="nsew")

        def set_result(text):
            result_box.configure(state="normal")
            result_box.delete("1.0", "end")
            result_box.insert("1.0", text)
            result_box.configure(state="disabled")

        def run_test():
            try:
                self.reply_config_cache = self.read_reply_config()
            except Exception as exc:
                set_result(f"读取配置失败: {exc}")
                return
            user_text = input_box.get("1.0", "end").strip()
            context = {
                "scene": "manual_test",
                "visible_texts": [line.strip() for line in user_text.splitlines() if line.strip()],
                "last_message": user_text,
                "conversation": [{"side": "other", "text": user_text}],
                "tasktype": task_var.get(),
            }
            config = self.reply_config_cache or self.default_reply_config()
            scene_rule = self.select_reply_scene(context, config)
            mode = self.get_task_reply_mode(context, config)
            fixed_text = self.pick_fixed_phrase(config)
            set_result(
                "测试中...\n"
                + f"任务: {task_var.get()}\n"
                + f"任务模式: {mode}\n"
                + f"命中场景: {scene_rule.get('name') or scene_rule.get('type')}\n"
                + f"场景类型: {scene_rule.get('type')}\n"
                + f"场景 Prompt: {scene_rule.get('prompt')}\n"
            )

            def worker():
                try:
                    test_config = dict(config)
                    if force_ai_var.get():
                        task_modes = dict(test_config.get("taskModes") or {})
                        task_modes[task_var.get()] = "ai"
                        test_config["taskModes"] = task_modes
                        self.reply_config_cache = self.normalize_reply_config_value(test_config)
                    reply_text = self.generate_ai_reply(context, fixed_text)
                    output = (
                        f"任务: {task_var.get()}\n"
                        f"任务模式: {'ai(强制测试)' if force_ai_var.get() else mode}\n"
                        f"命中场景: {scene_rule.get('name') or scene_rule.get('type')}\n"
                        f"场景类型: {scene_rule.get('type')}\n"
                        f"场景 Prompt:\n{scene_rule.get('prompt')}\n\n"
                        f"AI/回复结果:\n{reply_text}"
                    )
                    self.after(0, lambda: set_result(output))
                except Exception as exc:
                    error_text = f"AI 测试失败: {exc}"
                    self.after(0, lambda text=error_text: set_result(text))
                finally:
                    self.reply_config_cache = config

            threading.Thread(target=worker, daemon=True).start()

        btn_frame = ctk.CTkFrame(window, fg_color="transparent")
        btn_frame.grid(row=4, column=0, padx=14, pady=4, sticky="ew")
        btn_frame.grid_columnconfigure((0, 1), weight=1)
        ctk.CTkButton(btn_frame, text="开始测试", command=run_test).grid(row=0, column=0, padx=(0, 5), sticky="ew")
        ctk.CTkButton(btn_frame, text="关闭", command=lambda: self.safe_destroy_window(window)).grid(row=0, column=1, padx=(5, 0), sticky="ew")

        set_result("等待测试。")

    def trigger_stop_selected(self):
        target = self.client_var.get()
        if target == ALL_DEVICES:
            self.log("⚠️ 当前选择的是群发，请用“中断所有设备”或先选择单台设备。")
            return
        self.send_stop(targets=self.get_target_sessions(target), reason="operator_stop_selected")

    def trigger_stop_all(self):
        self.send_stop(targets=list(self.devices.values()), reason="operator_stop_all")

    def send_stop(self, targets, reason):
        if not targets:
            self.log("⚠️ 没有可中断的在线设备。")
            return
        payload = {
            "type": "control",
            "action": "stop",
            "data": {
                "time": time.time(),
                "reason": reason,
                "taskid": int(time.time()),
            },
        }
        self.log(f"🛑 发送中断指令 -> {len(targets)} 台设备")
        for session in targets:
            session.latest_status = "中断指令已发送"
            asyncio.run_coroutine_threadsafe(self.send_payload(session, payload), self.loop)
        self.after(0, self.update_ui_state)

    async def send_payload(self, session, payload):
        try:
            await session.websocket.send(json.dumps(payload, ensure_ascii=True))
        except Exception as exc:
            self.log(f"❌ 发送失败 [{session.key}]: {self.summarize_text(exc)}")

    async def handle_ai_reply_request(self, session, data):
        request_id = data.get("request_id") or data.get("requestId")
        if not request_id:
            self.log(f"⚠️ AI回复请求缺少 request_id [{session.key}]")
            return
        context = data.get("context") or {}
        fixed_text = data.get("fixedText") or data.get("replyText")
        self.log(
            f"🤖 AI回复请求 [{session.key}] request_id={request_id} "
            f"fixed={self.summarize_text(fixed_text)} "
            f"context={self.summarize_ai_context(context)}"
        )
        try:
            scene_rule = self.select_reply_scene(context, self.reply_config_cache or self.default_reply_config())
            reply_text = await asyncio.to_thread(self.generate_ai_reply, context, fixed_text)
            payload_data = {
                "request_id": request_id,
                "status": "ok",
                "replyText": reply_text,
                "source": "ai",
                "scene": scene_rule.get("name") or scene_rule.get("type") or "未知",
            }
            self.log(f"🤖 AI回复完成 [{session.key}] 场景={payload_data['scene']}: {reply_text}")
        except Exception as exc:
            fallback = fixed_text or self.pick_fixed_phrase(self.reply_config_cache or self.default_reply_config())
            payload_data = {
                "request_id": request_id,
                "status": "error",
                "replyText": fallback,
                "error": str(exc),
                "source": "fallback",
            }
            self.log(f"❌ AI回复失败 [{session.key}]: {exc}，使用兜底回复")
        self.save_chat_history_record(session, request_id, context, payload_data)
        await self.send_payload(session, {"type": "ai_reply_response", "data": payload_data})

    def summarize_text(self, value, limit=32):
        text = str(value or "").replace("\n", " ").replace("\r", " ").strip()
        if len(text) > limit:
            return text[:limit] + "…"
        return text or "-"

    def summarize_ai_context(self, context):
        if not isinstance(context, dict):
            return "-"
        parts = []
        scene = context.get("scene")
        tasktype = context.get("tasktype")
        session_name = context.get("session_name")
        last_message = context.get("last_message")
        visible_texts = context.get("visible_texts") or []
        if scene:
            parts.append(f"scene={scene}")
        if tasktype:
            parts.append(f"tasktype={tasktype}")
        if session_name:
            parts.append(f"session={self.summarize_text(session_name, 16)}")
        if last_message:
            parts.append(f"last={self.summarize_text(last_message, 24)}")
        if visible_texts:
            parts.append(f"visible={len(visible_texts)}")
        return ", ".join(parts) if parts else "-"

    def save_chat_history_record(self, session, request_id, context, reply_data):
        safe_device = "".join(ch if ch.isalnum() or ch in ("-", "_") else "_" for ch in session.key)
        date_name = time.strftime("%Y%m%d")
        filename = os.path.join(self.chat_history_dir, f"{safe_device}_{date_name}.jsonl")
        context = context if isinstance(context, dict) else {}
        record = {
            "server_time": time.time(),
            "server_time_str": time.strftime("%Y-%m-%d %H:%M:%S"),
            "device_name": session.key,
            "request_id": request_id,
            "taskid": context.get("taskid"),
            "scene": context.get("scene"),
            "tasktype": context.get("tasktype"),
            "session_name": context.get("session_name", ""),
            "last_message": context.get("last_message", ""),
            "last_side": context.get("last_side", ""),
            "conversation": context.get("conversation") or [],
            "visible_texts": context.get("visible_texts") or [],
            "reply_text": reply_data.get("replyText", ""),
            "reply_status": reply_data.get("status", ""),
            "reply_source": reply_data.get("source", ""),
        }
        with open(filename, "a", encoding="utf-8") as file:
            file.write(json.dumps(record, ensure_ascii=False) + "\n")

    def toggle_server(self):
        if self.server_thread is None or not self.server_thread.is_alive():
            self.server_thread = threading.Thread(target=self.start_asyncio_loop, daemon=True)
            self.server_thread.start()
            self.btn_toggle_server.configure(text="⚡ 服务运行中...", fg_color="gray", state="disabled")
        else:
            self.log("服务已在运行中。")

    def configure_adb_reverse(self):
        def worker():
            try:
                devices_result = subprocess.run(
                    ["adb", "devices"],
                    capture_output=True,
                    text=True,
                    timeout=8,
                    creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
                )
            except FileNotFoundError:
                self.log("⚠️ 未找到 adb，请确认 Android platform-tools 已加入 PATH。")
                return
            except Exception as exc:
                self.log(f"⚠️ adb devices 执行失败: {exc}")
                return
            if devices_result.returncode != 0:
                self.log(f"⚠️ adb devices 失败: {(devices_result.stderr or devices_result.stdout).strip()}")
                return
            serials = []
            for line in (devices_result.stdout or "").splitlines()[1:]:
                parts = line.strip().split()
                if len(parts) >= 2 and parts[1] == "device":
                    serials.append(parts[0])
            if not serials:
                self.log("⚠️ 未发现已连接 ADB 设备，暂未配置反向映射。")
                return
            ok_count = 0
            for serial in serials:
                try:
                    result = subprocess.run(
                        ["adb", "-s", serial, "reverse", f"tcp:{SERVER_PORT}", f"tcp:{SERVER_PORT}"],
                        capture_output=True,
                        text=True,
                        timeout=8,
                        creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
                    )
                    if result.returncode == 0:
                        ok_count += 1
                        self.log(f"🔁 ADB reverse 已配置 [{serial}]: 手机 127.0.0.1:{SERVER_PORT} -> 电脑 {SERVER_PORT}")
                    else:
                        self.log(f"⚠️ ADB reverse 失败 [{serial}]: {(result.stderr or result.stdout).strip()}")
                except Exception as exc:
                    self.log(f"⚠️ ADB reverse 异常 [{serial}]: {exc}")
            if ok_count:
                self.log(f"✅ ADB 反向映射完成: {ok_count}/{len(serials)} 台设备")

        threading.Thread(target=worker, daemon=True).start()

    def start_asyncio_loop(self):
        try:
            self.loop = asyncio.new_event_loop()
            asyncio.set_event_loop(self.loop)
            self.loop.set_exception_handler(lambda loop, context: self.log(f"⚠️ asyncio异常: {context.get('message')} {context.get('exception') or ''}"))

            async def run_server():
                try:
                    async with websockets.serve(self.ws_handler, SERVER_HOST, SERVER_PORT):
                        self.log(f"✅ WebSocket 服务启动成功 (监听端口: {SERVER_PORT})")
                        self.configure_adb_reverse()
                        self.heartbeat_task = asyncio.create_task(self.monitor_heartbeats())
                        await asyncio.Future()
                except Exception as exc:
                    self.log_exception("服务启动失败", exc, exc.__traceback__)

            self.loop.run_until_complete(run_server())
        except RuntimeError as exc:
            message = str(exc)
            if "Event loop stopped before Future completed." in message:
                self.log("ℹ️ 事件循环已停止，服务线程正常退出。")
            else:
                self.log_exception("start_asyncio_loop异常", exc, exc.__traceback__)
        except Exception as exc:
            self.log_exception("start_asyncio_loop异常", exc, exc.__traceback__)
        finally:
            self.log("ℹ️ 服务线程已离开 start_asyncio_loop。")

    async def ws_handler(self, websocket, path=None):
        client_address = f"{websocket.remote_address[0]}:{websocket.remote_address[1]}"
        self.log(f"🔌 WebSocket 已连接，等待设备注册: {client_address}")

        try:
            async for message in websocket:
                await self.handle_client_message(websocket, client_address, message)
        except websockets.exceptions.ConnectionClosed:
            pass
        finally:
            self.unregister_device(websocket, client_address)

    async def handle_client_message(self, websocket, client_address, message):
        try:
            body = json.loads(message)
        except json.JSONDecodeError:
            self.log(f"📥 [{client_address}] 非JSON数据: {message}")
            return

        msg_type = body.get("type")
        data = body.get("data") or {}
        if msg_type != "heartbeat":
            self.log(f"📥 [{client_address}] {self.format_incoming_log(msg_type, data, message)}")
        if msg_type == "init":
            device_key = data.get("device_name") or data.get("android_id") or client_address
            self.register_device(device_key, client_address, websocket, data)
            resp = {
                "type": "init",
                "data": {
                    "time": time.time(),
                    "taskid": 1,
                    "status": "ok",
                    "server_version": 3,
                    "device_name": device_key,
                },
            }
            await websocket.send(json.dumps(resp, ensure_ascii=True))
            self.schedule_reply_config_push(reason="device_init")
            self.push_global_settings_to_targets(targets=[self.devices.get(device_key)], reason="device_init")
            return

        session = self.devices.get(self.ws_to_key.get(websocket))
        if not session:
            return

        session.last_seen = time.time()
        session.offline = False
        if msg_type == "heartbeat":
            session.latest_status = data.get("status") or "在线"
            if data.get("tasktype"):
                session.current_task = str(data.get("tasktype"))
            if data.get("taskid"):
                session.current_taskid = str(data.get("taskid"))
            self.after(0, self.update_ui_state)
            return

        if msg_type == "ai_reply_request":
            asyncio.create_task(self.handle_ai_reply_request(session, data))
            return

        if msg_type == "conversation_snapshot" or (
            msg_type in ("zhaohu", "collect_zhaohu") and (data.get("conversations") or data.get("new_items"))
        ):
            self.save_conversation_snapshot(session, data)

        if msg_type == "wechat_id":
            self.save_wechat_id(session, data)
            return

        status = data.get("status") or data.get("loginstatus") or data.get("zhaohustatus") or data.get("getairliststatus")
        if status:
            session.latest_status = str(status)
        if data.get("taskid"):
            session.current_taskid = str(data.get("taskid"))
        if msg_type and msg_type != "status":
            session.current_task = str(msg_type)
        elif msg_type == "status" and data.get("tasktype"):
            session.current_task = str(data.get("tasktype"))
        self.after(0, self.update_ui_state)
        if msg_type == "status" and data.get("status") == "全局回复配置已更新":
            self.log(f"✅ 回复配置已应用 [{session.key}] mode={data.get('reply_mode', '-')}")
        if msg_type == "status" and data.get("status") == "全局设置已更新":
            self.log(
                f"✅ 全局设置已应用 [{session.key}] force_foreground={data.get('force_foreground', '-')} "
                f"zhaohu_age={data.get('zhaohu_min_age', '-')}-{data.get('zhaohu_max_age', '-')}"
            )
        if msg_type == "status" and data.get("status") == "queued" and session.key in self.queue_state:
            self.log(f"📋 任务已在设备端排队 [{session.key}] running={data.get('running_type', '-')}")
            return
        if msg_type == "status" and data.get("status") == "busy" and session.key in self.queue_state:
            self.retry_current_queue_task(session, reason=f"running={data.get('running_type', '-')}")
            return
        if msg_type == "reply_chats" and data.get("handled_session_keys"):
            share_on = bool((getattr(self, "global_settings", {}) or {}).get("share_handled_sessions", False))
            if share_on:
                self.merge_handled_sessions(data.get("handled_session_keys") or [])
                self.log(f"💾 已回复会话已同步到服务端: +{len(data.get('handled_session_keys', []))} 条")
        if msg_type == "status" and data.get("status") == "skip":
            self.log(f"⏭️ 跳过会话 [{session.key}] {data.get('skip_name','-')}: {data.get('skip_reason','-')} ({data.get('skip_msg','')})")
            return
        if msg_type == "status" and data.get("status") == "reply_skip":
            self.log(f"⏭️ 进入后跳过 [{session.key}] {data.get('skip_name','-')}: {data.get('skip_reason','-')}")
            return
        if msg_type == "status" and data.get("status") == "entering":
            self.log(f"➡️ 进入会话 [{session.key}] {data.get('enter_name','-')} / {data.get('enter_msg','')} (已回复{data.get('replied_count',0)}个)")
            return
        if msg_type == "status" and data.get("status") == "replied":
            self.log(f"✅ 已回复 [{session.key}] {data.get('replied_name','-')} (第{data.get('replied_count',0)}个)")
            return
        self.maybe_advance_queue(session, msg_type, data)

    def format_incoming_log(self, msg_type, data, raw_message):
        if msg_type == "conversation_snapshot":
            summary = data.get("summary") or {}
            return (
                f"会话快照: taskid={data.get('taskid')} "
                f"会话={summary.get('conversation_count', 0)} "
                f"新增={summary.get('new_count', 0)}"
            )
        if msg_type == "zhaohu" and (data.get("conversation_count") is not None or data.get("new_count") is not None):
            return (
                f"打招呼完成: taskid={data.get('taskid')} "
                f"状态={data.get('zhaohustatus', '')}"
            )
        if msg_type == "collect_zhaohu" and (data.get("conversation_count") is not None or data.get("new_count") is not None):
            return (
                f"招呼采集完成: taskid={data.get('taskid')} "
                f"会话={data.get('conversation_count', 0)} "
                f"新增={data.get('new_count', 0)} "
                f"状态={data.get('zhaohustatus', '')}"
            )
        if msg_type == "reply_chats":
            return (
                f"会话回复完成: taskid={data.get('taskid')} "
                f"回复={data.get('replied_count', 0)} "
                f"状态={data.get('status', '')}"
            )
        if msg_type == "ai_reply_request":
            context = data.get("context") or {}
            return (
                f"AI回复请求: taskid={data.get('taskid')} "
                f"request_id={data.get('request_id', '')} "
                f"fixed={self.summarize_text(data.get('fixedText') or data.get('replyText'))} "
                f"context={self.summarize_ai_context(context)}"
            )
        if msg_type == "status":
            return (
                f"状态: taskid={data.get('taskid')} "
                f"type={data.get('tasktype', '')} "
                f"status={data.get('status', '')} "
                f"{'error=' + str(data.get('error')) if data.get('error') else ''}"
            )
        if len(raw_message) > 600:
            return raw_message[:600] + f"... <已截断 {len(raw_message)} 字符>"
        return f"回传数据: {raw_message}"

    def save_conversation_snapshot(self, session, data):
        safe_device = "".join(ch if ch.isalnum() or ch in ("-", "_") else "_" for ch in session.key)
        date_name = time.strftime("%Y%m%d")
        filename = os.path.join(self.conversation_dir, f"{safe_device}_{date_name}.jsonl")
        record = {
            "server_time": time.time(),
            "device_name": session.key,
            "taskid": data.get("taskid"),
            "summary": data.get("summary") or {},
            "conversations": data.get("conversations") or [],
            "new_items": data.get("new_items") or [],
        }
        with open(filename, "a", encoding="utf-8") as file:
            file.write(json.dumps(record, ensure_ascii=False) + "\n")
        summary = record["summary"]
        self.log(
            f"💾 会话快照已保存: {os.path.basename(filename)} "
            f"会话 {summary.get('conversation_count', 0)} 条 / 新增 {summary.get('new_count', 0)} 条"
        )

    def save_wechat_id(self, session, data):
        safe_device = "".join(ch if ch.isalnum() or ch in ("-", "_") else "_" for ch in session.key)
        filename = os.path.join(self.wechat_ids_dir, f"{safe_device}.jsonl")
        record = {
            "server_time": time.time(),
            "server_time_str": time.strftime("%Y-%m-%d %H:%M:%S"),
            "device_name": session.key,
            "taskid": data.get("taskid"),
            "wechat_id": data.get("wechat_id", ""),
            "direction": data.get("direction", ""),
            "session_name": data.get("session_name", ""),
            "raw_text": data.get("raw_text", ""),
            "at": data.get("at", ""),
        }
        with open(filename, "a", encoding="utf-8") as f:
            f.write(json.dumps(record, ensure_ascii=False) + "\n")
        direction_label = "发出" if record["direction"] == "sent" else "收到"
        self.log(f"📱 微信号{direction_label} [{session.key}] {record['wechat_id']} 来自: {record['session_name']}")

    def load_all_chat_history(self):
        records = []
        if not os.path.exists(self.chat_history_dir):
            return records
        for fname in sorted(os.listdir(self.chat_history_dir)):
            if not fname.endswith(".jsonl"):
                continue
            fpath = os.path.join(self.chat_history_dir, fname)
            try:
                with open(fpath, "r", encoding="utf-8") as file:
                    for line in file:
                        line = line.strip()
                        if not line:
                            continue
                        try:
                            records.append(json.loads(line))
                        except json.JSONDecodeError:
                            continue
            except OSError as exc:
                self.log(f"⚠️ 读取历史消息失败 {fname}: {exc}")
        return records

    def format_chat_history_detail(self, record):
        lines = [
            f"时间: {record.get('server_time_str', '')}",
            f"设备: {record.get('device_name', '')}",
            f"会话: {record.get('session_name', '')}",
            f"最新消息: {record.get('last_message', '')}",
            f"AI回复: {record.get('reply_text', '')}",
            "",
            "对话上下文:",
        ]
        conversation = record.get("conversation") or []
        if conversation:
            for item in conversation:
                if isinstance(item, dict):
                    side = "我" if item.get("side") == "self" else "对方"
                    text = item.get("text", "")
                    timestamp = item.get("timestamp", "")
                    prefix = f"[{timestamp}] " if timestamp else ""
                    lines.append(f"{prefix}{side}: {text}")
                else:
                    lines.append(str(item))
        else:
            for text in record.get("visible_texts") or []:
                lines.append(f"- {text}")
        return "\n".join(lines)

    def open_chat_history_window(self):
        if self.reuse_window("chat_history_window"):
            return
        window = ctk.CTkToplevel(self)
        self.chat_history_window = window
        window.title("历史消息 / AI回复上下文")
        window.geometry("1120x680")
        window.transient(self)
        self.bring_window_to_front(window)
        window.grid_columnconfigure(0, weight=1)
        window.grid_columnconfigure(1, weight=1)
        window.grid_rowconfigure(1, weight=1)
        window.bind(
            "<Destroy>",
            lambda event: setattr(self, "chat_history_window", None) if event.widget is window else None
        )

        filter_frame = ctk.CTkFrame(window)
        filter_frame.grid(row=0, column=0, columnspan=2, padx=12, pady=10, sticky="ew")
        filter_frame.grid_columnconfigure(4, weight=1)
        ctk.CTkLabel(filter_frame, text="设备").grid(row=0, column=0, padx=(8, 4), pady=8)
        device_options = ["全部"] + list(self.devices.keys())
        filter_var = ctk.StringVar(value="全部")
        ctk.CTkOptionMenu(filter_frame, variable=filter_var, values=device_options, width=180).grid(row=0, column=1, sticky="w")
        ctk.CTkButton(filter_frame, text="刷新", width=70, command=lambda: render_table()).grid(row=0, column=2, padx=6)

        columns = ("time", "device", "session", "last", "reply")
        tree = ttk.Treeview(window, columns=columns, show="headings", selectmode="browse")
        labels = {"time": "时间", "device": "设备", "session": "会话", "last": "最新消息", "reply": "AI回复"}
        widths = {"time": 145, "device": 130, "session": 120, "last": 260, "reply": 260}
        for col in columns:
            tree.heading(col, text=labels[col])
            tree.column(col, width=widths[col], minwidth=70)
        tree.grid(row=1, column=0, padx=(12, 6), pady=(0, 8), sticky="nsew")

        detail = ctk.CTkTextbox(window, font=("Consolas", 12))
        detail.grid(row=1, column=1, padx=(6, 12), pady=(0, 8), sticky="nsew")
        records_cache = []

        def render_table():
            nonlocal records_cache
            for item in tree.get_children():
                tree.delete(item)
            records = self.load_all_chat_history()
            sel_device = filter_var.get()
            if sel_device != "全部":
                records = [r for r in records if r.get("device_name") == sel_device]
            records.sort(key=lambda r: r.get("server_time", 0), reverse=True)
            records_cache = records
            for index, record in enumerate(records):
                tree.insert("", "end", iid=str(index), values=(
                    record.get("server_time_str", ""),
                    record.get("device_name", ""),
                    record.get("session_name", ""),
                    self.summarize_text(record.get("last_message"), 36),
                    self.summarize_text(record.get("reply_text"), 36),
                ))

        def show_selected(_event=None):
            selected = tree.selection()
            if not selected:
                return
            index = int(selected[0])
            if index < 0 or index >= len(records_cache):
                return
            detail.delete("1.0", "end")
            detail.insert("1.0", self.format_chat_history_detail(records_cache[index]))

        tree.bind("<<TreeviewSelect>>", show_selected)
        render_table()

    def load_all_wechat_ids(self):
        records = []
        if not os.path.exists(self.wechat_ids_dir):
            return records
        for fname in sorted(os.listdir(self.wechat_ids_dir)):
            if not fname.endswith(".jsonl"):
                continue
            fpath = os.path.join(self.wechat_ids_dir, fname)
            try:
                with open(fpath, "r", encoding="utf-8") as f:
                    for line in f:
                        line = line.strip()
                        if not line:
                            continue
                        try:
                            records.append(json.loads(line))
                        except Exception:
                            pass
            except Exception:
                pass
        return records

    def open_wechat_table_window(self):
        if self.reuse_window("wechat_table_window"):
            return
        import tkinter as tk
        window = ctk.CTkToplevel(self)
        self.wechat_table_window = window
        window.title("微信号收集表格")
        self.show_child_window(window, 820, 520)
        window.grid_columnconfigure(0, weight=1)
        window.grid_rowconfigure(1, weight=1)
        window.bind(
            "<Destroy>",
            lambda event: setattr(self, "wechat_table_window", None) if event.widget is window else None
        )

        filter_frame = ctk.CTkFrame(window, fg_color="transparent")
        filter_frame.grid(row=0, column=0, padx=12, pady=(10, 4), sticky="ew")
        filter_frame.grid_columnconfigure(1, weight=1)

        ctk.CTkLabel(filter_frame, text="设备筛选:").grid(row=0, column=0, padx=(0, 6))
        device_options = ["全部"] + list(self.devices.keys())
        filter_var = ctk.StringVar(value="全部")
        ctk.CTkOptionMenu(filter_frame, variable=filter_var, values=device_options, width=180).grid(row=0, column=1, sticky="w")
        ctk.CTkButton(filter_frame, text="刷新", width=70, command=lambda: render_table()).grid(row=0, column=2, padx=6)
        ctk.CTkButton(filter_frame, text="导出 CSV", width=90, command=lambda: export_csv()).grid(row=0, column=3, padx=6)

        tree_frame = ctk.CTkFrame(window)
        tree_frame.grid(row=1, column=0, padx=12, pady=4, sticky="nsew")
        tree_frame.grid_columnconfigure(0, weight=1)
        tree_frame.grid_rowconfigure(0, weight=1)

        columns = ("time", "device", "direction", "wechat_id", "session_name", "raw_text")
        col_labels = {"time": "时间", "device": "设备", "direction": "方向", "wechat_id": "微信号", "session_name": "对方昵称", "raw_text": "原文"}
        col_widths = {"time": 140, "device": 120, "direction": 60, "wechat_id": 130, "session_name": 100, "raw_text": 200}

        style = ttk.Style()
        style.theme_use("clam")
        style.configure("Treeview", background="#2b2b2b", foreground="white", fieldbackground="#2b2b2b", rowheight=26)
        style.configure("Treeview.Heading", background="#1f1f1f", foreground="white")
        style.map("Treeview", background=[("selected", "#1F6AA5")])

        tree = ttk.Treeview(tree_frame, columns=columns, show="headings", selectmode="browse")
        for col in columns:
            tree.heading(col, text=col_labels[col])
            tree.column(col, width=col_widths[col], minwidth=50)
        vsb = ttk.Scrollbar(tree_frame, orient="vertical", command=tree.yview)
        tree.configure(yscrollcommand=vsb.set)
        tree.grid(row=0, column=0, sticky="nsew")
        vsb.grid(row=0, column=1, sticky="ns")

        count_var = ctk.StringVar(value="共 0 条")
        ctk.CTkLabel(window, textvariable=count_var, anchor="w").grid(row=2, column=0, padx=12, pady=(2, 8), sticky="w")
        records_cache = []

        def render_table():
            nonlocal records_cache
            for item in tree.get_children():
                tree.delete(item)
            records = self.load_all_wechat_ids()
            sel_device = filter_var.get()
            if sel_device != "全部":
                records = [r for r in records if r.get("device_name") == sel_device]
            records.sort(key=lambda r: r.get("server_time", 0), reverse=True)
            records_cache = records
            for index, r in enumerate(records):
                direction = "→发出" if r.get("direction") == "sent" else "←收到"
                tree.insert("", "end", iid=str(index), values=(
                    r.get("server_time_str", ""),
                    r.get("device_name", ""),
                    direction,
                    r.get("wechat_id", ""),
                    r.get("session_name", ""),
                    r.get("raw_text", "")[:60],
                ))
            count_var.set(f"共 {len(records)} 条；双击行复制微信号")

        def copy_selected_wechat_id(_event=None):
            selected = tree.selection()
            if not selected:
                row_id = tree.identify_row(getattr(_event, "y", 0)) if _event else ""
                if row_id:
                    tree.selection_set(row_id)
                    selected = (row_id,)
            if not selected:
                return
            try:
                index = int(selected[0])
            except (TypeError, ValueError):
                return
            if index < 0 or index >= len(records_cache):
                return
            wechat_id = str(records_cache[index].get("wechat_id") or "").strip()
            if not wechat_id:
                return
            window.clipboard_clear()
            window.clipboard_append(wechat_id)
            count_var.set(f"已复制微信号：{wechat_id}")
            self.log(f"📋 已复制微信号: {wechat_id}")

        def export_csv():
            from tkinter import filedialog as fd
            path = fd.asksaveasfilename(
                parent=window, title="导出微信号表格",
                defaultextension=".csv", filetypes=[("CSV", "*.csv")]
            )
            if not path:
                return
            records = self.load_all_wechat_ids()
            sel_device = filter_var.get()
            if sel_device != "全部":
                records = [r for r in records if r.get("device_name") == sel_device]
            records.sort(key=lambda r: r.get("server_time", 0))
            try:
                with open(path, "w", encoding="utf-8-sig", newline="") as f:
                    import csv
                    writer = csv.writer(f)
                    writer.writerow(["时间", "设备", "方向", "微信号", "对方昵称", "原文"])
                    for r in records:
                        writer.writerow([
                            r.get("server_time_str", ""),
                            r.get("device_name", ""),
                            "发出" if r.get("direction") == "sent" else "收到",
                            r.get("wechat_id", ""),
                            r.get("session_name", ""),
                            r.get("raw_text", ""),
                        ])
                self.log(f"📤 微信号表格已导出: {path}")
            except Exception as exc:
                self.log(f"❌ 导出失败: {exc}")

        tree.bind("<Double-1>", copy_selected_wechat_id)
        render_table()

    def register_device(self, device_key, client_address, websocket, meta):
        old_key = self.ws_to_key.get(websocket)
        if old_key and old_key != device_key:
            self.devices.pop(old_key, None)

        existing = self.devices.get(device_key)
        if existing and existing.websocket is not websocket:
            self.ws_to_key.pop(existing.websocket, None)
            self.log(f"🔁 设备重连，关闭旧连接: {device_key} {existing.address}")
            if self.loop and self.loop.is_running():
                asyncio.run_coroutine_threadsafe(self.close_websocket(existing.websocket), self.loop)

        session = DeviceSession(
            key=device_key,
            address=client_address,
            websocket=websocket,
            meta={**(existing.meta if existing else {}), **(meta or {})},
            connected_at=existing.connected_at if existing else time.time(),
            last_seen=time.time(),
            current_task=existing.current_task if existing else "-",
            current_taskid=existing.current_taskid if existing else "-",
            latest_status="在线",
            offline=False,
        )
        self.devices[device_key] = session
        self.ws_to_key[websocket] = device_key
        if meta:
            self.log(f"🎉 设备注册: {session.display_name} [{device_key}] @ {client_address}")
        else:
            self.log(f"🎉 客户端上线: {client_address}")
        self.after(0, self.update_ui_state)
        self.schedule_reply_config_push(reason="register_device")
        self.push_global_settings_to_targets(targets=[session], reason="register_device")

    async def close_websocket(self, websocket):
        try:
            await websocket.close()
        except Exception:
            pass

    async def monitor_heartbeats(self):
        while True:
            await asyncio.sleep(HEARTBEAT_CHECK_INTERVAL)
            now = time.time()
            changed = False
            for session in list(self.devices.values()):
                if session.offline:
                    continue
                if now - session.last_seen <= HEARTBEAT_TIMEOUT:
                    continue
                session.offline = True
                session.latest_status = "心跳超时"
                changed = True
                self.log(f"⚠️ 设备心跳超时: {session.key}，最后心跳 {int(now - session.last_seen)}s 前")
                try:
                    await session.websocket.close()
                except Exception:
                    pass
            if changed:
                self.after(0, self.update_ui_state)

    def unregister_device(self, websocket, client_address):
        device_key = self.ws_to_key.pop(websocket, None)
        if device_key and device_key in self.devices and self.devices[device_key].websocket is websocket:
            self.devices.pop(device_key, None)
            self.log(f"👋 设备下线: {device_key} @ {client_address}")
        elif device_key:
            self.log(f"👋 旧连接关闭: {device_key} @ {client_address}")
        else:
            self.log(f"👋 客户端下线: {client_address}")
        self.after(0, self.update_ui_state)

    # ── 定时任务 ──────────────────────────────────────────────

    def _scheduled_task_tick(self):
        try:
            now = time.localtime()
            now_ts = time.time()
            current_hhmm = f"{now.tm_hour:02d}:{now.tm_min:02d}"
            today_str = time.strftime("%Y-%m-%d")
            config_changed = False
            active_count = sum(1 for task in self.scheduled_tasks if task.get("enabled", True))
            if active_count:
                self.log(f"🕒 定时任务检查: {current_hhmm} 启用={active_count} 在线={len(self.devices)} 队列中={len(self.queue_state)}")
            for task in self.scheduled_tasks:
                if not task.get("enabled", True):
                    continue
                end_at = str(task.get("end_at") or "").strip()
                if end_at:
                    try:
                        if now_ts > time.mktime(time.strptime(end_at, "%Y-%m-%d %H:%M")):
                            continue
                    except ValueError:
                        self.log(f"⚠️ 定时任务终止时间格式错误: {task.get('label')} {end_at}")
                        task["enabled"] = False
                        config_changed = True
                        continue
                last_fired = task.get("last_fired") or ""
                repeat = task.get("repeat", "daily")
                should_fire = False
                next_last_fired = last_fired
                next_last_fired_ts = task.get("last_fired_ts") or 0
                if repeat == "interval":
                    try:
                        interval_minutes = max(1, int(task.get("interval_minutes") or 60))
                    except (TypeError, ValueError):
                        interval_minutes = 60
                    last_ts = float(task.get("last_fired_ts") or 0)
                    if last_ts and now_ts - last_ts < interval_minutes * 60:
                        continue
                    should_fire = True
                    next_last_fired_ts = now_ts
                    next_last_fired = time.strftime("%Y-%m-%d %H:%M")
                else:
                    run_time = str(task.get("time_str") or "").strip()
                    if len(run_time) != 5 or run_time[2] != ":" or not run_time[:2].isdigit() or not run_time[3:].isdigit():
                        self.log(f"⚠️ 定时任务时间格式错误: {task.get('label')} {run_time}")
                        task["enabled"] = False
                        config_changed = True
                        continue
                    run_struct = time.strptime(today_str + " " + run_time, "%Y-%m-%d %H:%M")
                    if now_ts < time.mktime(run_struct):
                        continue
                    if repeat == "once" and last_fired:
                        continue
                    if last_fired == today_str:
                        continue
                    should_fire = True
                    next_last_fired = today_str
                if not should_fire:
                    continue
                self.log(f"⏰ 定时任务触发: {task.get('label', task.get('time_str'))} target={task.get('target')} mode={task.get('mode')}")
                try:
                    fired = self._fire_scheduled_task(task)
                except Exception as exc:
                    self.log_exception("定时任务执行异常", exc, exc.__traceback__)
                    fired = False
                if not fired:
                    continue
                task["last_fired"] = next_last_fired
                if repeat == "interval":
                    task["last_fired_ts"] = next_last_fired_ts
                config_changed = True
            if config_changed:
                self.save_app_config_snapshot()
        except Exception as exc:
            self.log_exception("定时任务轮询异常", exc, exc.__traceback__)
        self.after(30000, self._scheduled_task_tick)

    def _fire_scheduled_task(self, task):
        if not self.loop or not self.server_thread or not self.server_thread.is_alive():
            self.log(f"⚠️ 定时任务跳过（服务未启动）: {task.get('label')}")
            return False
        if self.queue_state:
            self.log(f"⏳ 定时任务暂缓（已有队列运行）: {task.get('label')} 队列中={len(self.queue_state)}")
            return False
        target = task.get("target") or ALL_DEVICES
        targets = self.get_target_sessions(target)
        if not targets:
            self.log(f"⚠️ 定时任务无在线设备: {task.get('label')}")
            return False
        try:
            extra_params = self.build_task_params()
        except Exception as exc:
            self.log(f"❌ 定时任务参数错误: {exc}")
            return False
        queue_items = task.get("queue_items") or []
        queue_label = task.get("queue_label") or "定时队列"
        if not queue_items and task.get("queue_id"):
            saved_queue = self.find_saved_queue_by_label(task.get("queue_id"))
            if saved_queue:
                queue_items = saved_queue.get("tasks") or []
                queue_label = saved_queue.get("label") or queue_label
        if not queue_items:
            self.log(f"⚠️ 定时任务未选择队列任务: {task.get('label')}")
            return False
        if self.start_task_queue_for_targets(queue_items, targets, extra_params, "sched-" + str(task.get("id", int(time.time())))):
            self.log(f"🧾 定时队列已启动: {queue_label} {' -> '.join(queue_items)} -> {len(targets)} 台设备")
            return True
        return False

    def open_scheduled_tasks_window(self):
        if self.reuse_window("scheduled_tasks_window"):
            return
        window = ctk.CTkToplevel(self)
        self.scheduled_tasks_window = window
        window.title("定时任务")
        self.show_child_window(window, 560, 520)
        window.protocol("WM_DELETE_WINDOW", lambda: close_scheduled_window())
        window.bind(
            "<Destroy>",
            lambda event: setattr(self, "scheduled_tasks_window", None) if event.widget is window else None
        )
        window.grid_columnconfigure(0, weight=1)
        window.grid_rowconfigure(1, weight=1)

        def close_scheduled_window():
            if getattr(self, "scheduled_task_edit_window", None) is not None:
                try:
                    if self.scheduled_task_edit_window.winfo_exists():
                        self.scheduled_task_edit_window.destroy()
                except Exception:
                    pass
                self.scheduled_task_edit_window = None
            self.scheduled_tasks_window = None
            window.destroy()

        ctk.CTkLabel(window, text="定时自动下发任务，每30秒检查一次。", anchor="w").grid(
            row=0, column=0, padx=12, pady=(12, 4), sticky="w"
        )

        list_frame = ctk.CTkScrollableFrame(window)
        list_frame.grid(row=1, column=0, padx=12, pady=4, sticky="nsew")
        list_frame.grid_columnconfigure(0, weight=1)

        def render_list():
            for w in list_frame.winfo_children():
                w.destroy()
            if not self.scheduled_tasks:
                ctk.CTkLabel(list_frame, text="暂无定时任务", text_color="gray").grid(row=0, column=0, pady=12)
                return
            for i, task in enumerate(self.scheduled_tasks):
                enabled = task.get("enabled", True)
                label = task.get("label") or task.get("time_str", "")
                repeat_label = {"daily": "每天", "once": "单次", "interval": f"每{task.get('interval_minutes', 60)}分钟"}.get(task.get("repeat", "daily"), task.get("repeat", "daily"))
                task_label = task.get("queue_label") or "队列"
                detail = f"{task.get('time_str','?')}  {repeat_label}  {task.get('target', ALL_DEVICES)}  {task_label or '队列'}"
                color = "#1F6AA5" if enabled else "#555"
                row_frame = ctk.CTkFrame(list_frame, fg_color=color)
                row_frame.grid(row=i, column=0, padx=4, pady=3, sticky="ew")
                row_frame.grid_columnconfigure(0, weight=1)
                ctk.CTkLabel(row_frame, text=f"{label}  —  {detail}", anchor="w", font=("Consolas", 12)).grid(
                    row=0, column=0, padx=8, pady=4, sticky="ew"
                )
                btn_row = ctk.CTkFrame(row_frame, fg_color="transparent")
                btn_row.grid(row=1, column=0, padx=4, pady=(0, 4), sticky="ew")
                btn_row.grid_columnconfigure((0, 1, 2), weight=1)
                ctk.CTkButton(btn_row, text="启用" if not enabled else "禁用", width=60,
                              command=lambda idx=i: toggle_task(idx)).grid(row=0, column=0, padx=3, sticky="ew")
                ctk.CTkButton(btn_row, text="编辑", width=60,
                              command=lambda idx=i: edit_task(idx)).grid(row=0, column=1, padx=3, sticky="ew")
                ctk.CTkButton(btn_row, text="删除", width=60, fg_color="#B91C1C", hover_color="#7F1D1D",
                              command=lambda idx=i: delete_task(idx)).grid(row=0, column=2, padx=3, sticky="ew")

        def toggle_task(idx):
            new_enabled = not self.scheduled_tasks[idx].get("enabled", True)
            self.scheduled_tasks[idx]["enabled"] = new_enabled
            if new_enabled:
                self.scheduled_tasks[idx]["last_fired"] = ""
                self.scheduled_tasks[idx]["last_fired_ts"] = 0
                self.log(f"⏰ 定时任务已启用并重置触发状态: {self.scheduled_tasks[idx].get('label')}")
            self.save_app_config()
            render_list()

        def delete_task(idx):
            self.scheduled_tasks.pop(idx)
            self.save_app_config()
            render_list()

        def edit_task(idx):
            open_edit_dialog(self.scheduled_tasks[idx], idx)

        def open_edit_dialog(existing=None, edit_idx=None):
            if self.reuse_window("scheduled_task_edit_window"):
                return
            dlg = ctk.CTkToplevel(window)
            self.scheduled_task_edit_window = dlg
            dlg.title("编辑定时任务" if existing else "新建定时任务")
            self.show_child_window(dlg, 520, 560)
            self.setup_modal_window(dlg, window, on_close=lambda: close_edit_dialog())
            dlg.bind(
                "<Destroy>",
                lambda event: setattr(self, "scheduled_task_edit_window", None) if event.widget is dlg else None
            )
            dlg.grid_columnconfigure(1, weight=1)

            def close_edit_dialog():
                try:
                    dlg.grab_release()
                except Exception:
                    pass
                self.scheduled_task_edit_window = None
                dlg.destroy()

            def row_label(r, text):
                ctk.CTkLabel(dlg, text=text, anchor="e").grid(row=r, column=0, padx=(12, 6), pady=6, sticky="e")

            row_label(0, "名称")
            label_var = ctk.StringVar(value=existing.get("label", "") if existing else "")
            ctk.CTkEntry(dlg, textvariable=label_var).grid(row=0, column=1, padx=(0, 12), pady=6, sticky="ew")

            row_label(1, "时间 HH:MM\n(间隔模式忽略)")
            time_var = ctk.StringVar(value=existing.get("time_str", "08:00") if existing else "08:00")
            ctk.CTkEntry(dlg, textvariable=time_var).grid(row=1, column=1, padx=(0, 12), pady=6, sticky="ew")

            row_label(2, "重复")
            repeat_var = ctk.StringVar(value=existing.get("repeat", "daily") if existing else "daily")
            ctk.CTkOptionMenu(dlg, variable=repeat_var, values=["daily", "once", "interval"]).grid(
                row=2, column=1, padx=(0, 12), pady=6, sticky="ew"
            )

            row_label(3, "间隔分钟")
            interval_var = ctk.StringVar(value=str(existing.get("interval_minutes", 60)) if existing else "60")
            ctk.CTkEntry(dlg, textvariable=interval_var).grid(row=3, column=1, padx=(0, 12), pady=6, sticky="ew")

            row_label(4, "终止时间")
            end_at_var = ctk.StringVar(value=existing.get("end_at", "") if existing else "")
            ctk.CTkEntry(dlg, textvariable=end_at_var, placeholder_text="可空，YYYY-MM-DD HH:MM").grid(
                row=4, column=1, padx=(0, 12), pady=6, sticky="ew"
            )

            row_label(5, "目标设备")
            device_options = [ALL_DEVICES] + list(self.devices.keys())
            target_var = ctk.StringVar(value=existing.get("target", ALL_DEVICES) if existing else ALL_DEVICES)
            ctk.CTkOptionMenu(dlg, variable=target_var, values=device_options).grid(
                row=5, column=1, padx=(0, 12), pady=6, sticky="ew"
            )

            row_label(6, "队列任务")
            queue_options = self.get_saved_queue_options()
            current_queue_label = ""
            if existing:
                current_queue = self.find_saved_queue_by_label(existing.get("queue_id") or existing.get("queue_label"))
                if current_queue:
                    current_queue_label = self.queue_label(current_queue)
            queue_var = ctk.StringVar(value=current_queue_label or (queue_options[0] if queue_options else "无已保存队列"))
            ctk.CTkOptionMenu(dlg, variable=queue_var, values=queue_options or ["无已保存队列"]).grid(
                row=6, column=1, padx=(0, 12), pady=6, sticky="ew"
            )

            def save_dlg():
                t = time_var.get().strip()
                rpt = repeat_var.get()
                # interval 模式不需要 time_str，跳过格式校验
                if rpt != "interval":
                    if len(t) != 5 or t[2] != ":" or not t[:2].isdigit() or not t[3:].isdigit():
                        self.log("⚠️ 时间格式错误，请输入 HH:MM")
                        return
                try:
                    interval_minutes = max(1, int(interval_var.get().strip() or "60"))
                except ValueError:
                    self.log("⚠️ 间隔分钟必须是数字")
                    return
                end_at = end_at_var.get().strip()
                if end_at:
                    try:
                        time.strptime(end_at, "%Y-%m-%d %H:%M")
                    except ValueError:
                        self.log("⚠️ 终止时间格式错误，请输入 YYYY-MM-DD HH:MM")
                        return
                selected_queue = self.find_saved_queue_by_label(queue_var.get())
                new_schedule_signature = {
                    "time_str": t,
                    "repeat": repeat_var.get(),
                    "interval_minutes": interval_minutes,
                    "end_at": end_at,
                    "target": target_var.get(),
                    "queue_id": selected_queue.get("id") if selected_queue else "",
                    "queue_items": list(selected_queue.get("tasks") or []) if selected_queue else [],
                }
                old_schedule_signature = {}
                if existing:
                    old_schedule_signature = {
                        "time_str": existing.get("time_str"),
                        "repeat": existing.get("repeat"),
                        "interval_minutes": existing.get("interval_minutes"),
                        "end_at": existing.get("end_at", ""),
                        "target": existing.get("target"),
                        "queue_id": existing.get("queue_id", ""),
                        "queue_items": list(existing.get("queue_items") or []),
                    }
                schedule_changed = (not existing) or (new_schedule_signature != old_schedule_signature)
                entry = {
                    "id": existing.get("id") if existing else int(time.time() * 1000),
                    "label": label_var.get().strip() or t,
                    "time_str": t,
                    "repeat": repeat_var.get(),
                    "interval_minutes": interval_minutes,
                    "end_at": end_at,
                    "target": target_var.get(),
                    "mode": "queue",
                    "queue_id": selected_queue.get("id") if selected_queue else "",
                    "queue_label": selected_queue.get("label") if selected_queue else "",
                    "queue_items": list(selected_queue.get("tasks") or []) if selected_queue else [],
                    "enabled": existing.get("enabled", True) if existing else True,
                    "last_fired": "" if schedule_changed else existing.get("last_fired", ""),
                    "last_fired_ts": 0 if schedule_changed else existing.get("last_fired_ts", 0),
                }
                if edit_idx is not None:
                    self.scheduled_tasks[edit_idx] = entry
                else:
                    self.scheduled_tasks.append(entry)
                if schedule_changed:
                    self.log(f"⏰ 定时任务已按新设置重置触发状态: {entry.get('label')}")
                self.save_app_config()
                render_list()
                close_edit_dialog()

            ctk.CTkButton(dlg, text="保存", command=save_dlg).grid(
                row=7, column=0, columnspan=2, padx=12, pady=(12, 12), sticky="ew"
            )

        add_frame = ctk.CTkFrame(window, fg_color="transparent")
        add_frame.grid(row=2, column=0, padx=12, pady=(4, 12), sticky="ew")
        ctk.CTkButton(add_frame, text="+ 新建定时任务", command=lambda: open_edit_dialog()).pack(side="left", padx=4)
        ctk.CTkButton(add_frame, text="关闭", command=close_scheduled_window).pack(side="right", padx=4)

        render_list()


if __name__ == "__main__":
    ctk.set_appearance_mode("Dark")
    ctk.set_default_color_theme("blue")

    app = WSServerUI()

    def on_closing():
        try:
            app.save_app_config()
        except Exception:
            pass
        if app.loop:
            try:
                for session in list(app.devices.values()):
                    asyncio.run_coroutine_threadsafe(app.close_websocket(session.websocket), app.loop)
            except Exception:
                pass
            try:
                app.loop.call_soon_threadsafe(app.loop.stop)
            except Exception:
                pass
        app.destroy()

    app.protocol("WM_DELETE_WINDOW", on_closing)
    app.mainloop()
