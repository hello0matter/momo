// 通过 WebSocket 向 ws.py 发送任务命令
var wsLib = require('C:\\Users\\Administrator\\.vscode\\extensions\\aaroncheng.auto-js-vsce-fixed-1.110.0\\node_modules\\websocket');

var action = process.argv[2] || 'reply_chats';
var client = new wsLib.client();

client.on('connect', function(conn) {
    // ws.py 的 WebSocket 是给手机端用的，不能直接从 PC 端发命令
    // 需要用 HTTP API 或直接模拟 GUI 点击
    console.log('Connected to ws.py - but this is the device WebSocket, not a control API');
    conn.close();
});

client.on('connectFailed', function(err) {
    console.log('Failed: ' + err.message);
});

client.connect('ws://127.0.0.1:8764');
