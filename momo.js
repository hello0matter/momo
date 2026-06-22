// "ui";
importPackage(Packages["okhttp3"]);
// importClass(com.googlecode.tesseract.android.TessBaseAPI)

function getEngineId(engineObj) {
    try {
        return typeof engineObj.id == "function" ? engineObj.id() : engineObj.id;
    } catch (e) {
        return "";
    }
}

var CURRENT_ENGINE_ID = getEngineId(engines.myEngine());

function stopDuplicateEngines() {
    try {
        var allEngines = engines.all();
        for (var i = 0; i < allEngines.length; i++) {
            var engineItem = allEngines[i];
            if (getEngineId(engineItem) == CURRENT_ENGINE_ID) {
                continue;
            }
            var source = "";
            try {
                source = String(engineItem.getSource());
            } catch (e) {
                source = "";
            }
            if (source.indexOf("momo.js") >= 0 || source.indexOf("remote-momo.js") >= 0) {
                log("停止重复脚本实例: " + getEngineId(engineItem));
                engineItem.forceStop();
            }
        }
    } catch (e) {
        log("检查重复脚本失败: " + e);
    }
}

// var tessocr = new TessBaseAPI()
// var dataPath = files.path("./")
// var ok = tessocr.init(dataPath, "eng+chi_sim")
// if (ok) {
//     toastLog("初始化AIocr模型成功: " + tessocr.getInitLanguagesAsString())
// } else {
//     toastLog("初始化AIocr模型失败")
// }
// 使用readFile读取文件，参见https://nodejs.org/dist/latest-v16.x/docs/api/fs.html#fsreadfilepath-options-callback
// fs.readFile('/sdcard/脚本/nhAutojs.js', {'encoding': 'utf-8'}, (err, data) => {
//     if (err) {
//         console.error("读取文件失败:", err);
//     } else {

//         console.log("读取文件成功:", data);
//     }
// });

// 生成一个范围内的随机时间（毫秒）
//idEndsWith()使用在不需要等待时间的判断中，Now结尾的函数 意思是可以设置等待时间等多种参数 >0就可以说明执行成功
//selectext为检查控件的文本，最后的findOne已经内置在方法 所以只用传入想传入的选择器，
//exitext是退出的选择器文本，如果检测到就会退出，timesleep是时间控制条件 如果超时就会退出，这些失败之后的返回结果 都是<0的
//一般嵌套的if中 exitext 是下一个selectext，这样可以实现快速的判断,但是不会执行功能了，因为出现了要出现的内容，模拟人类看到了内容，就不需要再进行操作，时间判断和看到内容的这个判断都是在函数中循环的最前面的
//所有的方法都包含了容错总函数fault处理
//如果是一套操作的流程的话 建议使用if嵌套我们的函数，
//如果是可能用户会弹出 或者会有可能是其他流程打断 或者是可能界面就在嵌套if想设置的地方，不需要判断前面点击的东西 就直接平铺我们的函数
//大部分无需等待时间的 请无需依赖框架，自行使用autojs函数处理
//请多在脚本编写的时候考虑安卓动画的延时问题，异步的去思考问题，但是同步化的编写可读性高的代码
//判断的话 不要太多 以一个功能点为判断 进去了之后考虑是不是需要卡死 在if里面的可能会卡死主要看最外层的在循环中是否一直能被识别到。
// 所以就是一个界面可以多加一层if 经量试图剥离业务和点击的关系，如果有必要时暂停的业务让他进去sleep，也要做好容错性(当然框架函数基本自带容错)
//exit存在就是返回-1 1 2 不存在的函数就是true和false
//控件可以多加几个选择器，如果是depth类型选的 容易造成误选，所以要多加
//建议判断直接判断最后一个判断的控件 用区域锁定 这样会方便快捷很多 也不容易出错
function gettime() {
    //获取当前的时间
    let date_ = new Date();
    return (date_.getHours() + "时" + date_.getMinutes() + "分" + date_.getSeconds())
}

function getDatetime() {
    //获取当前的年月日
    let date_ = new Date();
    return (date_.getFullYear() + "." + date_.getMonth() + "." + date_.getDate() + "." + date_.getHours() + ":" + date_.getMinutes() + ":" + date_.getSeconds())
}

function getDatetimeDay() {
    //获取当前的年月日
    let date_ = new Date();
    return (date_.getMonth() + "月" + date_.getDate() + "日")
}

function getRandomMath(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 随机点击某个位置
function randomClick(x, y, root) {
    var delay = getRandomMath(100, 700); // 随机延迟500ms到2000ms之间
    sleep(delay);
    if (root) {
        Tap(x, y)
    } else {
        click(x, y);
    }
    log("randomClick", x, y, root)
}

// 随机点击某个位置elem
function randomClicke(elem, root) {
    var bounds = elem.bounds(); // 获取控件的边界
    var width = bounds.width();
    var height = bounds.height();
    // log(width, height, bounds.left, bounds.right)
    // 计算20%区域
    var offsetX = width * 0.1; // 20% 的宽度
    var offsetY = height * 0.1; // 20% 的高度

    // 在控件内的20%区域随机点击
    var x = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
    var y = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);

    // log(bounds.left)

    var delay = getRandomMath(100, 700); // 随机延迟500ms到2000ms之间
    sleep(delay);
    if (root) {
        Tap(x, y)
    } else {
        click(x, y);
    }
    // log("randomClick", x, y, root)
}

// 随机按住某个位置
function randomPress(x, y, isroot) {
    var delay = getRandomMath(100, 400); // 随机延迟500ms到2000ms之间
    sleep(delay);
    var delay2 = getRandomMath(100, 400); // 随机延迟500ms到2000ms之间
    if (isroot) {
        // rootTap.press(x, y, delay2);

        press(x, y, delay2);
    } else {

        press(x, y, delay2);
    }
    // log("randomPress", x, y, isroot)

}

// 随机按住某个位置
function randomPresse(elem, isroot) {

    var bounds = elem.bounds(); // 获取控件的边界
    var width = bounds.width();
    var height = bounds.height();
    // log(width, height, bounds.left, bounds.right)
    // 计算20%区域
    var offsetX = width * 0.1; // 20% 的宽度
    var offsetY = height * 0.1; // 20% 的高度

    // 在控件内的20%区域随机点击

    var x = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
    var y = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);


    var delay = getRandomMath(100, 400); // 随机延迟500ms到2000ms之间
    sleep(delay);
    var delay2 = getRandomMath(100, 400); // 随机延迟500ms到2000ms之间
    if (isroot) {
        // rootTap.press(x, y, delay2);

        press(x, y, delay2);
    } else {

        press(x, y, delay2);
    }
    // log("randomPress", x, y, isroot)
}

// 随机滑动
function randomSwipe(startX, startY, distance, duration, isroot) {
    var endX = startX + distance * (Math.random() < 0.5 ? 1 : -1); // 随机滑动方向
    var endY = startY + distance * (Math.random() < 0.5 ? 1 : -1);
    if (isroot) {
        Swipe(startX, startY, endX, endY, duration);
    } else {
        swipe(startX, startY, endX, endY, duration);
    }
    // log("randomSwipe", startX, startY, distance, duration, isroot)
}

// 随机滑动
function randomSwipee(elem, isroot) {
    var bounds = elem.bounds(); // 获取控件的边界
    var width = bounds.width();
    var height = bounds.height();
    // log(width, height, bounds.left, bounds.right)
    // 计算20%区域
    var offsetX = width * 0.1; // 20% 的宽度
    var offsetY = height * 0.1; // 20% 的高度

    // 在控件内的20%区域随机点击
    // log(bounds.left)

    // 在控件内的20%区域随机滑动
    var startX = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
    var startY = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);
    var distance = getRandomMath(1, 5); // 滑动距离1到20像素
    var duration = getRandomMath(100, 800); // 滑动时间0.1s到1.5s（以毫秒为单位）

    var endX = startX + distance * (Math.random() < 0.5 ? 1 : -1); // 随机滑动方向
    var endY = startY + distance * (Math.random() < 0.5 ? 1 : -1);
    if (isroot) {
        Swipe(startX, startY, endX, endY, duration);
    } else {
        swipe(startX, startY, endX, endY, duration);
    }
    // log("randomSwipe", startX, startY, distance, duration, isroot)
}

// 随机点击或者滑动或者按住,暴力解决风控问题，也可以拆分使用
function randomTap(element, isroot) {
    if (element) {
        var bounds = element.bounds(); // 获取控件的边界
        var width = bounds.width();
        var height = bounds.height();
        // log(width, height, bounds.left, bounds.right)
        // 计算20%区域
        var offsetX = width * 0.1; // 20% 的宽度
        var offsetY = height * 0.1; // 20% 的高度
        let manner = Math.random();
        // 随机选择执行点击或滑动
        var actionType = manner < 0.666 ? manner < 0.333 ? "press" : "click" : "swipe";
        // log(actionType)
        if (actionType === "click") {
            // 在控件内的20%区域随机点击
            var x = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
            var y = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);
            randomClick(x, y, isroot);

        } else if (actionType === "swipe") {
            // 在控件内的20%区域随机滑动
            var startX = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
            var startY = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);
            var distance = getRandomMath(1, 5); // 滑动距离1到20像素
            var duration = getRandomMath(100, 800); // 滑动时间0.1s到1.5s（以毫秒为单位）
            randomSwipe(startX, startY, distance, duration, isroot);
        } else {
            var x = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
            var y = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);
            randomPress(x, y, isroot);
        }
    } else {
        log("未能点击指定的控件，此控件的变量异常: " + selectText);
    }
}

function mylog(content, taskid) {
    if (!taskid) {
        taskid = 0
    }
    var logLine = taskid + "|" + getDatetime() + ": " + content;
    try {
        log(logLine);
    } catch (ignoreLogError) {
    }
    let timefile = logPath + getDatetimeDay() + "/" + taskid + ".txt";
    if (files.isFile(timefile)) {
        let logfile = open(timefile, mode = "a", encoding = "utf-8", bufferSize = 8192)
        // logfile = files.read(timefile)
        logfile.writeline(logLine)
        logfile.close()
    } else {
        files.createWithDirs(timefile);
        let logfile = open(timefile, mode = "a", encoding = "utf-8", bufferSize = 8192)
        // logfile = files.read(timefile)
        logfile.writeline(logLine)
        logfile.close()
    }
}

function safeTextOf(node) {
    try {
        if (!node) {
            return "";
        }
        return String(node.text() || node.desc() || "");
    } catch (e) {
        return "";
    }
}

function safeNodeId(node) {
    try {
        if (!node || !node.id) {
            return "";
        }
        return String(node.id() || "");
    } catch (e) {
        return "";
    }
}

function safeClassNameOf(node) {
    try {
        if (!node || !node.className) {
            return "";
        }
        return String(node.className() || "");
    } catch (e) {
        return "";
    }
}

function safeChildCount(node) {
    try {
        if (!node || !node.childCount) {
            return 0;
        }
        return Number(node.childCount() || 0);
    } catch (e) {
        return 0;
    }
}

function safeChildAt(node, index) {
    try {
        if (!node || !node.child) {
            return null;
        }
        return node.child(index);
    } catch (e) {
        return null;
    }
}

function isChatNoiseText(value) {
    value = String(value || "").replace(/^\s+|\s+$/g, "");
    if (!value) {
        return true;
    }
    if (isSystemChatPrompt(value)) {
        return true;
    }
    if (/^\d{1,2}:\d{2}$/.test(value)) {
        return true;
    }
    if (/^\d{4}[-./]\d{2}/.test(value)) {
        return true;
    }
    if (/^\d+(\.\d+)?km/.test(value)) {
        return true;
    }
    var fixedNoiseTexts = {
        "发送": true,
        "关注": true,
        "列表": true,
        "聊天": true,
        "文件": true,
        "示例代码": true,
        "东市": true,
        "文件夹": true,
        "件": true,
        "一": true,
        "是否关注对方？": true,
        "关注后可订阅对方动态": true,
        "回复即可开始聊天": true
    };
    return !!fixedNoiseTexts[value];
}

function isSystemChatPrompt(value) {
    value = String(value || "");
    return value.indexOf("火花快消失") >= 0
        || value.indexOf("聊天点亮") >= 0
        || value.indexOf("互聊中断") >= 0
        || value.indexOf("恢复后火花天数") >= 0
        || value.indexOf("抢车位") >= 0
        || value.indexOf("停车") >= 0
        || value.indexOf("火花标识") >= 0
        || value.indexOf("已连续互聊") >= 0
        || value.indexOf("精彩短剧") >= 0
        || value.indexOf("热门短剧") >= 0
        || value.indexOf("小宇宙电波") >= 0
        || value.indexOf("关注对方，可接收对方动态") >= 0
        || value.indexOf("对方关注了你") >= 0
        || value.indexOf("继续开启今日聊天") >= 0
        || value.indexOf("你们的匹配度超高") >= 0
        || value.indexOf("五一红包") >= 0
        || value.indexOf("抢红包") >= 0
        || value.indexOf("红包免费送") >= 0
        || value.indexOf("最后72小时") >= 0
        || value.indexOf("优惠") >= 0
        || value.indexOf("活动") >= 0;
}

function collectNodeTextsDeep(node, texts, seenTexts, depth) {
    texts = texts || [];
    seenTexts = seenTexts || {};
    depth = depth || 0;
    if (!node || depth > 8) {
        return texts;
    }
    var nodeId = safeNodeId(node);
    if (nodeId.indexOf("message_tv_timestamp") >= 0
        || nodeId.indexOf("message_status_view") >= 0
        || nodeId.indexOf("iv_message_status") >= 0
        || nodeId.indexOf("message_iv_userphoto") >= 0
        || nodeId.indexOf("chat_toolbar_avatar") >= 0
        || nodeId.indexOf("topbar_") >= 0) {
        return texts;
    }
    var values = [safeTextOf(node)];
    try {
        var descValue = String(node.desc ? (node.desc() || "") : "");
        if (descValue && values.indexOf(descValue) < 0) {
            values.push(descValue);
        }
    } catch (e) {
    }
    for (var vi = 0; vi < values.length; vi++) {
        var value = String(values[vi] || "").replace(/^\s+|\s+$/g, "");
        if (!value || isChatNoiseText(value) || seenTexts[value]) {
            continue;
        }
        seenTexts[value] = true;
        texts.push(value);
    }
    var childCount = safeChildCount(node);
    for (var ci = 0; ci < childCount; ci++) {
        collectNodeTextsDeep(safeChildAt(node, ci), texts, seenTexts, depth + 1);
    }
    return texts;
}

function findAncestorByIdContains(node, idKeyword, maxLevels) {
    maxLevels = maxLevels || 8;
    var current = node;
    for (var level = 0; current && level < maxLevels; level++) {
        var nodeId = safeNodeId(current);
        if (nodeId && nodeId.indexOf(idKeyword) >= 0) {
            return current;
        }
        try {
            current = current.parent();
        } catch (e) {
            current = null;
        }
    }
    return null;
}

function ensureScreenCaptureReady(taskid) {
    if (globalScreenCaptureReady) {
        return true;
    }
    try {
        globalScreenCaptureReady = !!requestScreenCapture(false);
        return globalScreenCaptureReady;
    } catch (e) {
        mylog("请求截图权限失败: " + e, taskid);
        return false;
    }
}

function ocrBubbleText(taskid, targetNode, options) {
    if (!targetNode) {
        return "";
    }
    try {
        if (!ensureScreenCaptureReady(taskid)) {
            return "";
        }
        var screenImg = captureScreen();
        if (!screenImg) {
            return "";
        }
        var bubbleBounds = targetNode.bounds();
        if (!bubbleBounds || bubbleBounds.width() < 20 || bubbleBounds.height() < 20) {
            return "";
        }
        var padding = 18;
        var clipLeft = Math.max(0, bubbleBounds.left - padding);
        var clipTop = Math.max(0, bubbleBounds.top - padding);
        var clipRight = Math.min(device.width, bubbleBounds.right + padding);
        var clipBottom = Math.min(device.height, bubbleBounds.bottom + padding);
        var clipWidth = clipRight - clipLeft;
        var clipHeight = clipBottom - clipTop;
        if (clipWidth < 20 || clipHeight < 20) {
            return "";
        }
        var clipImg = images.clip(screenImg, clipLeft, clipTop, clipWidth, clipHeight);
        if (!clipImg) {
            return "";
        }
        if (options && options.debugBubbleOcr) {
            try {
                files.ensureDir("/sdcard/fczlog/ocr_bubbles/");
                images.save(clipImg, "/sdcard/fczlog/ocr_bubbles/bubble_" + new Date().getTime() + ".png");
            } catch (saveError) {
            }
        }
        var results = paddle.ocr(clipImg, 2, false);
        if (!results || !results.length) {
            mylog("气泡OCR无结果 bounds=" + String(bubbleBounds), taskid);
            return "";
        }
        var lines = [];
        for (var i = 0; i < results.length; i++) {
            var lineText = String(results[i].text || "").replace(/^\s+|\s+$/g, "");
            if (!lineText || isChatNoiseText(lineText)) {
                continue;
            }
            var bounds = results[i].bounds;
            var lineTop = 0;
            var lineLeft = 0;
            if (bounds && Array.isArray(bounds) && Array.isArray(bounds[0])) {
                lineTop = Math.min(bounds[0][1], bounds[1][1], bounds[2][1], bounds[3][1]);
                lineLeft = Math.min(bounds[0][0], bounds[1][0], bounds[2][0], bounds[3][0]);
            }
            lines.push({
                text: lineText,
                top: lineTop,
                left: lineLeft
            });
        }
        lines.sort(function(a, b) {
            if (Math.abs(a.top - b.top) > 10) {
                return a.top - b.top;
            }
            return a.left - b.left;
        });
        var merged = [];
        var seen = {};
        for (var li = 0; li < lines.length; li++) {
            if (!seen[lines[li].text]) {
                seen[lines[li].text] = true;
                merged.push(lines[li].text);
            }
        }
        var ocrText = merged.join(" ");
        mylog("气泡OCR结果 bounds=" + String(bubbleBounds) + " text=" + ocrText, taskid);
        return ocrText;
    } catch (e) {
        mylog("气泡OCR失败: " + e, taskid);
        return "";
    }
}

function readJsonFile(path, fallbackValue) {
    try {
        if (!files.exists(path)) {
            return fallbackValue;
        }
        var raw = files.read(path, "utf-8");
        if (!raw) {
            return fallbackValue;
        }
        return JSON.parse(raw);
    } catch (e) {
        log("读取JSON失败: " + path + " " + e);
        return fallbackValue;
    }
}

function writeJsonFile(path, value) {
    try {
        var parentPath = path.replace(/\/[^\/]+$/, "");
        files.ensureDir(parentPath);
        files.write(path, JSON.stringify(value, null, 2), "utf-8");
        return true;
    } catch (e) {
        log("写入JSON失败: " + path + " " + e);
        return false;
    }
}

function printtokenlog(content) {
    let tokenfile = tokenPath + getDatetimeDay() + ".txt";
    if (files.isFile(tokenfile)) {
        let logfile = open(tokenfile, mode = "a", encoding = "utf-8", bufferSize = 8192)
        // logfile = files.read(timefile)
        logfile.writeline(getDatetime() + ": " + content)
        logfile.close()
    } else {
        files.createWithDirs(tokenfile);
        let logfile = open(tokenfile, mode = "a", encoding = "utf-8", bufferSize = 8192)
        // logfile = files.read(timefile)
        logfile.writeline(getDatetime() + ": " + content)
        logfile.close()
    }
}

function getScreenCapture(taskid) {
    let createfile = false
    if (requestScreenCapture()) {
        let savepath = imgPath + getDatetimeDay() + "/"
        if (!files.exists(savepath)) {
            createfile = true
        }
        files.ensureDir(savepath)
        if (createfile) {
            sleep(200)
        }
        var img = captureScreen();
        images.save(img, savepath + "id" + taskid + "id" + gettime() + ".img")
    }
    //如果请求失败则终止脚本
    // exit();
}

//容错函数，不允许输入自建找控件函数，会陷入回调地狱
function fault() {
    // if (idEndsWith("vz.com:id/tv_dialog_confirm").exists()) {
    //     if (text("去看看").exists()) {
    //         mylog("出现弹窗，标题" + idEndsWith("vz.com:id/tv_dialog_tile").findOne().text() + " 内容:" + idEndsWith("vz.com:id/tv_dialog_confirm").findOne().text())
    //         randomClicke(text("去看看").findOne())
    //     }
    // }
    //     let logtext2 = idEndsWith("vz.com:id/scrollView")
    //     if (logtext2.exists()) {
    //         mylog(logtext2.findOne().text(), taskid)
    //     }
    //     getScreenCapture(taskid)
    //     randomClicke(idEndsWith("android:id/button1").findOne())
    //     // textContains("拒绝").findOne().click()
    // }
    // if (idEndsWith("vz.com:id/close_btn").selected(false).exists()) {
    //     randomClicke(idEndsWith("vz.com:id/close_btn").selected(false).findOne())
    //     mylog("弹窗了", taskid)
    //     getScreenCapture(taskid)
    // }
    // if (textContains("访问您的手机通话记录").exists()) {
    //     textContains("拒绝").findOne().click()
    // }
    // if (textContains("访问您的通讯录").exists()) {
    //     textContains("拒绝").findOne().click()
    // }
    // if (textContains("访问您设备上的照片").exists()) {
    //     textContains("拒绝").findOne().click()
    // }
    // if (textContains("您需要使用官方 fczlog 才能登录").exists()) {
    //     mylog("fczlog异常",taskid)
    //     sleep(1000)
    //     clearapp()
    //     sendfailnow = true
    // }
    // if (text("粘贴").exists()) {
    //     sleep(500)
    //     back()
    // }
    // if (textContains("要允许").exists() && textContains("允许").exists() && textContains("不允许").exists()) {
    //     if (randomClicke(text("不允许").findOne())) {

    //     }
    // }
    if (textContains("通知吗").exists()) {

        randomClicke(textContains("允许").findOne())
    }

}

//是否存在
function isExistsNow(selectext, sleeptime) {
    fault()
    returnStatus = false
    let isExists = selectext.exists();
    if (!sleeptime || sleeptime == null || sleeptime == undefined) {
        if (isExists) {
            returnStatus = true
        } else {
            returnStatus = false
        }

        return returnStatus
    } else {
        sleeptime = sleeptime * 10
    }

    for (let index = 0; index < sleeptime; index++) {
        sleep(100)
        fault()
        isExists = selectext.exists();
        if (isExists) {
            returnStatus = true
            break
        }
        if (index == sleeptime - 1) {
            returnStatus = false
            // mylog("未找到：" + selectext);
            log("未找到：" + selectext);
            break
        }
    }
    return returnStatus
}

//存在则点击
function isExistsTouch(selectext, sleeptime) {
    fault()
    returnStatus = false
    let isExists = selectext.exists();
    if (!sleeptime || sleeptime == null || sleeptime == undefined) {
        if (isExists) {
            returnStatus = true
            let elem = selectext.findOne();
            randomTap(elem)

            log("模拟点击：" + selectext)
        } else {
            returnStatus = false
        }

        return returnStatus

    } else {
        sleeptime = sleeptime * 10
    }

    for (let index = 0; index < sleeptime; index++) {
        sleep(100)
        fault()
        isExists = selectext.exists();
        if (isExists) {
            returnStatus = true
            let elem = selectext.findOne();
            randomTap(elem)

            log("模拟点击：" + selectext)
            break
        }
        if (index == sleeptime - 1) {
            returnStatus = false
            // mylog("未找到：" + selectext);

            log("未找到：" + selectext);
        }
    }
    return returnStatus
}

function shellCA() {
    shell("input keyevent --longpress 113", true)
    shell("input keyevent 29", true)
    shell("input keyevent 113", true)
}

//存在则输入
function isExistsInput(selectext, inputext, func, textid, sleeptime) {
    fault()
    returnStatus = false

    let isExists = selectext.exists();
    if (!sleeptime || sleeptime == null || sleeptime == undefined) {
        if (isExists) {
            returnStatus = true
            let elem = selectext.findOne();

            randomTap(elem)
            // shellCA()
            // sleep(1000)
            if (elem.text() !== inputext) {
                if (func != undefined) {
                    func()
                }
                sleep(200)
                mylog("输入文字:" + inputext)
                if (textid == undefined) {
                    setText(inputext)
                } else {
                    setText(textid, inputext)
                }
                log("输入之后文字：" + elem.text())
                sleep(200)
                // if (elem.text() !== inputext) {
                //     mylog("输入文字失败，强制赋值控件:" + inputext,taskid)
                //     // elem.setText(inputext)
                //     input(inputext)
                // }
                // elem.setText(inputext)
            }
        } else {
            returnStatus = false
        }

        return returnStatus
    } else {
        sleeptime = sleeptime * 10
    }

    for (let index = 0; index < sleeptime; index++) {
        sleep(100)
        fault()
        isExists = selectext.exists();
        if (isExists) {
            returnStatus = true
            const elem = selectext.findOne();
            // elem.setText()
            if (elem.text() !== inputext) {
                mylog("输入文字:" + inputext)
                if (textid == undefined) {
                    setText(inputext)
                } else {
                    setText(textid, inputext)
                }
                sleep(200)
                // elem.setText(inputext)
                log("输入之后文字：" + elem.text())
                randomTap(elem)

                // if (elem.text() !== inputext) {
                //     elem.performAction("select_all")
                //     press(67)
                //     // Text(inputext)
                // }
            }

            break
        }
        if (index == sleeptime - 1) {
            returnStatus = false
            // mylog("未找到：" + selectext);
            log("未找到：" + selectext);
            break
        }
    }
    return returnStatus
}


//等待出现则输入,带提前返回,单位秒,判断是否大于0,因为输入框老是有清除的一个动作 所以给他设置一个func 执行之前的一个方法调用，让用户自定义清楚方法
function isExistsInputExit(selectext, exitext, inputext, textid, func, sleeptime) {
    returnStatus = 0
    if (!sleeptime || sleeptime == null || sleeptime == undefined) {
        //提前找到待出现控件 退出
        if (exitext && exitext != null && exitext != undefined && exitext.exists()) {
            log("不输入了 提前退出" + exitext)
            returnStatus = 2
            return returnStatus
        }
        isExists = selectext.exists()
        if (isExists) {
            returnStatus = 1
            let elem = selectext.findOne();
            if (elem.text() !== inputext) {
                if (func != undefined) {
                    func()
                }
                randomTap(elem)
                sleep(200)
                mylog("输入文字:" + inputext)
                if (textid == undefined) {
                    setText(inputext)
                } else {
                    setText(textid, inputext)
                }
                sleep(200)
                log("输入之后文字：" + elem.text())
            }
            return returnStatus
        } else {
            returnStatus = -1
            return returnStatus
        }


    } else {
        sleeptime = sleeptime * 10
    }
    for (let index = 0; index < sleeptime; index++) {
        sleep(100)
        fault()
        //提前找到待出现控件 退出
        if (exitext && exitext != null && exitext != undefined && exitext.exists()) {
            returnStatus = 2
            break
        }
        if (selectext.exists()) {

            //成功找到控件 点击退出
            returnStatus = 1
            const elem = selectext.findOne();
            // elem.setText()
            // elem.setText(inputext)
            if (elem.text() !== inputext) {
                if (func != undefined) {
                    func()
                }
                randomTap(elem)
                // elem.performAction("select_all")
                // press(29, 100, "META_CTRL_ON")
                // press(67)
                sleep(200)
                mylog("输入文字:" + inputext)
                if (textid == undefined) {
                    setText(inputext)
                } else {
                    setText(textid, inputext)
                }
                sleep(200)
                log("输入之后文字：" + elem.text())
                // if (elem.text() !== inputext) {
                //     mylog("输入文字失败 强制赋值控件:" + inputext,taskid)

                //     input(inputext)
                // }
                // if (elem.text() !== inputext) {
                //     elem.setText(inputext)
                // }
            }

            // } else {
            //     elem.setText(inputext)
            // }
            break
        }
        if (index == sleeptime - 1) {

            returnStatus = -1
            // mylog("未找到：" + selectext);
            log("未找到：" + selectext);
            break
        }
    }
    return returnStatus
}

//等待出现则点击,带提前返回,单位秒,判断是否大于0
function isExistsTouchExit(selectext, exitext, sleeptime) {
    returnStatus = 0
    if (!sleeptime || sleeptime == null || sleeptime == undefined) {
        if (exitext && exitext != null && exitext != undefined && exitext.exists()) {
            returnStatus = 2
            return returnStatus
        }
        isExists = selectext.exists()
        if (isExists) {
            if (selectext.exists()) {
                //成功找到控件 点击退出
                returnStatus = 1
                let elem = selectext.findOne();
                randomTap(elem)
                log("模拟点击：" + selectext)
                returnStatus = 1
                return returnStatus
            }
        } else {
            returnStatus = -1
            return returnStatus
        }
    } else {
        sleeptime = sleeptime * 10
    }
    for (let index = 0; index < sleeptime; index++) {
        sleep(100)
        fault()
        //提前找到待出现控件 退出
        if (exitext && exitext != null && exitext != undefined && exitext.exists()) {
            returnStatus = 2
            break
        }
        if (selectext.exists()) {
            //成功找到控件 点击退出
            returnStatus = 1
            let elem = selectext.findOne();
            randomTap(elem)
            log("模拟点击：" + selectext)
            break
        }
        if (index == sleeptime - 1) {
            returnStatus = -1
            // mylog("未找到：" + selectext);
            log("未找到：" + selectext);
            break
        }
    }
    return returnStatus
}



function clickcanecl() {
    isExistsTouch(idEndsWith("vz.com:id/activity_login_userid_delete_btn"), 1)
    sleep(1000)
}
/**
 * 根据 taskid 和日期查找对应的日志文件，并返回文件内容。
 *
 * @param {string} taskid 要查找的日志文件的 taskid。
 * @param {string} dateStr 要查找的日志文件的日期，格式为 "YYYYMMDD"。
 * @returns {string|null} 如果找到文件，则返回文件内容；否则返回 null。
 */
function getLogContentByTaskidAndDate(dateStr, taskid) {

    // let logPath = "/sdcard/your/log/path/"; // 替换为你实际的日志文件路径
    let filename = logPath + dateStr + "/" + taskid + ".txt";;

    if (files.exists(filename)) {
        try {
            return files.read(filename, "utf-8");
        } catch (e) {
            mylog("读取日志文件出错：" + e, taskid)
            return null;
        }
    } else {

        mylog("未找到 taskid 为" + taskid + "日期为" + dateStr + "的日志文件", taskid)
        return null;
    }
}


function login(name, password, taskid) {
    try {
        fault()
        //点击我
        // if (idEndsWith("vz.com:id/main_mine_txt").exists()) {
        //     var mybuttontext = idEndsWith("vz.com:id/main_mine_txt").findOne();
        //     if (mybuttontext && mybuttontext.text() == "我" && mybuttontext.selected() == false) {
        //         randomTap(mybuttontext)
        //     }
        // }
        var startc = false
        if (isExistsTouchExit(idEndsWith("vz.com:id/home_tab_flight_me"), textContains("我的订单")) > 0) {

            log(idEndsWith("vz.com:id/tips").exists(), textContains("我的订单").exists(), textContains("常用信息").exists())
            startc = true
        }

        if (idEndsWith("vz.com:id/iv_vip_level").exists()) {
            logined = true
            loginstatus = "已经登录成功"
            logindump = true
            return
        }
        if (idEndsWith("vz.com:id/dialog_msg").exists()) {
            if (textContains("账号或密码错误")) {
                loginstatus = "密码错误"
                logindump = true
                getScreenCapture()
                mylog("密码错误", taskid)
                randomClicke(idEndsWith("vz.com:id/dialog_confirm").findOne())
                sleep(1000)
                back()
                return
            }
            randomClicke(idEndsWith("vz.com:id/dialog_confirm").findOne())
        }
        if (textContains("请输入图片验证码").exists()) {
            loginstatus = "打码"
            logindump = true
            getScreenCapture()
            mylog("打码", taskid)
            yzm = "test"
            // randomClicke(idEndsWith("vz.com:id/dialog_confirm").findOne())
            if (isExistsInputExit(idEndsWith("vz.com:id/yzm_input"), undefined, yzm, 0, clickcanecl, 5) > 0) {

            }
            sleep(1000)
            if (isExistsTouch(idEndsWith("vz.com:id/yzm_confirm"), 1)) {

            }
            if (textContains("验证码输入失败").exists()) {
                mylog("验证码输入失败", taskid)
            }
        }
        //点击登录注册
        if (startc) {
            log(idEndsWith("vz.com:id/login_input_mobile").exists())
            if (isExistsTouchExit(idEndsWith("vz.com:id/login_and_regist"), idEndsWith("vz.com:id/login_input_mobile")) > 0) {

                // //点击会员登录
                // sleep(1000)
                // if (isExistsTouchExit(idEndsWith("vz.com:id/login_input_mobile"), idEndsWith("vz.com:id/activity_login_et_member_account"), 15) > 0) {
                //     sleep(500)
                //输入手机号码
                if (isExistsInputExit(idEndsWith("vz.com:id/login_input_mobile"), undefined, name, 0, clickcanecl, 5) > 0) {
                    sleep(500)
                    //输入密码
                    if (isExistsInputExit(idEndsWith("vz.com:id/login_input_pwd"), undefined, password, 1, undefined, 5) > 0) {
                        sleep(500)
                        //点击隐私协议
                        if (isExistsNow(idEndsWith("vz.com:id/privacy_checkbox"), 1) > 0) {
                            //控件属性如果是没选中
                            if (idEndsWith("vz.com:id/privacy_checkbox").findOne().isSelected() == false) {
                                randomClicke(idEndsWith("vz.com:id/privacy_checkbox").findOne())
                            }
                            if (isExistsTouch(idEndsWith("vz.com:id/login_submit"), 1)) {
                                //小眼睛出现
                                if (isExistsNow(idEndsWith("vz.com:id/iv_vip_level"), 10)) {
                                    loginstatus = "已经登录成功"
                                    logined = true
                                    logindump = true
                                    log("已经登录成功")
                                }
                            }
                        }
                    } else {
                        loginstatus = "未找到手机密码输入框"
                        logindump = true
                        mylog("未找到手机密码输入框", taskid)
                    }
                } else {
                    loginstatus = "未找到手机号码输入框"
                    logindump = true
                    mylog("未找到手机号码输入框", taskid)
                }
                // } else {
                //     loginstatus = "未找到会员登录输入框"
                //     logindump = true
                //     mylog("未找到会员登录输入框", taskid)
                // }


            }
        }
    } catch (e) {
        logindump = true
        loginstatus = "报错" + e
        mylog("报错：" + e, taskid)
    }

}

