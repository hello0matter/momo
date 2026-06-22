var dlopen_interceptor = hook_dlopen();

function hook_64d10(){
    let secmodule = Process.findModuleByName("libutils.so")
    console.log("=======================secmodule " + secmodule)
    Interceptor.replace(secmodule.base.add(0x64d10), new NativeCallback(function () {
       
    }, 'void', []));
    console.log("替换完毕")

}

function hook_pthread_libDexHelper(){
    var interceptor = Interceptor.attach(Module.findExportByName(null, "pthread_create"),
        {
            onEnter: function (args) {
                var module = Process.findModuleByAddress(ptr(this.returnAddress))
                if (module != null) {
                    console.log("hook_pthread_libDexHelper "+Process.findModuleByName("libDexHelper.so").base)
                    console.log("[pthread_create] called from", module.name)
                    let func_addr = args[2]
                    console.log(`The thread Called function address is: ${func_addr}`)
                    hook_64d10()
                    interceptor.detach()
                }
                else {
                    console.log("[pthread_create] called from", ptr(this.returnAddress))
                }
            },
        }
    )
}

function hook_dlopen() {
    Interceptor.attach(Module.findExportByName(null, "android_dlopen_ext"),
        {
            onEnter: function (args) {
                this.fileName = args[0].readCString()
                console.log(`dlopen onEnter: ${this.fileName}`)
                if (this.fileName.indexOf("libDexHelper.so") >= 0) {
                    hook_pthread_libDexHelper();
                }
            }, onLeave: function(retval){
                console.log(`dlopen onLeave fileName: ${this.fileName}`)
            }
        }
    );
}
