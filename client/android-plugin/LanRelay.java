package com.minimroyale.game3d;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

/** Relay LAN Mini Royale 3D (Java murni, tanpa library). Setara dengan lan/lan-relay.js. */
public class LanRelay {
  private static final String GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
  private static final int MAXP = 1 << 20, MAX_ROOM = 12;
  private final Object lock = new Object();
  private final Map<String, Room> rooms = new HashMap<>();
  private final Set<Conn> conns = new HashSet<>();
  private ServerSocket server;
  private int uid = 0;
  private volatile boolean running;

  static class Room { String name, host; boolean started; long t0; final LinkedHashMap<String, Conn> players = new LinkedHashMap<>(); }
  static class Conn {
    Socket sock; OutputStream out; InputStream in; String id, name; Object cols; Room room; boolean back, dead;
    synchronized void write(byte[] b) { try { out.write(b); out.flush(); } catch (IOException e) { try { sock.close(); } catch (IOException x) { } } }
  }

  public int start(int port) throws IOException {
    server = new ServerSocket();
    server.setReuseAddress(true);
    server.bind(new InetSocketAddress(port));
    running = true;
    Thread t = new Thread(() -> {
      while (running) {
        try { final Socket s = server.accept(); Thread h = new Thread(() -> handle(s)); h.setDaemon(true); h.start(); }
        catch (IOException e) { if (!running) break; }
      }
    }, "mr-lan-accept");
    t.setDaemon(true); t.start();
    return server.getLocalPort();
  }

  public void stop() {
    running = false;
    try { if (server != null) server.close(); } catch (IOException e) { }
    List<Conn> all; synchronized (lock) { all = new ArrayList<>(conns); }
    for (Conn c : all) try { c.sock.close(); } catch (IOException e) { }
  }