function startselect(startcity) {
    let startelm = idEndsWith("vz.com:id/include_main_home_view_booking_tv_start")
    if (startelm.exists()) {
        log("start存在")
        let starttext = startelm.findOne().text().match(/\:(.*)$/)
        if (starttext && starttext.length > 0) {
            log(starttext[1] + "开始文本")
            starttext = starttext[1]
            if (starttext != startcity) {
                if (!zhaohuing) {
                    randomClicke(startelm.findOne())
                    zhaohustatus = 1
                    sleep(1000)
                }

            }
        }
    }


}

function endselect(endcity) {
    let endelm = idEndsWith("vz.com:id/include_main_home_view_booking_tv_back")
    if (endelm.exists()) {
        let endtext = endelm.findOne().text().match(/\:(.*)$/)
        if (endtext && endtext.length > 0) {
            log(endtext[1] + "结束文本")
            endtext = endtext[1]
            if (endtext != endcity) {
                if (!zhaohuing) {
                    randomClicke(endelm.findOne())
                    zhaohustatus = 2
                    sleep(1000)
                }
            }
        }
    }
}


function dataselect(date) {
    let dateelm = idEndsWith("vz.com:id/include_main_home_view_booking_tv_month_start")
    let test = date.match(/(\d*)月(\d*)日/)
    if (test && test.length > 1) {
        date = parseInt(test[1]) + "月" + parseInt(test[2]) + "日"
    }
    if (dateelm.exists()) {

        let datetext = dateelm.findOne().text()

        if (datetext && datetext.length > 0) {
            if (datetext != date) {
                // randomClicke(endelm)
                if (!zhaohuing) {
                    // setClip(1221);
                    // dateelm.paste()
                    // dateelm.setText(date)datetext
                    randomClicke(dateelm.findOne())
                    zhaohustatus = 3
                    sleep(1000)

                }
            } else {
                log("已经选好日子拉")
                //已经招呼到
                zhaohugood = true
                zhaohustatus = 3
                zhaohuing = false
            }
        }
    }
}
var nowfdjstatus = false

var mtime = 0
var fdjouttime = 0
var tjhbouttime = 0
function fdj(hb, year, month, day, starttime, endtime, taskid) {
    nowfdjstatus = "普通状态"
    fault()
    fdjouttime = fdjouttime + 1
    log(fdjouttime, "进行轮次")
    if (fdjouttime > 40) {
        fdjouttime = 0
        nowfdjstatus = "本次操作超时了"
        sleep(700)
        back()
        sleep(700)
        back()
        return
    }
    if (isExistsNow(idEndsWith("vz.com:id/block_view_right"))) {
        log(tjhbouttime, "进行下拉航班列表轮次")
        tjhbouttime = tjhbouttime + 1
        if (tjhbouttime > 8) {
            tjhbouttime = 0
            sleep(700)
            back()
        }
    }
    if (isExistsTouchExit(text("机票放大镜"), text("添加航班开启监测"), 0) > 0) {
        //点击放大镜
    }
    if (text("选择航班").exists()) {
        log("赋值中", hb)
        let hbtext = idEndsWith("vz.com:id/edt_flight_no").findOne()
        let tv_flight_date = idEndsWith("vz.com:id/tv_flight_date").findOne()
        if (hbtext.text() != hb) {
            sleep(600)
            hbtext.setText(hb)
        }
        if (tv_flight_date.text() != year + "年" + month + "月" + day + "日") {
            sleep(600)
            mtime = 0
            isExistsTouchExit(idEndsWith("vz.com:id/tv_flight_date"), idEndsWith("vz.com:id/month_num"), 1)
        }
        if (hbtext.text() == hb && tv_flight_date.text() == year + "年" + month + "月" + day + "日") {
            if (isExistsTouchExit(text("招呼航班"), text("招呼结果"), 0) > 0) {

            }
        }
    }
    if (isExistsNow(text("添加航班开启监测"))) {

        // elem = elem.findOne()
        if ((!text("选择航班").exists() && idEndsWith("vz.com:id/item_root").exists()) || text("当前暂无正在监测的航班").exists()) {
            sleep(200)
            let testbounds = text("添加航班开启监测").findOne().bounds()

            if (testbounds.top > device.height - 250) {

                elem = idEndsWith("vz.com:id/item_root").findOne().parent()
                var bounds = elem.bounds(); // 获取控件的边界
                var width = bounds.width();
                var height = bounds.height() - 300;
                // log(width, height, bounds.left, bounds.right)
                // 计算20%区域
                var offsetX = width * 0.40; // 20% 的宽度
                var offsetY = height * 0.40; // 20% 的高度

                // 在控件内的20%区域随机点击
                // log(bounds.left)

                // 在控件内的20%区域随机滑动
                var startX = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
                var startY = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);
                var distance = getRandomMath(200, 600); // 滑动距离1到20像素
                var duration = getRandomMath(10, 50); // 滑动时间0.1s到1.5s（以毫秒为单位）

                var endX = startX + distance * (Math.random() < 0.5 ? -0.1 : 0.1); // 随机滑动方向
                var endY = startY + distance * (Math.random() < 0.5 ? -1 : -1);
                swipe(startX, startY, endX, endY, duration);

            } else {
                randomClicke(text("添加航班开启监测").findOne())
            }
        }

    }
    if (isExistsTouchExit(text("开启免费退改提醒"), text("取消监测"), 1) > 0) {
        if (text("取消监测").exists) {

            nowfdjstatus = "已经开启过监测"
        } else {

            nowfdjstatus = "开启监测成功"
        }
        sleep(700)
        back()
        sleep(700)
        back()
        return
    }
    if (isExistsNow(idEndsWith("vz.com:id/dep_time"), 0)) {
        let deptimelist = idEndsWith("vz.com:id/dep_time").find()
        // let arrlist = idEndsWith("vz.com:id/arr_time").find()
        // let flight_statuslist = idEndsWith("vz.com:id/flight_status").find()
        // let attentionlist = idEndsWith("vz.com:id/attention").find()

        // log(text("\"" + starttime + "\"").exists())
        let deptime = deptimelist.findOne(text(starttime))
        if (deptime) {
            if (deptime.parent().find(idEndsWith("vz.com:id/flight_status").text("到达")).nonEmpty()) {
                nowfdjstatus = "航班已经到达了"
                sleep(700)
                back()
                return
            } else {
                let thisconent = deptime.parent().parent().parent().parent().parent()
                if (thisconent.find(idEndsWith("vz.com:id/attention")).nonEmpty()) {
                    randomClicke(thisconent.find(idEndsWith("vz.com:id/attention"))[0])
                    log("点击了")
                }
            }

            //到达时间版本
            // if (deptime.parent().find(idEndsWith("vz.com:id/arr_time").text(endtime)).nonEmpty()) {
            //     mylog("有航班", taskid)
            //     randomClicke(deptime.parent().find(idEndsWith("vz.com:id/attention"))[0])
            //     if (isExistsTouchExit(text("开启免费退改提醒"), text("取消监测"), 1) > 0) {
            //         mylog("开启监测成功", taskid)
            //         nowfdjstatus = "开启监测成功"
            //         sleep(700)
            //         back()
            //         sleep(700)
            //         lastfdj = true
            //     }

            // }
        } else {
            nowfdjstatus = "没有找到此出发时间的航班"
            sleep(700)
            back()
            return
        }
    }
    if (isExistsNow(text("抱歉,没有符合条件的航班"))) {
        nowfdjstatus = "没有任何航班"
        sleep(700)
        back()
        return
    }
    if (isExistsNow(idEndsWith("vz.com:id/month_num"), 0)) {
        let monthlist = idEndsWith("vz.com:id/month_num").find()
        if (monthlist.nonEmpty()) {

            mtime = mtime + 1
            log(mtime)
            if (mtime > 5) {
                mtime = 0
                nowfdjstatus = "刷日历超时了"
                sleep(700)
                back()
                return
            }
            if (monthlist[0].text() < month) {
                // elem = elem.findOne()

                elem = monthlist[0].parent().parent().parent()
                var bounds = elem.bounds(); // 获取控件的边界
                var width = bounds.width();
                var height = bounds.height();
                // log(width, height, bounds.left, bounds.right)
                // 计算20%区域
                var offsetX = width * 0.40; // 20% 的宽度
                var offsetY = height * 0.40; // 20% 的高度

                // 在控件内的20%区域随机点击
                // log(bounds.left)

                // 在控件内的20%区域随机滑动
                var startX = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
                var startY = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);
                var distance = getRandomMath(200, 560); // 滑动距离1到20像素
                var duration = getRandomMath(100, 140); // 滑动时间0.1s到1.5s（以毫秒为单位）

                var endX = startX + distance * (Math.random() < 0.5 ? -0.1 : -0.1); // 随机滑动方向
                var endY = startY + distance * (Math.random() < 0.5 ? -1 : -1);
                swipe(startX, startY, endX, endY, duration);
                sleep(1000)
            } else if (monthlist[0].text() == month) {
                letnowmonth = monthlist[0]

                if (letnowmonth.parent()) {
                    // var letnowmonthbounds = letnowmonth.bounds();
                    var ord = letnowmonth.parent().drawingOrder()
                    // log(letnowmonthbounds.left, letnowmonthbounds.top + 200, letnowmonthbounds.left + letnowmonthbounds.width(), letnowmonthbounds.top + letnowmonthbounds.height() + 200)

                    var bounds = idEndsWith("vz.com:id/month_view").drawingOrder(ord + 1).findOne().bounds()

                    var img = captureScreen()
                    // if (captureScreen()) {
                    //     img 
                    // } else {
                    //     requestScreenCapture(false)
                    //     img = captureScreen()
                    // }
                    img = images.clip(img, bounds.left, bounds.top, bounds.width(), bounds.height())
                    images.save(img, "/sdcard/clip.png");
                    let goout = false
                    for (i = 0; i < 5; i++) {
                        var gmlkitocr;
                        for (i2 = 0; i2 < 7; i2++) {


                            // click(i2 * (bounds.width() / 7) + 50, i * (bounds.height() / 5) + 50)
                            // sleep(500)
                            // click(i2 * (bounds.width() / 7) + bounds.width() / 7 - 50, i * (bounds.height() / 5) + bounds.height() / 5 - 50)
                            // sleep(500)

                            testimg = images.clip(img, i2 * (bounds.width() / 7), i * (bounds.height() / 5), (bounds.width() / 7), (bounds.height() / 5))
                            // gmlkitocr = gmlkit.ocr(testimg, "zh");
                            gmlkitocr = paddle.ocr(testimg, cpuThreadNum = 2, useSlim = false);

                            // gmlkitocr = JSON.stringify(gmlkitocr);
                            // paddle.release()
                            let date_ = new Date();
                            let nowdaytext = date_.getDate()
                            // log(gmlkitocr.length,gmlkitocr)
                            for (let index = 0; index < gmlkitocr.length; index++) {
                                let gogo = gmlkitocr[index].text
                                if (!isNaN(parseInt(gogo))) {
                                    nowdaytext = gogo
                                    break
                                }
                            }
                            // toastLog(nowdaytext);
                            // // //设置图片
                            // tessocr.setImage(testimg.getBitmap())
                            // // // //打印文本结果
                            // toastLog(tessocr.getUTF8Text())
                            // // toastLog(gmlkitocr.text)
                            // // // log(JSON.stringify(gmlkitocr))
                            // if (gmlkitocr.text.indexOf("今天") >= 0) {

                            // } else {
                            //     nowdaytext = gmlkitocr.text.match(/\d+/)
                            //     if (nowdaytext && nowdaytext[1]) {
                            //         nowdaytext = nowdaytext[1]
                            //     }
                            // }
                            if (gmlkitocr.length != 0) {
                                log(nowdaytext)
                                if (nowdaytext == day) {
                                    randomClick(i2 * (bounds.width() / 7) + 30, bounds.top + i * (bounds.height() / 5) + 40)
                                    goout = true
                                    break
                                }
                            }

                        }
                        if (goout) {
                            break
                        }
                    }
                    // log(JSON.stringify(result));
                }

                // }

            } else if (monthlist[0].text() >= month) {
                // let
                elem = monthlist[0].parent().parent().parent()
                var bounds = elem.bounds(); // 获取控件的边界
                var width = bounds.width();
                var height = bounds.height();
                // log(width, height, bounds.left, bounds.right)
                // 计算20%区域
                var offsetX = width * 0.40; // 20% 的宽度
                var offsetY = height * 0.40; // 20% 的高度

                // 在控件内的20%区域随机点击
                // log(bounds.left)

                // 在控件内的20%区域随机滑动
                var startX = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
                var startY = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);
                var distance = getRandomMath(200, 500); // 滑动距离1到20像素
                var duration = getRandomMath(100, 150); // 滑动时间0.1s到1.5s（以毫秒为单位）

                var endX = startX + distance * (Math.random() < 0.5 ? 0.1 : 0.1); // 随机滑动方向
                var endY = startY + distance * (Math.random() < 0.5 ? 1 : 1);
                swipe(startX, startY, endX, endY, duration);
                sleep(1000)
            }
            // monthlist.each((element) => console.log(element.text()));
            // if (isExistsInput(idEndsWith("vz.com:id/month_num"), hb, undefined, 1, 1)) {
            //     setText(2, year + "年" + month + "月" + day + "日")
            //     // if (isExistsInput(idEndsWith("vz.com:id/tv_flight_date"), year + "年" + month + "月" + day + "日", undefined, 2, 1)) {
            //     //     if (isExistsTouchExit(text("招呼航班"), text("招呼结果"), 1)) {
            //     //         mylog("招呼航班成功", taskid)
            //     //         nowfdjstatus = "招呼航班成功"
            //     //     }
            //     // }

        }
    }
}


var zhaohugood = false
var zhaohuing = false
var zhaohustatus = 0
var zhaohuclicked = false
var zhaohuitem = []
var zhaohuSessionStatePath = "/sdcard/fczlog/zhaohu_sessions.json";
var zhaohuActionStatePath = "/sdcard/fczlog/zhaohu_actions.json";
var zhaohuCurrentSessions = [];
var zhaohuNewSessions = [];
var zhaohuActionRecords = [];
var zhaohuLastHandledCards = 0;
var zhaohuNoEntry = false;
var replyChatHandledSessionKeys = {};
var replyChatSentReplyTexts = {};
var replyChatSeenSessions = {};
var replyChatSessionHistory = {}; // sessionKey -> [{side,text}, ...]
var replyChatHistoryFile = "/sdcard/fczlog/momo_chat_history.json";
var replyChatHandledFile = "/sdcard/fczlog/momo_reply_handled.json";
var replyChatsDump = false;
var replyChatsStatus = "";
var replyChatScrollCount = 0;
var replyChatCurrentSession = null;
var replyChatRepliedCount = 0;
var replyChatLastListSignature = "";
var replyChatStableListCount = 0;
var managedTaskRecords = {};
var managedTaskRecordOrder = [];
var managedTaskRecordTtlMs = 10 * 60 * 1000;
var lastPickedFixedReplyText = "";
var globalScreenCaptureReady = false;
var globalReplyConfig = {
    mode: "fixed",
    fixedText: "你好呀",
    fixedPhrases: ["你好呀", "哈喽呀", "你好，很高兴认识你"],
    timeoutMs: 30000,
    taskModes: {
        zhaohu: "fixed",
        reply_chats: "ai"
    },
    sceneRules: [],
    ai: {
        enabled: false,
        model: "",
        prompt: "",
        timeoutMs: 30000
    }
};
var globalTaskSettings = {
    forceForeground: true,
    zhaohuMinAge: 38,
    zhaohuMaxAge: 50,
    enableWakeSilentChats: false,
    wakeSilentAfterHours: 24
};
var aiReplyResponses = {};
var aiReplySeq = 0;
var aiReplyLastSource = "";

function zhaohuSafeSwipe(direction) {
    var startX = parseInt(device.width * 0.55);
    var startY = direction == "down" ? parseInt(device.height * 0.35) : parseInt(device.height * 0.72);
    var endY = direction == "down" ? parseInt(device.height * 0.72) : parseInt(device.height * 0.35);
    swipe(startX, startY, startX + getRandomMath(-20, 20), endY, getRandomMath(450, 750));
    sleep(getRandomMath(700, 1100));
}

function replyChatListSlowSwipe(direction, options) {
    options = options || {};
    var startX = parseInt(device.width * 0.55);
    // 小幅滑动，避免一滑跳过半屏，导致第二页中间的人漏掉。
    // 前进方向(up)位移收窄到约 0.12 屏高，保证上下两屏有足够重叠，不跳行。
    var startY = direction == "down" ? parseInt(device.height * 0.38) : parseInt(device.height * 0.64);
    var endY = direction == "down" ? parseInt(device.height * 0.66) : parseInt(device.height * 0.52);
    var duration = options.chatListSwipeDuration || getRandomMath(420, 620);
    swipe(startX, startY, startX + getRandomMath(-12, 12), endY, duration);
    sleep(options.chatListSwipeSleep || getRandomMath(450, 700));
}

function getVisibleChatListSignature(taskid) {
    try {
        var visibleSessions = collectVisibleChatSessions(taskid);
        return visibleSessions.map(function(s) {
            return (s.name || "") + "|" + (s.last_message || "") + "|" + (s.last_time || "") + "|" + (s.bounds || "");
        }).join("||");
    } catch (e) {
        return "";
    }
}

function replyChatFastSwipeToTop(taskid, options) {
    options = options || {};
    var maxRounds = options.returnTopMaxSwipes || 12;
    var stableCount = 0;
    var lastSig = "";
    mylog("会话列表已到底，开始快速滑回顶部", taskid);
    for (var i = 0; i < maxRounds; i++) {
        if (!shouldRunTask(taskid) || !isMomoChatListPage()) {
            break;
        }
        var sig = getVisibleChatListSignature(taskid);
        if (sig && sig === lastSig) {
            stableCount++;
            if (stableCount >= 2) {
                mylog("会话列表已回到顶部或滑动无变化，停止回顶", taskid);
                break;
            }
        } else {
            stableCount = 0;
        }
        lastSig = sig;
        var startX = parseInt(device.width * 0.55);
        var startY = parseInt(device.height * 0.30);
        var endY = parseInt(device.height * 0.82);
        swipe(startX, startY, startX + getRandomMath(-10, 10), endY, options.returnTopSwipeDuration || 260);
        sleep(options.returnTopSwipeSleep || 220);
    }
}

function getConversationKey(item) {
    return [
        item.nickname || "",
        item.last_message || "",
        item.last_time || "",
        item.distance || ""
    ].join("|");
}

function getReplyChatSessionKey(session) {
    session = session || {};
    var nameKey = normalizeChatTextValue(session.name);
    if (nameKey) {
        return "name:" + nameKey;
    }
    var timeKey = normalizeChatTextValue(session.last_time);
    var distanceKey = normalizeChatTextValue(session.distance);
    var messageKey = normalizeChatTextValue(session.last_message);
    var fallbackKey = normalizeChatTextValue([timeKey, distanceKey, messageKey].join("|"));
    return fallbackKey ? "fallback:" + fallbackKey : "";
}

function getReplyChatMessageKey(session, messageText) {
    session = session || {};
    var base = getReplyChatSessionKey(session) || normalizeChatTextValue(session.name || "");
    var message = normalizeChatTextValue(messageText || session.last_message || "");
    if (!base || !message) {
        return "";
    }
    return base + "|msg:" + message;
}

function isSparkChatPrompt(value) {
    value = String(value || "");
    if (value.indexOf("快捷发送") >= 0 || value.indexOf("点击快捷发送") >= 0) {
        return false;
    }
    return value.indexOf("火花快消失") >= 0
        || (value.indexOf("快来聊天点亮") >= 0 && value.indexOf("火花") >= 0)
        || (value.indexOf("互聊中断") >= 0 && value.indexOf("恢复") >= 0 && value.indexOf("火花") >= 0);
}

function parseChatListAgeHours(timeText) {
    timeText = String(timeText || "").replace(/\s+/g, "").trim();
    if (!timeText) {
        return null;
    }
    if (timeText.indexOf("刚刚") >= 0 || timeText.indexOf("刚才") >= 0) {
        return 0;
    }
    var match = timeText.match(/(\d+)\s*分钟前/);
    if (match) {
        return parseInt(match[1], 10) / 60;
    }
    match = timeText.match(/(\d+)\s*小时前/);
    if (match) {
        return parseInt(match[1], 10);
    }
    match = timeText.match(/(\d+)\s*天前/);
    if (match) {
        return parseInt(match[1], 10) * 24;
    }
    match = timeText.match(/(\d+)\s*周前/);
    if (match) {
        return parseInt(match[1], 10) * 24 * 7;
    }
    if (timeText.indexOf("昨天") >= 0) {
        return 24;
    }
    if (timeText.indexOf("前天") >= 0) {
        return 48;
    }
    if (/^\d{1,2}:\d{2}$/.test(timeText)) {
        return 0;
    }
    if (/^\d{1,2}-\d{1,2}$/.test(timeText) || /^\d{4}[.-]\d{1,2}[.-]\d{1,2}$/.test(timeText)) {
        return 24 * 7;
    }
    return null;
}

function shouldWakeSilentChat(session) {
    if (!globalTaskSettings.enableWakeSilentChats) {
        return false;
    }
    if (!session || session.has_unread) {
        return false;
    }
    // 阈值<=0：全部点开全部回复，不再判断会话静默时长（包括无法解析时间的会话）。
    if (globalTaskSettings.wakeSilentAfterHours <= 0) {
        return true;
    }
    var ageHours = parseChatListAgeHours(session.last_time || "");
    if (ageHours === null) {
        return false;
    }
    return ageHours >= globalTaskSettings.wakeSilentAfterHours;
}

function getWakeSilentReason(session) {
    if (!shouldWakeSilentChat(session)) {
        return "";
    }
    if (globalTaskSettings.wakeSilentAfterHours <= 0) {
        return "全部唤醒(阈值0h)";
    }
    var ageHours = parseChatListAgeHours(session.last_time || "");
    return "沉默唤醒(" + (ageHours === null ? "未知" : Math.floor(ageHours)) + "h>=" + globalTaskSettings.wakeSilentAfterHours + "h)";
}

function isSystemChatSessionName(name) {
    name = String(name || "");
    var systemNames = [
        "订阅内容", "谁看过我", "小宇宙", "附近动态", "系统消息", "官方通知",
        "金球猜猜乐", "世界杯", "真心话闪聊", "语音聊天", "语音通话", "视频匹配", "文字闲聊消息",
        "陌陌", "活动", "官方", "安全中心", "客服",
        "动态加热", "超级抢车位", "猜你喜欢", "互动通知"
    ];
    for (var i = 0; i < systemNames.length; i++) {
        if (name.indexOf(systemNames[i]) >= 0) {
            return true;
        }
    }
    return false;
}

function isActivityChatPrompt(value) {
    value = String(value || "");
    var keywords = [
        "竞猜", "红包", "马上到账", "声音好听", "配对聊天", "匹配到了",
        "安全登录提醒", "验证码", "登录成功", "本设备", "强制退出",
        "限时", "聊天领红包", "立即聊天", "庄园", "金币", "收割",
        "语音聊天", "语音通话", "视频匹配", "连麦", "声音好听",
        "动态曝光失低啦", "加热一下", "车场", "来开一下车场",
        "精品短剧", "短剧", "猜你喜欢"
    ];
    for (var i = 0; i < keywords.length; i++) {
        if (value.indexOf(keywords[i]) >= 0) {
            return true;
        }
    }
    return false;
}

function parseZhaohuAgeFromText(value) {
    value = String(value || "").replace(/^\s+|\s+$/g, "");
    if (!value) {
        return null;
    }
    var match = value.match(/(?:^|[^0-9])([1-9]\d?)(?:\s*岁)?(?:$|[^0-9])/);
    if (!match) {
        return null;
    }
    var age = parseInt(match[1], 10);
    if (isNaN(age) || age < 18 || age > 100) {
        return null;
    }
    return age;
}

function getZhaohuAgeRange(options) {
    options = options || {};
    var settings = options.globalSettings || {};
    var minAge = options.zhaohuMinAge !== undefined ? options.zhaohuMinAge
        : (settings.zhaohu_min_age !== undefined ? settings.zhaohu_min_age
            : (settings.zhaohuMinAge !== undefined ? settings.zhaohuMinAge : globalTaskSettings.zhaohuMinAge));
    var maxAge = options.zhaohuMaxAge !== undefined ? options.zhaohuMaxAge
        : (settings.zhaohu_max_age !== undefined ? settings.zhaohu_max_age
            : (settings.zhaohuMaxAge !== undefined ? settings.zhaohuMaxAge : globalTaskSettings.zhaohuMaxAge));
    minAge = parseInt(minAge || 38, 10);
    maxAge = parseInt(maxAge || 50, 10);
    if (isNaN(minAge)) minAge = 38;
    if (isNaN(maxAge)) maxAge = 50;
    minAge = Math.max(0, Math.min(120, minAge));
    maxAge = Math.max(0, Math.min(120, maxAge));
    if (minAge > maxAge) {
        var tmp = minAge;
        minAge = maxAge;
        maxAge = tmp;
    }
    return { min: minAge, max: maxAge };
}

function isZhaohuAgeAllowed(age, options) {
    if (age === null || age === undefined || isNaN(age)) {
        return true;
    }
    var range = getZhaohuAgeRange(options);
    return age >= range.min && age <= range.max;
}

function extractAgeFromNodeArea(node) {
    if (!node) {
        return null;
    }
    var bounds = node.bounds();
    var ageNodes = textMatches(/^\s*(?:1[8-9]|[2-9]\d)\s*(?:岁)?\s*$/).find();
    var bestAge = null;
    var bestDistance = 999999;
    for (var i = 0; i < ageNodes.size(); i++) {
        try {
            var ageNode = ageNodes.get(i);
            var ageBounds = ageNode.bounds();
            if (ageBounds.left < bounds.left - 30 || ageBounds.right > bounds.right + 80) {
                continue;
            }
            if (ageBounds.top < bounds.top - 20 || ageBounds.top > bounds.bottom + 160) {
                continue;
            }
            var age = parseZhaohuAgeFromText(safeTextOf(ageNode));
            if (age === null) {
                continue;
            }
            var distance = Math.abs(ageBounds.centerX() - bounds.centerX()) + Math.abs(ageBounds.top - bounds.top);
            if (distance < bestDistance) {
                bestDistance = distance;
                bestAge = age;
            }
        } catch (e) {
        }
    }
    return bestAge;
}

function getCurrentSayhiCardAge() {
    var card = idEndsWith("com.immomo.momo:id/slidecard_layout").findOne(500)
        || idEndsWith("com.immomo.momo:id/slidecard_content_container").findOne(500);
    if (card) {
        var age = extractAgeFromNodeArea(card);
        if (age !== null) {
            return age;
        }
    }
    var ageNodes = textMatches(/^\s*(?:1[8-9]|[2-9]\d)\s*(?:岁)?\s*$/).find();
    var bestAge = null;
    var bestTop = 999999;
    for (var i = 0; i < ageNodes.size(); i++) {
        try {
            var node = ageNodes.get(i);
            var bounds = node.bounds();
            if (bounds.top < device.height * 0.35 || bounds.top > device.height * 0.78) {
                continue;
            }
            var ageValue = parseZhaohuAgeFromText(safeTextOf(node));
            if (ageValue === null) {
                continue;
            }
            if (bounds.top < bestTop) {
                bestTop = bounds.top;
                bestAge = ageValue;
            }
        } catch (e) {
        }
    }
    return bestAge;
}

function rejectCurrentSayhiCardByAge(taskid, age, options) {
    var range = getZhaohuAgeRange(options);
    mylog("招呼年龄不符合，跳过: " + age + " 范围=" + range.min + "-" + range.max, taskid);
    recordZhaohuAction({
        action: "skip_age",
        age: age,
        age_min: range.min,
        age_max: range.max,
        at: getDatetime()
    });
    if (idEndsWith("com.immomo.momo:id/icon_sayhi_ignore_btn").exists()) {
        randomClicke(idEndsWith("com.immomo.momo:id/icon_sayhi_ignore_btn").findOne());
        sleep(options.afterReplySleep || 900);
        return true;
    }
    if (idEndsWith("com.immomo.momo:id/tv_sayhi_dislike").exists()) {
        randomClicke(idEndsWith("com.immomo.momo:id/tv_sayhi_dislike").findOne());
        sleep(options.afterReplySleep || 900);
        return true;
    }
    back();
    sleep(options.backSleep || 900);
    return true;
}

function collectVisibleZhaohuItems() {
    var results = [];
    var nodes = idEndsWith("com.immomo.momo:id/chatlist_item_tv_content").find();
    for (var i = 0; i < nodes.size(); i++) {
        var contentNode = nodes.get(i);
        var parent = contentNode.parent();
        var item = {
            key: "",
            nickname: "",
            last_message: safeTextOf(contentNode),
            last_time: "",
            distance: "",
            age: null,
            bounds: "",
            collected_at: getDatetime()
        };
        try {
            item.bounds = String(parent.bounds());
            var timeNode = parent.findOne(idEndsWith("com.immomo.momo:id/chatlist_item_tv_time"));
            var nameNode = parent.findOne(idEndsWith("com.immomo.momo:id/chatlist_item_tv_name"));
            var distanceNode = parent.findOne(idEndsWith("com.immomo.momo:id/chatlist_item_tv_distance"));
            item.last_time = safeTextOf(timeNode);
            item.nickname = safeTextOf(nameNode);
            item.distance = safeTextOf(distanceNode);
            item.age = extractAgeFromNodeArea(parent);
        } catch (e) {
            log("采集会话条目局部信息失败: " + e);
        }
        item.key = getConversationKey(item);
        if (item.last_message && results.map(function (x) { return x.key; }).indexOf(item.key) < 0) {
            results.push(item);
        }
    }
    return results;
}

function getVisibleZhaohuSignature() {
    var items = collectVisibleZhaohuItems();
    if (!items || items.length < 1) {
        return "";
    }
    return items.map(function (item) {
        return item.key;
    }).join("||");
}

function moveZhaohuListToBoundary(taskid, direction, options) {
    options = options || {};
    var maxSwipes = options.maxSwipes || 10;
    var stableThreshold = options.stableThreshold || 2;
    var boundaryLabel = options.boundaryLabel || (direction == "down" ? "顶部" : "底部");
    var lastSignature = "";
    var stableCount = 0;
    var swipes = 0;
    for (var i = 0; i < maxSwipes; i++) {
        if (!shouldRunTask(taskid)) {
            break;
        }
        var signature = getVisibleZhaohuSignature();
        if (signature && lastSignature && signature == lastSignature) {
            stableCount++;
            if (stableCount >= stableThreshold) {
                mylog("已到招呼列表" + boundaryLabel + "，停止" + (direction == "down" ? "下滑" : "上滑") + " (第" + i + "次)", taskid);
                return {
                    reached: true,
                    swipes: swipes,
                    signature: signature
                };
            }
        } else {
            stableCount = 0;
        }
        if (signature) {
            lastSignature = signature;
        }
        zhaohuSafeSwipe(direction);
        swipes++;
    }
    mylog("招呼列表未确认到达" + boundaryLabel + "，按最大滑动次数停止: " + maxSwipes, taskid);
    return {
        reached: false,
        swipes: swipes,
        signature: lastSignature
    };
}

function hasZhaohuTopAnchor() {
    return isExistsNow(textContains("互动通知"))
        || idEndsWith("com.immomo.momo:id/chatlist_interact_notice").exists()
        || idEndsWith("com.immomo.momo:id/chatlist_item_tv_name").textContains("互动通知").exists();
}

function moveZhaohuListToTopAnchor(taskid, options) {
    options = options || {};
    var maxSwipes = options.maxSwipes || 8;
    var stableThreshold = options.stableThreshold || 2;
    var lastSignature = "";
    var stableCount = 0;
    for (var i = 0; i < maxSwipes; i++) {
        if (!shouldRunTask(taskid)) {
            return false;
        }
        if (hasZhaohuTopAnchor()) {
            mylog("已定位到招呼列表顶部锚点: 互动通知", taskid);
            return true;
        }
        var signature = getVisibleZhaohuSignature();
        if (signature && lastSignature && signature == lastSignature) {
            stableCount++;
            if (stableCount >= stableThreshold) {
                break;
            }
        } else {
            stableCount = 0;
        }
        if (signature) {
            lastSignature = signature;
        }
        zhaohuSafeSwipe("down");
    }
    if (hasZhaohuTopAnchor()) {
        mylog("滑动后定位到招呼列表顶部锚点: 互动通知", taskid);
        return true;
    }
    mylog("未识别到顶部锚点互动通知，保留当前列表位置继续查找", taskid);
    return false;
}

