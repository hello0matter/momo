// 简单直接：连接手机 AutoX.js 9317 端口，推送脚本，收集日志
// 模拟 VSCode 插件的客户端行为
var wsLib = require('C:\\Users\\Administrator\\.vscode\\extensions\\aaroncheng.auto-js-vsce-fixed-1.110.0\\node_modules\\websocket');
var fs = require('fs');

var scriptFile = process.argv[2] || 'test_on_phone.js';
var scriptContent = fs.readFileSync(scriptFile, 'utf8');

// ADB forward
try { require('child_process').execSync('adb -s 172.20.207.87:46485 forward tcp:9317 tcp:9317'); } catch(e) {}

var client = new wsLib.client();
client.on('connect', function(conn) {
    console.log('[OK] Connected');
    var logLines = [];
    var scriptSent = false;

    conn.on('message', function(msg) {
        if (msg.type !== 'utf8') return;
        try {
            var json = JSON.parse(msg.utf8Data);
            if (json.type === 'hello' && !scriptSent) {
                console.log('[OK] Device: ' + json.data.device_name);
                // 完成握手
                var mid = Date.now() + '_' + Math.random();
                conn.sendUTF(JSON.stringify({
                    message_id: mid, data: 'ok', version: '1.110.0', debug: false, type: 'hello'
                }));
                // 推送脚本
                scriptSent = true;
                conn.sendUTF(JSON.stringify({
                    type: 'command',
                    data: { command: 'run', id: scriptFile, name: scriptFile, script: scriptContent }
                }));
                console.log('[OK] Script pushed (' + scriptContent.length + ' bytes)');
            } else if (json.type === 'log') {
                var line = json.data ? (json.data.log || JSON.stringify(json.data)) : '';
                console.log('[LOG] ' + line);
                logLines.push(line);
            } else {
                // 其他消息类型
                var txt = JSON.stringify(json).substring(0, 200);
                if (txt.indexOf('error') >= 0 || txt.indexOf('Error') >= 0) {
                    console.log('[ERR] ' + txt);
                }
            }
        } catch(e) {}
    });

    conn.on('close', function(code, desc) {
        console.log('[CLOSE] code=' + code + ' desc=' + desc);
        if (logLines.length > 0) {
            console.log('\n=== Collected ' + logLines.length + ' log lines ===');
        }
        process.exit(0);
    });

    // 发送 keepalive pings
    var pingInterval = setInterval(function() { try { conn.ping(''); } catch(e) {} }, 3000);

    setTimeout(function() {
        clearInterval(pingInterval);
        console.log('\n[DONE] Timeout, closing. Collected ' + logLines.length + ' log lines');
        conn.close();
    }, 15000);
});

client.on('connectFailed', function(err) {
    console.log('[FAIL] ' + err.message);
    process.exit(1);
});

client.connect('ws://127.0.0.1:9317');
