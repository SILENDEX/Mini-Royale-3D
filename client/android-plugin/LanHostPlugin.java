package com.minimroyale.game3d;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.net.BindException;

/** Jembatan JS -> LanRelay: HP ini menjadi host LAN (tombol "JADI HOST" di game). */
@CapacitorPlugin(name = "LanHost")
public class LanHostPlugin extends Plugin {
  private LanRelay relay;

  @PluginMethod
  public void start(PluginCall call) {
    try {
      stopRelay();
      int want = call.getInt("port", 8080);
      LanRelay r = new LanRelay();
      int port;
      try { port = r.start(want); } catch (BindException e) { r = new LanRelay(); port = r.start(0); }
      relay = r;
      JSObject res = new JSObject();
      res.put("port", port);
      res.put("ips", new JSArray(LanRelay.ips()));
      call.resolve(res);
    } catch (Exception e) {
      relay = null;
      call.reject("Gagal memulai host: " + e.getMessage());
    }
  }

  @PluginMethod
  public void ips(PluginCall call) {
    JSObject res = new JSObject();
    res.put("ips", new JSArray(LanRelay.ips()));
    call.resolve(res);
  }

  @PluginMethod
  public void stop(PluginCall call) { stopRelay(); call.resolve(); }

  private void stopRelay() { if (relay != null) { relay.stop(); relay = null; } }

  @Override
  protected void handleOnDestroy() { stopRelay(); }
}