function scanZhaohuConversationList(taskid, maxRounds) {
    var seen = {};
    var items = [];
    maxRounds = maxRounds || 4;
    var stableThreshold = 2;
    var lastSignature = "";
    var stableCount = 0;
    var downSwipes = 0;

    moveZhaohuListToTopAnchor(taskid, {
        maxSwipes: Math.max(4, maxRounds + 2),
        stableThreshold: stableThreshold
    });

    for (var round = 0; round <= maxRounds; round++) {
        if (!shouldRunTask(taskid)) {
            break;
        }
        var visible = collectVisibleZhaohuItems();
        for (var i = 0; i < visible.length; i++) {
            if (!seen[visible[i].key]) {
                seen[visible[i].key] = true;
                items.push(visible[i]);
            }
        }
        var signature = visible.map(function (item) {
            return item.key;
        }).join("||");
        if (signature && lastSignature && signature == lastSignature) {
            stableCount++;
            if (stableCount >= stableThreshold) {
                mylog("招呼列表继续下探无新变化，停止上滑 (第" + round + "次)", taskid);
                break;
            }
        } else {
            stableCount = 0;
        }
        if (signature) {
            lastSignature = signature;
        }
        if (round >= maxRounds) {
            break;
        }
        zhaohuSafeSwipe("up");
        downSwipes++;
    }

    for (var backRound = 0; backRound < downSwipes; backRound++) {
        zhaohuSafeSwipe("down");
    }
    if (downSwipes > 0) {
        moveZhaohuListToTopAnchor(taskid, {
            maxSwipes: 4,
            stableThreshold: stableThreshold,
        });
    }

    return items;
}

function isMomoMashangliaoPage() {
    // 场景标志：误入"马上聊"主页时会出现语音聊天卡片，不是消息会话列表
    return isExistsNow(text("他在等你语音聊天"))
        || (isExistsNow(text("语音聊天")) && isExistsNow(text("视频匹配")) && isExistsNow(text("立即聊天")) && !hasMomoChatListItems())
        || (isExistsNow(text("和他通话"))
            && (isExistsNow(text("视频匹配")) || isExistsNow(text("真心话闪聊")) || isExistsNow(text("文字闪聊"))));
}

function isMomoVoiceCallRiskPage() {
    // 场景标志：进入语音/视频/匹配通话页后禁止任何自动发送或点击右下角。
    return isExistsNow(textContains("语音通话"))
        || isExistsNow(textContains("视频通话"))
        || isExistsNow(textContains("正在呼叫"))
        || isExistsNow(textContains("等待接听"))
        || isExistsNow(textContains("接听"))
        || isExistsNow(textContains("挂断"))
        || isExistsNow(textContains("去语聊领红包"))
        || isExistsNow(textContains("有位男士邀你语音聊天"))
        || (isExistsNow(textContains("和他通话")) && !isMomoChatConversationPage())
        || (isExistsNow(text("语音聊天")) && isExistsNow(text("立即聊天")) && !hasMomoChatListItems());
}

function leaveMomoVoiceCallRiskPage(taskid) {
    if (!isMomoVoiceCallRiskPage()) {
        return false;
    }
    mylog("检测到语音/通话风险页，返回消息页", taskid || 0);
    for (var i = 0; i < 3 && isMomoVoiceCallRiskPage(); i++) {
        back();
        sleep(800);
    }
    clickMomoBottomMessageTab(taskid || 0);
    return true;
}

function hasMomoChatListItems() {
    return isExistsNow(idEndsWith("com.immomo.momo:id/chatlist_item_tv_content"))
        || isExistsNow(idEndsWith("com.immomo.momo:id/chatlist_item_tv_name"));
}

function isMomoMessageHome() {
    // 场景标志：消息页必须有会话列表控件；"马上聊"页也有"消息"文字，不能作为消息页
    return !isMomoMashangliaoPage() && hasMomoChatListItems();
}

function clickMomoBottomMessageTab(taskid) {
    // 动作：只点底部导航"消息"，避免点到顶部"马上聊/消息"分栏
    var nodes = idEndsWith("com.immomo.momo:id/tab_item_tv_label").text("消息").find();
    for (var i = 0; i < nodes.size(); i++) {
        var node = nodes.get(i);
        var bounds = node.bounds();
        if (bounds.top > device.height * 0.72) {
            mylog("点击底部消息页签", taskid);
            randomClicke(node);
            sleep(900);
            return true;
        }
    }
    return false;
}

function isEmptyZhaohuEntryNode(node) {
    try {
        if (!node) {
            return false;
        }
        var root = node.parent();
        var current = root;
        for (var i = 0; i < 4 && current; i++) {
            var emptyContent = current.findOne(idEndsWith("com.immomo.momo:id/chatlist_item_tv_content").textMatches(/.*(暂无|没有|还没有|无).*招呼.*/));
            if (emptyContent || safeTextOf(current).indexOf("暂无新招呼") >= 0) {
                return true;
            }
            current = current.parent();
        }
    } catch (e) {
        log("判断招呼空态入口失败: " + e);
    }
    return false;
}

function isZhaohuNoUnreadState() {
    if (hasPendingZhaohuHint()) {
        return false;
    }
    // 场景标志：消息页"收到的招呼"这一行明确显示暂无新招呼，不应该点击进入历史列表
    if (isMomoMessageHome() && idEndsWith("com.immomo.momo:id/chatlist_item_tv_content").textMatches(/.*(暂无|没有|还没有|无).*招呼.*/).exists()) {
        return true;
    }
    // 场景标志：进入"收到的招呼"历史列表后只有历史消息/已加载全部内容，没有未读卡片按钮
    return isExistsNow(textMatches(/^收到的招呼(?:\s*\(\d+\))?$/))
        && isExistsNow(idEndsWith("com.immomo.momo:id/text").textContains("已加载全部内容"))
        && !isSayhiCardPage();
}

function hasPendingZhaohuHint() {
    if (textContains("个新招呼").exists()) {
        return true;
    }
    if (idEndsWith("com.immomo.momo:id/tv_mark").textMatches(/有\d+个新招呼/).exists()) {
        return true;
    }
    if (textMatches(/^未读招呼(?:\s*[（(]\d+[)）])?$/).exists()) {
        return true;
    }
    return false;
}

function waitForZhaohuCardReady(taskid, options) {
    options = options || {};
    var timeoutMs = options.zhaohuCardWaitMs || 8500;
    var startedAt = new Date().getTime();
    while (new Date().getTime() - startedAt < timeoutMs) {
        if (isSayhiCardPage()) {
            mylog("招呼卡片已出现", taskid);
            return true;
        }
        if (isZhaohuNoUnreadState()) {
            mylog("招呼入口打开后确认暂无可处理卡片", taskid);
            return false;
        }
        sleep(400);
    }
    mylog("等待招呼卡片出现超时: " + timeoutMs + "ms", taskid);
    return isSayhiCardPage();
}

function enterMomoMessageHome(taskid) {
    closeMomoActivityOverlayIfNeeded(taskid);
    if (leaveMomoVoiceCallRiskPage(taskid)) {
        return false;
    }
    if (isMomoMessageHome()) {
        return true;
    }
    if (!isMomoForeground()) {
        mylog("当前不在陌陌前台，先拉起再进消息页", taskid);
        recoverFromWrongForeground(taskid, "enter_message_home");
        return false;
    }
    if (clickMomoBottomMessageTab(taskid)) {
        sleep(800);
        if (isMomoMessageHome()) {
            return true;
        }
    }
    mylog("当前仍未进入陌陌消息页，先等待下一轮", taskid);
    return false;
}

function findUnreadZhaohuNode(options) {
    options = options || {};
    if (isReceivedZhaohuListPage()) {
        return findUnreadZhaohuFocusedNodeByAge(options);
    }
    // 目标入口：只锁定"收到的招呼"，避免误点"谁看过我/猜你喜欢/推荐卡片"
    var receivedNameNodes = idEndsWith("com.immomo.momo:id/chatlist_item_tv_name").textContains("收到的招呼").find();
    for (var receivedIndex = 0; receivedIndex < receivedNameNodes.size(); receivedIndex++) {
        var receivedNode = receivedNameNodes.get(receivedIndex);
        if (!isEmptyZhaohuEntryNode(receivedNode)) {
            return receivedNode;
        }
    }
    var nodes = idEndsWith("com.immomo.momo:id/chatlist_item_tv_content").find();
    for (var i = 0; i < nodes.size(); i++) {
        var node = nodes.get(i);
        var value = safeTextOf(node);
        if (value.indexOf("收到的招呼") >= 0 || value.indexOf("未读招呼") >= 0) {
            if (!isEmptyZhaohuEntryNode(node)) {
                return node;
            }
        }
    }
    return null;
}

function findUnreadZhaohuNodeByAge(options) {
    options = options || {};
    var focusedNode = findUnreadZhaohuFocusedNode();
    if (focusedNode) {
        return focusedNode;
    }
    if (isReceivedZhaohuListPage()) {
        return null;
    }
    return findUnreadZhaohuNode(options);
}

function findUnreadZhaohuFocusedNodeByAge(options) {
    options = options || {};
    if (!isReceivedZhaohuListPage()) {
        return null;
    }
    var cardNodes = idEndsWith("com.immomo.momo:id/card_container").find();
    var bestCard = null;
    var bestCardTop = 999999;
    for (var ci = 0; ci < cardNodes.size(); ci++) {
        try {
            var cardNode = cardNodes.get(ci);
            var cardBounds = cardNode.bounds();
            if (cardBounds.width() < 80 || cardBounds.height() < 80) {
                continue;
            }
            if (cardBounds.bottom < device.height * 0.15 || cardBounds.top > device.height * 0.55) {
                continue;
            }
            if (cardBounds.top < bestCardTop) {
                bestCardTop = cardBounds.top;
                bestCard = cardNode;
            }
        } catch (cardError) {
        }
    }
    if (bestCard) {
        return bestCard;
    }
    var iconNodes = idEndsWith("com.immomo.momo:id/icon").find();
    var bestNode = null;
    var bestTop = 999999;
    for (var i = 0; i < iconNodes.size(); i++) {
        try {
            var iconNode = iconNodes.get(i);
            var bounds = iconNode.bounds();
            if (bounds.bottom < device.height * 0.15 || bounds.top > device.height * 0.55) {
                continue;
            }
            var age = extractAgeFromNodeArea(iconNode);
            iconNode._zhaohuAge = age;
            if (bounds.top < bestTop) {
                bestTop = bounds.top;
                bestNode = iconNode;
            }
        } catch (e) {
        }
    }
    if (bestNode) {
        return bestNode;
    }
    return null;
}

var findUnreadZhaohuFocusedNode = findUnreadZhaohuFocusedNodeByAge;

function findUnreadZhaohuNodeWithScroll(taskid, options) {
    options = options || {};
    var maxScrolls = options.maxEntryScrolls || 4;
    var scrollCount = 0;
    var seenSignatures = {};
    moveZhaohuListToTopAnchor(taskid, {
        maxSwipes: Math.max(4, maxScrolls + 1),
        stableThreshold: 2
    });
    for (var round = 0; round <= maxScrolls; round++) {
        if (!shouldRunTask(taskid)) {
            return null;
        }
        var targetNode = findUnreadZhaohuNode();
        if (targetNode) {
            if (scrollCount > 0) {
                mylog("已在列表中找到收到的招呼入口，向上滑动 " + scrollCount + " 次后定位到", taskid);
            }
            return targetNode;
        }
        var signature = getVisibleZhaohuSignature();
        if (signature) {
            if (seenSignatures[signature]) {
                mylog("向下查找收到的招呼入口时列表无新变化，停止继续上滑", taskid);
                break;
            }
            seenSignatures[signature] = true;
        }
        if (round >= maxScrolls) {
            break;
        }
        zhaohuSafeSwipe("up");
        scrollCount++;
    }
    if (scrollCount > 0) {
        for (var backRound = 0; backRound < scrollCount; backRound++) {
            zhaohuSafeSwipe("down");
        }
    }
    return null;
}

function isReceivedZhaohuListPage() {
    // 场景标志：已经进入"收到的招呼/未读招呼"列表或卡片处理页
    if (isSayhiCardPage()) {
        return true;
    }
    if (isMomoMessageHome()) {
        return false;
    }
    return isExistsNow(textMatches(/^收到的招呼(?:\s*\(\d+\))?$/))
        || isExistsNow(textContains("未读招呼"));
}

function enterReceivedZhaohu(taskid, options) {
    options = options || {};
    // 已经在目标列表/卡片页，不需要再点击其它入口
    if (isReceivedZhaohuListPage()) {
        return true;
    }
    // 消息页：只点"收到的招呼"这一行，避免点到"谁看过我"
    if (isMomoMessageHome()) {
        if (isZhaohuNoUnreadState()) {
            zhaohustatus = "暂无新招呼";
            zhaohuNoEntry = true;
            zhaohudump = true;
            mylog("消息页收到的招呼显示暂无新招呼，结束任务", taskid);
            return false;
        }
        var targetNode = findUnreadZhaohuNodeWithScroll(taskid, options);
        if (targetNode) {
            randomClicke(targetNode);
            mylog("点击收到的招呼入口", taskid);
            waitForZhaohuCardReady(taskid, options);
            return true;
        }
        zhaohustatus = "消息页未找到收到的招呼入口";
        if (!hasPendingZhaohuHint()) {
            zhaohuNoEntry = true;
            zhaohudump = true;
        }
        mylog(zhaohustatus, taskid);
        return false;
    }
    // 任意主界面：看到底部"消息"就先进入消息页，下一轮再找"收到的招呼"
    if (clickMomoBottomMessageTab(taskid)) {
        sleep(800);
        return false;
    }
    // 其它详情页：回退一层，保持 task 可从不同界面继续推进
    mylog("未识别到收到的招呼入口，返回一层重试", taskid);
    back();
    sleep(800);
    return false;
}

function returnToMomoMessageHome(taskid, maxBacks) {
    maxBacks = maxBacks || 3;
    for (var i = 0; i < maxBacks; i++) {
        if (isMomoMessageHome()) {
            return true;
        }
        if (clickMomoBottomMessageTab(taskid)) {
            sleep(800);
            if (isMomoMessageHome()) {
                return true;
            }
        }
        if (isReceivedZhaohuListPage()
            || idEndsWith("com.immomo.momo:id/tv_feed_editer").exists()
            || idEndsWith("com.immomo.momo:id/message_ed_msgeditor").exists()) {
            back();
            sleep(900);
            continue;
        }
        break;
    }
    mylog("未能回到消息页，保持当前页面等待下一轮", taskid);
    return false;
}

function normalizeReplyMode(mode) {
    mode = String(mode || "fixed").toLowerCase();
    if (mode == "ai" || mode == "智能回复" || mode == "ai回复") {
        return "ai";
    }
    return "fixed";
}

function normalizeReplyPhrases(value, fallbackText) {
    var phrases = [];
    if (value && value.length != undefined && typeof value != "string") {
        for (var i = 0; i < value.length; i++) {
            var item = String(value[i] || "").replace(/^\s+|\s+$/g, "");
            if (item && phrases.indexOf(item) < 0) {
                phrases.push(item);
            }
        }
    } else if (typeof value == "string") {
        var lines = value.split(/\r?\n/);
        for (var j = 0; j < lines.length; j++) {
            var line = String(lines[j] || "").replace(/^\s+|\s+$/g, "");
            if (line && phrases.indexOf(line) < 0) {
                phrases.push(line);
            }
        }
    }
    fallbackText = String(fallbackText || "你好呀").replace(/^\s+|\s+$/g, "");
    if (phrases.length < 1 && fallbackText) {
        phrases.push(fallbackText);
    }
    return phrases;
}

function pickRandomReplyPhrase(config) {
    config = config || {};
    var phrases = normalizeReplyPhrases(config.fixedPhrases || config.replyPhrases || config.phrases, config.fixedText || config.replyText || "你好呀");
    if (phrases.length < 1) {
        return "你好呀";
    }
    if (phrases.length == 1) {
        lastPickedFixedReplyText = phrases[0];
        return phrases[0];
    }
    var picked = phrases[getRandomMath(0, phrases.length - 1)];
    for (var i = 0; i < 5 && picked == lastPickedFixedReplyText; i++) {
        picked = phrases[getRandomMath(0, phrases.length - 1)];
    }
    lastPickedFixedReplyText = picked;
    return picked;
}

function normalizeReplyConfig(config) {
    config = config || {};
    var aiConfig = config.ai || {};
    var fixedTextValue = String(config.fixedText || config.replyText || "你好呀");
    var phrases = normalizeReplyPhrases(config.fixedPhrases || config.replyPhrases || config.phrases, fixedTextValue);
    return {
        mode: normalizeReplyMode(config.mode || config.replyMode || (aiConfig.enabled ? "ai" : "fixed")),
        fixedText: fixedTextValue,
        fixedPhrases: phrases,
        timeoutMs: parseInt(config.timeoutMs || aiConfig.timeoutMs || 30000),
        taskModes: config.taskModes || config.task_modes || {},
        sceneRules: config.sceneRules || config.scene_rules || [],
        ai: {
            enabled: !!aiConfig.enabled || normalizeReplyMode(config.mode || config.replyMode) == "ai",
            model: String(aiConfig.model || config.model || ""),
            prompt: String(aiConfig.prompt || config.prompt || ""),
            timeoutMs: parseInt(aiConfig.timeoutMs || config.timeoutMs || 30000)
        }
    };
}

function updateGlobalReplyConfig(config, taskid) {
    globalReplyConfig = normalizeReplyConfig(config);
    var modeText = globalReplyConfig.mode == "ai" ? "AI回复" : "固定回复";
    mylog("全局回复配置已更新: " + modeText, taskid || 0);
    return globalReplyConfig;
}

function updateGlobalTaskSettings(settings, taskid) {
    settings = settings || {};
    globalTaskSettings.forceForeground = settings.forceForeground !== undefined
        ? !!settings.forceForeground
        : (settings.force_foreground !== undefined ? !!settings.force_foreground : globalTaskSettings.forceForeground);
    globalTaskSettings.enableWakeSilentChats = settings.enableWakeSilentChats !== undefined
        ? !!settings.enableWakeSilentChats
        : (settings.enable_wake_silent_chats !== undefined ? !!settings.enable_wake_silent_chats : globalTaskSettings.enableWakeSilentChats);
    var wakeHours = settings.wakeSilentAfterHours !== undefined ? settings.wakeSilentAfterHours
        : (settings.wake_silent_after_hours !== undefined ? settings.wake_silent_after_hours : globalTaskSettings.wakeSilentAfterHours);
    wakeHours = parseInt(wakeHours, 10);
    if (isNaN(wakeHours)) wakeHours = 24;
    // 允许 0：0 表示"全部点开全部回复"，不再按静默时长过滤。
    wakeHours = Math.max(0, Math.min(720, wakeHours));
    var minAge = settings.zhaohuMinAge !== undefined ? settings.zhaohuMinAge
        : (settings.zhaohu_min_age !== undefined ? settings.zhaohu_min_age : globalTaskSettings.zhaohuMinAge);
    var maxAge = settings.zhaohuMaxAge !== undefined ? settings.zhaohuMaxAge
        : (settings.zhaohu_max_age !== undefined ? settings.zhaohu_max_age : globalTaskSettings.zhaohuMaxAge);
    minAge = parseInt(minAge || 38, 10);
    maxAge = parseInt(maxAge || 50, 10);
    if (isNaN(minAge)) minAge = 38;
    if (isNaN(maxAge)) maxAge = 50;
    minAge = Math.max(0, Math.min(120, minAge));
    maxAge = Math.max(0, Math.min(120, maxAge));
    if (minAge > maxAge) {
        var tmp = minAge;
        minAge = maxAge;
        maxAge = tmp;
    }
    globalTaskSettings.zhaohuMinAge = minAge;
    globalTaskSettings.zhaohuMaxAge = maxAge;
    globalTaskSettings.wakeSilentAfterHours = wakeHours;
    mylog("全局任务设置已更新: forceForeground=" + globalTaskSettings.forceForeground
        + " zhaohuAge=" + globalTaskSettings.zhaohuMinAge + "-" + globalTaskSettings.zhaohuMaxAge
        + " wakeSilent=" + globalTaskSettings.enableWakeSilentChats + "/" + globalTaskSettings.wakeSilentAfterHours + "h", taskid || 0);
    return globalTaskSettings;
}

function shouldForceForeground(options) {
    options = options || {};
    if (options.forceForeground !== undefined) {
        return !!options.forceForeground;
    }
    if (options.globalSettings && options.globalSettings.force_foreground !== undefined) {
        return !!options.globalSettings.force_foreground;
    }
    if (options.globalSettings && options.globalSettings.forceForeground !== undefined) {
        return !!options.globalSettings.forceForeground;
    }
    return !!globalTaskSettings.forceForeground;
}

function getMergedReplyConfig(options) {
    options = options || {};
    var config = normalizeReplyConfig(globalReplyConfig);
    if (options.replyConfig) {
        config = normalizeReplyConfig(options.replyConfig);
    }
    if (!options.replyConfig && options.replyMode) {
        config.mode = normalizeReplyMode(options.replyMode);
        config.ai.enabled = config.mode == "ai";
    }
    if (!options.replyConfig && options.replyText) {
        config.fixedText = String(options.replyText);
    }
    if (!options.replyConfig && (options.fixedPhrases || options.replyPhrases || options.phrases)) {
        config.fixedPhrases = normalizeReplyPhrases(options.fixedPhrases || options.replyPhrases || options.phrases, config.fixedText);
    }
    return config;
}

function collectVisibleTextSample(limit) {
    var values = [];
    var seen = {};
    limit = limit || 30;
    try {
        var nodes = className("android.widget.TextView").find();
        for (var i = 0; i < nodes.size() && values.length < limit; i++) {
            var value = safeTextOf(nodes.get(i));
            if (!value || seen[value]) {
                continue;
            }
            seen[value] = true;
            values.push(value);
        }
    } catch (e) {
        log("采集可见文本失败: " + e);
    }
    return values;
}

function buildGlobalReplyContext(scene, taskid, options, extra) {
    options = options || {};
    extra = extra || {};
    var context = {
        scene: scene || "unknown",
        taskid: taskid || 0,
        tasktype: (typeof currentTaskMeta != "undefined" && currentTaskMeta && currentTaskMeta.type) || tasktype || "",
        device_name: device.getAndroidId(),
        visible_texts: collectVisibleTextSample(30),
        at: getDatetime()
    };
    for (var key in extra) {
        context[key] = extra[key];
    }
    return context;
}

function buildSayhiReplyContext(taskid, options) {
    return buildGlobalReplyContext("sayhi_card", taskid, options, {
        sayhi_card_page: isSayhiCardPage()
    });
}

function handleAIReplyResponse(data) {
    data = data || {};
    var requestId = data.request_id || data.requestId;
    if (!requestId) {
        return false;
    }
    aiReplyResponses[requestId] = {
        done: true,
        text: decodeUnicodeEscapes(String(data.replyText || data.reply_text || "")),
        status: String(data.status || ""),
        error: String(data.error || ""),
        source: String(data.source || (data.status == "ok" ? "ai" : "fallback"))
    };
    return true;
}

function waitForAIReplyText(requestId, timeoutMs, taskid) {
    var startedAt = new Date().getTime();
    timeoutMs = timeoutMs || 30000;
    while (new Date().getTime() - startedAt < timeoutMs) {
        if (!shouldRunTask(taskid)) {
            break;
        }
        var response = aiReplyResponses[requestId];
        if (response && response.done) {
            delete aiReplyResponses[requestId];
            if (response.text) {
                aiReplyLastSource = response.source || (response.status == "ok" ? "ai" : "fallback");
                return response.text;
            }
            mylog("AI回复为空: " + response.error, taskid);
            return "";
        }
        sleep(250);
    }
    delete aiReplyResponses[requestId];
    mylog("等待AI回复超时: " + requestId, taskid);
    return "";
}

function requestAIReplyText(config, context, taskid) {
    var requestId = device.getAndroidId() + "-" + new Date().getTime() + "-" + (++aiReplySeq);
    aiReplyLastSource = "";
    aiReplyResponses[requestId] = { done: false, text: "", status: "pending", error: "" };
    var ok = sendWs("ai_reply_request", {
        taskid: taskid || 0,
        request_id: requestId,
        fixedText: pickRandomReplyPhrase(config),
        context: context || {}
    });
    if (!ok) {
        delete aiReplyResponses[requestId];
        mylog("AI回复请求发送失败，使用固定回复", taskid);
        return "";
    }
    return waitForAIReplyText(requestId, config.ai.timeoutMs || config.timeoutMs || 30000, taskid);
}

function getReplyTaskTypeFromContext(context) {
    context = context || {};
    return context.tasktype || context.task_type || (typeof currentTaskMeta != "undefined" && currentTaskMeta && currentTaskMeta.type) || tasktype || "";
}

function getReplyModeForContext(config, context) {
    config = config || {};
    var taskTypeValue = getReplyTaskTypeFromContext(context);
    var taskModes = config.taskModes || config.task_modes || {};
    var mode = taskModes[taskTypeValue] || config.mode || "fixed";
    return mode == "ai" ? "ai" : "fixed";
}

function resolveReplyText(taskid, options, context) {
    var config = getMergedReplyConfig(options || {});
    var fallbackText = pickRandomReplyPhrase(config);
    var replyMode = getReplyModeForContext(config, context);
    if (replyMode == "ai") {
        var aiText = requestAIReplyText(config, context || buildGlobalReplyContext("generic_reply", taskid, options, {}), taskid);
        if (aiText) {
            if (aiReplyLastSource == "ai") {
                mylog("使用AI回复: " + aiText, taskid);
            } else {
                mylog("AI不可用，使用服务端兜底回复: " + aiText, taskid);
            }
            return aiText;
        }
        mylog("AI回复不可用，使用固定回复: " + fallbackText, taskid);
    }
    return fallbackText;
}

function replyCurrentInputByGlobalConfig(taskid, options, scene, extra) {
    options = options || {};
    var replyTextValue = resolveReplyText(taskid, options, buildGlobalReplyContext(scene || "generic_input", taskid, options, extra || {}));
    return sendReplyText(taskid, replyTextValue, options);
}

function recordZhaohuAction(action) {
    zhaohuActionRecords.push(action);
    var state = readJsonFile(zhaohuActionStatePath, { actions: [] });
    if (!state.actions) {
        state.actions = [];
    }
    state.actions.push(action);
    state.updated_at = getDatetime();
    writeJsonFile(zhaohuActionStatePath, state);
}

function isSayhiCardPage() {
    return idEndsWith("com.immomo.momo:id/tv_sayhi_reply").exists()
        || idEndsWith("com.immomo.momo:id/tv_sayhi_like").exists()
        || idEndsWith("com.immomo.momo:id/tv_sayhi_dislike").exists()
        || idEndsWith("com.immomo.momo:id/tv_index").textContains("未读招呼").exists();
}

function clickSendButton() {
    if (leaveMomoVoiceCallRiskPage(0)) {
        return false;
    }
    // 优先使用陌陌自己的发送按钮控件，避免误点输入法键盘里的"发送"
    function clickNodeCenter(node) {
        if (!node) {
            return false;
        }
        var bounds = node.bounds();
        click(bounds.centerX(), bounds.centerY());
        return true;
    }
    if (idEndsWith("com.immomo.momo:id/message_ed_msgeditor").exists()
        && idEndsWith("com.immomo.momo:id/message_btn_sendtext").exists()) {
        return clickNodeCenter(idEndsWith("com.immomo.momo:id/message_btn_sendtext").findOne());
    }
    // btn_txt_container/btn_txt 在消息页顶部推广中也是"立即聊天"，不能作为发送按钮兜底。
    // feed_send_layout 只允许在招呼/资料回复输入框出现后点击。
    if (idEndsWith("com.immomo.momo:id/tv_feed_editer").exists()
        && idEndsWith("com.immomo.momo:id/feed_send_layout").exists()) {
        return clickNodeCenter(idEndsWith("com.immomo.momo:id/feed_send_layout").findOne());
    }
    // 不再使用 send_comment_btn、文字"发送"、右下角坐标兜底，避免误点语音/通话/匹配按钮。
    return false;
}

function isChatMessageSent(replyTextValue) {
    var bubbles = idEndsWith("com.immomo.momo:id/message_tv_layouttextview").find();
    var normalizedReply = normalizeChatTextValue(replyTextValue);
    for (var i = 0; i < bubbles.size(); i++) {
        try {
            var bubbleText = normalizeChatTextValue(safeTextOf(bubbles.get(i)));
            if (!bubbleText) {
                continue;
            }
            if (bubbleText == normalizedReply) {
                return true;
            }
            if (bubbleText.indexOf(normalizedReply) >= 0 || normalizedReply.indexOf(bubbleText) >= 0) {
                return true;
            }
        } catch (e) {
        }
    }
    return false;
}

function sendReplyText(taskid, replyTextValue, options) {
    options = options || {};
    if (!replyTextValue) {
        return false;
    }
    var maxAttempts = options.sendRetryCount || 2;
    for (var attempt = 0; attempt < maxAttempts; attempt++) {
        if (!directInputReplyText(replyTextValue, taskid)) {
            mylog("回复输入失败，重试: " + (attempt + 1), taskid);
            sleep(600);
            continue;
        }
        sleep(options.replySleep || 350);
        if (!isReplyTextReady(replyTextValue)) {
            mylog("回复输入框内容不一致，重试发送: " + (attempt + 1), taskid);
            sleep(300);
            continue;
        }
        if (!clickSendButton()) {
            mylog("未找到可点击的发送按钮，重试: " + (attempt + 1), taskid);
            sleep(300);
            continue;
        }
        sleep(options.afterReplySleep || 450);
        if (!isReplyTextReady(replyTextValue)) {
            return true;
        }
        if (waitForReplySendSuccess(taskid, replyTextValue, options)) {
            return true;
        }
        mylog("点了发送但未确认消息已发出，重试: " + (attempt + 1), taskid);
        sleep(300);
    }
    return false;
}

function directInputReplyText(replyTextValue, taskid) {
    // 场景标志：聊天输入框已出现，说明当前停留在可回复状态
    var editorSelector = idEndsWith("com.immomo.momo:id/tv_feed_editer");
    var editor = editorSelector.findOne(1000);
    if (!editor) {
        editorSelector = idEndsWith("com.immomo.momo:id/message_ed_msgeditor");
        editor = editorSelector.findOne(1000);
    }
    if (!editor) {
        return false;
    }
    var existingText = safeTextOf(editor);
    if (existingText == replyTextValue) {
        return true;
    }
    // 动作：先聚焦输入框，再清空后写入一次，避免多次粘贴导致重复
    randomClicke(editor);
    sleep(300);
    try {
        editor.setText("");
        sleep(200);
        editor.setText(replyTextValue);
    } catch (e) {
        log("editor.setText失败: " + e);
    }
    sleep(300);
    editor = idEndsWith("com.immomo.momo:id/tv_feed_editer").findOne(500) || idEndsWith("com.immomo.momo:id/message_ed_msgeditor").findOne(500) || editor;
    var currentAfterSet = safeTextOf(editor);
    if (currentAfterSet != replyTextValue) {
        try {
            setText("");
            sleep(200);
            setText(replyTextValue);
        } catch (setTextError) {
            log("setText失败: " + setTextError);
        }
    }
    sleep(500);
    editor = idEndsWith("com.immomo.momo:id/tv_feed_editer").findOne(500) || idEndsWith("com.immomo.momo:id/message_ed_msgeditor").findOne(500) || editor;
    var currentText = safeTextOf(editor);
    if (currentText != replyTextValue) {
        // 失败出口：内容没进输入框就不点发送，避免空发或继续乱跳
        mylog("回复输入可能失败，当前输入框内容: " + currentText, taskid);
        return false;
    }
    return true;
}

function isReplyTextReady(replyTextValue) {
    var editor = idEndsWith("com.immomo.momo:id/tv_feed_editer").findOne(500)
        || idEndsWith("com.immomo.momo:id/message_ed_msgeditor").findOne(500);
    return editor && normalizeChatTextValue(safeTextOf(editor)) == normalizeChatTextValue(replyTextValue);
}

function waitForReplySendSuccess(taskid, replyTextValue, options) {
    options = options || {};
    var startedAt = new Date().getTime();
    var timeoutMs = options.sendConfirmTimeout || 1200;
    var normalizedReply = normalizeChatTextValue(replyTextValue);
    while (new Date().getTime() - startedAt < timeoutMs) {
        if (isChatMessageSent(replyTextValue)) {
            return true;
        }
        var editor = idEndsWith("com.immomo.momo:id/tv_feed_editer").findOne(300)
            || idEndsWith("com.immomo.momo:id/message_ed_msgeditor").findOne(300);
        var editorText = normalizeChatTextValue(safeTextOf(editor));
        if (!editorText || editorText != normalizedReply) {
            return true;
        }
        sleep(180);
    }
    mylog("等待发送确认超时: " + replyTextValue, taskid);
    return false;
}

