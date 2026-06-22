// 模拟 VSCode 插件的方式：PC 启动 WebSocket Server，手机 AutoX.js 主动连过来
// 然后推送脚本执行
var wsLib = require('C:\\Users\\Administrator\\.vscode\\extensions\\aaroncheng.auto-js-vsce-fixed-1.110.0\\node_modules\\websocket');
var http = require('http');
var fs = require('fs');

var scriptFile = process.argv[2] || 'test_on_phone.js';
var scriptContent = fs.readFileSync(scriptFile, 'utf8');
var PORT = 9318; // 避免跟 VSCode 插件冲突

var httpServer = http.createServer();
var wsServer = new wsLib.server({ httpServer: httpServer, keepalive: true, keepaliveInterval: 10000 });

wsServer.on('request', function (request) {
    var conn = request.accept();
    console.log('[server] Device connected: ' + conn.socket.remoteAddress);

    conn.on('message', function (msg) {
        if (msg.type !== 'utf8') return;
        try {
            var data = JSON.parse(msg.utf8Data);
            if (data.type === 'hello') {
                console.log('[server] Hello from: ' + data.data.device_name + ' v' + data.data.app_version);
                // 回复 hello
                conn.sendUTF(JSON.stringify({
                    type: 'hello',
                    data: { message_id: Date.now() + '_1', data: 'ok', version: '1.110.0', debug: false }
                }));
                // 等一下再发送脚本
                setTimeout(function () {
                    console.log('[server] Sending script...');
                    conn.sendUTF(JSON.stringify({
                        type: 'command',
                        data: {
                            command: 'run',
                            id: scriptFile,
                            name: scriptFile,
                            script: scriptContent
                        }
                    }));
                    console.log('[server] Script sent (' + scriptContent.length + ' chars)');
                }, 1000);
            } else if (data.type === 'log') {
                console.log('[phone] ' + (data.data.log || JSON.stringify(data.data)));
            } else {
                console.log('[phone:' + data.type + '] ' + JSON.stringify(data.data).substring(0, 300));
            }
        } catch (e) {
            console.log('[server] parse error: ' + e.message);
        }
    });

    conn.on('close', function () {
        console.log('[server] Device disconnected');
    });
});

httpServer.listen(PORT, '0.0.0.0', function () {
    console.log('[server] Listening on port ' + PORT);
    // 设置 ADB reverse 让手机能连到这个端口
    try {
        require('child_process').execSync('adb -s 172.20.207.87:46485 reverse tcp:' + PORT + ' tcp:' + PORT);
        console.log('[server] ADB reverse set: phone 127.0.0.1:' + PORT + ' -> PC ' + PORT);
    } catch (e) {
        console.log('[server] ADB reverse failed: ' + e.message);
    }
    console.log('[server] Waiting for AutoX.js to connect...');
    console.log('[server] On phone AutoX.js, connect to: 127.0.0.1:' + PORT);
});

// 20秒后退出
setTimeout(function () {
    console.log('[server] Timeout, exiting');
    httpServer.close();
    process.exit(0);
}, 20000);
