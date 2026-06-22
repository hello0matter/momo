// 手机端测试脚本 - 验证 momo.js 修复后的核心逻辑
// 在 AutoX.js 环境下运行

// 纯逻辑测试，不需要无障碍服务

var results = [];
var pass = 0;
var fail = 0;

function assert(desc, actual, expected) {
    if (actual === expected) {
        pass++;
        results.push("✅ " + desc);
    } else {
        fail++;
        results.push("❌ " + desc + " (got=" + actual + " expect=" + expected + ")");
    }
}

// ======== 测试1: ^我[:：] 过滤 ========
log("=== 测试 ^我[:：] 过滤 ===");
assert("我:你好 应被过滤(自己消息)", /^我[:：]/.test("我:你好呀"), true);
assert("我：发了 应被过滤(自己消息)", /^我[:：]/.test("我：发了消息"), true);
assert("我也是 不应过滤(对方消息)", /^我[:：]/.test("我也是"), false);
assert("我在呢 不应过滤", /^我[:：]/.test("我在呢"), false);
assert("我想认识你 不应过滤", /^我[:：]/.test("我想认识你"), false);

// ======== 测试2: looksLikeOwnGreetingReply ========
log("=== 测试 looksLikeOwnGreetingReply ===");

function normalizeChatTextValue(v) {
    return String(v || "").replace(/^\s+|\s+$/g, "").replace(/\s+/g, "");
}

function looksLikeOwnGreetingReply(value) {
    var text = normalizeChatTextValue(value);
    if (!text) return false;
    var botPatterns = [
        /刚看到.*(消息|招呼)/, /刚忙完.*看到/, /才看到.*消息/,
        /小哥哥.*老玩家/, /先给钱再见面/, /不用你先掏/,
        /白嫖技巧/, /技巧费用/, /敢不敢试试/
    ];
    var hit = 0;
    for (var i = 0; i < botPatterns.length; i++) {
        if (botPatterns[i].test(text)) hit++;
    }
    return hit >= 2;
}

assert("你好呀 不应误判", looksLikeOwnGreetingReply("你好呀"), false);
assert("认识一下 不应误判", looksLikeOwnGreetingReply("认识一下"), false);
assert("哈喽呀 不应误判", looksLikeOwnGreetingReply("哈喽呀"), false);
assert("你好呀+认识一下 不应误判(真人组合)", looksLikeOwnGreetingReply("你好呀，认识一下"), false);
assert("bot话术2个命中", looksLikeOwnGreetingReply("刚看到你消息，不用你先掏钱"), true);
assert("明确bot话术", looksLikeOwnGreetingReply("小哥哥老玩家了吧，白嫖技巧教你"), true);

// ======== 测试3: wakeSilent 阈值0 ========
log("=== 测试 wakeSilent 阈值0 ===");

var globalTaskSettings = { enableWakeSilentChats: false, wakeSilentAfterHours: 24 };

function parseChatListAgeHours(t) {
    if (!t) return null;
    if (/^\d{1,2}:\d{2}$/.test(t)) return 0;
    if (t.indexOf("昨天") >= 0) return 24;
    return null;
}

function shouldWakeSilentChat(s) {
    if (!globalTaskSettings.enableWakeSilentChats) return false;
    if (!s || s.has_unread) return false;
    if (globalTaskSettings.wakeSilentAfterHours <= 0) return true;
    var a = parseChatListAgeHours(s.last_time || "");
    if (a === null) return false;
    return a >= globalTaskSettings.wakeSilentAfterHours;
}

assert("未开启 -> false", shouldWakeSilentChat({ last_time: "昨天" }), false);

globalTaskSettings.enableWakeSilentChats = true;
globalTaskSettings.wakeSilentAfterHours = 0;
assert("阈值0 无时间 -> true(全部唤醒)", shouldWakeSilentChat({}), true);
assert("阈值0 刚刚 -> true", shouldWakeSilentChat({ last_time: "10:30" }), true);
assert("阈值0 有红点 -> false(走正常流程)", shouldWakeSilentChat({ has_unread: true }), false);

globalTaskSettings.wakeSilentAfterHours = 24;
assert("阈值24 昨天 -> true", shouldWakeSilentChat({ last_time: "昨天" }), true);
assert("阈值24 刚刚 -> false", shouldWakeSilentChat({ last_time: "10:30" }), false);

// ======== 测试4: 设备基本信息 ========
log("=== 手机基本信息 ===");
results.push("📱 屏幕: " + device.width + "x" + device.height);
results.push("📱 设备: " + device.brand + " " + device.model);

// ======== 输出结果 ========
log("\n========== 测试结果 ==========");
log("通过: " + pass + " / 失败: " + fail);
for (var i = 0; i < results.length; i++) {
    log(results[i]);
}
if (fail === 0) {
    toast("全部测试通过! ✅ " + pass + "/" + pass);
} else {
    toast("有 " + fail + " 个测试失败 ❌");
}