function replyCurrentSayhiCard(taskid, options) {
    options = options || {};
    var cardAge = getCurrentSayhiCardAge();
    if (!isZhaohuAgeAllowed(cardAge, options)) {
        return rejectCurrentSayhiCardByAge(taskid, cardAge, options);
    }
    var replyTextValue = "";
    function getSayhiReplyText() {
        if (!replyTextValue) {
            replyTextValue = resolveReplyText(taskid, options, buildSayhiReplyContext(taskid, options));
            action.text = replyTextValue;
        }
        return replyTextValue;
    }
    var action = {
        action: "none",
        text: "",
        at: getDatetime()
    };

    if (idEndsWith("com.immomo.momo:id/tv_feed_editer").exists() || idEndsWith("com.immomo.momo:id/message_ed_msgeditor").exists()) {
        // 场景：已经打开回复输入框，直接输入并发送
        replyTextValue = getSayhiReplyText();
        if (sendReplyText(taskid, replyTextValue, options)) {
            action.action = "reply_sent";
            mylog("已回复招呼: " + replyTextValue, taskid);
            recordZhaohuAction(action);
            var sentWx0 = extractWechatId(replyTextValue);
            if (sentWx0) reportWechatId(taskid, sentWx0, "sent", "", replyTextValue);
            sleep(options.afterReplySleep || 1200);
            if (text("通过").exists()) {
                randomClicke(text("通过").findOne());
                mylog("回复后点通过", taskid);
                sleep(options.afterReplySleep || 1200);
            }
            return true;
        }
        zhaohustatus = "回复发送失败";
        mylog(zhaohustatus, taskid);
        return false;
    }

    if (idEndsWith("com.immomo.momo:id/tv_sayhi_reply").exists()) {
        // 场景：招呼卡片上有"回复"按钮，先点开输入框
        randomClicke(idEndsWith("com.immomo.momo:id/tv_sayhi_reply").findOne());
        sleep(options.replySleep || 1000);
        if (idEndsWith("com.immomo.momo:id/tv_feed_editer").exists() || idEndsWith("com.immomo.momo:id/message_ed_msgeditor").exists()) {
            // 动作：输入回复后只点 App 发送按钮
            replyTextValue = getSayhiReplyText();
            if (sendReplyText(taskid, replyTextValue, options)) {
                action.action = "reply_sent";
                mylog("已回复招呼: " + replyTextValue, taskid);
                recordZhaohuAction(action);
                var sentWx1 = extractWechatId(replyTextValue);
                if (sentWx1) reportWechatId(taskid, sentWx1, "sent", "", replyTextValue);
                sleep(options.afterReplySleep || 1200);
                if (text("通过").exists()) {
                    randomClicke(text("通过").findOne());
                    mylog("回复后点通过", taskid);
                    sleep(options.afterReplySleep || 1200);
                }
                return true;
            }
            // 失败出口：发送失败也继续后续任务，不再直接把流程打断到桌面
            zhaohustatus = "回复发送失败";
            mylog(zhaohustatus, taskid);
            return false;
        }
    }

    if (idEndsWith("com.immomo.momo:id/tv_sayhi_like").exists()) {
        // 场景：招呼卡片只有通过/喜欢类按钮，执行通过动作
        randomClicke(idEndsWith("com.immomo.momo:id/tv_sayhi_like").findOne());
        action.action = "confirm_passed";
        mylog("通过一个未读招呼卡片", taskid);
        recordZhaohuAction(action);
        sleep(options.afterReplySleep || 1200);
        return true;
    }

    if (idEndsWith("com.immomo.momo:id/icon_sayhi_reply_btn").exists()) {
        randomClicke(idEndsWith("com.immomo.momo:id/icon_sayhi_reply_btn").findOne());
        sleep(options.replySleep || 1000);
        return replyCurrentSayhiCard(taskid, options);
    }

    if (idEndsWith("com.immomo.momo:id/icon_sayhi_confirm_btn").exists()) {
        randomClicke(idEndsWith("com.immomo.momo:id/icon_sayhi_confirm_btn").findOne());
        action.action = "confirm_passed";
        mylog("通过一个未读招呼卡片", taskid);
        recordZhaohuAction(action);
        sleep(options.afterReplySleep || 1200);
        return true;
    }

    if (text("通过").exists()) {
        randomClicke(text("通过").findOne());
        action.action = "confirm_passed";
        mylog("通过一个未读招呼", taskid);
        recordZhaohuAction(action);
        sleep(options.afterReplySleep || 1200);
        return true;
    }

    return false;
}

function handleUnreadZhaohuCards(taskid, options) {
    options = options || {};
    var handled = 0;
    var maxCards = options.maxCards || 20;
    var emptyRounds = 0;
    for (var i = 0; i < maxCards; i++) {
        if (!shouldRunTask(taskid)) {
            break;
        }
        if (isSayhiCardPage()) {
            if (replyCurrentSayhiCard(taskid, options)) {
                handled = handled + 1;
                emptyRounds = 0;
                sleep(options.betweenCardSleep || 800);
                continue;
            }
            back();
            sleep(options.backSleep || 1200);
        }
        var unreadNode = findUnreadZhaohuNodeByAge(options);
        if (!unreadNode) {
            emptyRounds++;
            if (emptyRounds >= 2) {
                break;
            }
            if (isReceivedZhaohuListPage()) {
                zhaohuSafeSwipe("up");
                sleep(options.afterSwipeSleep || 900);
                continue;
            }
            break;
        }
        emptyRounds = 0;
        randomClicke(unreadNode);
        waitForZhaohuCardReady(taskid, options);
        if (replyCurrentSayhiCard(taskid, options)) {
            handled = handled + 1;
        }
        if (isSayhiCardPage()) {
            sleep(options.betweenCardSleep || 800);
            continue;
        }
        if (idEndsWith("com.immomo.momo:id/icon_sayhi_confirm_btn").exists() || text("未读招呼").exists()) {
            back();
        } else {
            back();
        }
        sleep(options.backSleep || 1200);
        if (!enterMomoMessageHome(taskid)) {
            break;
        }
        sleep(options.betweenCardSleep || 800);
    }
    return handled;
}

function collectCurrentChatMessages(taskid, maxRounds) {
    var seen = {};
    var messages = [];
    maxRounds = maxRounds || 4;

    for (var round = 0; round < maxRounds; round++) {
        if (!shouldRunTask(taskid)) {
            break;
        }
        var messageNodes = idEndsWith("com.immomo.momo:id/message_tv_layouttextview").find();
        for (var i = 0; i < messageNodes.size(); i++) {
            var node = messageNodes.get(i);
            var textValue = safeTextOf(node);
            if (!textValue) {
                continue;
            }
            var parent = node.parent();
            var timeValue = "";
            try {
                var timeNode = parent.findOne(idEndsWith("com.immomo.momo:id/message_tv_timestamp"));
                timeValue = safeTextOf(timeNode);
            } catch (e) {
                timeValue = "";
            }
            var key = timeValue + "|" + textValue;
            if (!seen[key]) {
                seen[key] = true;
                messages.push({
                    text: textValue,
                    timestamp: timeValue,
                    collected_at: getDatetime()
                });
            }
        }
        zhaohuSafeSwipe("down");
    }
    return messages;
}

function enrichConversationDetails(taskid, conversations, maxDetails) {
    if (!conversations || conversations.length < 1) {
        return conversations;
    }
    maxDetails = maxDetails || 1;
    var nodes = idEndsWith("com.immomo.momo:id/chatlist_item_tv_content").find();
    if (nodes.size() < 1) {
        return conversations;
    }
    var detailCount = Math.min(maxDetails, conversations.length, nodes.size());
    for (var i = 0; i < detailCount; i++) {
        if (!shouldRunTask(taskid)) {
            break;
        }
        randomClicke(nodes.get(i));
        sleep(1800);
        if (isSayhiCardPage()) {
            conversations[i].detail_messages = [];
            conversations[i].detail_status = "sayhi_card_skipped";
            back();
            sleep(1000);
            continue;
        }
        conversations[i].detail_messages = collectCurrentChatMessages(taskid, 4);
        back();
        sleep(1000);
        nodes = idEndsWith("com.immomo.momo:id/chatlist_item_tv_content").find();
        if (nodes.size() < 1) {
            break;
        }
    }
    return conversations;
}

function mergeZhaohuSessionState(conversations) {
    var state = readJsonFile(zhaohuSessionStatePath, { conversations: {} });
    if (!state.conversations) {
        state.conversations = {};
    }
    var newItems = [];
    for (var i = 0; i < conversations.length; i++) {
        var item = conversations[i];
        var oldItem = state.conversations[item.key];
        if (!oldItem || oldItem.last_message != item.last_message || oldItem.last_time != item.last_time) {
            newItems.push(item);
        }
        state.conversations[item.key] = item;
    }
    state.updated_at = getDatetime();
    writeJsonFile(zhaohuSessionStatePath, state);
    return {
        state: state,
        newItems: newItems
    };
}

function runZhaohuConversationSnapshot(taskid, options) {
    options = options || {};
    var maxRounds = options.maxRounds || 4;
    var maxReturnItems = options.maxReturnItems || 80;
    var maxDetailItems = options.maxDetailItems || 1;
    var conversations = scanZhaohuConversationList(taskid, maxRounds);
    if (options.collectFirstDetail !== false) {
        conversations = enrichConversationDetails(taskid, conversations, maxDetailItems);
    }
    var merged = mergeZhaohuSessionState(conversations);
    zhaohuCurrentSessions = conversations;
    zhaohuNewSessions = merged.newItems;
    var returnConversations = conversations.slice(0, maxReturnItems);
    var returnNewItems = merged.newItems.slice(0, maxReturnItems);
    sendWs("conversation_snapshot", {
        taskid: taskid,
        summary: {
            conversation_count: conversations.length,
            new_count: merged.newItems.length,
            returned_conversation_count: returnConversations.length,
            returned_new_count: returnNewItems.length,
            action_count: zhaohuActionRecords.length,
            mode: "zhaohu_snapshot"
        },
        conversations: returnConversations,
        new_items: returnNewItems,
        actions: zhaohuActionRecords.slice(0, maxReturnItems)
    });
    mylog("招呼会话采集完成，会话数: " + conversations.length + "，新增: " + merged.newItems.length, taskid);
    return conversations;
}

function zhaohu(taskid, options) {
    fault()
    options = options || {};

    if (isExistsNow(text("猜你喜欢"))) {
        if (isExistsNow(textContains("个新招呼"))) {
            var zhaohuNumNode = textContains("个新招呼").findOne(1000);
            if (zhaohuNumNode && zhaohuNumNode.text().match(/\d+/)) {
                zhaohunum = zhaohuNumNode.text().match(/\d+/)[0];
            }

        }

    }
    if (isMomoMessageHome()) {
        zhaohuActionRecords = [];
        var handledCards = handleUnreadZhaohuCards(taskid, options);
        zhaohustatus = "招呼流程完成，通过: " + handledCards;
        zhaohudump = true;
        return;
    } else if (clickMomoBottomMessageTab(taskid)) {
        sleep(200)
        return;
    } else if (zhaohunum > 0) {
        if (isExistsTouchExit(textContains("个新招呼"), textContains("未读招呼")) > 0) {

        }
        if (isExistsNow(textContains("未读招呼"))) {
            isExistsTouch(text("通过"))
            sleep(1000)
        }
        if (isExistsNow(textContains("收到的招呼"))) {
            back()
            sleep(1000)
        }

        // //有接口的话就平铺
        // startselect(startcity)
        // endselect(endcity)
        // dataselect(month + "月" + day + "日")
        // //同级不卡顿 利用status进行判断。保证流畅招呼
        // if (zhaohustatus = 1) {
        //     //招呼框存在
        //     if (isExistsInputExit(idEndsWith("vz.com:id/book_activity_city_list_tv_cityzhaohu"), idEndsWith("vz.com:id/tv_code3").text(startcity), startcity) > 0) {
        //         //双重锁定起始地字符串
        //         zhaohuing = true
        //         sleep(2000)
        //         if (idEndsWith("vz.com:id/tv_code3").text(startcity).exists()) {
        //             if (isExistsTouchExit(idEndsWith("vz.com:id/tv_code3").text(startcity), text("首页")) > 0) {
        //                 zhaohuing = false
        //                 log(666)
        //             }
        //         }
        //     }

        // } else if (zhaohustatus = 2) {

        //     if (isExistsInputExit(idEndsWith("vz.com:id/book_activity_city_list_tv_cityzhaohu"), idEndsWith("vz.com:id/tv_code3").text(endcity), endcity) > 0) {
        //         zhaohuing = true
        //         sleep(2000)
        //         if (idEndsWith("vz.com:id/tv_code3").text(endcity).exists()) {
        //             if (isExistsTouchExit(idEndsWith("vz.com:id/tv_code3").text(endcity), text("首页")) > 0) {
        //                 zhaohuing = false
        //             }
        //         }
        //     }
        // } else if (zhaohustatus = 3) {

        //     // if (isExistsInputExit(idEndsWith("vz.com:id/book_activity_city_list_tv_cityzhaohu"), idEndsWith("vz.com:id/tv_code3"), endcity, undefined, undefined) > 0) {
        //     //     if (isExistsTouchExit(idEndsWith("vz.com:id/tv_code3").text(endcity), text("首页")) > 0) {

        //     //     }
        //     // }
        // }


        // if (zhaohugood) {
        //     if (isExistsTouchExit(text("首页"), text("招呼机票"), 0) > 0) {
        //         if (isExistsTouchExit(text("招呼机票"), text("不含税费"), 0) > 0) {

        //         }
        //     }
        // }
    } else {
        zhaohuitem = []
        if (isExistsNow(idEndsWith("com.immomo.momo:id/chatlist_item_tv_content"))) {
            idEndsWith("com.immomo.momo:id/chatlist_item_tv_content").find().each(item => {
                let contentNode = item.findOne(idEndsWith("com.immomo.momo:id/chatlist_item_tv_content"));

                if (contentNode != null) {
                    let msgText = contentNode.text();

                    // 把你要排除的词写在这里，用竖线 | 隔开
                    let blockRegex = /你们的匹配度超高哟~|热门短视频都在这里|最近有个男生看过|继续开启今日聊天|了一条小宇宙电波|人啦，你怎么才来？！|门短视频都在这里~|地，先去TA的心里漫游一下。/;

                    // 判断：如果这句话里【不包含】正则里的词，才把它收集起来
                    if (!blockRegex.test(msgText)) {
                        zhaohuitem.push(contentNode);
                        log("✅ 收集成功: " + msgText);
                    } else {
                        log("✅ 收集失败: " + msgText);

                    }
                }
            })
            sleep(2000)
            if (zhaohuitem.length > 0 && options.enableReply === true) {
                randomClicke(zhaohuitem[0])
                log("统计完毕，按测试参数点击第一个")
            }

        }
        if (false && options.enableReply === true && isExistsInput(idEndsWith("com.immomo.momo:id/message_ed_msgeditor"), options.replyText || "谢谢")) {
            sleep(1000)
            if (isExistsTouchExit(text("发送"), text("请输入消息..."))) {
                sleep(1000)
                back()
            }
            zhaohustatus = "测试回复完成"
            zhaohudump = true
            return
        }
        if (idEndsWith("vz.com:id/book_activity_city_list_tv_cityzhaohu").exists() && zhaohustatus == 0) {
            //重新开始的情况
            back()
            sleep(1000)
        }
        if (zhaohustatus == 0) {
            // startselect(startcity)
            zhaohustatus = 3
        } else if (zhaohustatus == 1) {
            //延续上一次发现 并且招呼道的等待回主页的招呼
            if (!zhaohuclicked) {
                if (isExistsInput(idEndsWith("vz.com:id/book_activity_city_list_tv_cityzhaohu"), startcity)) {
                    //三字码存在在控件中的话
                    zhaohuing = true
                    sleep(3000)
                    let isExistThree = idEndsWith("book_activity_city_list_rcyView_zhaohuCities").find().find(text(startcity));
                    if (isExistThree.nonEmpty()) {
                        zhaohuclicked = true
                        randomClicke(idEndsWith("book_activity_city_list_rcyView_zhaohuCities").find().findOne(text(startcity)))
                        if (isExistsNow(text("首页"), 3) > 0) {
                            zhaohuclicked = false
                            zhaohuing = false
                            log("起点选择完成")
                        }

                    }
                    //双重锁定起始地字符串

                }
            }
            endselect(endcity)

        } else if (zhaohustatus == 2) {
            if (!zhaohuclicked) {

                if (isExistsInput(idEndsWith("vz.com:id/book_activity_city_list_tv_cityzhaohu"), endcity)) {
                    //三字码存在在控件中的话
                    zhaohuing = true
                    sleep(3000)
                    let isExistThree = idEndsWith("book_activity_city_list_rcyView_zhaohuCities").find().find(text(endcity));
                    if (isExistThree.nonEmpty()) {
                        zhaohuclicked = true
                        randomClicke(idEndsWith("book_activity_city_list_rcyView_zhaohuCities").find().findOne(text(endcity)))
                        if (isExistsNow(text("首页"), 3) > 0) {
                            zhaohuing = false
                            zhaohuclicked = false
                            log("终点选择完成")
                        }
                    }
                    //双重锁定起始地字符串

                }
                dataselect(month + "月" + day + "日")
            }
        } else if (zhaohustatus == 3) {
            //年份月份时间横条出现了
            zhaohuing = true
            //这个是日历框表
            // let xsxx = className("android.widget.LinearLayout").depth(3)
            // log(xsxx.exists())
            // if(xsxx.exists()){
            //     xsxx.findOne().scrollBackward()

            // }

            var elem = className("android.widget.RelativeLayout").depth(6)

            // var elem = idEndsWith("vz.com:id/calendar_content_rv")
            if (elem.exists()) {

                let elembounds = elem.findOne().bounds()
                if (elembounds.top < 1500) {
                    console.log(elembounds.left, elembounds.top, elembounds.right, elembounds.top + 100)
                    // let banner = boundsInside(elembounds.left, elembounds.top, elembounds.right, elembounds.top + 600).idEndsWith("vz.com:id/calendar_month_title_tv")
                    // let banner2 = boundsInside(elembounds.left, elembounds.top, elembounds.right, elembounds.bottom).idEndsWith("vz.com:id/calendar_month_title_tv")

                    // let dayelem = className("android.view.View").boundsInside(elembounds.left, elembounds.top, elembounds.right, elembounds.top + 600).depth(5).clickable(true)
                    findtext = null;
                    // if (dayelem.exists()) {
                    //     // var uc = dayelem.filter(function (w) {
                    //     //     let daytext = w.text().match(/(\d*)月(\d*)日星期.*$/)
                    //     //     if (daytext && parseInt(daytext[1]) <= parseInt(month) ) {
                    //     //         return true;
                    //     //     } else {
                    //     //         return false;
                    //     //     }
                    //     // });
                    //     text = dayelem.findOne().text().match(/(\d*)月(\d*)日星期.*$/)
                    // } else {
                    log(elembounds.left, elembounds.top, elembounds.right, elembounds.top + 200)
                    dayelem = boundsInside(elembounds.left, elembounds.top + 20, elembounds.right, elembounds.top + 300).className("android.view.View").depth(12).filter(function (w) {
                        if (w.text().match(/(\d*)月(\d*)日星期.*$/)[1]) {
                            return true;
                        } else {
                            return false;
                        }
                    });
                    // dayelem = boundsInside(elembounds.left, elembounds.top + 100, elembounds.right, elembounds.top + 700).depth(12)
                    if (dayelem.exists()) {
                        findtext = dayelem.findOnce().text().match(/(\d*)月(\d*)日星期.*$/)
                        elemboundsa = dayelem.findOnce().bounds()
                        log(elemboundsa.left, elemboundsa.top, elemboundsa.right, elemboundsa.top + 600, "23")
                    } else {
                        log(232323)
                    }
                    log(findtext)
                    if (findtext && parseInt(findtext[1]) < parseInt(month)) {
                        if (elem.exists()) {
                            elem = elem.findOne()
                            var bounds = elem.bounds(); // 获取控件的边界
                            var width = bounds.width();
                            var height = bounds.height();
                            // log(width, height, bounds.left, bounds.right)
                            // 计算20%区域
                            var offsetX = width * 0.40; // 20% 的宽度
                            var offsetY = height * 0.40; // 20% 的高度

                            // 在控件内的20%区域随机点击
                            // log(bounds.left)

                            // 在控件内的20%区域随机滑动
                            var startX = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
                            var startY = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);
                            var distance = getRandomMath(200, 400); // 滑动距离1到20像素
                            var duration = getRandomMath(100, 200); // 滑动时间0.1s到1.5s（以毫秒为单位）

                            var endX = startX + distance * (Math.random() < 0.5 ? -1 : -1); // 随机滑动方向
                            var endY = startY + distance * (Math.random() < 0.5 ? -1 : -1);
                            swipe(startX, startY, endX, endY, duration);
                        }

                    } else if (findtext && parseInt(findtext[1]) > parseInt(month)) {
                        let elem = className("android.widget.RelativeLayout").depth(6)
                        if (elem.exists()) {
                            elem = elem.findOne()
                            var bounds = elem.bounds(); // 获取控件的边界
                            var width = bounds.width();
                            var height = bounds.height();
                            // log(width, height, bounds.left, bounds.right)
                            // 计算20%区域
                            var offsetX = width * 0.40; // 20% 的宽度
                            var offsetY = height * 0.40; // 20% 的高度

                            // 在控件内的20%区域随机点击
                            // log(bounds.left)

                            // 在控件内的20%区域随机滑动
                            var startX = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
                            var startY = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);
                            var distance = getRandomMath(200, 400); // 滑动距离1到20像素
                            var duration = getRandomMath(100, 200); // 滑动时间0.1s到1.5s（以毫秒为单位）

                            var endX = startX + distance * (Math.random() < 0.5 ? 1 : 1); // 随机滑动方向
                            var endY = startY + distance * (Math.random() < 0.5 ? 1 : 1);
                            swipe(startX, startY, endX, endY, duration);
                        }
                    } else {
                        let dayelem = className("android.view.View").depth(12).clickable(true).enabled(true)
                        if (dayelem.exists()) {
                            var uc = dayelem.filter(function (w) {
                                let daytext = w.text().match(/(\d*)月(\d*)日星期.*$/)
                                if (daytext && parseInt(daytext[1]) == parseInt(month) && parseInt(daytext[2]) == parseInt(day)) {
                                    return true;
                                } else {
                                    return false;
                                }
                            });
                            log("点击日子")
                            try {
                                randomClicke(uc.findOne())
                            } catch (error) {
                                let elem = className("android.widget.RelativeLayout").depth(6)
                                if (elem.exists()) {
                                    elem = elem.findOne()
                                    var bounds = elem.bounds(); // 获取控件的边界
                                    var width = bounds.width();
                                    var height = bounds.height();
                                    // log(width, height, bounds.left, bounds.right)
                                    // 计算20%区域
                                    var offsetX = width * 0.40; // 20% 的宽度
                                    var offsetY = height * 0.40; // 20% 的高度

                                    // 在控件内的20%区域随机点击
                                    // log(bounds.left)

                                    // 在控件内的20%区域随机滑动
                                    var startX = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
                                    var startY = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);
                                    var distance = getRandomMath(200, 400); // 滑动距离1到20像素
                                    var duration = getRandomMath(200, 400); // 滑动时间0.1s到1.5s（以毫秒为单位）

                                    var endX = startX + distance * (Math.random() < 0.5 ? 1 : 1); // 随机滑动方向
                                    var endY = startY + distance * (Math.random() < 0.5 ? 1 : 1);
                                    swipe(startX, startY, endX, endY, duration);
                                }
                                randomClicke(uc.findOne())
                            }
                            zhaohuing = false
                            //选择完毕日期了
                            zhaohustatus = 0
                            zhaohugood = true
                            zhaohustatus = "招呼成功"
                            zhaohudump = true
                        }
                    }
                }

            }

        }


    }

    if (zhaohugood) {
        if (isExistsTouchExit(text("首页"), text("招呼机票"), 10) > 0) {
            if (isExistsTouchExit(text("招呼机票"), text("不含税费"), 10) > 0) {

            }
        }
    }
}




var lastname = ""
var getair = false

// 覆盖旧 zhaohu 业务入口：zhaohu 只做"收到的招呼"，不再点泛化的"招呼/谁看过我/猜你喜欢"
zhaohu = function (taskid, options) {
    fault();
    options = options || {};
    zhaohuActionRecords = [];
    if (shouldForceForeground(options) && !ensureMomoForeground(taskid)) {
        zhaohustatus = "未进入陌陌前台";
        zhaohudump = true;
        mylog("zhaohu任务启动时未进入陌陌前台，先等待恢复", taskid);
        return;
    }

    // 场景1：已经打开回复输入框，直接输入并发送，避免重新找入口导致误点
    if (idEndsWith("com.immomo.momo:id/tv_feed_editer").exists() || idEndsWith("com.immomo.momo:id/message_ed_msgeditor").exists()) {
        var handledFocusedCards = handleUnreadZhaohuCards(taskid, options);
        zhaohuLastHandledCards = handledFocusedCards;
        zhaohustatus = "收到的招呼处理完成，通过: " + handledFocusedCards;
        if (handledFocusedCards < 1 && !hasPendingZhaohuHint()) {
            zhaohudump = true;
        }
        return;
    }

    // 空态：消息页显示暂无新招呼，或已进入历史列表但没有未读卡片，直接结束，避免反复点击
    if (isZhaohuNoUnreadState()) {
        zhaohustatus = "暂无新招呼";
        zhaohuNoEntry = true;
        zhaohudump = true;
        mylog("暂无新招呼，结束 zhaohu 任务", taskid);
        return;
    }

    // 场景2：已经在"收到的招呼/未读招呼"列表或卡片页，只处理当前卡片
    if (isReceivedZhaohuListPage()) {
        var handledCards = handleUnreadZhaohuCards(taskid, options);
        zhaohuLastHandledCards = handledCards;
        zhaohustatus = "收到的招呼处理完成，通过: " + handledCards;
        if (handledCards < 1) {
            if (hasPendingZhaohuHint()) {
                mylog("仍有未读招呼提示，继续等待/重试处理", taskid);
            } else {
                zhaohudump = true;
            }
        } else {
            if (isReceivedZhaohuListPage()) {
                mylog("当前仍在招呼列表，继续下一轮处理剩余招呼", taskid);
            } else {
                returnToMomoMessageHome(taskid, options.maxBackToMessage || 3);
            }
        }
        return;
    }

    // 场景3：在消息页时，只点"收到的招呼"这一行，不点"谁看过我"
    if (isMomoMessageHome()) {
        enterReceivedZhaohu(taskid, options);
        return;
    }

    // 场景4：从首页/更多/其它主界面看到"消息"时，先进入消息页，下一轮再找"收到的招呼"
    if (clickMomoBottomMessageTab(taskid)) {
        sleep(800);
        zhaohustatus = "已尝试进入消息页";
        return;
    }

    // 场景5：未知页面，返回一层重试，保持 task 可连续推进
    if (isMomoForeground() && !isMomoMashangliaoPage()) {
        mylog("zhaohu未识别当前页面，返回一层重试", taskid);
        back();
        sleep(800);
        return;
    }
    zhaohustatus = "等待进入消息页";
    mylog("zhaohu当前仍在可见页面，先等待而不盲目返回", taskid);
};

function getairlist(buyair, taskid) {
    fault()
    if (isExistsNow(idEndsWith("vz.com:id/item_round_title_tv").text("邻\n近\n航\n线")) && !isExistsNow(idEndsWith("vz.com:id/book_single_list_flight_no_tv"))) {
        mylog("没有机票 飞走了~~")
        getairliststatus = "没有机票 飞走了~~"
        getair = true
        getairlistdump = true
        sleep(1000)
        back()
        sleep(1000)
        back()
    } else if (isExistsNow(idEndsWith("vz.com:id/book_single_list_flight_no_tv"))) {
        //航班名字
        let airlist = idEndsWith("vz.com:id/book_single_list_flight_no_tv")
        //航班名字test
        var airlisttest = idEndsWith("vz.com:id/book_single_list_flight_no_tv")
        //仓位名字
        let airlist2 = idEndsWith("vz.com:id/book_single_list_cabin_level_tv")
        //飞机机型
        let airlist3 = idEndsWith("vz.com:id/book_single_list_flight_plane_tv")
        //数字价格
        let airlist4 = idEndsWith("vz.com:id/book_single_list_price_tv")
        var uc = airlist.filter(function (w) {
            if (w.text() == buyair) {
                return true
            } else {
                return false
            }
        })
        // log("拥有机票 检查中")
        if (uc.exists()) {
            // let bounds = uc.findOne().bounds()
            randomClicke(uc.findOne())
        } else {
            //设计滑动
            airlisttext = airlisttest.find()
            if (airlisttext[0].text() != lastname) {
                //在列表区域滑动
                let elem = className("android.widget.FrameLayout").depth(11)
                if (elem.exists()) {
                    elem = elem.findOne()
                    var bounds = elem.bounds(); // 获取控件的边界
                    var width = bounds.width();
                    var height = bounds.height();
                    // log(width, height, bounds.left, bounds.right)
                    // 计算20%区域
                    var offsetX = width * 0.40; // 20% 的宽度
                    var offsetY = height * 0.40; // 20% 的高度

                    // 在控件内的20%区域随机点击
                    // log(bounds.left)

                    // 在控件内的20%区域随机滑动
                    var startX = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
                    var startY = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);
                    var distance = getRandomMath(200, 400); // 滑动距离1到20像素
                    var duration = getRandomMath(100, 200); // 滑动时间0.1s到1.5s（以毫秒为单位）

                    var endX = startX + distance * (Math.random() < 0.5 ? -1 : -1); // 随机滑动方向
                    var endY = startY + distance * (Math.random() < 0.5 ? -1 : -1);
                    swipe(startX, startY, endX, endY, duration);
                }

            } else {
                //实在不存在
                if (!uc.exists()) {
                    mylog("没有机票 飞走了~~")
                    getairliststatus = "没有机票 飞走了~~"
                    getair = true
                    getairlistdump = true
                    sleep(1000)
                    back()
                    sleep(1000)
                    back()
                }
            }
            lastname = airlisttext[0].text()
            log("记录的", lastname)
        }
    }
    if (isExistsTouch(idEndsWith("vz.com:id/close").desc("关闭"))) {


    }
    // sleep()
    if (isExistsNow(idEndsWith("domestic_full_cabin_rv_flight_cabin"))) {
        let cabin = idEndsWith("domestic_full_cabin_rv_flight_cabin")
        let view = idEndsWith("domestic_full_cabin_rv_flight_cabin").find().find(className("android.view.ViewGroup").depth(11))
        let airarrary = [];
        if (view.length > 0) {
            sleep(3000)
            view.each(function (element) {
                let row = {};
                row.price = element.findOne(idEndsWith("cabin_details_price_tv")).text()
                row.code = element.findOne(idEndsWith("cabin_details_code_tv")).text()
                row.luggage = element.findOne(idEndsWith("book_cabin_refund_luggage_mileage_layer")).text()
                let pricebutton = element.findOne(idEndsWith("cabin_details_price_book_layout")).text()
                if (pricebutton == "选购, ") {
                    row.price_book = "A"
                } else {
                    let priceb = pricebutton.match(/余(\d*)张/)
                    if (priceb && priceb.length > 0) {
                        row.price_book = priceb[1]
                    } else {
                        row.price_book = pricebutton
                    }
                }
                airarrary.push(row)
            });

            let json = JSON.stringify(airarrary)
            mylog(json, taskid)
            getairliststatus = json
            getairlistdump = true
            getair = true
        }
    }
}
var logined = false

var runthreads = null;
var logPath = "/sdcard/fczlog/log/"//保存log的路径
let tokenPath = "/sdcard/fczlog/token/"//保存token的路径
let cdkPath = "/sdcard/fczlog/cdk.txt"//保存cdk的路径
let imgPath = "/sdcard/fczlog/img/"//保存错误图片的路径
let token = ""
var tasktype = null;
inputext = "122"
var zhaohunum = false
function socketioInit() {

}

var webSocket;
var currentTaskThread = null;
var currentTaskMeta = null;
var stopRequested = false;
var wsConnected = false;
var wsConnecting = false;
var lastHeartbeatAt = 0;
var heartbeatIntervalMs = 10000;
var wsServerUrls = [
    "ws://127.0.0.1:8764",
    "ws://192.168.17.79:8764",
    "ws://192.168.31.66:8764"
];
var wsServerIndex = 0;
var wsServerUrl = wsServerUrls[wsServerIndex];
var wsClient = null;
var wsRequest = null;
var wsLastConnectAt = 0;
var wsReconnectIntervalMs = 5000;
var wsReconnectAttempts = 0;

function createWsClient() {
    try {
        return new OkHttpClient.Builder()
            .proxy(java.net.Proxy.NO_PROXY)
            .retryOnConnectionFailure(true)
            .build();
    } catch (e) {
        mylog("创建直连WS客户端失败，使用默认客户端: " + e, 0);
        return new OkHttpClient.Builder().retryOnConnectionFailure(true).build();
    }
}

function getDeviceInfo() {
    var androidId = String(device.getAndroidId());
    return {
        device_name: androidId,
        android_id: androidId,
        alias: String(device.model) + "-" + androidId.slice(-6),
        client_version: 2,
        app_version: 1,
        brand: device.brand,
        manufacturer: device.manufacturer,
        device_device: device.device,
        model: device.model,
        product: device.product,
        board: device.board,
        hardware: device.hardware,
        sdk_int: device.sdkInt,
        android_version: device.release,
        width: device.width,
        height: device.height
    };
}

function sendWs(type, data) {
    try {
        if (!webSocket || !wsConnected) {
            connectWebSocket(false);
            return false;
        }
        var payload = {
            type: type,
            data: mergeObject({
                device_name: device.getAndroidId(),
                time: new Date().getTime()
            }, data || {})
        };
        return safeSendRaw(JSON.stringify(payload));
    } catch (e) {
        log("发送WS消息失败: " + e);
        markWsDisconnected("send_error:" + e);
        return false;
    }
}

function extractWechatId(text) {
    if (!text) return null;
    // 微信号规则：6-20位，字母开头，允许字母/数字/下划线/减号
    var m = String(text).match(/(?:微信[号码：:是]?\s*|wx[：:号]?\s*|v[：:号]?\s*)([a-zA-Z][a-zA-Z0-9_\-]{5,19})/i);
    if (m) return m[1];
    // 纯微信号（独立出现，前后有空格或标点）
    var m2 = String(text).match(/(?:^|[\s，,。！!？?])([a-zA-Z][a-zA-Z0-9_\-]{5,19})(?:$|[\s，,。！!？?])/);
    if (m2) return m2[1];
    return null;
}

