package com.fatihkoc.arena.mobile;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.CapacitorPlugin;
@CapacitorPlugin(name="FkPlayPresence")
public class FkPlayPresencePlugin extends Plugin {
 @PluginMethod public void available(PluginCall call){JSObject o=new JSObject();o.put("available",com.fk.playpresence.FkPlayPresence.available());call.resolve(o);}
 @PluginMethod public void show(PluginCall call){getActivity().runOnUiThread(()->{if(!com.fk.playpresence.FkPlayPresence.available()){call.reject("UNAVAILABLE");return;}com.fk.playpresence.FkPlayPresence.showConsent(getActivity());call.resolve();});}
}
