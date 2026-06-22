// 功能：创建一个只包含返回指令的伪函数 (mov pc, lr for Thumb)
function create_fake_return_function() {
    const fake_func_mem = Memory.alloc(Process.pageSize);
    try {
        Memory.protect(fake_func_mem, Process.pageSize, 'rwx');
        Memory.patchCode(fake_func_mem, Process.pageSize, code => {
            console.log(`[伪函数] 正在地址 ${fake_func_mem} 处写入代码 (架构: ${Process.arch})`);
            if (Process.arch === 'arm') {
                // 使用 ThumbWriter 写入 mov pc, lr (更标准的 Thumb 返回)
                try {
                    var writer = new ThumbWriter(code, { pc: fake_func_mem });
                    writer.putMovRegReg('pc', 'lr');
                    writer.flush();
                    console.log("[伪函数] 已写入 ARM (Thumb) mov pc, lr 指令。");
                } catch (e) {
                    console.error(`[伪函数] ThumbWriter 失败 (${e.message})，尝试直接写入机器码`);
                    // 回退方案：直接写入 mov pc, lr (0x46F7) 的机器码
                    code.writeU16(0x46f7);
                    console.log("[伪函数] 已尝试直接写入 Thumb 指令 mov pc, lr (0x46f7)。");
                }
            } else if (Process.arch === 'arm64') {
                var writer_arm64 = new Arm64Writer(code, { pc: fake_func_mem });
                writer_arm64.putRet();
                writer_arm64.flush();
                console.log("[伪函数] 已写入 ARM64 ret 指令。");
            } else {
                // 其他架构暂不处理，可根据需要添加
                console.warn(`[伪函数] 未知或未支持的架构 ${Process.arch}，伪函数可能无效！`);
            }
        });
    } catch (err) {
        console.error(`[伪函数] 创建时发生错误: ${err}`);
        // 如果创建失败，返回 null，让调用者知道
        return null;
    }
    return fake_func_mem;
}

// --- 全局变量 ---
var targetLibName = "libDexHelper.so";
var fake_pthread_create_ptr = create_fake_return_function(); // 在脚本开始时创建
var dlsym_hook_attached = false;
var dlsym_interceptor = null; // 保存 dlsym hook 的 interceptor

// --- dlsym Hook ---
function attach_dlsym_hook() {
    if (dlsym_hook_attached || !fake_pthread_create_ptr) {
        if (!fake_pthread_create_ptr) {
            console.error("[dlsym Hook] 伪函数创建失败，无法附加 Hook。");
        }
        return;
    }
    dlsym_hook_attached = true;
    console.log(`\n=== [dlsym Hook] 尝试附加 Hook 到 dlsym 以替换 pthread_create ===`);

    try {
        dlsym_interceptor = Interceptor.attach(Module.findExportByName(null, "dlsym"), {
            onEnter: function (args) {
                this.symbolName = args[1].readCString();
                // 只在我们关心的符号时打印，减少噪音
                if (this.symbolName === "pthread_create") {
                    console.log(`[dlsym onEnter] 正在查找: ${this.symbolName}`);
                }
            },
            onLeave: function(retval) {
                // 检查是否是查找 pthread_create
                if (this.symbolName === "pthread_create") {
                    console.log(`[dlsym onLeave] 拦截到 dlsym("pthread_create") 调用。`);
                    console.log(`       原始 pthread_create 地址: ${retval}`);
                    // 替换返回值
                    retval.replace(fake_pthread_create_ptr);
                    console.log(`       已替换为伪函数地址: ${fake_pthread_create_ptr}`);

                    // **关键：替换一次后立即解除 Hook**
                    if (dlsym_interceptor) {
                        dlsym_interceptor.detach();
                        dlsym_interceptor = null; // 清理引用
                        dlsym_hook_attached = false; // 重置标记
                        console.log("       已解除 dlsym Hook。");
                    }
                }
            }
        });
        console.log("=== [dlsym Hook] dlsym Hook 已附加 ===");
    } catch(e) {
        console.error(`附加 dlsym Hook 失败: ${e}`);
        dlsym_hook_attached = false;
    }

    // 保险措施：如果 5 秒后 Hook 还在（说明目标调用没发生或替换失败），也解除它
    setTimeout(function() {
        if (dlsym_interceptor) {
            console.warn("[dlsym Hook] 超时强制解除 dlsym Hook。");
            dlsym_interceptor.detach();
            dlsym_interceptor = null;
            dlsym_hook_attached = false;
        }
    }, 5000); // 5秒超时
}

// --- Hook dlopen ---
function hook_dlopen() {
    console.log(`[dlopen] 等待拦截加载 ${targetLibName}...`);

    Interceptor.attach(Module.findExportByName(null, "android_dlopen_ext"), {
        onEnter: function (args) {
            this.filePath = args[0].readCString();
            if (this.filePath !== null && this.filePath.includes(targetLibName)) {
                console.log(`\n****** [dlopen] 发现目标库: ${this.filePath} ******`);
                // 在目标库加载时，附加 dlsym Hook
                // 不延迟，确保在库初始化代码调用 dlsym 之前 Hook 生效
                attach_dlsym_hook();
            }
        },
        onLeave: function(retval) {
            // Optional logging
        }
    });
    console.log("[dlopen] android_dlopen_ext Hook 已附加。");
}

// --- 主执行逻辑 ---
setImmediate(() => {
    if (!fake_pthread_create_ptr) {
        console.error("[主逻辑] 伪函数创建失败，脚本无法继续！");
        return;
    }
    console.log("[主逻辑] 伪函数创建成功，地址: " + fake_pthread_create_ptr);
    console.log("[主逻辑] 开始执行 Hooks...");
    hook_dlopen();
    console.log("[主逻辑] dlopen Hook 已激活。等待目标库加载...");
    console.log("\n=== 尝试在目标库加载后 Hook dlsym 并替换 pthread_create ===");
});