function reportWechatId(taskid, wechatId, direction, sessionName, rawText) {
    if (!wechatId) return;
    sendWs("wechat_id", {
        taskid: taskid,
        wechat_id: wechatId,
        direction: direction,  // "sent" 自己发出, "received" 对方发来
        session_name: sessionName || "",
        raw_text: rawText || "",
        at: getDatetime()
    });
    mylog("微信号" + (direction == "sent" ? "已发出" : "已收到") + ": " + wechatId, taskid);
}

function collectZhaohu(taskid, options) {
    fault();
    options = options || {};
    // 场景标志：消息页底部和"马上聊"同时存在，说明可以做会话采集
    if (isMomoMessageHome()) {
        runZhaohuConversationSnapshot(taskid, options);
        zhaohustatus = "招呼采集完成，会话: " + zhaohuCurrentSessions.length + "，新增: " + zhaohuNewSessions.length;
        zhaohudump = true;
        return;
    }
    // 动作：当前看到"消息"但还没进入消息页，就先点消息页签
    if (isExistsNow(text("消息")) && !isExistsNow(text("马上聊"))) {
        isExistsTouch(text("消息"));
        sleep(500);
        return;
    }
    // 等待状态：还没到消息页，交给下一轮循环继续判断
    zhaohustatus = "等待进入陌陌消息页";
}

function safeSendRaw(payload) {
    try {
        if (!webSocket || !wsConnected) {
            connectWebSocket(false);
            return false;
        }
        if (typeof payload == "string") {
            payload = escapeJsonUnicode(payload);
        }
        return webSocket.send(payload);
    } catch (e) {
        log("发送WS原始消息失败: " + e);
        markWsDisconnected("raw_send_error:" + e);
        return false;
    }
}

function escapeJsonUnicode(payload) {
    return String(payload).replace(/[\u007f-\uffff]/g, function (ch) {
        var hex = ch.charCodeAt(0).toString(16);
        while (hex.length < 4) {
            hex = "0" + hex;
        }
        return "\\u" + hex;
    });
}

// 解码字面量 uXXXX 转义（Burp 代理会把 JSON 里的 Unicode 变成字面量字符串导致乱码）
function decodeUnicodeEscapes(str) {
    if (!str || str.indexOf("\\u") < 0) return str;
    try {
        return str.replace(/\\u([0-9a-fA-F]{4})/g, function(_, hex) {
            return String.fromCharCode(parseInt(hex, 16));
        });
    } catch(e) {
        return str;
    }
}

function markWsDisconnected(reason) {
    wsConnected = false;
    wsConnecting = false;
    if (reason) {
        log("WS断开: " + reason);
    }
}

function connectWebSocket(force) {
    var now = new Date().getTime();
    if (wsConnected || wsConnecting) {
        return true;
    }
    if (!force && now - wsLastConnectAt < wsReconnectIntervalMs) {
        return false;
    }
    if (typeof myListener == "undefined" || !myListener) {
        return false;
    }
    wsLastConnectAt = now;
    wsConnecting = true;
    wsReconnectAttempts++;
    try {
        wsServerIndex = Math.floor((wsReconnectAttempts - 1) % wsServerUrls.length);
        wsServerUrl = wsServerUrls[wsServerIndex];
        if (!wsClient) {
            wsClient = createWsClient();
        }
        wsRequest = new Request.Builder().url(wsServerUrl).build();
        webSocket = wsClient.newWebSocket(wsRequest, new WebSocketListener(myListener));
        mylog("尝试连接服务器(" + wsReconnectAttempts + "): " + wsServerUrl, 0);
        return true;
    } catch (e) {
        markWsDisconnected("connect_error:" + e);
        mylog("发起WS连接失败: " + e, 0);
        return false;
    }
}

function mergeObject(base, extra) {
    var result = {};
    var key;
    for (key in base) {
        result[key] = base[key];
    }
    for (key in extra) {
        result[key] = extra[key];
    }
    return result;
}

function sendStatus(status, taskid, extra) {
    var data = mergeObject({
        taskid: taskid || (currentTaskMeta && currentTaskMeta.taskid) || 0,
        tasktype: (currentTaskMeta && currentTaskMeta.type) || tasktype || "",
        status: status
    }, extra || {});
    return sendWs("status", data);
}

function sendHeartbeat(force) {
    var now = new Date().getTime();
    if (!force && now - lastHeartbeatAt < heartbeatIntervalMs) {
        return;
    }
    lastHeartbeatAt = now;
    var battery = -1;
    try {
        battery = device.getBattery();
    } catch (e) {
        battery = -1;
    }
    sendWs("heartbeat", {
        status: currentTaskThread ? "busy" : "idle",
        taskid: currentTaskMeta && currentTaskMeta.taskid,
        tasktype: currentTaskMeta && currentTaskMeta.type,
        model: device.model,
        android_version: device.release,
        battery: battery
    });
}

function shouldRunTask(taskid) {
    if (stopRequested) {
        mylog("收到中断标记，准备退出任务", taskid || 0);
        return false;
    }
    return true;
}

function getTaskMaxLoops(options, defaultLoops) {
    options = options || {};
    // 任务熔断配置：优先使用下发参数，未下发时使用各 task 默认循环次数
    var maxLoops = options.maxLoops || options.timeoutNum || options.timeout_num || options.max_num || defaultLoops;
    maxLoops = parseInt(maxLoops);
    if (!maxLoops || maxLoops < 1) {
        maxLoops = defaultLoops;
    }
    return maxLoops;
}

function taskLoopTimeout(taskid, taskName, loopIndex, maxLoops) {
    // 熔断判断：超过循环次数后不强杀线程，走各 task 原有状态回传流程
    if (loopIndex < maxLoops) {
        return false;
    }
    mylog(taskName + "任务循环超时: " + loopIndex + "/" + maxLoops, taskid || 0);
    return true;
}

function stopCurrentTask(reason) {
    stopRequested = true;
    loginstatus = "已中断";
    logindump = true;
    zhaohustatus = "已中断";
    zhaohudump = true;
    getairliststatus = "已中断";
    getairlistdump = true;
    momostatus = "已中断";
    momodump = true;
    geted = true;

    if (currentTaskThread) {
        try {
            currentTaskThread.interrupt();
        } catch (e) {
            log("中断线程失败: " + e);
        }
    }
    sendStatus("stopped", currentTaskMeta && currentTaskMeta.taskid, { reason: reason || "operator_stop" });
    currentTaskThread = null;
    currentTaskMeta = null;
}

function isMessageForThisDevice(msg) {
    if (!msg || !msg.data || !msg.data.device_name) {
        return true;
    }
    return msg.data.device_name == device.getAndroidId();
}

function getManagedTaskKey(type, taskid) {
    return String(type || "") + "#" + String(taskid || "");
}

function pruneManagedTaskRecords() {
    var now = new Date().getTime();
    var keepOrder = [];
    for (var i = 0; i < managedTaskRecordOrder.length; i++) {
        var key = managedTaskRecordOrder[i];
        var record = managedTaskRecords[key];
        if (record && now - (record.updated_at || record.started_at || 0) <= managedTaskRecordTtlMs) {
            keepOrder.push(key);
        } else {
            delete managedTaskRecords[key];
        }
    }
    managedTaskRecordOrder = keepOrder;
}

function markManagedTaskRecord(type, taskid, status) {
    var key = getManagedTaskKey(type, taskid);
    var now = new Date().getTime();
    if (!managedTaskRecords[key]) {
        managedTaskRecordOrder.push(key);
    }
    managedTaskRecords[key] = {
        type: type,
        taskid: taskid,
        status: status,
        started_at: (managedTaskRecords[key] && managedTaskRecords[key].started_at) || now,
        updated_at: now
    };
    pruneManagedTaskRecords();
}

var pendingTask = null;

function startManagedTask(type, taskid, runner) {
    pruneManagedTaskRecords();
    var taskKey = getManagedTaskKey(type, taskid);
    var existing = managedTaskRecords[taskKey];
    if (existing && existing.status == "running") {
        mylog("重复任务包已忽略(运行中): " + type + " taskid=" + taskid, taskid);
        sendStatus("busy", taskid, {
            duplicate: true,
            running_taskid: taskid,
            running_type: type
        });
        return;
    }
    if (existing && existing.status == "finished") {
        mylog("重复任务包已忽略(已完成): " + type + " taskid=" + taskid, taskid);
        sendStatus("finished", taskid, {
            duplicate: true,
            tasktype: type
        });
        return;
    }
    if (currentTaskThread) {
        // 排队等当前任务结束后自动执行，不再直接拒绝
        pendingTask = { type: type, taskid: taskid, runner: runner };
        mylog("当前有任务运行中，已排队等待: " + type + " taskid=" + taskid
            + " (正在运行: " + (currentTaskMeta && currentTaskMeta.type) + ")", taskid);
        sendStatus("queued", taskid, {
            running_taskid: currentTaskMeta && currentTaskMeta.taskid,
            running_type: currentTaskMeta && currentTaskMeta.type
        });
        return;
    }
    runManagedTask(type, taskid, runner);
}

function runManagedTask(type, taskid, runner) {
    stopRequested = false;
    tasktype = type;
    currentTaskMeta = { type: type, taskid: taskid, started_at: new Date().getTime() };
    markManagedTaskRecord(type, taskid, "running");
    sendStatus("started", taskid);
    currentTaskThread = threads.start(function () {
        var terminalStatus = stopRequested ? "stopped" : "finished";
        var terminalExtra = { tasktype: type };
        try {
            runner();
        } catch (e) {
            terminalStatus = "error";
            terminalExtra.error = String(e);
            mylog("任务异常: " + e, taskid);
        } finally {
            try {
                if (type == "reply_chats" || type == "zhaohu" || type == "collect_zhaohu") {
                    recoverFromWrongForeground(taskid, "task_finally_" + type);
                }
            } catch (recoverError) {
                mylog("任务结束恢复前台失败: " + recoverError, taskid);
            }
            currentTaskThread = null;
            currentTaskMeta = null;
            try {
                sendStatus(terminalStatus, taskid, terminalExtra);
            } catch (sendError) {
                mylog("发送任务结束状态失败: " + sendError, taskid);
            }
            markManagedTaskRecord(type, taskid, terminalStatus);
            stopRequested = false;
            // 当前任务结束后，自动执行排队中的下一个任务
            var next = pendingTask;
            pendingTask = null;
            if (next) {
                mylog("排队任务开始执行: " + next.type + " taskid=" + next.taskid, next.taskid);
                runManagedTask(next.type, next.taskid, next.runner);
            } else {
                threads.currentThread().interrupt();
            }
        }
    });
}

var startd = false

// let dexPath = "./classes_merge.dex";
// runtime.loadDex(dexPath);
var geted = false

var msglist = []
function getmsg() {
    var titlelist = []
    var contentlist = []
    if (idEndsWith("vz.com:id/iv_notice_click").exists()) {
        randomClicke(idEndsWith("vz.com:id/iv_notice_click").findOne())

    }
    if (text("清空所有消息").exists()) {
        sleep(200)
        randomClick(device.width / 2, device.height / 2)
    }
    if (text("消息通知").exists()) {
        //标题
        if (idEndsWith("vz.com:id/notice_item_txt_title").exists()) {
            let test = idEndsWith("vz.com:id/notice_item_txt_title").find()
            if (test.nonEmpty()) {
                test.forEach(element => {
                    if (element.text().includes("取消") || element.text().includes("延误") || element.text().includes("前序航班已变更")) {
                        titlelist.push(element.text())

                        contentlist.push(element.parent().findOne(idEndsWith("vz.com:id/notice_normal_item_txt_info")).text())
                    }
                });
            }
        }
        // //内容
        // if (idEndsWith("vz.com:id/notice_normal_item_txt_info").exists()) {
        //     let test2 = idEndsWith("vz.com:id/notice_normal_item_txt_info").find()
        //     if (test2.nonEmpty()) {
        //         test2.forEach(element => {
        //             if (element.text().includes("取消") || element.text().includes("延误") || element.text().includes("前序航班已变更") || element.text().includes("预约选座")) {
        //                 contentlist.push(element.text())
        //             }
        //             // contentlist.push(element.text())
        //         });
        //     }
        // }

        log(msglist, titlelist, contentlist)
        for (let index = 0; index < titlelist.length; index++) {
            msglist[index] = { "title": titlelist[index], "content": contentlist[index] }
        }
        log(msglist, titlelist, contentlist)
        if (!textContains("最近三个月收到的").exists()) {
            elem = idEndsWith("android:id/list").depth(6)
            elem = elem.findOne()
            var bounds = elem.bounds(); // 获取控件的边界
            var width = bounds.width();
            var height = bounds.height();
            // log(width, height, bounds.left, bounds.right)
            // 计算20%区域
            var offsetX = width * 0.40; // 20% 的宽度
            var offsetY = height * 0.40; // 20% 的高度

            // 在控件内的20%区域随机点击
            // log(bounds.left)

            // 在控件内的20%区域随机滑动
            var startX = getRandomMath(bounds.left + offsetX, bounds.right - offsetX);
            var startY = getRandomMath(bounds.top + offsetY, bounds.bottom - offsetY);
            var distance = getRandomMath(200, 400); // 滑动距离1到20像素
            var duration = getRandomMath(100, 200); // 滑动时间0.1s到1.5s（以毫秒为单位）

            var endX = startX + distance * (Math.random() < 0.5 ? -1 : -1); // 随机滑动方向
            var endY = startY + distance * (Math.random() < 0.5 ? -1 : -1);
            swipe(startX, startY, endX, endY, duration);
        } else {
            geted = true
            sleep(1000)
            back()
            return
        }
    }
}
function getmsgTask(taskid) {
    var msgLoopCount = 0;
    var msgMaxLoops = getTaskMaxLoops({}, 120);
    while (true) {
        if (!shouldRunTask(taskid)) {
            break
        }
        msgLoopCount++;
        if (taskLoopTimeout(taskid, "msg", msgLoopCount, msgMaxLoops)) {
            geted = true;
            break;
        }
        getmsg(); // 假设这是一个网络请求
        if (geted) {
            geted = false
            break
        }
    }
    mylog("获取msg任务结束", taskid || 0);

    var json = {};
    json.type = "msg";
    json.data = { device_name: device.getAndroidId(), taskid: taskid || 0, msglist: msglist };
    var hello = JSON.stringify(json);
    var msg = safeSendRaw(hello);
    threads.currentThread().interrupt()

}
function main() {
    stopDuplicateEngines();
    device.wakeUp()
    device.keepScreenOn()
    files.ensureDir(logPath)
    files.ensureDir(tokenPath)
    globalScreenCaptureReady = ensureScreenCaptureReady(0);
    mylog("截图权限状态: " + globalScreenCaptureReady, 0);
    loadChatHistory();
    // files.ensureDir(imgPath)
    // ui.run(function () {
    //     ui.layout(
    //         <vertical>

    //             <input id="ip" text="192.168.31.66" />
    //             <button id="start" text="启动" />
    //         </vertical>
    //     )
    // })
    // ui.start.on("click", function starts() {
    //     // if (startd == false) {
    //     //     startd = true
    wsClient = createWsClient();
    // wsServerUrl = "ws://" + ui.ip.text() + ":8764"; //vscode 插件的ip地址
    wsRequest = new Request.Builder().url(wsServerUrl).build(); //vscode 插件的ip地址
    wsClient.dispatcher().cancelAll();//清理一次

    myListener = {
        onOpen: function (webSocket, response) {
            print("onOpen");
            wsConnected = true;
            wsConnecting = false;
            wsReconnectAttempts = 0;
            safeSendRaw(JSON.stringify({ type: "init", data: getDeviceInfo() }));
            sendHeartbeat(true);
            mylog("请求服务器链接", 0)
        },
        onMessage: function (webSocket, msg) { //msg可能是字符串，也可能是byte数组，取决于服务器送的内容
            var msg = JSON.parse(msg)
            print("收到服务器回复：" + JSON.stringify(msg, null, 0));
            if (!isMessageForThisDevice(msg)) {
                return;
            }
            if (msg.type == "control" && (msg.action == "stop" || (msg.data && msg.data.action == "stop"))) {
                stopCurrentTask((msg.data && msg.data.reason) || "server_control_stop");
                return;
            }
            if (msg.type == "reply_config") {
                updateGlobalReplyConfig(msg.data || {}, 0);
                sendStatus("全局回复配置已更新", 0, {
                    reply_mode: globalReplyConfig.mode
                });
                return;
            }
            if (msg.type == "global_settings") {
                updateGlobalTaskSettings(msg.data || {}, 0);
                sendStatus("全局设置已更新", 0, {
                    force_foreground: globalTaskSettings.forceForeground,
                    zhaohu_min_age: globalTaskSettings.zhaohuMinAge,
                    zhaohu_max_age: globalTaskSettings.zhaohuMaxAge
                });
                return;
            }
            if (msg.type == "ai_reply_response") {
                handleAIReplyResponse(msg.data || {});
                return;
            }
            if (msg.type == "stop" || msg.type == "interrupt") {
                stopCurrentTask((msg.data && msg.data.reason) || "server_stop");
                return;
            }
            if (msg.type == "init") {
                if (msg.data.device_name) {
                    if (msg.data.device_name != device.getAndroidId()) {
                        return
                    }
                }
                // taskid = msg.data.taskid
                tasktype = msg.type
                mylog("服务器请求建立链接", 0)
            } else if (msg.type == "momo") {
                updateGlobalTaskSettings((msg.data && msg.data.globalSettings) || {}, msg.data && msg.data.taskid);
                if (msg.data.device_name) {
                    if (msg.data.device_name != device.getAndroidId()) {
                        return
                    }
                }
                taskid = msg.data.taskid
                tasktype = msg.type
                mylog("运行自动化登录支付：" + msg.data.time, taskid)

                // 检查是否有银行卡列表
                let cardList = msg.data.cardList || null;
                if (cardList) {
                    mylog("收到银行卡列表, 数量: " + cardList.length, taskid);
                }

                // 启动任务，传递银行卡列表
                startManagedTask("momo", taskid, function () { momoTask(msg.data.account, taskid, cardList) });
            } else if (msg.type == "login") {
                updateGlobalTaskSettings((msg.data && msg.data.globalSettings) || {}, msg.data && msg.data.taskid);
                if (msg.data.device_name) {
                    if (msg.data.device_name != device.getAndroidId()) {
                        return
                    }
                }
                taskid = msg.data.taskid
                tasktype = msg.type

                mylog("运行登录：" + msg.data.time, taskid)
                // 启动任务
                startManagedTask("login", taskid, function () { loginTask(msg.data.account, msg.data.password, taskid) });
            } else if (msg.type == "zhaohu") {
                updateGlobalTaskSettings((msg.data && msg.data.globalSettings) || {}, msg.data && msg.data.taskid);
                if (msg.data.device_name) {
                    if (msg.data.device_name != device.getAndroidId()) {
                        return
                    }
                }
                taskid = msg.data.taskid
                tasktype = msg.type


                mylog("运行招呼：" + msg.data.time, taskid)
                startManagedTask("zhaohu", taskid, function () { zhaohuTask(taskid, msg.data) });
            } else if (msg.type == "collect_zhaohu") {
                updateGlobalTaskSettings((msg.data && msg.data.globalSettings) || {}, msg.data && msg.data.taskid);
                if (msg.data.device_name) {
                    if (msg.data.device_name != device.getAndroidId()) {
                        return
                    }
                }
                taskid = msg.data.taskid
                tasktype = msg.type

                mylog("运行招呼采集：" + msg.data.time, taskid)
                startManagedTask("collect_zhaohu", taskid, function () { collectZhaohuTask(taskid, msg.data) });
            } else if (msg.type == "reply_chats") {
                updateGlobalTaskSettings((msg.data && msg.data.globalSettings) || {}, msg.data && msg.data.taskid);
                if (msg.data.device_name) {
                    if (msg.data.device_name != device.getAndroidId()) {
                        return
                    }
                }
                taskid = msg.data.taskid
                tasktype = msg.type

                mylog("运行会话列表回复：" + msg.data.time, taskid)
                startManagedTask("reply_chats", taskid, function () { replyChatsTask(taskid, msg.data) });
            } else if (msg.type == "getairlist") {
                if (msg.data.device_name) {
                    if (msg.data.device_name != device.getAndroidId()) {
                        return
                    }
                }
                taskid = msg.data.taskid
                tasktype = msg.type

                mylog("运行列表数据展示：" + msg.data.time, taskid)
                startManagedTask("getairlist", taskid, function () { getairlistTask(msg.data.hb, taskid) });
            } else if (msg.type == "fdj") {
                toastLog("启动航班监控" + msg);
                if (msg.data.device_name) {
                    if (msg.data.device_name != device.getAndroidId()) {
                        return
                    }
                }
                taskid = msg.data.taskid
                tasktype = msg.type

                log("运行列表数据展示：" + msg.data.time, taskid)
                startManagedTask("fdj", taskid, function () { fdjTask(msg.data.tasklist, taskid) });
            } else if (msg.type == "start_collect_msg") {
                toastLog("启动采集消息" + msg);
                if (msg.data.device_name) {
                    if (msg.data.device_name != device.getAndroidId()) {
                        return
                    }
                }
                taskid = msg.data.taskid
                tasktype = msg.type

                log("运行采集任务：", taskid)
                startManagedTask("start_collect_msg", taskid, function () { getmsgTask(taskid) });
            }
        },
        onClosing: function (webSocket, code, response) {
            print("正在关闭");
            markWsDisconnected("closing:" + code);
        },
        onClosed: function (webSocket, code, response) {
            print("已关闭");
            markWsDisconnected("closed:" + code);
        },
        onFailure: function (webSocket, t, response) {
            print("错误");
            markWsDisconnected("failure:" + t);
            mylog(t, 0)
            print(t);
        }
    }
    mylog("脚本启动，准备连接WS: " + wsServerUrl, 0);
    connectWebSocket(true); //创建链接

    setInterval(() => { // 防止主线程退出
        if (wsConnected) {
            sendHeartbeat(false);
        } else {
            connectWebSocket(false);
        }
    }, 1000);
    // } else {
    //     toastLog("已经启动过请关闭后再启动")
    // }
    // })
    // var wsr = require('websocket');


    // var socket = io();
    // // var form = document.getElementById("form");
    // // var input = document.getElementById("input");
    // var form = document.getElementById("form");
    // var input = document.getElementById("input");
    // form.addEventListener("submit", function (e) {
    //     e.preventDefault();
    //     if (input.value) {
    //         socket.emit("scriptToServer", input.value);
    //         input.value = "";
    //     }
    // });
}



loginstatus = "登录失败"
logindump = false

function isMomoForeground() {
    // 前台判断：优先看包名，再用 momo 关键界面控件兜底
    try {
        if (currentPackage && currentPackage() == "com.immomo.momo") {
            return true;
        }
    } catch (e) {
    }
    return isExistsNow(text("注册/登录"))
        || isExistsNow(text("消息"))
        || isExistsNow(text("小宇宙"))
        || isExistsNow(textContains("欢迎使用MOMO陌陌APP"))
        || isExistsNow(idEndsWith("com.immomo.momo:id/et_dynamic_login_a_number_input"))
        || isExistsNow(idEndsWith("com.immomo.momo:id/chatlist_item_tv_content"));
}

function isAndroidSettingsForeground() {
    try {
        var pkg = currentPackage && currentPackage();
        return pkg == "com.android.settings" || String(pkg || "").indexOf("settings") >= 0;
    } catch (e) {
        return false;
    }
}

function recoverFromWrongForeground(taskid, reason) {
    if (isMomoForeground()) {
        return true;
    }
    if (isAndroidSettingsForeground()) {
        mylog("当前停在系统设置页，恢复陌陌前台: " + (reason || ""), taskid);
        for (var i = 0; i < 2; i++) {
            back();
            sleep(500);
            if (isMomoForeground()) {
                return true;
            }
        }
    }
    return ensureMomoForeground(taskid);
}

function closeMomoActivityOverlayIfNeeded(taskid) {
    if (!isMomoForeground()) {
        return false;
    }
    var hasOverlay = isExistsNow(textContains("立即加热"))
        || isExistsNow(textContains("提醒光"))
        || isExistsNow(textContains("让更多人看到这条动态"))
        || isExistsNow(textContains("去语聊领红包"))
        || isExistsNow(textContains("有位男士邀你语音聊天"))
        || isExistsNow(textContains("能领红包"));
    if (!hasOverlay) {
        return false;
    }
    mylog("检测到陌陌活动弹层，点击关闭", taskid);
    var closeNode = null;
    try {
        closeNode = idEndsWith("com.immomo.momo:id/iv_mine_close").findOne(300);
    } catch (e0) {
    }
    try {
        if (!closeNode) {
            var imageNodes = className("android.widget.ImageView").clickable(true).find();
            for (var i = 0; i < imageNodes.size(); i++) {
                var node = imageNodes.get(i);
                var bounds = node.bounds();
                if (bounds && bounds.top < device.height * 0.30
                    && (bounds.left < device.width * 0.22 || bounds.right > device.width * 0.78)) {
                    closeNode = node;
                    break;
                }
            }
        }
    } catch (e) {
    }
    if (closeNode) {
        randomClicke(closeNode);
    } else {
        click(Math.floor(device.width * 0.90), Math.floor(device.height * 0.08));
    }
    sleep(800);
    return true;
}

function ensureMomoForeground(taskid) {
    // 动作：如果 momo 不在前台，则尝试按包名启动 momo
    if (isMomoForeground()) {
        return true;
    }
    mylog("momo不在前台，尝试启动momo", taskid);
    try {
        if (app && app.launchPackage) {
            app.launchPackage("com.immomo.momo");
        } else {
            launch("com.immomo.momo");
        }
    } catch (e) {
        try {
            launch("com.immomo.momo");
        } catch (error) {
            mylog("启动momo失败: " + error, taskid);
        }
    }
    for (var i = 0; i < 5; i++) {
        sleep(800);
        if (isMomoForeground()) {
            return true;
        }
    }
    return false;
}

function ensureMomoMorePage(taskid) {
    // 登录成功标志：更多页出现"编辑资料"
    if (isExistsNow(text("编辑资料"))) {
        return true;
    }
    if (!ensureMomoForeground(taskid)) {
        return false;
    }
    // 动作：进入底部"更多"，用"编辑资料"作为登录态固定标志
    if (isExistsTouchExit(text("更多"), text("编辑资料"), 3) > 0) {
        sleep(800);
    }
    return isExistsNow(text("编辑资料"), 3);
}

// 登录任务
function loginTask(account, password, taskid) {
    var loginLoopCount = 0;
    var loginMaxLoops = getTaskMaxLoops({}, 120);
    while (true) {
        if (!shouldRunTask(taskid)) {
            break
        }
        loginLoopCount++;
        if (taskLoopTimeout(taskid, "login", loginLoopCount, loginMaxLoops)) {
            // 熔断：登录循环超过上限，按登录失败状态回传
            loginstatus = "登录任务循环超时";
            logindump = true;
            break;
        }
        if (!ensureMomoForeground(taskid)) {
            // 失败出口：启动后仍不在前台，直接结束登录任务
            loginstatus = "momo启动失败或未进入前台";
            logindump = true;
            break;
        }
        if (ensureMomoMorePage(taskid)) {
            // 成功出口：更多页能看到"编辑资料"，说明 momo 已登录
            momologined = true;
            loginstatus = "momo已经登录成功";
            logindump = true;
            break;
        }
        // if (!loggedIn) {
        log("正在尝试登录...", taskid);
        if (!logined) {
            login(account, password, taskid);  //假设这是一个网络请求
        } else {
            logindump = true
            loginstatus = "账号已登录"
            break
        }

        if (logindump) {
            logindump = false
            break
        }

        // } else {
        //     break;
        // }
    }
    mylog("登录任务结束", taskid);
    var json = {};
    json.type = "login";
    json.data = { device_name: device.getAndroidId(), taskid: taskid, loginstatus: loginstatus, log: getLogContentByTaskidAndDate(getDatetimeDay(), taskid) };
    var hello = JSON.stringify(json);
    var msg = safeSendRaw(hello);
    log(threads.currentThread())
    threads.currentThread().interrupt()
}

var zhaohudump = false;
var zhaohustatus;
// 招呼任务
function zhaohuTask(taskid, options) {
    options = options || {};
    zhaohudump = false;
    zhaohuNoEntry = false;
    zhaohuLastHandledCards = 0;
    var totalHandledCards = 0;
    zhaohustatus = "招呼流程运行中";
    // zhaohu 只负责打招呼动作，不做会话采集；采集走 collect_zhaohu
    var maxLoops = getTaskMaxLoops(options, 8);
    for (var loopIndex = 0; loopIndex < maxLoops; loopIndex++) {
        if (!shouldRunTask(taskid)) {
            zhaohustatus = "已中断";
            break;
        }
        if (shouldForceForeground(options) && !isMomoForeground()) {
            if (!ensureMomoForeground(taskid)) {
                zhaohustatus = "未进入陌陌前台";
                mylog("zhaohu任务尝试拉起前台失败，先等待重试", taskid);
                sleep(1000);
                continue;
            }
        }
        zhaohu(taskid, options);
        totalHandledCards = totalHandledCards + zhaohuLastHandledCards;
        zhaohuLastHandledCards = 0;
        if (zhaohudump) {
            zhaohudump = false;
            break;
        }
        sleep(800);
    }
    if (!zhaohudump && zhaohustatus == "招呼流程运行中") {
        // 熔断：超过最大循环仍未完成，走 zhaohu 任务回传
        zhaohustatus = "招呼任务循环超时";
        mylog("zhaohu任务循环超时: " + maxLoops + "/" + maxLoops, taskid);
    }
    if (zhaohuNoEntry && totalHandledCards > 0) {
        zhaohustatus = "收到的招呼处理完成，总通过: " + totalHandledCards;
    } else if (zhaohuNoEntry) {
        if (String(zhaohustatus || "").indexOf("暂无") < 0) {
            zhaohustatus = "没有找到收到的招呼入口";
        }
    } else if (totalHandledCards > 0 && (zhaohustatus == "招呼流程运行中" || zhaohustatus.indexOf("收到的招呼处理完成") == 0)) {
        zhaohustatus = "收到的招呼处理完成，总通过: " + totalHandledCards;
    }
    mylog("招呼任务结束", taskid);
    enterMomoMessageHome(taskid);

    var json = {};
    // 回传：保持 zhaohu 原任务类型，ws.py 显示为"打招呼完成"
    json.type = "zhaohu";
    json.data = {
        device_name: device.getAndroidId(),
        taskid: taskid,
        zhaohustatus: zhaohustatus,
        handled_count: totalHandledCards,
        conversation_count: zhaohuCurrentSessions.length,
        new_count: zhaohuNewSessions.length,
        snapshot_saved: true
    };
    var hello = JSON.stringify(json);
    var msg = safeSendRaw(hello);
    threads.currentThread().interrupt()
}

function collectZhaohuTask(taskid, options) {
    options = options || {};
    zhaohudump = false;
    zhaohustatus = "招呼采集运行中";
    // collect_zhaohu 专门负责会话快照/新增会话采集
    var maxLoops = getTaskMaxLoops(options, 8);
    for (var loopIndex = 0; loopIndex < maxLoops; loopIndex++) {
        if (!shouldRunTask(taskid)) {
            zhaohustatus = "已中断";
            break;
        }
        if (shouldForceForeground(options) && !isMomoForeground()) {
            if (!ensureMomoForeground(taskid)) {
                zhaohustatus = "未进入陌陌前台";
                mylog("collect_zhaohu任务尝试拉起前台失败，先等待重试", taskid);
                sleep(1000);
                continue;
            }
        }
        collectZhaohu(taskid, options);
        if (zhaohudump) {
            zhaohudump = false;
            break;
        }
        sleep(800);
    }
    if (!zhaohudump && zhaohustatus == "招呼采集运行中") {
        // 熔断：采集页没有到位或一直未完成时回传超时
        zhaohustatus = "招呼采集任务循环超时";
        mylog("collect_zhaohu任务循环超时: " + maxLoops + "/" + maxLoops, taskid);
    }
    mylog("招呼采集任务结束", taskid);

    var json = {};
    // 回传：独立任务类型，方便 ws.py 和业务上区分"采集"和"打招呼"
    json.type = "collect_zhaohu";
    json.data = {
        device_name: device.getAndroidId(),
        taskid: taskid,
        zhaohustatus: zhaohustatus,
        conversation_count: zhaohuCurrentSessions.length,
        new_count: zhaohuNewSessions.length,
        snapshot_saved: true
    };
    var hello = JSON.stringify(json);
    var msg = safeSendRaw(hello);
    threads.currentThread().interrupt()
}

