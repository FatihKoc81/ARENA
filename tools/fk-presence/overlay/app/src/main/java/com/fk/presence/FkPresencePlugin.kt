package com.fk.presence
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "FkPresence")
class FkPresencePlugin : Plugin() {
    @PluginMethod fun show(call: PluginCall) {
        val a=activity
        a.runOnUiThread {
            if(!FkPresenceAndroid.available()) {call.reject("Test ölçümü bu yapıda yapılandırılmadı.");return@runOnUiThread}
            FkPresenceAndroid.showConsent(a)
            call.resolve()
        }
    }
}
