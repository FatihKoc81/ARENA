package com.fatihkoc.arena.mobile;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.ump.UserMessagingPlatform;

/** Reads authoritative UMP state; no ad loading, no consent overrides. */
@CapacitorPlugin(name = "ArenaAdConsent")
public final class ArenaAdConsentPlugin extends Plugin {
    @PluginMethod
    public void canRequestAds(PluginCall call) {
        if (getActivity() == null) { JSObject r = new JSObject(); r.put("canRequestAds", false); call.resolve(r); return; }
        getActivity().runOnUiThread(() -> {
            boolean allows = false;
            try {
                allows = UserMessagingPlatform.getConsentInformation(getContext()).canRequestAds();
            } catch (RuntimeException ignored) {
                // Fail closed; the JS caller treats this as no consent.
            }
            JSObject result = new JSObject();
            result.put("canRequestAds", allows);
            call.resolve(result);
        });
    }
    @PluginMethod
    public void showPrivacyOptionsForm(PluginCall call) {
        if (getActivity() == null) { call.reject("No foreground activity"); return; }
        getActivity().runOnUiThread(() -> {
            try {
                UserMessagingPlatform.showPrivacyOptionsForm(getActivity(), error -> {
                    if (error == null) call.resolve();
                    else call.reject("Privacy options unavailable");
                });
            } catch (RuntimeException ignored) { call.reject("Privacy options unavailable"); }
        });
    }
}