function replyChatsTask(taskid, options) {
    options = options || {};
    if (options.onlyUnreadChats === undefined) options.onlyUnreadChats = true;
    if (!options.openChatSleep) options.openChatSleep = 700;
    if (!options.backSleep) options.backSleep = 450;
    if (!options.replyRetrySleep) options.replyRetrySleep = 300;
    if (!options.chatListSwipeDuration) options.chatListSwipeDuration = 520;
    if (!options.chatListSwipeSleep) options.chatListSwipeSleep = 600;
    if (!options.sendConfirmTimeout) options.sendConfirmTimeout = 1200;
    replyChatsDump = false;
    replyChatsStatus = "会话列表回复运行中";
    replyChatScrollCount = 0;
    replyChatCurrentSession = null;
    replyChatRepliedCount = 0;
    replyChatLastListSignature = "";
    replyChatStableListCount = 0;
    replyChatHandledSessionKeys = {};
    loadReplyHandledKeys();
    replyChatSentReplyTexts = {};
    replyChatSeenSessions = {};
    // 服务端下发的已回复名单（共享模式）
    var preKeys = options.preHandledSessionKeys || [];
    for (var ki = 0; ki < preKeys.length; ki++) {
            if (preKeys[ki]) {
                replyChatHandledSessionKeys[preKeys[ki]] = true;
            }
    }
    var maxLoops = Math.max(getTaskMaxLoops(options, 360), 360);
    try {
        if (shouldForceForeground(options) && !ensureMomoForeground(taskid)) {
            replyChatsStatus = "未进入陌陌前台";
            mylog(replyChatsStatus, taskid);
            replyChatsDump = true;
        }
        if (!replyChatsDump) {
            for (var loopIndex = 0; loopIndex < maxLoops; loopIndex++) {
                if (!shouldRunTask(taskid)) {
                    replyChatsStatus = "已中断";
                    break;
                }
                if (leaveMomoVoiceCallRiskPage(taskid)) {
                    replyChatsStatus = "检测到语音通话页，已退出并停止本轮回复";
                    replyChatsDump = true;
                    break;
                }
                replyChats(taskid, options);
                if (replyChatsDump) {
                    break;
                }
                sleep(300);
            }
            if (!replyChatsDump) {
                replyChatsStatus = "会话列表回复任务循环超时";
                mylog(replyChatsStatus, taskid);
            }
        }
    } catch (e) {
        replyChatsStatus = "会话列表回复异常: " + e;
        mylog(replyChatsStatus, taskid);
    }
    var json = {};
    json.type = "reply_chats";
    // 把本次新回复的 session keys 回传，服务端共享模式下会保存
    var handledKeysList = [];
    for (var hk in replyChatHandledSessionKeys) {
        if (replyChatHandledSessionKeys[hk]) {
            handledKeysList.push(hk);
        }
    }
    json.data = {
        device_name: device.getAndroidId(),
        taskid: taskid,
        status: replyChatsStatus,
        replied_count: replyChatRepliedCount,
        handled_session_keys: handledKeysList,
        log: getLogContentByTaskidAndDate(getDatetimeDay(), taskid)
    };
    var hello = JSON.stringify(json);
    var msg = safeSendRaw(hello);
    threads.currentThread().interrupt()
}
var getairlistdump = false;
var getairliststatus;
// 获取航线列表任务
function getairlistTask(hb, taskid) {
    var getairlistLoopCount = 0;
    var getairlistMaxLoops = getTaskMaxLoops({}, 120);
    while (true) {
        if (!shouldRunTask(taskid)) {
            break
        }
        getairlistLoopCount++;
        if (taskLoopTimeout(taskid, "getairlist", getairlistLoopCount, getairlistMaxLoops)) {
            getairliststatus = "获取航线列表任务循环超时";
            getairlistdump = true;
            break;
        }
        // if (loggedIn && zhaohuGood && !getair) {
        // log("正在获取航线列表...");
        getairlist(hb, taskid);  // 假设这是一个网络请求
        if (getairlistdump) {
            getairlistdump = false
            break
        }
        // } else {
        //     break;
        // }
        // sleep(5000);
    }
    mylog("获取航线列表任务结束", taskid);

    var json = {};
    json.type = "getairlist";
    json.data = { device_name: device.getAndroidId(), taskid: taskid, getairliststatus: getairliststatus, log: getLogContentByTaskidAndDate(getDatetimeDay(), taskid) };
    var hello = JSON.stringify(json);
    var msg = safeSendRaw(hello);
    threads.currentThread().interrupt()
}
// 机票监控放大镜任务（数组传递 单账号批量执行）
function fdjTask(fdjlist, taskid) {
    if (requestScreenCapture()) {
        log("可以截图")
    }
    // var fdjlist = JSON.parse(fdjlist)
    var max = fdjlist.length
    var now = 0
    var fdjLoopCount = 0;
    var fdjMaxLoops = getTaskMaxLoops({}, Math.max(120, max * 60));

    while (true) {
        if (!shouldRunTask(taskid)) {
            break
        }
        fdjLoopCount++;
        if (taskLoopTimeout(taskid, "fdj", fdjLoopCount, fdjMaxLoops)) {
            nowfdjstatus = "航班添加监控任务循环超时";
            break;
        }
        // if (loggedIn && zhaohuGood && !getair) {
        // log("正在获取航线列表...", max, now);

        if (max == now) {
            break
        }
        fdjnow = fdjlist[now]
        fdj(fdjnow.hb, fdjnow.year, fdjnow.month, fdjnow.day, fdjnow.starttime, fdjnow.endtime, taskid);  // 假设这是一个网络请求

        if (nowfdjstatus == "没有找到此出发时间的航班" || nowfdjstatus == "没有任何航班" || nowfdjstatus == "开启监测成功" || nowfdjstatus == "航班已经到达了" || nowfdjstatus == "本次操作超时了" || nowfdjstatus == "刷日历超时了" || nowfdjstatus == "已经开启过监测") {
            log("发电报", nowfdjstatus, now)
            let stats = "状态：" + nowfdjstatus + " 航线：" + fdjnow.hb + " 时间:" + fdjnow.year + "年" + fdjnow.month + "月" + fdjnow.day + "日 开始时间：" + fdjnow.starttime + " 结束时间：" + fdjnow.endtime + " 任务id:" + taskid + " 这一轮的第几个：" + now
            mylog(stats)
            var json = {};
            json.type = "fdj";
            json.data = { device_name: device.getAndroidId(), taskid: taskid, now: now, nowfdjstatus: nowfdjstatus, status: stats };
            var hello = JSON.stringify(json);
            var msg = safeSendRaw(hello);
            lastfdj = false
            now = now + 1
            fdjouttime = 0
        }
        // } else {
        //     break;
        // }
        // sleep(5000);
    }
    mylog("航班添加监控任务结束", taskid);
    var json = {};
    json.type = "fdj";
    json.data = { device_name: device.getAndroidId(), taskid: taskid, now: now, nowfdjstatus: "航班添加监控任务结束", log: getLogContentByTaskidAndDate(getDatetimeDay(), taskid) };
    var hello = JSON.stringify(json);
    var msg = safeSendRaw(hello);
    threads.currentThread().interrupt()
}
function del() {
    if (isExistsNow(idEndsWith("com.svm.hbyy:id/iconIv"))) {
        let main = idEndsWith("com.svm.hbyy:id/mainRv").findOne()
        //比翼多开列表项
        if (main.find(idEndsWith("com.svm.hbyy:id/item")).nonEmpty()) {
            if (main.find(idEndsWith("com.svm.hbyy:id/item")).size() == 7) {

                log(main.find(idEndsWith("com.svm.hbyy:id/item")).size())
                let tclx = main.find(idEndsWith("com.svm.hbyy:id/item")).get(6)
                tclx.click()
            }

        }
        if (isExistsTouch(text("卸载分身"))) {

        }

    }
    if (isExistsNow(textContains("momo旅行分身")) && isExistsNow(textContains("卸载")) && isExistsNow(textContains("确定"))) {
        if (isExistsTouch(text("确定"))) {

        }
    }
}
function add() {
    if (isExistsNow(idEndsWith("com.svm.hbyy:id/iconIv"))) {
        let main = idEndsWith("com.svm.hbyy:id/mainRv").findOne()
        //比翼多开列表项

        if (main.find(idEndsWith("com.svm.hbyy:id/item")).nonEmpty()) {
            log("点击添加")
            let tclx = main.find(idEndsWith("com.svm.hbyy:id/item")).get(0)
            // tclx.clickable()
            randomClicke(tclx)
        }

    }

    if (isExistsNow(text("momo旅行"))) {
        sleep(800)
        // log(text("momo旅行").findOne().parent().findOne(text("制作分身")))
        // if (text("momo旅行").findOne().parent().findOne(text("制作分身")).exists()) {
        //     text("momo旅行").findOne().parent().findOne(text("制作分身")).click()
        // }
        if (text("制作分身").exists()) {
            randomClicke(text("制作分身").findOne())
        }

    }
    if (isExistsNow(text("开始制作"))) {
        sleep(800)
        // randomClick(500, 2190)
        randomClicke(text("开始制作").findOne())
    }
    if (isExistsNow(text("安装应用"))) {

        sleep(800)

        // randomClick(756, 1321)
        randomClicke(text("安装应用").findOne())
        // randomClicke(text("开始制作"))
    }

    if (isExistsNow(textContains("momo旅行分身")) && isExistsNow(textContains("安装此")) && isExistsNow(textContains("安装"))) {
        if (isExistsTouch(text("安装"))) {
        }
    }


    if (isExistsNow(textContains("momo旅行分身")) && isExistsNow(textContains("已安装应用")) && isExistsNow(textContains("打开"))) {
        if (isExistsTouch(text("打开"))) {

            noadd = false
        }
    }
}
var momologined = false  // 是否已登录momo
var noadd = false       // 是否需要添加分身
var loginVerifyCode = "" // 验证码
var currentOrderIndex = 0 // 当前处理的订单索引
var orderProcessState = 0 // 订单处理状态

var momodump = false;
var momostatus = "";
var paycount = 0; // 记录成功支付的订单数

// 修改momo函数以支持银行卡列表
function momo(account, taskid, cardList) {
    fault()

    if (noadd) {
        add()
    }
    // 检查是否在分身管理界面
    if (isExistsNow(text("比翼多开"))) {
        log("当前在分身管理界面")
        // 处理分身创建或打开
        let main = idEndsWith("com.svm.hbyy:id/mainRv").findOne(3000)
        if (main && main.find(idEndsWith("com.svm.hbyy:id/item")).nonEmpty()) {
            let tclxExists = false
            // 查找是否已存在momo旅行分身
            main.find(idEndsWith("com.svm.hbyy:id/item")).forEach(item => {
                if (item.findOne(textContains("momo旅行分身")) != null) {
                    tclxExists = true
                    randomClicke(item)
                    sleep(1000)
                    randomClicke(text("打开").findOne(2000))
                    log("点击打开momo旅行分身")
                }
            })
            // 如果没有分身，创建新分身
            if (!tclxExists && main.find(idEndsWith("com.svm.hbyy:id/item")).size() == 6) {
                noadd = true
            }
        }
    } else {
        // 处理momo旅行app启动时的协议弹窗
        if (isExistsNow(textContains("欢迎使用MOMO陌陌APP")) && isExistsNow(textContains("同意"))) {
            if (isExistsTouch(text("同意"))) {
                log("同意服务协议")
                sleep(1000)
            }
        }
        // login(account, taskid)
        // 处理登录流程
        handleLogin(account, taskid)
        // 登录成功后处理支付
        if (momologined && !isExistsNow(text("努力加载中"))) {
            // 进入我的订单页面
            if (!isExistsNow(text("待支付")) && isExistsTouch(text("我的"))) {
                if (isExistsTouch(text("待支付"))) {
                    log("筛选待支付订单")
                }
            }
            // 点击全部订单
            if (isExistsNow(text("待支付")) && isExistsNow(text("我的")) && isExistsNow(text("待出行"))) {
                if (isExistsTouch(text("待支付"))) {
                    log("点击主页待支付")
                }
            }
            // 选择待支付订单
            if (isExistsNow(text("待支付")) && !isExistsNow(text("我的"))) {
                if (isExistsTouch(text("待支付"))) {
                    log("筛选待支付订单")
                }
            }
            if (isExistsNow(text("待支付")) && isExistsNow(text("全部订单")) && !isExistsNow(text("我的"))) {
                // 如果有银行卡列表，初始化paylist数组
                if (cardList && cardList.length > 0) {
                    paylist = Array(cardList.length).fill("未支付");
                    mylog("使用银行卡列表批量支付，卡数量: " + cardList.length, taskid);
                }

                // 批量处理订单支付
                let maxAttempts = 100; // 防止无限循环
                let attempts = 0;
                while (!momodump && attempts < maxAttempts) {
                    attempts++;
                    processUnpaidOrders(taskid, cardList);
                    sleep(500);

                    // 如果所有订单已处理完成或出现错误，退出循环
                    if (momodump || momostatus == "没有找到待支付订单") {
                        break;
                    }
                }

                if (attempts >= maxAttempts) {
                    mylog("达到最大尝试次数", taskid);
                    momostatus = "达到最大尝试次数";
                    momodump = true;
                }
            }

        }


    }

}

// 处理登录流程的辅助函数
var yzmouttime = 0
function handleLogin(account, taskid) {
    sleep(1000)
    log()
    yzmouttime = yzmouttime + 1
    if (yzmouttime > 100) {
        momostatus = "输入验证码超时或者输入错误"
        return
    }
    // 处理登录入口
    if (isExistsNow(text("注册/登录"))) {
        if (isExistsTouch(text("注册/登录"))) {
            log("点击立即登录")
            sleep(1000)
        }
    } else if (isExistsNow(textContains("用户使用协议"))) {
        if (isExistsTouch(text("同意"))) {
            log("点击同意")
            sleep(1000)
        }
    } else if (isExistsNow(textContains("登录遇到困难"))) {
        log("找qq")
        log(depth("16").find().get(12))
        if (randomPresse(depth("16").find().get(12))) {
            log("点击qq登录入口")
            sleep(2000)
        }
    }
    // qq打开成功
    if (isExistsNow(text("陌陌 申请使用"))) {
        log("qq可以登录")
        if (isExistsTouch(text("同意"))) {
            log("点击同意")
            sleep(1000)
        }
    }
    //qq
    if (isExistsNow(text("用户协议及隐私政策概要"))) {
        isExistsTouchExit(text("同意"), text("登录"))
    }
    if (isExistsNow(text("你的性别是？"))) {
        isExistsTouch(text("女生"))
    }
    if (isExistsNow(text("你的昵称和生日是？"))) {
        isExistsTouch(text("下一步"))
        //输入验证码
    }
    if (isExistsTouch(text("进入陌陌"))) {
        //允许权限
    }
    // 输入手机号
    if (isExistsNow(idEndsWith("com.immomo.momo:id/et_dynamic_login_a_number_input"))) {
        if (isExistsInput(idEndsWith("com.immomo.momo:id/et_dynamic_login_a_number_input"), account, undefined, undefined, undefined, 5)) {
            log("输入手机号成功: " + account)
            sleep(800)
            // 点击获取验证码
            if (isExistsTouch(text("获取验证码"))) {
                log("点击获取验证码")
                sleep(1200)
            }
        }
    }
    // 处理图形验证码
    if (isExistsNow(className("android.webkit.WebView")) && !isExistsNow(text("订单详情"))) {
        sleep(1000)
        // 调用打码平台处理图形验证码
        callOcrApi(taskid)
        sleep(2000) // 等待验证结果
    }
    // 如果验证码输入界面存在
    if (isExistsNow(text("输入4位验证码")) || isExistsNow(text("请输入验证码"))
        || isExistsNow(idEndsWith("com.immomo.momo:id/et_dynamic_login_a_verify"))) {
        // 处理短信验证码
        let smsCode = callSmsApi(taskid)
        if (smsCode && smsCode.length > 0) {
            // 根据实际控件尝试不同的输入方式
            // if (isExistsNow(idEndsWith("com.immomo.momo:id/et_dynamic_login_a_verify"))) {
            //     if (isExistsInput(idEndsWith("com.immomo.momo:id/et_dynamic_login_a_verify"), smsCode, undefined, undefined, undefined, 5)) {
            //         log("输入验证码成功")
            //         sleep(800)
            //         back()
            //     }
            // }
            if (isExistsNow(idEndsWith("vc_input"))) {
                log("输入验证码成功")
                sleep(800)
            }
        }
    }
    // 同意并继续
    if (isExistsTouch(text("同意并继续"))) {
        log("点击同意并继续")
        sleep(1500)
    }

    // 检查是否登录成功
    if (isExistsNow(text("消息")) && isExistsNow(text("小宇宙")) && !isExistsNow(text("注册/登录"))) {
        momologined = true
        log("登录成功")
        sleep(2000)
        randomPresse(text("消息").findOne())
    }
}

function isMomoChatListPage() {
    // 场景标志：会话列表页一定能看到会话条目的 name/content，不能只看底部"消息"标签
    return !isMomoChatConversationPage()
        && (isExistsNow(idEndsWith("com.immomo.momo:id/chatlist_item_tv_content"))
            || isExistsNow(idEndsWith("com.immomo.momo:id/chatlist_item_tv_name")));
}

function isMomoChatConversationPage() {
    // 场景标志：普通聊天页至少要有输入区，并且有消息列表/消息根节点
    var hasInputEditor = idEndsWith("com.immomo.momo:id/message_ed_msgeditor").exists()
        || idEndsWith("com.immomo.momo:id/tv_feed_editer").exists();
    var hasMessageList = idEndsWith("com.immomo.momo:id/message_chat_recycler_view").exists()
        || idEndsWith("com.immomo.momo:id/message_root").exists()
        || idEndsWith("com.immomo.momo:id/message_tv_layouttextview").exists();
    return hasInputEditor && hasMessageList;
}

function isMomoMixedChatPage() {
    if (!isMomoChatConversationPage()) {
        return false;
    }
    return idEndsWith("com.immomo.momo:id/top_webview_container").exists()
        || idEndsWith("com.immomo.momo:id/chat_web_paper_container").exists()
        || text("是否关注对方？").exists();
}

function leaveMomoChatConversation(taskid, options) {
    options = options || {};
    var maxBacks = options.leaveChatBacks || 3;
    for (var i = 0; i < maxBacks; i++) {
        if (!isMomoChatConversationPage()) {
            return true;
        }
        back();
        sleep(i == 0 ? (options.backSleep || 1000) : (options.replyRetrySleep || 500));
    }
    return !isMomoChatConversationPage();
}

function collectVisibleChatSessions(taskid) {
    var sessions = [];
    var itemLayouts = idEndsWith("com.immomo.momo:id/item_layout").find();
    for (var i = 0; i < itemLayouts.size(); i++) {
        try {
            var parent = itemLayouts.get(i);
            var nameNode = parent.findOne(idEndsWith("com.immomo.momo:id/chatlist_item_tv_name"));
            var contentNode = parent.findOne(idEndsWith("com.immomo.momo:id/chatlist_item_tv_content"));
            var timeNode = parent.findOne(idEndsWith("com.immomo.momo:id/chatlist_item_tv_time"))
                || parent.findOne(idEndsWith("com.immomo.momo:id/chatlist_item_tv_timestamp"));
            var distanceNode = parent.findOne(idEndsWith("com.immomo.momo:id/chatlist_item_tv_distance"));
            var unreadNode = parent.findOne(idEndsWith("com.immomo.momo:id/chatlist_item_tv_status_new"));
            if (unreadNode) {
                try {
                    var unreadBounds = unreadNode.bounds();
                    if (unreadBounds.left < device.width * 0.78) {
                        unreadNode = null;
                    }
                } catch (e0) {
                    unreadNode = null;
                }
            }
            var hasUnread = !!unreadNode;
            var unreadText = hasUnread ? safeTextOf(unreadNode) : "";
            if (!hasUnread) {
                // 新版陌陌部分行的火花/未读数字使用通用 text_content，不再是 chatlist_item_tv_status_new。
                // 只把右侧/标题附近的小数字当提示；真正是否回复仍由候选过滤和聊天页气泡方向二次确认。
                var textContentNodes = parent.find(idEndsWith("com.immomo.momo:id/text_content"));
                for (var ti = 0; ti < textContentNodes.size(); ti++) {
                    var textContentNode = textContentNodes.get(ti);
                    var textContentValue = safeTextOf(textContentNode);
                    if (!/^\d+$/.test(textContentValue)) {
                        continue;
                    }
                    try {
                        var textContentBounds = textContentNode.bounds();
                        if (textContentBounds.top < parent.bounds().top + 95 && textContentBounds.bottom < parent.bounds().bottom - 40) {
                            hasUnread = true;
                            unreadText = textContentValue;
                            break;
                        }
                    } catch (e1) {
                    }
                }
            }
            var lastMessageText = safeTextOf(contentNode);
            var isSparkPrompt = isSparkChatPrompt(lastMessageText);
            var item = {
                name: safeTextOf(nameNode),
                last_message: lastMessageText,
                last_time: safeTextOf(timeNode),
                distance: safeTextOf(distanceNode),
                has_unread: hasUnread,
                unread_text: unreadText,
                is_spark_prompt: isSparkPrompt,
                bounds: String(parent.bounds()),
                node: parent,
                key: ""
            };
            item.key = getConversationKey({
                nickname: item.name,
                last_message: item.last_message,
                last_time: item.last_time,
                distance: item.distance
            });
            item.reply_key = getReplyChatSessionKey(item);
            if (!item.name || !item.last_message) {
                continue;
            }
            if (item.name.indexOf("收到的招呼") >= 0 || item.name.indexOf("未读招呼") >= 0) {
                continue;
            }
            if (item.last_message.indexOf("新招呼") >= 0 && item.name.indexOf("招呼") >= 0) {
                continue;
            }
            if (item.bounds && item.bounds.indexOf("][") >= 0) {
                var bounds = parent.bounds();
                // 只过滤底部半截露出的条目，避免点到底部导航。
                // 顶部真实会话不能按固定高度砍掉；语音/活动推广交给名称和文案黑名单过滤。
                if (bounds.top > device.height * 0.88 || bounds.bottom > device.height * 0.92) {
                    continue;
                }
                if (!item.has_unread && (bounds.bottom < device.height * 0.18 || bounds.top > device.height * 0.90)) {
                    continue;
                }
            }
            sessions.push(item);
        } catch (e) {
            mylog("采集会话列表项失败: " + e, taskid);
        }
    }
    return sessions;
}

function isReplyChatSessionCandidate(item) {
    if (!item || !item.node || !item.name || !item.last_message) {
        return false;
    }
    var sName = item.name || "-";
    var sMsg = (item.last_message || "").substring(0, 30);
    if (item.name.indexOf("收到的招呼") >= 0 || item.name.indexOf("未读招呼") >= 0) {
        return false;
    }
    if (item.last_message.indexOf("新招呼") >= 0 && item.name.indexOf("招呼") >= 0) {
        return false;
    }
    if (isSystemChatSessionName(item.name) || isActivityChatPrompt(item.last_message)) {
        return false;
    }
    var wakeSilent = shouldWakeSilentChat(item);
    if (wakeSilent) {
        return true;
    }
    if (!item.has_unread && !item.is_spark_prompt && /^\d+(\.\d+)?km[··]/.test(item.last_message)) {
        sendStatus("skip", 0, {skip_reason: "距离文本", skip_name: sName, skip_msg: sMsg});
        return false;
    }
    if (/^我[:：]/.test(item.last_message)) {
        sendStatus("skip", 0, {skip_reason: "己方消息", skip_name: sName, skip_msg: sMsg});
        return false;
    }
    if ((!item.is_spark_prompt && isSystemChatPrompt(item.last_message))
        || (!item.has_unread && item.last_message.indexOf("图片消息") >= 0)
        || (!item.has_unread && item.last_message.indexOf("[/") >= 0)) {
        sendStatus("skip", 0, {skip_reason: "系统/图片/表情", skip_name: sName, skip_msg: sMsg});
        return false;
    }
    if (!item.has_unread && !item.is_spark_prompt && looksLikeOwnGreetingReply(item.last_message)) {
        sendStatus("skip", 0, {skip_reason: "疑似己方招呼", skip_name: sName, skip_msg: sMsg});
        return false;
    }
    if (item.bounds && item.bounds.indexOf("][") >= 0) {
        try {
            var bounds = item.node.bounds();
            if (bounds.top > device.height * 0.88 || bounds.bottom > device.height * 0.92) {
                return false;
            }
            if (!item.has_unread && (bounds.bottom < device.height * 0.18 || bounds.top > device.height * 0.90)) {
                return false;
            }
        } catch (e) {
            return false;
        }
    }
    return true;
}

function clickChatSessionItem(taskid, item, options) {
    options = options || {};
    try {
        if (!isReplyChatSessionCandidate(item)) {
            return false;
        }
        if (options.onlyUnreadChats !== false && !item.has_unread && !item.is_spark_prompt && !shouldWakeSilentChat(item)) {
            mylog("跳过无红点会话: " + (item.name || "-") + " / " + (item.last_message || "-"), taskid);
            return false;
        }
        var bounds = item.node.bounds();
        var clickX = parseInt(device.width * 0.45);
        var clickY = parseInt((bounds.top + bounds.bottom) / 2);
        if (clickY > device.height * 0.90) {
            mylog("跳过底部半截会话，避免误点导航: " + item.name + " bounds=" + item.bounds, taskid);
            return false;
        }
        mylog("点击会话: " + item.name + " / " + item.last_message + (item.is_spark_prompt ? " [火花提醒]" : "") + " bounds=" + item.bounds, taskid);
        click(clickX, clickY);
        sleep(options.openChatSleep || 700);
        return true;
    } catch (e) {
        mylog("点击会话失败: " + e, taskid);
        return false;
    }
}

function findVisibleChatSessionToReply(taskid, seen, options) {
    seen = seen || {};
    options = options || {};
    var sessions = collectVisibleChatSessions(taskid);
    var unreadCount = 0;
    for (var ui = 0; ui < sessions.length; ui++) {
        if (sessions[ui] && sessions[ui].has_unread) {
            unreadCount++;
        }
    }
    sessions.sort(function(a, b) {
        if (!!a.has_unread !== !!b.has_unread) {
            return a.has_unread ? -1 : 1;
        }
        return 0;
    });
    var skipped = 0;
    for (var i = 0; i < sessions.length; i++) {
        var item = sessions[i];
        var replyKey = item.reply_key || getReplyChatSessionKey(item);
        var messageKey = getReplyChatMessageKey(item, item.last_message);
        if (options.onlyUnreadChats !== false && !item.has_unread && !item.is_spark_prompt && !shouldWakeSilentChat(item)) {
            skipped++;
            continue;
        }
        if (!isReplyChatSessionCandidate(item)) {
            skipped++;
            continue;
        }
        if ((messageKey && replyChatHandledSessionKeys[messageKey]) || (replyKey && replyChatHandledSessionKeys[replyKey] && !item.has_unread)) {
            skipped++;
            continue;
        }
        // seen 改为尝试计数：打开后若回复失败（瞬时空采集/对方刚说话/页面没加载完等），
        // 允许有限次重试，避免中间某个人因一次失败被整轮跳过（跳过一个直接回第三个）。
        // 成功的会进 replyChatHandledSessionKeys（上一条件已拦截），不会被重复回复。
        var maxAttempts = options.maxReplyChatAttempts || 2;
        if (messageKey && (seen[messageKey] || 0) >= maxAttempts) {
            skipped++;
            continue;
        }
        if (messageKey) {
            seen[messageKey] = (seen[messageKey] || 0) + 1;
        }
        mylog((item.has_unread ? "找到红点会话: " : (item.is_spark_prompt ? "找到火花提醒会话: " : (shouldWakeSilentChat(item) ? "找到沉默唤醒会话: " : "找到会话: ")))
            + (item.name || "-") + " / " + (item.last_message || "-")
            + " 红点=" + (item.unread_text || (item.is_spark_prompt ? "火花" : (shouldWakeSilentChat(item) ? getWakeSilentReason(item) : "1")))
            + " (跳过" + skipped + "个)", taskid);
        return item;
    }
    mylog((options.onlyUnreadChats !== false ? "当前屏幕无红点可回复会话" : "当前屏幕无可回复会话") + " (共" + sessions.length + "个，红点" + unreadCount + "个，跳过" + skipped + "个)", taskid);
    return null;
}

function collectChatConversation(taskid, maxRounds) {
    maxRounds = maxRounds || 4;
    var seen = {};
    var conversations = [];
    for (var round = 0; round < maxRounds; round++) {
        if (!shouldRunTask(taskid)) {
            break;
        }
        var visible = collectVisibleChatSessions(taskid);
        for (var i = 0; i < visible.length; i++) {
            if (!seen[visible[i].key]) {
                seen[visible[i].key] = true;
                conversations.push(visible[i]);
            }
        }
        replyChatListSlowSwipe("up", {});
    }
    for (var backRound = 0; backRound < maxRounds; backRound++) {
        replyChatListSlowSwipe("down", {});
    }
    return conversations;
}

function collectChatSessionsWithScroll(taskid, options) {
    options = options || {};
    var maxRounds = options.maxChatListRounds || 3;
    var maxItems = options.maxChatSessions || 8;
    var seen = {};
    var sessions = [];
    var scrollCount = 0;
    for (var round = 0; round < maxRounds; round++) {
        if (!shouldRunTask(taskid)) {
            break;
        }
        var visible = collectVisibleChatSessions(taskid);
        for (var i = 0; i < visible.length; i++) {
            var item = visible[i];
            if (!item.key || seen[item.key]) {
                continue;
            }
            seen[item.key] = true;
            sessions.push(item);
            if (sessions.length >= maxItems) {
                return sessions;
            }
        }
        replyChatListSlowSwipe("up", options);
        scrollCount++;
    }
    for (var backRound = 0; backRound < scrollCount; backRound++) {
        replyChatListSlowSwipe("down", options);
    }
    return sessions;
}

function loadChatHistory() {
    try {
        if (files.exists(replyChatHistoryFile)) {
            var raw = files.read(replyChatHistoryFile, "utf-8");
            if (raw) {
                replyChatSessionHistory = JSON.parse(raw) || {};
                log("加载对话历史: " + Object.keys(replyChatSessionHistory).length + " 个会话");
            }
        }
    } catch (e) {
        log("加载对话历史失败: " + e);
        replyChatSessionHistory = {};
    }
}

function saveChatHistory() {
    try {
        files.ensureDir("/sdcard/fczlog/");
        // 只保留最近 200 个会话，防止文件无限增长
        var keys = Object.keys(replyChatSessionHistory);
        if (keys.length > 200) {
            var trimmed = {};
            for (var ki = keys.length - 200; ki < keys.length; ki++) {
                trimmed[keys[ki]] = replyChatSessionHistory[keys[ki]];
            }
            replyChatSessionHistory = trimmed;
        }
        files.write(replyChatHistoryFile, JSON.stringify(replyChatSessionHistory), "utf-8");
    } catch (e) {
        log("保存对话历史失败: " + e);
    }
}

function loadReplyHandledKeys() {
    try {
        if (files.exists(replyChatHandledFile)) {
            var raw = files.read(replyChatHandledFile, "utf-8");
            if (raw) {
                var parsed = JSON.parse(raw) || {};
                var keys = parsed.keys || parsed;
                if (keys && typeof keys == "object") {
                    replyChatHandledSessionKeys = keys;
                    log("加载已回复消息标记: " + Object.keys(replyChatHandledSessionKeys).length + " 条");
                }
            }
        }
    } catch (e) {
        log("加载已回复消息标记失败: " + e);
    }
}

function saveReplyHandledKeys() {
    try {
        files.ensureDir("/sdcard/fczlog/");
        var keys = Object.keys(replyChatHandledSessionKeys || {});
        var trimmed = {};
        var start = Math.max(0, keys.length - 500);
        for (var i = start; i < keys.length; i++) {
            if (replyChatHandledSessionKeys[keys[i]]) {
                trimmed[keys[i]] = true;
            }
        }
        replyChatHandledSessionKeys = trimmed;
        files.write(replyChatHandledFile, JSON.stringify({ keys: replyChatHandledSessionKeys, updated_at: getDatetime() }), "utf-8");
    } catch (e) {
        log("保存已回复消息标记失败: " + e);
    }
}



function buildChatMessageRecord(side, text, timestamp, bounds) {
    return {
        side: side,
        text: text,
        timestamp: timestamp || "",
        bounds: bounds ? String(bounds) : "",
        collected_at: getDatetime()
    };
}

function getMessageSideByRoot(messageRoot) {
    try {
        if (!messageRoot) {
            return "";
        }
        var avatarContainer = messageRoot.findOne(idEndsWith("com.immomo.momo:id/message_layout_avatarcontainer"))
            || messageRoot.findOne(idEndsWith("com.immomo.momo:id/message_iv_avatar_container"))
            || messageRoot.findOne(idEndsWith("com.immomo.momo:id/message_iv_userphoto"));
        if (avatarContainer) {
            try {
                return avatarContainer.bounds().centerX() > device.width * 0.5 ? "self" : "other";
            } catch (e2) {
            }
        }
        var bubbleNode = messageRoot.findOne(idEndsWith("com.immomo.momo:id/message_layout_messagecontainer"))
            || messageRoot.findOne(idEndsWith("com.immomo.momo:id/message_layout_bubble_anim"))
            || messageRoot.findOne(idEndsWith("com.immomo.momo:id/message_tv_layouttextview"));
        if (bubbleNode) {
            try {
                return bubbleNode.bounds().centerX() > device.width * 0.5 ? "self" : "other";
            } catch (e3) {
            }
        }
        if (messageRoot.findOne(idEndsWith("com.immomo.momo:id/message_status_view"))
            || messageRoot.findOne(idEndsWith("com.immomo.momo:id/iv_message_status"))
            || messageRoot.findOne(idEndsWith("com.immomo.momo:id/iv_message_status_svga"))) {
            return "self";
        }
        var bounds = messageRoot.bounds();
        return bounds.centerX() > device.width * 0.5 ? "self" : "other";
    } catch (e) {
        return "";
    }
}

function hasVisibleSelfMessageRoot() {
    try {
        var messageRoots = idEndsWith("com.immomo.momo:id/message_root").find();
        for (var i = 0; i < messageRoots.size(); i++) {
            if (getMessageSideByRoot(messageRoots.get(i)) === "self") {
                return true;
            }
        }
    } catch (e) {
    }
    return false;
}