  public static List<String> ips() {
    List<String> r = new ArrayList<>();
    try {
      for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
        if (!n.isUp() || n.isLoopback()) continue;
        for (InetAddress a : Collections.list(n.getInetAddresses())) if (a instanceof Inet4Address && !a.isLoopbackAddress()) r.add(a.getHostAddress());
      }
    } catch (SocketException e) { }
    return r;
  }

  // ---------- WebSocket ----------
  private static byte[] frame(int op, byte[] p) {
    ByteArrayOutputStream o = new ByteArrayOutputStream(p.length + 10);
    o.write(0x80 | op);
    if (p.length < 126) o.write(p.length);
    else if (p.length < 65536) { o.write(126); o.write(p.length >> 8); o.write(p.length & 255); }
    else { o.write(127); long n = p.length; for (int i = 7; i >= 0; i--) o.write((int) (n >> (8 * i)) & 255); }
    o.write(p, 0, p.length);
    return o.toByteArray();
  }
  private void send(Conn c, String json) { if (!c.dead) c.write(frame(1, json.getBytes(StandardCharsets.UTF_8))); }

  private void handle(Socket s) {
    Conn c = new Conn();
    try {
      c.sock = s; s.setTcpNoDelay(true); c.in = new BufferedInputStream(s.getInputStream()); c.out = s.getOutputStream();
      // handshake
      ByteArrayOutputStream hb = new ByteArrayOutputStream(); int last4 = 0, b;
      while ((b = c.in.read()) >= 0) { hb.write(b); last4 = (last4 << 8) | b; if (last4 == 0x0d0a0d0a) break; if (hb.size() > 8192) return; }
      String head = hb.toString("UTF-8"), key = null; boolean up = false;
      for (String ln : head.split("\r\n")) {
        String l = ln.toLowerCase();
        if (l.startsWith("sec-websocket-key:")) key = ln.substring(18).trim();
        if (l.startsWith("upgrade:") && l.contains("websocket")) up = true;
      }
      if (key == null || !up) { c.write("HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nConnection: close\r\n\r\nMini Royale LAN host\r\n".getBytes()); s.close(); return; }
      String acc = java.util.Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-1").digest((key + GUID).getBytes(StandardCharsets.UTF_8)));
      c.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acc + "\r\n\r\n").getBytes());
      synchronized (lock) { conns.add(c); }
      ByteArrayOutputStream frag = null;
      for (;;) {
        int b0 = c.in.read(), b1 = c.in.read(); if (b0 < 0 || b1 < 0) break;
        boolean fin = (b0 & 128) != 0; int op = b0 & 15; boolean masked = (b1 & 128) != 0; long len = b1 & 127;
        if (len == 126) len = (rd(c) << 8) | rd(c); else if (len == 127) { len = 0; for (int i = 0; i < 8; i++) len = (len << 8) | rd(c); }
        if (len > MAXP) break;
        byte[] mk = new byte[4]; if (masked) for (int i = 0; i < 4; i++) mk[i] = (byte) rd(c);
        byte[] pl = new byte[(int) len]; int got = 0;
        while (got < len) { int n = c.in.read(pl, got, (int) len - got); if (n < 0) throw new EOFException(); got += n; }
        if (masked) for (int i = 0; i < pl.length; i++) pl[i] ^= mk[i & 3];
        if (op == 8) { c.write(frame(8, new byte[0])); break; }
        if (op == 9) { c.write(frame(10, pl)); continue; }
        if (op == 10) continue;
        if (op == 1 || op == 2) { frag = new ByteArrayOutputStream(); frag.write(pl, 0, pl.length); }
        else if (op == 0 && frag != null) frag.write(pl, 0, pl.length); else continue;
        if (fin) { String t = new String(frag.toByteArray(), StandardCharsets.UTF_8); frag = null; synchronized (lock) { onMsg(c, t); } }
      }
    } catch (Exception e) { /* tutup */ }
    finally { synchronized (lock) { kill(c); } }
  }
  private static int rd(Conn c) throws IOException { int b = c.in.read(); if (b < 0) throw new EOFException(); return b; }

  // ---------- logika room (selalu di dalam synchronized(lock)) ----------
  private void kill(Conn c) {
    if (c.dead) return; c.dead = true; try { if (c.sock != null) c.sock.close(); } catch (IOException e) { }
    conns.remove(c);
    Room r = c.room; if (r == null || c.id == null) return; c.room = null; r.players.remove(c.id);
    if (r.players.isEmpty()) { rooms.remove(r.name); return; }
    bcast(r, "{\"t\":\"left\",\"id\":" + Json.str(c.id) + "}", null);
    if (r.host.equals(c.id)) { r.host = r.players.keySet().iterator().next(); bcast(r, "{\"t\":\"host\",\"id\":" + Json.str(r.host) + "}", null); }
    if (r.started) checkReset(r); else bcast(r, lobby(r), null);
  }
  private String plist(Room r) {
    StringBuilder sb = new StringBuilder("[");
    boolean f = true;
    for (Conn p : r.players.values()) { if (!f) sb.append(','); f = false; sb.append("{\"id\":").append(Json.str(p.id)).append(",\"name\":").append(Json.str(p.name)).append(",\"cols\":").append(Json.write(p.cols)).append('}'); }
    return sb.append(']').toString();
  }
  private String lobby(Room r) { return "{\"t\":\"lobby\",\"players\":" + plist(r) + ",\"host\":" + Json.str(r.host) + "}"; }
  private void bcast(Room r, String j, Conn ex) { for (Conn p : r.players.values()) if (p != ex) send(p, j); }
  private void checkReset(Room r) {
    if (!r.started) return;
    boolean all = true; for (Conn p : r.players.values()) if (!p.back) all = false;
    if (all || System.currentTimeMillis() - r.t0 > 30 * 60 * 1000L) { r.started = false; for (Conn p : r.players.values()) p.back = false; bcast(r, lobby(r), null); }
  }
  @SuppressWarnings("unchecked")
  private void onMsg(Conn c, String txt) {
    Object o; try { o = Json.parse(txt); } catch (RuntimeException e) { return; }
    if (!(o instanceof Map)) return;
    Map<String, Object> m = (Map<String, Object>) o; String t = Json.s(m.get("t"));
    if (t == null) return;
    if (t.equals("ping")) { send(c, "{\"t\":\"pong\",\"c\":" + Json.write(m.get("c")) + "}"); return; }
    if (t.equals("join")) {
      if (c.id != null) return;
      String name = Json.s(m.get("name")); name = name == null ? "Pemain" : name.replaceAll("[<>&\"\\\\\\x00-\\x1f]", "");
      if (name.length() > 14) name = name.substring(0, 14); if (name.isEmpty()) name = "Pemain";
      String rn = Json.s(m.get("room")); rn = rn == null ? "LAN" : rn.toUpperCase().replaceAll("[^A-Z0-9_-]", "");
      if (rn.length() > 12) rn = rn.substring(0, 12); if (rn.isEmpty()) rn = "LAN";
      Room r = rooms.get(rn);
      if (r != null && r.started) { send(c, "{\"t\":\"err\",\"m\":\"Match sedang berjalan. Tunggu selesai.\"}"); return; }
      if (r != null && r.players.size() >= MAX_ROOM) { send(c, "{\"t\":\"err\",\"m\":\"Room penuh.\"}"); return; }
      if (r == null) { r = new Room(); r.name = rn; rooms.put(rn, r); }
      Object cols = m.get("cols");
      if (cols instanceof Map) { Map<String, Object> cm = new LinkedHashMap<>((Map<String, Object>) cols); cm.remove("ex"); if (Json.write(cm).length() < 6000) cols = cm; else cols = new LinkedHashMap<String, Object>(); } else cols = new LinkedHashMap<String, Object>();
      c.id = "p" + (++uid); c.name = name; c.cols = cols; c.room = r; c.back = false;
      r.players.put(c.id, c); if (r.host == null) r.host = c.id;
      send(c, "{\"t\":\"joined\",\"id\":" + Json.str(c.id) + ",\"room\":" + Json.str(rn) + ",\"host\":" + Json.str(r.host) + ",\"players\":" + plist(r) + "}");
      bcast(r, lobby(r), c);
      return;
    }
    Room r = c.room; if (r == null) return;
    if (t.equals("start")) {
      if (!c.id.equals(r.host) || r.started) return;
      r.started = true; r.t0 = System.currentTimeMillis(); for (Conn p : r.players.values()) p.back = false;
      int mode = (int) Json.n(m.get("mode"), 1); if (mode < 1 || mode > 4) mode = 1;
      int total = (int) Json.n(m.get("total"), 16); if (total < 1) total = 16; total = Math.max(r.players.size(), Math.min(100, total));
      int seed = (int) (Math.random() * 2147483647); if (seed == 0) seed = 1;
      String map = "vivid".equals(Json.s(m.get("map"))) ? "vivid" : "green";
      bcast(r, "{\"t\":\"start\",\"players\":" + plist(r) + ",\"total\":" + total + ",\"host\":" + Json.str(r.host) + ",\"seed\":" + seed + ",\"mode\":" + mode + ",\"map\":\"" + map + "\"}", null);
    } else if (t.equals("m")) {
      String to = Json.s(m.get("to"));
      String out = "{\"t\":\"m\",\"from\":" + Json.str(c.id) + ",\"d\":" + Json.write(m.get("d")) + "}";
      if (to != null && !to.isEmpty()) { Conn p = r.players.get(to); if (p != null && p != c) send(p, out); } else bcast(r, out, c);
    } else if (t.equals("back")) { c.back = true; checkReset(r); }
  }

  // ---------- JSON mini ----------
  static final class Num { final String raw; Num(String r) { raw = r; } }
  static final class Json {
    private final String s; private int i;
    private Json(String s) { this.s = s; }
    static Object parse(String s) { Json j = new Json(s); j.ws(); Object v = j.val(); j.ws(); if (j.i != s.length()) throw new RuntimeException("sisa"); return v; }
    static String s(Object o) { return o instanceof String ? (String) o : null; }
    static double n(Object o, double d) { if (o instanceof Num) try { return Double.parseDouble(((Num) o).raw); } catch (NumberFormatException e) { } return d; }
    static String str(String x) { StringBuilder b = new StringBuilder("\""); esc(b, x); return b.append('"').toString(); }
    private static void esc(StringBuilder b, String x) {
      for (int k = 0; k < x.length(); k++) { char ch = x.charAt(k);
        switch (ch) { case '"': b.append("\\\""); break; case '\\': b.append("\\\\"); break; case '\n': b.append("\\n"); break; case '\r': b.append("\\r"); break; case '\t': b.append("\\t"); break;
          default: if (ch < 0x20) b.append(String.format("\\u%04x", (int) ch)); else b.append(ch); } }
    }
    @SuppressWarnings("unchecked")
    static String write(Object o) { StringBuilder b = new StringBuilder(); w(b, o); return b.toString(); }
    @SuppressWarnings("unchecked")
    private static void w(StringBuilder b, Object o) {
      if (o == null) b.append("null");
      else if (o instanceof Num) b.append(((Num) o).raw);
      else if (o instanceof Boolean) b.append(o.toString());
      else if (o instanceof String) { b.append('"'); esc(b, (String) o); b.append('"'); }
      else if (o instanceof Map) { b.append('{'); boolean f = true; for (Map.Entry<String, Object> e : ((Map<String, Object>) o).entrySet()) { if (!f) b.append(','); f = false; b.append('"'); esc(b, e.getKey()); b.append("\":"); w(b, e.getValue()); } b.append('}'); }
      else if (o instanceof List) { b.append('['); boolean f = true; for (Object e : (List<Object>) o) { if (!f) b.append(','); f = false; w(b, e); } b.append(']'); }
      else b.append("null");
    }
    private void ws() { while (i < s.length() && s.charAt(i) <= ' ') i++; }
    private Object val() {
      if (i >= s.length()) throw new RuntimeException("eof");
      char c = s.charAt(i);
      if (c == '{') { i++; Map<String, Object> m = new LinkedHashMap<>(); ws(); if (s.charAt(i) == '}') { i++; return m; }
        for (;;) { ws(); String k = strv(); ws(); if (s.charAt(i++) != ':') throw new RuntimeException(":"); ws(); m.put(k, val()); ws(); char d = s.charAt(i++); if (d == '}') return m; if (d != ',') throw new RuntimeException(","); } }
      if (c == '[') { i++; List<Object> l = new ArrayList<>(); ws(); if (s.charAt(i) == ']') { i++; return l; }
        for (;;) { ws(); l.add(val()); ws(); char d = s.charAt(i++); if (d == ']') return l; if (d != ',') throw new RuntimeException(","); } }
      if (c == '"') return strv();
      if (s.startsWith("true", i)) { i += 4; return Boolean.TRUE; }
      if (s.startsWith("false", i)) { i += 5; return Boolean.FALSE; }
      if (s.startsWith("null", i)) { i += 4; return null; }
      int st = i; while (i < s.length() && "+-0123456789.eE".indexOf(s.charAt(i)) >= 0) i++;
      if (st == i) throw new RuntimeException("token"); return new Num(s.substring(st, i));
    }
    private String strv() {
      if (s.charAt(i++) != '"') throw new RuntimeException("str");
      StringBuilder b = new StringBuilder();
      for (;;) { char c = s.charAt(i++); if (c == '"') return b.toString();
        if (c == '\\') { char e = s.charAt(i++); switch (e) { case 'n': b.append('\n'); break; case 'r': b.append('\r'); break; case 't': b.append('\t'); break; case 'b': b.append('\b'); break; case 'f': b.append('\f'); break;
          case 'u': b.append((char) Integer.parseInt(s.substring(i, i + 4), 16)); i += 4; break; default: b.append(e); } }
        else b.append(c); }
    }
  }
}