function getMessageTimestampByRoot(messageRoot) {
    try {
        var timeNode = messageRoot.findOne(idEndsWith("com.immomo.momo:id/message_tv_timestamp"));
        return safeTextOf(timeNode);
    } catch (e) {
        return "";
    }
}

function getBubbleContainerForMessageNode(messageNode) {
    if (!messageNode) {
        return null;
    }
    return findAncestorByIdContains(messageNode, "message_layout_messagecontainer", 6)
        || findAncestorByIdContains(messageNode, "message_content_layout", 8)
        || findAncestorByIdContains(messageNode, "message_root", 10)
        || messageNode;
}

function collectMessageRecordsFromUi(taskid, options) {
    options = options || {};
    var records = [];
    var seen = {};
    var messageRoots = idEndsWith("com.immomo.momo:id/message_root").find();
    for (var i = 0; i < messageRoots.size(); i++) {
        try {
            var root = messageRoots.get(i);
            var side = getMessageSideByRoot(root) || "other";
            var timestamp = getMessageTimestampByRoot(root);
            var textParts = collectNodeTextsDeep(root, [], {}, 0);
            for (var ti = textParts.length - 1; ti >= 0; ti--) {
                if (textParts[ti] === timestamp) {
                    textParts.splice(ti, 1);
                }
            }
            var textValue = textParts.join(" ").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
            if (!textValue) {
                var bubbleNodes = root.find(idEndsWith("com.immomo.momo:id/message_tv_layouttextview"));
                for (var bi = 0; bi < bubbleNodes.size(); bi++) {
                    var bubbleNode = bubbleNodes.get(bi);
                    var bubbleContainer = getBubbleContainerForMessageNode(bubbleNode);
                    textValue = ocrBubbleText(taskid, bubbleContainer || bubbleNode, options);
                    if (textValue) {
                        break;
                    }
                }
            }
            textValue = String(textValue || "").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
            if (!textValue || isChatNoiseText(textValue)) {
                continue;
            }
            var recordKey = side + "|" + timestamp + "|" + textValue;
            if (seen[recordKey]) {
                continue;
            }
            seen[recordKey] = true;
            mylog("聊天消息识别: " + side + " / " + textValue, taskid);
            records.push(buildChatMessageRecord(side, textValue, timestamp, root.bounds()));
        } catch (e) {
            mylog("采集消息根节点失败: " + e, taskid);
        }
    }
    return records;
}

function getChatVisibleMessageSignature() {
    try {
        var roots = idEndsWith("com.immomo.momo:id/message_root").find();
        var parts = [];
        for (var i = 0; i < roots.size(); i++) {
            var root = roots.get(i);
            parts.push(getMessageSideByRoot(root) + "|" + getMessageTimestampByRoot(root) + "|" + String(root.bounds()));
        }
        return parts.join("||");
    } catch (e) {
        return "";
    }
}

function slowSwipeChatHistory(direction, options) {
    var before = getChatVisibleMessageSignature();
    replyChatListSlowSwipe(direction, options);
    var after = getChatVisibleMessageSignature();
    return !!before && before === after;
}

function collectChatMessages(taskid, maxRounds, options) {
    options = options || {};
    maxRounds = maxRounds || 1;
    for (var w = 0; w < 15; w++) {
        if (idEndsWith("com.immomo.momo:id/message_root").exists()
            || idEndsWith("com.immomo.momo:id/message_tv_layouttextview").exists()) {
            break;
        }
        sleep(300);
    }
    var messages = collectMessageRecordsFromUi(taskid, options);
    if (messages.length > 0) {
        mylog("UI采集到聊天内容，共" + messages.length + "条", taskid);
        return messages;
    }
    if (isMomoMixedChatPage()) {
        mylog("当前为混合聊天页，跳过整屏OCR历史采集", taskid);
    } else {
        mylog("UI未采集到聊天内容，当前页无可用消息气泡", taskid);
    }
    return [];
}

function collectChatMessagesFromTop(taskid, maxRounds, options) {
    options = options || {};
    maxRounds = maxRounds || 6;
    var seen = {};
    var messages = [];
    var stableSignature = "";
    var stableCount = 0;
    for (var up = 0; up < maxRounds; up++) {
        var current = collectMessageRecordsFromUi(taskid, options);
        var signature = current.map(function (item) {
            return item.side + "|" + item.text;
        }).join("||");
        if (signature && stableSignature && signature == stableSignature) {
            stableCount++;
            if (stableCount >= 2) {
                mylog("已到聊天顶部，开始向下采集历史", taskid);
                break;
            }
        } else {
            stableCount = 0;
        }
        if (signature) {
            stableSignature = signature;
        }
        if (slowSwipeChatHistory("down", options)) {
            stableCount++;
            if (stableCount >= 2) {
                mylog("聊天历史向上滑动无变化，认为已到顶部", taskid);
                break;
            }
        }
    }
    stableSignature = "";
    stableCount = 0;
    for (var down = 0; down < maxRounds + 2; down++) {
        var pageMessages = collectMessageRecordsFromUi(taskid, options);
        for (var i = 0; i < pageMessages.length; i++) {
            var key = pageMessages[i].side + "|" + pageMessages[i].timestamp + "|" + pageMessages[i].text;
            if (!seen[key]) {
                seen[key] = true;
                messages.push(pageMessages[i]);
            }
        }
        var sig = pageMessages.map(function (item) {
            return item.side + "|" + item.text;
        }).join("||");
        if (sig && stableSignature && sig == stableSignature) {
            stableCount++;
            if (stableCount >= 2) {
                break;
            }
        } else {
            stableCount = 0;
        }
        if (sig) {
            stableSignature = sig;
        }
        if (slowSwipeChatHistory("up", options)) {
            stableCount++;
            if (stableCount >= 2) {
                mylog("聊天历史向下滑动无变化，认为已到底部", taskid);
                break;
            }
        }
    }
    mylog("从顶部采集聊天历史，共" + messages.length + "条", taskid);
    return messages;
}

function buildChatReplyText(taskid, options, context) {
    options = options || {};
    context = context || {};
    var replyText = resolveReplyText(taskid, options, buildGlobalReplyContext("chat_reply", taskid, options, context));
    return replyText;
}

function normalizeChatTextValue(value) {
    return String(value || "").replace(/^\s+|\s+$/g, "").replace(/\s+/g, "");
}

function looksLikeMojibake(value) {
    value = String(value || "");
    return value.indexOf("Ã") >= 0 || value.indexOf("Â") >= 0 || value.indexOf("�") >= 0;
}

function isAlreadySentReplyText(value) {
    var normalized = normalizeChatTextValue(value);
    return normalized && !!replyChatSentReplyTexts[normalized];
}

function looksLikeOwnGreetingReply(value) {
    var text = normalizeChatTextValue(value);
    if (!text) {
        return false;
    }
    if (isAlreadySentReplyText(text)) {
        return true;
    }
    // 只用机器人特有话术判定，不用"你好呀""认识一下"等真人也常说的词
    var botPatterns = [
        /刚看到.*(消息|招呼)/,
        /刚忙完.*看到/,
        /才看到.*消息/,
        /小哥哥.*老玩家/,
        /先给钱再见面/,
        /不用你先掏/,
        /白嫖技巧/,
        /技巧费用/,
        /敢不敢试试/
    ];
    var hit = 0;
    for (var i = 0; i < botPatterns.length; i++) {
        if (botPatterns[i].test(text)) {
            hit++;
        }
    }
    return hit >= 2;
}

function findLatestOtherMessage(messages) {
    for (var i = messages.length - 1; i >= 0; i--) {
        if (messages[i] && messages[i].side === "other"
            && !looksLikeOwnGreetingReply(messages[i].text)
            && !isSystemChatPrompt(messages[i].text)
            && String(messages[i].text || "").indexOf("示例代码") < 0
            && String(messages[i].text || "").indexOf("文件夹") < 0
            && String(messages[i].text || "") != "件"
            && String(messages[i].text || "") != "件 一"
            && !looksLikeMojibake(messages[i].text)) {
            return messages[i];
        }
    }
    return null;
}

function countChatMessagesBySide(messages, side) {
    var count = 0;
    messages = messages || [];
    for (var i = 0; i < messages.length; i++) {
        if (messages[i] && messages[i].side === side) {
            count++;
        }
    }
    return count;
}

function getLatestVisibleChatMessage(messages) {
    messages = messages || [];
    var latest = null;
    var latestBottom = -1;
    for (var i = 0; i < messages.length; i++) {
        if (!messages[i]) {
            continue;
        }
        var bottom = -1;
        try {
            var nums = String(messages[i].bounds || "").match(/\d+/g);
            if (nums && nums.length >= 4) {
                bottom = parseInt(nums[3], 10);
            }
        } catch (e) {
            bottom = -1;
        }
        if (bottom >= latestBottom) {
            latestBottom = bottom;
            latest = messages[i];
        }
    }
    return latest || (messages.length ? messages[messages.length - 1] : null);
}

function shouldSkipBecauseLatestIsSelf(messages, taskid) {
    var latest = getLatestVisibleChatMessage(messages);
    if (latest && latest.side === "self") {
        mylog("聊天页最后一条可见消息是己方，跳过回复，等待对方回复: " + latest.text, taskid);
        return true;
    }
    return false;
}

function appendUsableHistory(history, messages) {
    history = history || [];
    for (var i = 0; i < history.length; i++) {
        var h = history[i];
        if (!h) continue;
        var t = String(h.text || "");
        if (t.indexOf("示例代码") >= 0 || t.indexOf("文件夹") >= 0
            || t == "件" || t == "件 一"
            || isSystemChatPrompt(t) || looksLikeMojibake(t)) {
            continue;
        }
        messages.push(h);
    }
    return messages;
}

function replyChatSession(taskid, options, session) {
    options = options || {};
    session = session || {};
    var wakeSilent = shouldWakeSilentChat(session);
    var sessionKey = session.reply_key || getReplyChatSessionKey(session);
    // 本轮对方最新消息（来自会话列表，去掉距离前缀）
    var incomingText = session.last_message || "";
    incomingText = incomingText.replace(/^\d+(\.\d+)?km[··]/, "").replace(/^\s+|\s+$/g, "");
    var initialMessageKey = getReplyChatMessageKey(session, incomingText);
    if (!wakeSilent && initialMessageKey && replyChatHandledSessionKeys[initialMessageKey]) {
        mylog("当前会话这句已回复过，跳过: " + (session.name || "") + " / " + incomingText, taskid);
        sendStatus("reply_skip", taskid, {skip_reason: "已回复过", skip_name: session.name || "-", skip_msg: incomingText.substring(0, 30)});
        return false;
    }
    if (!incomingText) {
        mylog("当前会话没有可回复消息，跳过回复", taskid);
        sendStatus("reply_skip", taskid, {skip_reason: "无可回复消息", skip_name: session.name || "-"});
        return false;
    }
    if (isSystemChatPrompt(incomingText)) {
        if (isSparkChatPrompt(incomingText)) {
            mylog("会话列表是火花提醒，进入后尝试唤醒聊天: " + incomingText, taskid);
        } else {
            mylog("会话列表最后一句是系统提示，跳过: " + incomingText, taskid);
            return false;
        }
    }
    var listLatestLooksOwn = looksLikeOwnGreetingReply(incomingText);

    var listLatestMojibake = looksLikeMojibake(incomingText);
    var ocrMessages = (listLatestLooksOwn || listLatestMojibake)
        ? collectChatMessagesFromTop(taskid, options.maxChatMessageRounds || 6, options)
        : collectChatMessages(taskid, options.maxChatMessageRounds || 6, options);
    // UI可能还没加载完，空结果时等一下再试一次
    if (ocrMessages.length === 0 && !isMomoMixedChatPage()) {
        sleep(800);
        ocrMessages = collectChatMessages(taskid, 1, options);
    }
    // 从内存历史中取该会话的历史轮次（跨脚本重启持久化）
    var history = (sessionKey && replyChatSessionHistory[sessionKey]) ? replyChatSessionHistory[sessionKey] : [];

    // 构建 conversation：优先用OCR内容，否则用内存历史，最后追加本轮最新消息
    var messages = [];
    if (ocrMessages.length > 0) {
        // UI/局部OCR采集到了内容，作为对话上下文
        for (var oi = 0; oi < ocrMessages.length; oi++) {
            messages.push(ocrMessages[oi]);
        }
        mylog("采集到聊天内容，共" + ocrMessages.length + "条", taskid);
        if (!wakeSilent && shouldSkipBecauseLatestIsSelf(messages, taskid)) {
            sendStatus("reply_skip", taskid, {skip_reason: "最新消息是己方", skip_name: session.name || "-"});
            return false;
        } else if (wakeSilent && getLatestVisibleChatMessage(messages) && getLatestVisibleChatMessage(messages).side === "self") {
            mylog(getWakeSilentReason(session) + "：最后一条是己方，也继续生成唤醒回复", taskid);
        }
        if (!wakeSilent && countChatMessagesBySide(messages, "other") < 1) {
            mylog("聊天页只发现己方消息，跳过回复，避免对方未说话也连续回复", taskid);
            sendStatus("reply_skip", taskid, {skip_reason: "聊天页只有己方消息", skip_name: session.name || "-"});
            return false;
        }
    } else if (hasVisibleSelfMessageRoot()) {
        if (!wakeSilent) {
            mylog("聊天页当前可见消息均非对方文本，跳过历史兜底回复", taskid);
            return false;
        }
        mylog(getWakeSilentReason(session) + "：当前可见为己方消息，尝试旧上下文唤醒", taskid);
        appendUsableHistory(history, messages);
    } else if (history.length > 0) {
        if (!wakeSilent) {
            // 当前页没采到对方新消息时，默认不能用旧历史触发回复。
            // 开启沉默唤醒后，才允许对超过阈值的旧会话做一次唤醒。
            mylog("当前页无可确认新消息，跳过历史兜底回复，避免旧会话强推", taskid);
            return false;
        }
        appendUsableHistory(history, messages);
        mylog("沉默唤醒已开启，使用旧会话历史" + history.length + "条，阈值=" + globalTaskSettings.wakeSilentAfterHours + "小时", taskid);
    }
    var latestOtherMessage = findLatestOtherMessage(messages);
    if (messages.length > 0 && !latestOtherMessage && !wakeSilent) {
        mylog("聊天页未发现明确对方消息，跳过回复", taskid);
        return false;
    }
    if (!latestOtherMessage) {
        if (wakeSilent) {
            latestOtherMessage = {
                side: "other",
                text: "好久没联系了",
                timestamp: ""
            };
            mylog(getWakeSilentReason(session) + "：未采到对方新消息，使用唤醒上下文", taskid);
        } else if (isSparkChatPrompt(incomingText) && !hasVisibleSelfMessageRoot()) {
            latestOtherMessage = { side: "other", text: "火花快消失了", timestamp: "" };
        } else {
            mylog("聊天页没有采到可确认的对方消息，跳过列表兜底回复: " + incomingText, taskid);
            return false;
        }
    }
    var latestVisibleMessage = getLatestVisibleChatMessage(messages);
    if (!wakeSilent && latestVisibleMessage && latestVisibleMessage.side === "self") {
        mylog("最新可见消息为己方，禁止追发: " + latestVisibleMessage.text, taskid);
        return false;
    }
    if (latestOtherMessage) {
        incomingText = latestOtherMessage.text;
    }
    var latestMessageKey = getReplyChatMessageKey(session, incomingText);
    if (latestMessageKey && replyChatHandledSessionKeys[latestMessageKey]) {
        mylog("对方最新这句已回复过，跳过: " + (session.name || "") + " / " + incomingText, taskid);
        return false;
    }
    mylog("用于回复的对方消息: " + incomingText, taskid);

    var lastMessageText = normalizeChatTextValue(incomingText);
    // 检测对方消息里的微信号
    for (var mi = 0; mi < messages.length; mi++) {
        if (messages[mi].side === "other") {
            var rxWx = extractWechatId(messages[mi].text);
            if (rxWx) reportWechatId(taskid, rxWx, "received", session.name || "", messages[mi].text);
        }
    }
    if (looksLikeMojibake(lastMessageText) && !latestOtherMessage) {
        mylog("当前会话文本疑似乱码且未采到对方消息，跳过回复: " + lastMessageText, taskid);
        return false;
    }
    if (!sessionKey && lastMessageText && isAlreadySentReplyText(lastMessageText)) {
        mylog("当前会话最后一句是已发送回复，跳过避免重复: " + lastMessageText, taskid);
        return false;
    }
    var replyTextValue = buildChatReplyText(taskid, options, {
        session_name: session.name || "",
        last_message: incomingText,
        conversation: messages,
        visible_texts: messages.map(function (item) { return item.text; }),
        last_side: latestOtherMessage ? "other" : ""
    });
    if (!replyTextValue) {
        mylog("未生成回复文本，跳过", taskid);
        return false;
    }
    if (idEndsWith("com.immomo.momo:id/message_ed_msgeditor").exists() || idEndsWith("com.immomo.momo:id/tv_feed_editer").exists()) {
        if (sendReplyText(taskid, replyTextValue, options)) {
            mylog("已回复会话: " + replyTextValue, taskid);
            replyChatSentReplyTexts[normalizeChatTextValue(replyTextValue)] = true;
            if (sessionKey) {
                var handledMessageKey = getReplyChatMessageKey(session, incomingText);
                if (handledMessageKey) {
                    replyChatHandledSessionKeys[handledMessageKey] = true;
                    saveReplyHandledKeys();
                }
                // 把本轮对话追加进历史（最多保留最近20条）
                var newHistory = history.concat([
                    { side: "other", text: incomingText },
                    { side: "self",  text: replyTextValue }
                ]);
                if (newHistory.length > 20) newHistory = newHistory.slice(newHistory.length - 20);
                replyChatSessionHistory[sessionKey] = newHistory;
                saveChatHistory();
            }
            // 检测自己发出的微信号
            var sentWx = extractWechatId(replyTextValue);
            if (sentWx) reportWechatId(taskid, sentWx, "sent", session.name || "", replyTextValue);
            sleep(options.afterReplySleep || 1200);
            return true;
        }
        mylog("会话回复发送失败", taskid);
        return false;
    }
    if (isExistsNow(text("聊天"))) {
        if (isExistsTouch(text("聊天"))) {
            sleep(1200);
            return replyChatSession(taskid, options, session);
        }
    }
    if (isMomoChatConversationPage()) {
        mylog("已在聊天页但未定位到输入框，返回列表重试", taskid);
        leaveMomoChatConversation(taskid, options);
        return false;
    }
    if (isMomoForeground()) {
        mylog("当前非聊天输入态，先保留页面等待重试", taskid);
        return false;
    }
    return false;
}

function replyChats(taskid, options) {
    options = options || {};

    // 场景1：不在陌陌前台
    if (shouldForceForeground(options) && !isMomoForeground()) {
        mylog("reply_chats 当前不在陌陌前台，尝试恢复", taskid);
        recoverFromWrongForeground(taskid, "reply_chats");
        sleep(1000);
        return;
    }
    if (closeMomoActivityOverlayIfNeeded(taskid)) {
        return;
    }
    if (leaveMomoVoiceCallRiskPage(taskid)) {
        replyChatsStatus = "检测到语音通话页，已退出并停止本轮回复";
        replyChatsDump = true;
        return;
    }

    // 场景2：在聊天页 → 回复当前会话并返回列表
    if (isMomoChatConversationPage()) {
        var handled = replyChatSession(taskid, options, replyChatCurrentSession || {});
        if (handled) {
            replyChatRepliedCount++;
            sendStatus("replied", taskid, {replied_count: replyChatRepliedCount, replied_name: (replyChatCurrentSession || {}).name || "-"});
        }
        leaveMomoChatConversation(taskid, options);
        return;
    }

    // 场景3：不在会话列表页 → 导航回去
    if (!isMomoChatListPage()) {
        if (clickMomoBottomMessageTab(taskid)) {
            sleep(800);
            return;
        }
        back();
        sleep(800);
        return;
    }

    // 场景4：在会话列表 → 找一个可回复的会话点进去
    var session = findVisibleChatSessionToReply(taskid, replyChatSeenSessions, options);
    if (session) {
        replyChatScrollCount = 0;
        replyChatLastListSignature = "";
        replyChatStableListCount = 0;
        replyChatCurrentSession = session;
        sendStatus("entering", taskid, {enter_name: session.name || "-", enter_msg: (session.last_message || "").substring(0, 30), replied_count: replyChatRepliedCount});
        if (clickChatSessionItem(taskid, session, options)) {
            sleep(options.openChatSleep || 700);
        }
        return;
    }

    // 场景5：当前屏幕没有可回复会话 → 向下滑动继续找
    var maxScrolls = options.maxChatScrolls || 20;
    if (replyChatScrollCount < maxScrolls) {
        var sig = getVisibleChatListSignature(taskid);
        if (sig && sig === replyChatLastListSignature) {
            replyChatStableListCount++;
            if (replyChatStableListCount >= 2) {
                // 连续两次无变化才判断到底，避免一次滑动失败就提前结束。
                replyChatsStatus = "会话列表已到底，回复完成，共回复: " + replyChatRepliedCount;
                replyChatsDump = true;
                mylog(replyChatsStatus, taskid);
                return;
            }
        } else {
            replyChatStableListCount = 0;
        }
        replyChatLastListSignature = sig;
        replyChatListSlowSwipe("up", options);
        replyChatScrollCount++;
        return;
    }

    // 场景6：滑动次数耗尽 → 结束
    replyChatsStatus = "会话列表回复完成，共回复: " + replyChatRepliedCount;
    replyChatsDump = true;
    mylog(replyChatsStatus, taskid);
}
var ocroutime = 0
// 优化后的图形验证码处理函数
function callOcrApi(taskid) {
    ocroutime = ocroutime + 1
    if (ocroutime > 10) {
        // 处理超时情况
        if (isExistsNow(className("android.webkit.WebView")) && !isExistsNow(text("订单详情"))) {
            // 找到并点击刷新按钮
            let refreshBtn = className("android.widget.Image").desc("刷新").findOne(2000);
            if (refreshBtn) {
                randomClicke(refreshBtn);
                mylog("验证码页面超时，点击刷新", taskid);
            } else {
                // 如果找不到刷新按钮，尝试返回重新操作
                back();
                sleep(1000);
            }
        } else {
            // 重新点击获取验证码
            if (isExistsTouch(textContains("获取验证码"))) {
                mylog("重新点击获取验证码", taskid);
            }
        }
        ocroutime = 0;
        return;
    }

    try {
        mylog("开始截图并识别验证码", taskid);

        // 确保已获取屏幕截图权限
        if (!requestScreenCapture()) {
            mylog("获取截图权限失败", taskid);
            return;
        }

        // 截取整个屏幕
        let fullImg = captureScreen();
        if (!fullImg) {
            mylog("截图失败", taskid);
            return;
        }

        // 定位验证码区域并裁剪
        // 注意：这里的坐标需要根据实际设备调整
        let clip = images.clip(fullImg, 135, 938, 933 - 135, 1468 - 938);

        // 保存裁剪图片（可选，用于调试）
        let tempImgPath = "/storage/emulated/0/Pictures/yzm_" + Date.now() + ".png";
        clip.saveTo(tempImgPath);
        // mylog("验证码图片已保存: " + tempImgPath, taskid);

        // 调用打码平台API
        let res = http.post("http://api.jfbym.com/api/YmServer/customApi", {
            'image': images.toBase64(clip),
            'token': 'kK9WwTrH95VrHRDvFSwGNCQ7Q3T5fzTQ7ct5Xj2EiJU',
            'type': '30009',
            'direction': 'bottom',
            'click_num': 'true'
        });

        // 处理API返回
        if (res.statusCode != 200) {
            mylog("打码API请求失败，状态码: " + res.statusCode, taskid);
            return;
        }

        let responseText = res.body.string();
        mylog("打码API返回: " + responseText, taskid);

        // 解析返回结果
        if (!responseText.includes('data":"')) {
            mylog("打码API返回格式异常", taskid);
            return;
        }

        let res_data = responseText.split('data":"')[1].split('","time')[0];
        mylog("解析出的坐标点: " + res_data, taskid);

        // 点击验证码点位
        let yzmdw = res_data.split("|");
        for (let index = 0; index < yzmdw.length; index++) {
            let yzmndw = yzmdw[index].split(",");
            if (yzmndw.length >= 2) {
                sleep(300 + Math.random() * 200); // 加入随机延时更像人工操作
                fault(); // 检查是否有异常弹窗

                // 计算实际点击坐标并点击
                let clickX = parseInt(yzmndw[0]) + 135;
                let clickY = parseInt(yzmndw[1]) + 938;
                mylog("点击验证码位置: (" + clickX + ", " + clickY + ")", taskid);
                randomPress(clickX, clickY);
            }
        }

        // 完成验证码点击后，检查是否有确认按钮需要点击
        sleep(1000);
        let confirmBtn = text("确定").findOne(2000) ||
            text("确认").findOne(2000) ||
            desc("确定").findOne(2000);
        if (confirmBtn) {
            randomClicke(confirmBtn);
            mylog("点击验证码确认按钮", taskid);
        }

    } catch (e) {
        mylog("验证码处理出错: " + e, taskid);
    }
}
var payindex = 0
var smsouttime = 0
// 优化后的短信验证码处理函数
function callSmsApi(taskid) {
    // 初始化变量
    let smsCode = "";
    let maxRetries = 1;
    let foundSms = false;

    // 记录开始请求时间
    mylog("开始获取短信验证码", taskid);

    // 轮询检查是否收到短信
    for (let i = 0; i < maxRetries && !foundSms; i++) {
        if (isExistsNow(text("粘贴"))) {
            sleep(500)
            back()
        }
        if (isExistsNow(className("android.webkit.WebView")) && !isExistsNow(text("订单详情"))) {
            sleep(1000)
            // 调用打码平台处理图形验证码
            callOcrApi(taskid)
            sleep(2000) // 等待验证结果
        }
        smsouttime = smsouttime + 1;
        if (smsouttime > 35) {
            // 处理超时情况
            if (isExistsNow(text("输入4位验证码")) || isExistsNow(text("请输入验证码"))) {
                mylog("获取验证码超时，准备重试", taskid);
                // 检查是否可以重新发送
                let resendButton = textMatches("获取验证码").findOne(1000) ||
                    textContains("重新获取").findOne(1000);
                if (resendButton && !resendButton.enabled()) {
                    mylog("等待重新发送验证码按钮可用", taskid);
                    sleep(5000); // 等待按钮可用
                } else if (resendButton && resendButton.enabled()) {
                    randomClicke(resendButton);
                    mylog("点击重新发送验证码", taskid);
                    smsouttime = 0;
                    sleep(2000); // 等待新验证码发送
                }
            } else {
                if (isExistsNow(text("粘贴"))) {
                    sleep(500)
                    back()
                } else if (isExistsNow(className("android.webkit.WebView")) && !isExistsNow(text("订单详情"))) {
                    sleep(1000)
                    // 调用打码平台处理图形验证码
                    callOcrApi(taskid)
                    sleep(2000) // 等待验证结果
                } else {
                    sleep(500)
                    back()
                    smsouttime = 0;
                    break; // 可能已经离开验证码输入界面
                }
            }
        }

        // 模拟调用接码平台API
        try {
            // 这里替换为实际的接码平台API调用
            // 为了演示，我们使用一个模拟的结果
            let mockResponse = {
                success: Math.random() > 0.7, // 70%的概率未收到
                code: Math.floor(1000 + Math.random() * 9000).toString(), // 4位随机数
                message: "正在获取验证码"
            };

            if (mockResponse.success) {
                smsCode = mockResponse.code;
                mylog("成功获取短信验证码: " + smsCode, taskid);
                foundSms = true;
                if (isExistsNow(textContains("请重新输入"))) {
                    mylog("获取码错误，提示请重新输入验证码", taskid);

                    // 记录状态并使用默认值
                    paylist[payindex] = "获取码错误，提示请重新输入验证码";
                    payindex = payindex + 1;
                }
                // 找到验证码输入框并输入
                if (isExistsNow(idEndsWith("vc_input"))) {
                    if (isExistsInput(idEndsWith("vc_input"), smsCode)) {
                        mylog("成功输入短信验证码: " + smsCode, taskid);
                        sleep(1000);

                        // // 输入完成后，查找并点击确认按钮
                        // let confirmButton = className("android.widget.Button").text("✓").findOne(2000) ||
                        //     text("确认").findOne(2000) ||
                        //     text("确定").findOne(2000);
                        // if (confirmButton) {
                        //     randomClicke(confirmButton);
                        //     mylog("点击确认验证码按钮", taskid);
                        // }
                    }
                }
                // } else if (isExistsNow(idEndsWith("com.immomo.momo:id/et_dynamic_login_a_verify"))) {
                //     if (isExistsInput(idEndsWith("com.immomo.momo:id/et_dynamic_login_a_verify"), smsCode)) {
                //         mylog("成功输入短信验证码: " + smsCode, taskid);
                //         sleep(1000);

                //         // 点击登录按钮
                //         let loginButton = text("同意并继续").findOne(2000);
                //         if (loginButton) {
                //             randomClicke(loginButton);
                //             mylog("点击同意并继续按钮", taskid);
                //         }
                //     }
                // }

                break;
            } else {
                mylog("暂未收到验证码，等待中... " + (i + 1) + "/" + maxRetries, taskid);
            }

        } catch (e) {
            mylog("获取验证码出错: " + e, taskid);

            // 等待一段时间后重试
            sleep(1000);
        }
        sleep(1000);
    }


    return smsCode;
}


// 使用指定卡数据处理银行卡输入
function handleBankCardInputWithData(card, taskid) {
    try {
        // 输入银行卡号
        let cardNumber = card.cardNumber || "5187180009093216";
        if (isExistsInput(idEndsWith("com.immomo.momo:id/bankCardEditText"), cardNumber) ||
            isExistsInput(className("android.widget.EditText").depth(8), cardNumber)) {
            mylog("输入银行卡号: " + maskCardNumber(cardNumber), taskid);
            sleep(1000);

            // 点击下一步
            if (isExistsTouch(text("下一步"))) {
                mylog("点击下一步", taskid);
                sleep(1500);
            }
        }

        // 处理CVV2安全码输入
        if (isExistsNow(text("CVV2")) || isExistsNow(textContains("卡背面三位数字"))) {
            let cvv2 = card.cvv || "123";
            idEndsWith("com.immomo.momo:id/bankCardCVV2Edit").findOne().setText(cvv2)
            mylog("输入CVV2安全码", taskid);
            sleep(800);
        }

        // 处理有效期输入
        if (isExistsNow(text("有效期")) || isExistsNow(textContains("卡正面"))) {
            let expiry = card.expiry || "12/26";
            if (isExistsNow(idEndsWith("com.immomo.momo:id/bankCardExpirationDateText"))) {
                if (idEndsWith("com.immomo.momo:id/bankCardExpirationDateText").findOne().text() != expiry) {
                    if (isExistsTouch(idEndsWith("com.immomo.momo:id/bankCardExpirationDateText"))) {
                        mylog("设置有效期: " + expiry, taskid);
                        sleep(1000);

                        // 解析有效期
                        let month, year;
                        if (expiry && expiry.includes("/")) {
                            let parts = expiry.split("/");
                            month = parts[0];
                            year = parts[1];
                            if (year.length === 2) {
                                year = "20" + year;
                            }
                        } else {
                            month = "12";
                            year = "2026";
                        }

                        // 处理有效期选择
                        handleExpiryDateInput(month, year, taskid);
                    }
                }
            }

        }

        // 输入手机号
        let phone = card.phone || "17680492987";
        if (isExistsNow(idEndsWith("com.immomo.momo:id/bankCardPhoneEdit"))) {
            idEndsWith("com.immomo.momo:id/bankCardPhoneEdit").findOne().setText(phone)
            mylog("输入手机号: " + phone, taskid);
            sleep(1000);
        }

        // 处理协议勾选
        if (isExistsNow(textContains("快捷支付协议"))) {
            // 确保协议已勾选
            let checkbox = idEndsWith("checkbox").findOne(1000) ||
                className("android.widget.CheckBox").findOne(1000);
            if (checkbox && !checkbox.checked()) {
                randomClicke(checkbox);
                mylog("勾选快捷支付协议", taskid);
                sleep(800);
            }

            // 同意按钮可能存在
            if (isExistsTouch(text("同意"))) {
                mylog("点击同意协议", taskid);
                sleep(1000);
            }
        }

        // 点击获取验证码
        if (isExistsTouch(text("获取验证码并支付"))) {
            mylog("点击获取验证码并支付", taskid);
            sleep(1500);
        }
    } catch (e) {
        mylog("处理银行卡输入出错: " + e, taskid);
    }
}


var paylist = []
// 修改的处理未支付订单函数，支持银行卡列表
function processUnpaidOrders(taskid, cardList) {
    // 如果在订单列表页
    if (isExistsNow(text("待支付"))) {
        if (!isExistsNow(text("努力加载中"))) {

            let payButtons = text("去支付").find();
            if (payButtons.nonEmpty()) {
                mylog("找到 " + payButtons.length + " 个待支付订单", taskid);
                // 只处理当前索引的订单
                if (payindex < payButtons.length && (cardList ? payindex < cardList.length : true)) {
                    mylog("处理第 " + (payindex + 1) + " 个订单", taskid);
                    if (cardList) {
                        mylog("使用银行卡: " + maskCardNumber(cardList[payindex].cardNumber), taskid);
                    }
                    randomClicke(payButtons[payindex]);
                    sleep(1500);
                } else {
                    // 所有订单都已处理完毕
                    mylog("所有订单处理完毕", taskid);
                    momostatus = "支付完毕";
                    momodump = true;
                    return;
                }
            } else {
                // 没有找到待支付订单
                log("没有找到待支付订单");
                momostatus = "没有找到待支付订单";
                momodump = true;
                return;
            }

        }
    }
    // 处理订单详情页
    if (isExistsNow(text("订单详情")) && isExistsNow(text("去支付"))) {
        if (isExistsTouch(text("去支付"))) {
            log("在订单详情页点击去支付");
            sleep(1500);
        }
    }
    if (textContains("是否放弃本次付款").exists() && textContains("放弃").exists() && textContains("继续").exists()) {
        if (randomClicke(textContains("继续").findOne())) {
            // 继续支付
        }
    }
    // 处理支付方式选择页面
    if (isExistsNow(text("选择支付方式"))) {
        sleep(1000)
        // 优先选择银行卡支付
        if (isExistsTouch(text("银行卡支付"))) {
            log("选择银行卡支付");
            sleep(1200);
            // 如果有银行卡列表，接下来会在订单应付金额页面处理
            if (cardList) {
                // 点击确认支付
                if (isExistsTouch(textContains("确认支付"))) {
                    log("点击确认支付");
                    sleep(1500);
                }
            }
        } else {
            // 没有银行卡支付选项，记录状态并返回
            mylog("没有银行卡支付选项", taskid);
            paylist[payindex] = "没有银行卡支付";
            payindex++;
            // 返回到订单列表
            back();
            sleep(1000);
            back();
            sleep(1000);
        }
    }
    // 处理银行卡输入页面
    if (isExistsNow(textContains("订单应付金额"))) {
        if (cardList && payindex < cardList.length) {
            // 使用指定的银行卡信息
            handleBankCardInputWithData(cardList[payindex], taskid);
        } else {
            // 使用默认卡信息
            // handleBankCardInput(taskid);
        }
    }
    // 处理验证码输入页面
    if (isExistsInput(idEndsWith("com.immomo.momo:id/inputCodeView"), 12345)) {
        let smsCode = callSmsApi(taskid);
        // 验证码处理在callSmsApi中完成
        sleep(2000);
        isExistsTouch(text("确认支付"))
        // 检查是否有支付成功或失败提示
        if (isExistsNow(text("支付成功")) || isExistsNow(text("订单支付成功"))) {
            mylog("订单支付成功", taskid);
            paylist[payindex] = "支付成功";
            payindex++;
            // 尝试关闭成功提示
            let closeBtn = text("关闭").findOne(1000) || text("完成").findOne(1000);
            if (closeBtn) {
                randomClicke(closeBtn);
            } else {
                // 返回到订单列表
                back();
            }
            sleep(1000);
        }
    }
    // 处理支付结果页面
    if (isExistsNow(text("支付成功")) || isExistsNow(text("订单支付成功"))) {
        mylog("订单支付成功", taskid);
        paylist[payindex] = "支付成功";
        payindex++;
        // 尝试关闭成功提示
        let closeBtn = text("关闭").findOne(1000) || text("完成").findOne(1000);
        if (closeBtn) {
            randomClicke(closeBtn);
        } else {
            // 返回到订单列表
            back();
        }
        sleep(1000);
    }
    // 处理订单详情页
    if (isExistsNow(textContains("支付已超时"))) {
        if (isExistsTouch(text("好的"))) {
            log("支付超时");
            back();
            sleep(1500);
            mylog("订单支付超时", taskid);
            paylist[payindex] = "订单支付超时";
            payindex++;
        }
    }
    if (isExistsNow(text("支付失败"))) {
        mylog("订单支付失败", taskid);
        paylist[payindex] = "支付失败";
        payindex++;
        // 点击确定按钮
        let okBtn = text("确定").findOne(1000);
        if (okBtn) {
            randomClicke(okBtn);
        } else {
            // 返回到订单列表
            back();
        }
        sleep(1000);
    }
    if (isExistsNow(textContains("验证码输入错误，请重新输入"))) {
        mylog("验证码验证失败", taskid);
        paylist[payindex] = "验证码验证失败";
        payindex++;
        // 点击确定按钮
        let okBtn = text("确定").findOne(1000);
        if (okBtn) {
            randomClicke(okBtn);
            sleep(1000)
            isExistsTouch(idEndsWith("com.immomo.momo:id/closeView"))
            sleep(1000)
            back();
            sleep(1000)
            back();
            sleep(1000)
            back();
            sleep(1000)
            isExistsTouch(text("放弃"))
            sleep(1000)
            back();
            sleep(1000)
            back();
            sleep(1000)
        }
        sleep(1000);
    }
    // 处理其他情况，检查是否已回到订单列表
    // if (!isExistsNow(text("待支付"))) {
    // 可能处于支付流程中的某个页面，但未识别到特定状态
    if (isExistsNow(textContains("交易失败"))) {
        sleep(1000);
        mylog("银行卡支付失败", taskid);
        paylist[payindex] = "银行卡支付失败";
        payindex++;
        sleep(1000)
        if (isExistsTouch(text("确定"))) {
            sleep(1000)
            back();
            sleep(1000)
            back();
            sleep(1000)
            back();
            sleep(1000)
            isExistsTouch(text("放弃"))
            sleep(1000)
            back();
            sleep(1000)
            // 选择待支付订单
            if (isExistsNow(text("待支付")) && !isExistsNow(text("我的"))) {
                if (isExistsTouch(text("待支付"))) {
                    log("筛选待支付订单")
                    sleep(1200)
                }
            }

        }
    }
    if (isExistsNow(textContains("卡有效期"))) {
        // 记录未知状态，并尝试继续下一个订单
        mylog("卡有效期过期", taskid);
        paylist[payindex] = "卡有效期过期";
        payindex++;
        sleep(1000)
        if (isExistsTouch(text("确定"))) {
            back()
            sleep(200)
            back()
            sleep(100)
        }
    }
    //  if (!isExistsNow(text("待支付"), 1)) {
    //     // 再尝试一次返回
    //     back();
    //     sleep(1500);
    //     // 如果还没回到，可能是遇到了未知情况
    //     if (!isExistsNow(text("待支付"), 1)) {
    //         // 记录未知状态，并尝试继续下一个订单
    //         mylog("无法回到订单列表，标记为未知状态", taskid);
    //         paylist[payindex] = "支付状态未知";
    //         payindex++;
    //         sleep(1000)
    //         if (isExistsTouch(text("确定"))) {
    //             back()
    //             sleep(200)
    //             back()
    //             sleep(100)
    //         }
    //     }
    // } else {
    //     // 持续返回直到找到待支付页面
    //     mylog("当前位置不明确，尝试返回", taskid);
    //     back();
    //     sleep(1500);
    // }

}

// 优化后的处理滚动选择器函数
function handleScrollSelector(targetValue, suffix, isLeftSelector, taskid) {
    // 定义滚动区域的边界 - 使用你提供的坐标
    let selectorArea;
    if (isLeftSelector) {
        // 左侧选择器（月份）
        selectorArea = {
            left: 0,
            right: device.width / 2,
            top: 1768,
            bottom: 1854
        };
    } else {
        // 右侧选择器（年份）
        selectorArea = {
            left: device.width / 2,
            right: device.width,
            top: 1768,
            bottom: 1854
        };
    }
    // 初始化滚动控制变量
    let maxAttempts = 20;
    let attempts = 0;
    let currentValue = null;
    let targetFound = false;

    // 记录连续滑动方向
    let lastDirection = 0;
    let consecutiveSameDirectionCount = 0;
    while (attempts < maxAttempts && !targetFound) {
        // 截取屏幕并进行文字识别
        let img = captureScreen();
        if (!img) {
            mylog("截图失败", taskid);
            break;
        }
        // 裁剪选择器区域
        let clipImg = images.clip(img,
            selectorArea.left,
            selectorArea.top,
            selectorArea.right - selectorArea.left,
            selectorArea.bottom - selectorArea.top);
        // 保存调试图片
        let debugPath = "/storage/emulated/0/selector_" + (isLeftSelector ? "month" : "year") + "_" + attempts + ".png";
        clipImg.saveTo(debugPath);
        mylog("已保存选择器截图: " + debugPath, taskid);
        // 使用OCR识别文字
        let results;
        try {
            results = paddle.ocr(clipImg, cpuThreadNum = 2, useSlim = false);
            mylog("OCR结果: " + JSON.stringify(results), taskid);
        } catch (e) {
            mylog("OCR识别失败: " + e, taskid);
            break;
        }
        // 查找数值
        if (results && results.length > 0) {
            // 提取所有可能的数值
            let candidates = [];

            for (let i = 0; i < results.length; i++) {
                let rawText = results[i].text;
                mylog("原始文本: " + rawText, taskid);

                // 尝试多种提取方法
                let extractedValue = null;

                // 方法1: 直接提取纯数字
                if (/^\d+$/.test(rawText)) {
                    extractedValue = parseInt(rawText);
                }
                // 方法2: 提取带月或年后缀的数字
                else if (isLeftSelector && /^(\d+)月$/.test(rawText)) {
                    extractedValue = parseInt(rawText.match(/^(\d+)月$/)[1]);
                }
                else if (!isLeftSelector && /^(\d+)年$/.test(rawText)) {
                    extractedValue = parseInt(rawText.match(/^(\d+)年$/)[1]);
                }
                // 方法3: 通用提取第一个数字序列
                else {
                    let matches = rawText.match(/\d+/);
                    if (matches) {
                        extractedValue = parseInt(matches[0]);
                    }
                }

                if (extractedValue !== null && !isNaN(extractedValue)) {
                    mylog("提取的数值: " + extractedValue, taskid);

                    // 计算文本中心位置
                    let textBounds = results[i].bounds;
                    let centerY = textBounds.top + textBounds.height / 2;

                    candidates.push({
                        value: extractedValue,
                        centerY: centerY,
                        // 相对于中心的距离
                        distance: Math.abs(centerY - (clipImg.getHeight() / 2))
                    });
                }
            }

            // 找出距离中心最近的值
            if (candidates.length > 0) {
                candidates.sort((a, b) => a.distance - b.distance);
                currentValue = candidates[0].value;
                mylog("选中的" + (isLeftSelector ? "月份" : "年份") + ": " + currentValue, taskid);
            }
        }
        // 检查是否找到目标值
        if (currentValue === targetValue) {
            targetFound = true;
            mylog("已找到目标" + (isLeftSelector ? "月份" : "年份") + ": " + targetValue, taskid);
        } else if (currentValue !== null) {
            // 计算滑动方向和距离
            let direction = currentValue > targetValue ? 1 : -1; // 1向上滑动，-1向下滑动

            // 检查连续同方向滑动
            if (direction === lastDirection) {
                consecutiveSameDirectionCount++;
            } else {
                consecutiveSameDirectionCount = 0;
            }
            lastDirection = direction;

            // 计算滑动距离
            let baseDistance = 40; // 基础滑动单位
            let distance;

            // 根据数值差距调整滑动距离
            let valueDiff = Math.abs(currentValue - targetValue);

            if (valueDiff > 5) {
                // 差距大时，滑动距离大一些
                distance = Math.min(valueDiff * 15, 200);
            } else if (valueDiff > 2) {
                // 中等差距
                distance = valueDiff * 10;
            } else {
                // 接近目标值时，小幅度滑动
                distance = baseDistance;
            }

            // 如果连续同方向滑动多次但值没变，增加滑动距离
            if (consecutiveSameDirectionCount > 2) {
                distance = Math.min(distance * 1.5, 200);
            }
            // 执行滑动
            let centerX = (selectorArea.left + selectorArea.right) / 2;
            let centerY = (selectorArea.top + selectorArea.bottom) / 2;
            mylog("滑动" + (isLeftSelector ? "月份" : "年份") +
                "选择器，从 " + currentValue + " 到 " + targetValue +
                "，方向：" + (direction > 0 ? "向上" : "向下") +
                "，距离：" + distance, taskid);

            swipe(
                centerX,
                centerY,
                centerX,
                centerY + (direction * distance),
                300 // 滑动时间
            );
            sleep(800); // 等待滚动动画完成
        } else {
            // 无法识别当前值时，尝试小幅度滑动
            mylog("无法识别当前" + (isLeftSelector ? "月份" : "年份") +
                "值，执行探索性滑动", taskid);

            let centerX = (selectorArea.left + selectorArea.right) / 2;
            let centerY = (selectorArea.top + selectorArea.bottom) / 2;

            // 默认向下滑动一小段
            swipe(centerX, centerY, centerX, centerY - 50, 300);
            sleep(800);
        }
        attempts++;
    }
    // 如果达到最大尝试次数仍未找到目标值
    if (!targetFound) {
        mylog("未能设置" + (isLeftSelector ? "月份" : "年份") + "为" + targetValue +
            "，最后识别到的值为" + currentValue, taskid);

        // 尝试最后一次点击确定按钮
        if (isExistsTouch(text("确定"))) {
            mylog("虽然未达到目标值，但仍点击确定", taskid);
        }
    }
    return targetFound;
}

// 优化的有效期输入处理函数
function handleExpiryDateInput(monthYear, unused, taskid) {
    // 解析输入的有效期
    let month, year;
    if (monthYear.includes("/")) {
        let parts = monthYear.split("/");
        month = parseInt(parts[0]);
        year = parseInt(parts[1]);
        if (year < 100) { // 处理两位数的年份
            year = 2000 + year;
        }
    } else {
        month = parseInt(monthYear);
        year = parseInt(unused);
    }

    if (isNaN(month) || isNaN(year)) {
        mylog("无效的有效期格式: " + monthYear + " " + unused, taskid);
        return false;
    }

    mylog("需要设置的有效期: " + month + "月/" + year + "年", taskid);

    // 确保有效期选择器已打开
    if (isExistsNow(text("确定")) && isExistsNow(text("取消"))) {
        sleep(1000); // 等待选择器完全显示并稳定

        // 处理月份选择
        let monthSuccess = handleScrollSelector(month, "月", true, taskid);
        sleep(500);

        // 处理年份选择
        let yearSuccess = handleScrollSelector(year, "年", false, taskid);
        sleep(500);

        // 点击确定按钮
        if (isExistsTouch(text("确定"))) {
            mylog("点击确定按钮确认有效期", taskid);
            sleep(1000);
        }

        return monthSuccess || yearSuccess; // 只要有一个成功就返回成功
    } else {
        mylog("有效期选择器未打开", taskid);
        return false;
    }
}
// 优化后的处理滚动选择器函数
function handleScrollSelector(targetValue, suffix, isLeftSelector, taskid) {
    // 定义滚动区域的边界 - 使用你提供的坐标
    let selectorArea;
    if (isLeftSelector) {
        // 左侧选择器（月份）
        selectorArea = {
            left: 0,
            right: device.width / 2,
            top: 1768,
            bottom: 1854
        };
    } else {
        // 右侧选择器（年份）
        selectorArea = {
            left: device.width / 2,
            right: device.width,
            top: 1768,
            bottom: 1854
        };
    }
    // 初始化滚动控制变量
    let maxAttempts = 20;
    let attempts = 0;
    let currentValue = null;
    let targetFound = false;

    // 记录连续滑动方向
    let lastDirection = 0;
    let consecutiveSameDirectionCount = 0;
    while (attempts < maxAttempts && !targetFound) {
        // 截取屏幕并进行文字识别
        let img = captureScreen();
        if (!img) {
            mylog("截图失败", taskid);
            break;
        }
        // 裁剪选择器区域
        let clipImg = images.clip(img,
            selectorArea.left,
            selectorArea.top,
            selectorArea.right - selectorArea.left,
            selectorArea.bottom - selectorArea.top);
        // 保存调试图片
        let debugPath = "/storage/emulated/0/selector_" + (isLeftSelector ? "month" : "year") + "_" + attempts + ".png";
        clipImg.saveTo(debugPath);
        mylog("已保存选择器截图: " + debugPath, taskid);
        // 使用OCR识别文字
        let results;
        try {
            results = paddle.ocr(clipImg, cpuThreadNum = 2, useSlim = false);
            mylog("OCR结果: " + JSON.stringify(results), taskid);
        } catch (e) {
            mylog("OCR识别失败: " + e, taskid);
            break;
        }
        // 查找数值
        if (results && results.length > 0) {
            // 提取所有可能的数值
            let candidates = [];

            for (let i = 0; i < results.length; i++) {
                let rawText = results[i].text;
                mylog("原始文本: " + rawText, taskid);

                // 尝试多种提取方法
                let extractedValue = null;

                // 方法1: 直接提取纯数字
                if (/^\d+$/.test(rawText)) {
                    extractedValue = parseInt(rawText);
                }
                // 方法2: 提取带月或年后缀的数字
                else if (isLeftSelector && /^(\d+)月$/.test(rawText)) {
                    extractedValue = parseInt(rawText.match(/^(\d+)月$/)[1]);
                }
                else if (!isLeftSelector && /^(\d+)年$/.test(rawText)) {
                    extractedValue = parseInt(rawText.match(/^(\d+)年$/)[1]);
                }
                // 方法3: 通用提取第一个数字序列
                else {
                    let matches = rawText.match(/\d+/);
                    if (matches) {
                        extractedValue = parseInt(matches[0]);
                    }
                }

                if (extractedValue !== null && !isNaN(extractedValue)) {
                    mylog("提取的数值: " + extractedValue, taskid);

                    // 计算文本中心位置
                    let textBounds = results[i].bounds;
                    let centerY = textBounds.top + textBounds.height / 2;

                    candidates.push({
                        value: extractedValue,
                        centerY: centerY,
                        // 相对于中心的距离
                        distance: Math.abs(centerY - (clipImg.getHeight() / 2))
                    });
                }
            }

            // 找出距离中心最近的值
            if (candidates.length > 0) {
                candidates.sort((a, b) => a.distance - b.distance);
                currentValue = candidates[0].value;
                mylog("选中的" + (isLeftSelector ? "月份" : "年份") + ": " + currentValue, taskid);
            }
        }
        // 检查是否找到目标值
        if (currentValue === targetValue) {
            targetFound = true;
            mylog("已找到目标" + (isLeftSelector ? "月份" : "年份") + ": " + targetValue, taskid);
        } else if (currentValue !== null) {
            // 计算滑动方向和距离
            let direction = currentValue > targetValue ? 1 : -1; // 1向上滑动，-1向下滑动

            // 检查连续同方向滑动
            if (direction === lastDirection) {
                consecutiveSameDirectionCount++;
            } else {
                consecutiveSameDirectionCount = 0;
            }
            lastDirection = direction;

            // 计算滑动距离
            let baseDistance = 40; // 基础滑动单位
            let distance;

            // 根据数值差距调整滑动距离
            let valueDiff = Math.abs(currentValue - targetValue);

            if (valueDiff > 5) {
                // 差距大时，滑动距离大一些
                distance = Math.min(valueDiff * 15, 200);
            } else if (valueDiff > 2) {
                // 中等差距
                distance = valueDiff * 10;
            } else {
                // 接近目标值时，小幅度滑动
                distance = baseDistance;
            }

            // 如果连续同方向滑动多次但值没变，增加滑动距离
            if (consecutiveSameDirectionCount > 2) {
                distance = Math.min(distance * 1.5, 200);
            }
            // 执行滑动
            let centerX = (selectorArea.left + selectorArea.right) / 2;
            let centerY = (selectorArea.top + selectorArea.bottom) / 2;
            mylog("滑动" + (isLeftSelector ? "月份" : "年份") +
                "选择器，从 " + currentValue + " 到 " + targetValue +
                "，方向：" + (direction > 0 ? "向上" : "向下") +
                "，距离：" + distance, taskid);

            swipe(
                centerX,
                centerY,
                centerX,
                centerY + (direction * distance),
                300 // 滑动时间
            );
            sleep(800); // 等待滚动动画完成
        } else {
            // 无法识别当前值时，尝试小幅度滑动
            mylog("无法识别当前" + (isLeftSelector ? "月份" : "年份") +
                "值，执行探索性滑动", taskid);

            let centerX = (selectorArea.left + selectorArea.right) / 2;
            let centerY = (selectorArea.top + selectorArea.bottom) / 2;

            // 默认向下滑动一小段
            swipe(centerX, centerY, centerX, centerY - 50, 300);
            sleep(800);
        }
        attempts++;
    }
    // 如果达到最大尝试次数仍未找到目标值
    if (!targetFound) {
        mylog("未能设置" + (isLeftSelector ? "月份" : "年份") + "为" + targetValue +
            "，最后识别到的值为" + currentValue, taskid);

        // 尝试最后一次点击确定按钮
        if (isExistsTouch(text("确定"))) {
            mylog("虽然未达到目标值，但仍点击确定", taskid);
        }
    }
    return targetFound;
}



// 掩码显示卡号，仅保留后4位
function maskCardNumber(cardNumber) {
    if (!cardNumber) return "****";
    return "**** **** **** " + cardNumber.slice(-4);
}

// 优化后的处理滚动选择器函数
function handleScrollSelector(targetValue, suffix, isLeftSelector, taskid) {
    // 定义滚动区域的边界 - 使用你提供的坐标
    let selectorArea;
    if (isLeftSelector) {
        // 左侧选择器（月份）
        selectorArea = {
            left: 0,
            right: device.width / 2,
            top: 1768,
            bottom: 1854
        };
    } else {
        // 右侧选择器（年份）
        selectorArea = {
            left: device.width / 2,
            right: device.width,
            top: 1768,
            bottom: 1854
        };
    }
    // 初始化滚动控制变量
    let maxAttempts = 20;
    let attempts = 0;
    let currentValue = null;
    let targetFound = false;

    // 记录连续滑动方向
    let lastDirection = 0;
    let consecutiveSameDirectionCount = 0;
    while (attempts < maxAttempts && !targetFound) {
        // 截取屏幕并进行文字识别
        let img = captureScreen();
        if (!img) {
            mylog("截图失败", taskid);
            break;
        }
        // 裁剪选择器区域
        let clipImg = images.clip(img,
            selectorArea.left,
            selectorArea.top,
            selectorArea.right - selectorArea.left,
            selectorArea.bottom - selectorArea.top);
        // 保存调试图片
        let debugPath = "/storage/emulated/0/selector_" + (isLeftSelector ? "month" : "year") + "_" + attempts + ".png";
        clipImg.saveTo(debugPath);
        mylog("已保存选择器截图: " + debugPath, taskid);
        // 使用OCR识别文字
        let results;
        try {
            results = paddle.ocr(clipImg, cpuThreadNum = 2, useSlim = false);
            mylog("OCR结果: " + JSON.stringify(results), taskid);
        } catch (e) {
            mylog("OCR识别失败: " + e, taskid);
            break;
        }
        // 查找数值
        if (results && results.length > 0) {
            // 提取所有可能的数值
            let candidates = [];

            for (let i = 0; i < results.length; i++) {
                let rawText = results[i].text;
                mylog("原始文本: " + rawText, taskid);

                // 尝试多种提取方法
                let extractedValue = null;

                // 方法1: 直接提取纯数字
                if (/^\d+$/.test(rawText)) {
                    extractedValue = parseInt(rawText);
                }
                // 方法2: 提取带月或年后缀的数字
                else if (isLeftSelector && /^(\d+)月$/.test(rawText)) {
                    extractedValue = parseInt(rawText.match(/^(\d+)月$/)[1]);
                }
                else if (!isLeftSelector && /^(\d+)年$/.test(rawText)) {
                    extractedValue = parseInt(rawText.match(/^(\d+)年$/)[1]);
                }
                // 方法3: 通用提取第一个数字序列
                else {
                    let matches = rawText.match(/\d+/);
                    if (matches) {
                        extractedValue = parseInt(matches[0]);
                    }
                }

                if (extractedValue !== null && !isNaN(extractedValue)) {
                    mylog("提取的数值: " + extractedValue, taskid);

                    // 计算文本中心位置
                    let textBounds = results[i].bounds;
                    let centerY = textBounds.top + textBounds.height / 2;

                    candidates.push({
                        value: extractedValue,
                        centerY: centerY,
                        // 相对于中心的距离
                        distance: Math.abs(centerY - (clipImg.getHeight() / 2))
                    });
                }
            }

            // 找出距离中心最近的值
            if (candidates.length > 0) {
                candidates.sort((a, b) => a.distance - b.distance);
                currentValue = candidates[0].value;
                mylog("选中的" + (isLeftSelector ? "月份" : "年份") + ": " + currentValue, taskid);
            }
        }
        // 检查是否找到目标值
        if (currentValue === targetValue) {
            targetFound = true;
            mylog("已找到目标" + (isLeftSelector ? "月份" : "年份") + ": " + targetValue, taskid);
        } else if (currentValue !== null) {
            // 计算滑动方向和距离
            let direction = currentValue > targetValue ? 1 : -1; // 1向上滑动，-1向下滑动

            // 检查连续同方向滑动
            if (direction === lastDirection) {
                consecutiveSameDirectionCount++;
            } else {
                consecutiveSameDirectionCount = 0;
            }
            lastDirection = direction;

            // 计算滑动距离
            let baseDistance = 40; // 基础滑动单位
            let distance;

            // 根据数值差距调整滑动距离
            let valueDiff = Math.abs(currentValue - targetValue);

            if (valueDiff > 5) {
                // 差距大时，滑动距离大一些
                distance = Math.min(valueDiff * 15, 200);
            } else if (valueDiff > 2) {
                // 中等差距
                distance = valueDiff * 10;
            } else {
                // 接近目标值时，小幅度滑动
                distance = baseDistance;
            }

            // 如果连续同方向滑动多次但值没变，增加滑动距离
            if (consecutiveSameDirectionCount > 2) {
                distance = Math.min(distance * 1.5, 200);
            }
            // 执行滑动
            let centerX = (selectorArea.left + selectorArea.right) / 2;
            let centerY = (selectorArea.top + selectorArea.bottom) / 2;
            mylog("滑动" + (isLeftSelector ? "月份" : "年份") +
                "选择器，从 " + currentValue + " 到 " + targetValue +
                "，方向：" + (direction > 0 ? "向上" : "向下") +
                "，距离：" + distance, taskid);

            swipe(
                centerX,
                centerY,
                centerX,
                centerY + (direction * distance),
                300 // 滑动时间
            );
            sleep(800); // 等待滚动动画完成
        } else {
            // 无法识别当前值时，尝试小幅度滑动
            mylog("无法识别当前" + (isLeftSelector ? "月份" : "年份") +
                "值，执行探索性滑动", taskid);

            let centerX = (selectorArea.left + selectorArea.right) / 2;
            let centerY = (selectorArea.top + selectorArea.bottom) / 2;

            // 默认向下滑动一小段
            swipe(centerX, centerY, centerX, centerY - 50, 300);
            sleep(800);
        }
        attempts++;
    }
    // 如果达到最大尝试次数仍未找到目标值
    if (!targetFound) {
        mylog("未能设置" + (isLeftSelector ? "月份" : "年份") + "为" + targetValue +
            "，最后识别到的值为" + currentValue, taskid);

        // 尝试最后一次点击确定按钮
        if (isExistsTouch(text("确定"))) {
            mylog("虽然未达到目标值，但仍点击确定", taskid);
        }
    }
    return targetFound;
}

// 处理银行卡输入
function handleBankCardInput(taskid) {
    // 输入银行卡号
    let cardNumber = "5187180009093216";
    if (isExistsInput(idEndsWith("com.immomo.momo:id/bankCardEditText"), cardNumber) ||
        isExistsInput(className("android.widget.EditText").depth(8), cardNumber)) {
        mylog("输入银行卡号: " + cardNumber, taskid);
        sleep(1000);

        // 点击下一步
        if (isExistsTouch(text("下一步"))) {
            mylog("点击下一步", taskid);
            sleep(1500);
        }
    }

    // 处理CVV2安全码输入
    if (isExistsNow(text("CVV2")) || isExistsNow(textContains("卡背面三位数字"))) {
        let cvv2 = "123"; // 替换为实际的CVV2码
        idEndsWith("com.immomo.momo:id/bankCardCVV2Edit").findOne().setText(cvv2)
        // if (isExistsInput(idEndsWith("com.immomo.momo:id/bankCardCVV2Edit"), cvv2, undefined, 1)) {
        //     mylog("输入CVV2安全码", taskid);
        //     sleep(800);
        // }
    }

    // 处理有效期输入
    if (isExistsNow(text("有效期")) || isExistsNow(textContains("卡正面"))) {
        let expiry = "12/26"; // 替换为实际的有效期
        // idEndsWith("com.immomo.momo:id/bankCardExpirationDateText").findOne().setText(expiry)
        if (isExistsTouch(idEndsWith("com.immomo.momo:id/bankCardExpirationDateText"))) {
            mylog("输入有效期: " + expiry, taskid);
            sleep(1000);

            // 处理有效期选择
            handleExpiryDateInput(expiry, "", taskid);
        }
    }

    let phone = "17680492987";

    if (isExistsNow(idEndsWith("com.immomo.momo:id/bankCardPhoneEdit"))) {
        idEndsWith("com.immomo.momo:id/bankCardPhoneEdit").findOne().setText(phone)
        mylog("输入手机号: " + phone, taskid);
        sleep(1000);
    }
    // 处理协议勾选
    if (isExistsNow(textContains("快捷支付协议"))) {
        // 确保协议已勾选
        let checkbox = idEndsWith("checkbox").findOne(1000) ||
            className("android.widget.CheckBox").findOne(1000);
        if (checkbox && !checkbox.checked()) {
            randomClicke(checkbox);
            mylog("勾选快捷支付协议", taskid);
            sleep(800);
        }

        // 同意按钮可能存在
        if (isExistsTouch(text("同意"))) {
            mylog("点击同意协议", taskid);
            sleep(1000);
        }
    }

    // 点击获取验证码
    if (isExistsTouch(text("获取验证码并支付"))) {
        mylog("点击获取验证码并支付", taskid);
        sleep(1500);
    }

    // 处理完整表单提交
    if (isExistsNow(text("获取验证码并支付"))) {
        // 检查表单是否填写完整
        let allFieldsFilled = true;

        // 可能需要根据实际情况调整检查逻辑
        let editTextFields = className("android.widget.EditText").find();
        for (let i = 0; i < editTextFields.length; i++) {
            if (editTextFields[i].text().length < 1) {
                allFieldsFilled = false;
                mylog("表单未填写完整: " + editTextFields[i].desc() || editTextFields[i].id(), taskid);
                break;
            }
        }

        if (allFieldsFilled) {
            if (isExistsTouch(text("获取验证码并支付"))) {
                mylog("表单填写完整，点击获取验证码并支付", taskid);
                sleep(1500);
            }
        }
    }
}

main()
// var test = [{ "hb": "hu7745", "year": "2025", "month": "4", "day": "29", "starttime": "10:10", "endtime": "15:25" },
// { "hb": "hu7746", "year": "2025", "month": "6", "day": "30", "starttime": "11:40", "endtime": "14:05" },
// { "hb": "hu7745", "year": "2025", "month": "4", "day": "27", "starttime": "11:40", "endtime": "11:41" },
// { "hb": "hu7745", "year": "2025", "month": "7", "day": "27", "starttime": "11:40", "endtime": "11:41" }]
// fdjTask(test, 1)
// launch("com.svm.hbyy")
// while (true) {
//     sleep(1000)
// isExistsInput(className("android.widget.EditText").depth(8),"RSQ8@09fcd",undefined,2,2)
// if (!logined) {
//     login("17680492987", "xxxx123", 1)
// }
// if (logined && !zhaohugood) {
//     fdj("hu7745", "2025", "4", "28", "10:10", "12:35", 1)

// }

// if (logined && !zhaohugood) {
// momo("17680492987", 1)
var momostatus = ""

// 修改momoTask函数以接收银行卡列表
function momoTask(account, taskid, cardList) {
    if (requestScreenCapture()) {
        log("可以截图")
    }
    log("momo登录账号任务开始", taskid);

    // 初始化变量
    paylist = [];
    payindex = 0;
    momostatus = "";
    momodump = false;
    smsouttime = 0;
    yzmouttime = 0;

    // 如果有银行卡列表，打印信息
    if (cardList && cardList.length > 0) {
        mylog("收到QQ列表，数量: " + cardList.length, taskid);
    }

    var momoLoopCount = 0;
    var momoMaxLoops = getTaskMaxLoops({}, 180);
    while (true) {
        if (!shouldRunTask(taskid)) {
            break
        }
        momoLoopCount++;
        if (taskLoopTimeout(taskid, "momo", momoLoopCount, momoMaxLoops)) {
            // 熔断：支付/登录复合任务超过循环上限，按 momo 任务状态回传
            momostatus = "momo任务循环超时";
            momodump = true;
            break;
        }
        fault()
        momo(account, taskid, cardList);
        if (momostatus == "没有登录成功" || momostatus == "输入验证码超时或者输入错误") {
            log(momostatus)
            break
        }
        if (momodump) {
            momodump = false
            break
        }
    }

    mylog("momo登录账号任务结束", taskid);

    // 构建回传给服务器的数据
    var json = {};
    json.type = "momo";
    json.data = {
        device_name: device.getAndroidId(),
        taskid: taskid,
        status: momostatus,
        payments: paylist, // 返回每个订单的支付状态
        log: getLogContentByTaskidAndDate(getDatetimeDay(), taskid)
    };
    var hello = JSON.stringify(json);
    var msg = safeSendRaw(hello);
    threads.currentThread().interrupt()
}
// threads.start(function () { momoTask("17680492987", 1, [{ cardNumber: "5187180009093216", expiry: "12/26", cvv: "123", phone: "17680492987" }, { cardNumber: "5187180009093217", expiry: "06/28", cvv: "321", phone: "19937674479" }]) });
// }
// if (logined && !zhaohugood) {
//     zhaohu("BJS", "SZX", "2025", "10", "20")
// }
// if (logined && zhaohugood && !getair) {
//     getairlist("CZ3194")
// }
// }
