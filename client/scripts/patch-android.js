// Setelah `npm run android:add`: kunci landscape + layar penuh imersif di proyek android/.
// Aman dijalankan berulang kali (dipanggil otomatis oleh `npm run android:sync`).
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
const cfg=JSON.parse(fs.readFileSync(path.join(R,'capacitor.config.json'),'utf8'));
const A=path.join(R,'android','app','src','main');
if(!fs.existsSync(A)){console.log('android/ belum ada -> jalankan `npm run android:add` dulu. (dilewati)');process.exit(0)}

// 1) AndroidManifest: kunci landscape
const mf=path.join(A,'AndroidManifest.xml');let x=fs.readFileSync(mf,'utf8');
if(!/android:screenOrientation=/.test(x)){x=x.replace(/<activity\b/,'<activity android:screenOrientation="sensorLandscape"');fs.writeFileSync(mf,x);console.log('AndroidManifest: sensorLandscape ditambahkan.')}
else if(!/screenOrientation="sensorLandscape"/.test(x)){x=x.replace(/android:screenOrientation="[^"]*"/,'android:screenOrientation="sensorLandscape"');fs.writeFileSync(mf,x);console.log('AndroidManifest: orientasi diubah ke sensorLandscape.')}
else console.log('AndroidManifest: sudah landscape.');

// 1b) tandai sebagai game agar sistem Android bisa memakai mode performa game
x=fs.readFileSync(mf,'utf8');
if(!/android:appCategory=/.test(x)){fs.writeFileSync(mf,x.replace(/<application\b/,'<application android:appCategory="game" android:isGame="true"'));console.log('AndroidManifest: kategori game ditambahkan.')}

// 2) MainActivity: layar penuh imersif (bar sistem tersembunyi, muncul sebentar bila digeser lalu hilang lagi)
const dir=path.join(A,'java',...cfg.appId.split('.'));fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'MainActivity.java'),`package ${cfg.appId};

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(LanHostPlugin.class);
    super.onCreate(savedInstanceState);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) {
      getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
    }
    hideBars();
  }

  @Override
  public void onWindowFocusChanged(boolean hasFocus) {
    super.onWindowFocusChanged(hasFocus);
    if (hasFocus) hideBars();
  }

  private void hideBars() {
    WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    WindowInsetsControllerCompat c = new WindowInsetsControllerCompat(getWindow(), getWindow().getDecorView());
    c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    c.hide(WindowInsetsCompat.Type.systemBars());
  }
}
`);
console.log('MainActivity.java: layar penuh imersif dipasang.');

// 3) Plugin native LAN host (relay Java murni): HP bisa jadi host tanpa server / PC
for(const f of['LanRelay.java','LanHostPlugin.java']){
  const src=fs.readFileSync(path.join(R,'android-plugin',f),'utf8').replace(/^package [\w.]+;/m,'package '+cfg.appId+';');
  fs.writeFileSync(path.join(dir,f),src);
}
console.log('LanHost plugin dipasang (LanRelay.java, LanHostPlugin.java).');

// 4) Ikon aplikasi (adaptive + legacy + round) & splash native (latar oranye + logo) dari build/android-res/
// Template `cap add android` membawa ikon & splash bawaan -> disingkirkan dulu agar tidak terjadi "Duplicate resources".
{
  const RES = path.join(A, 'res'), SRC = path.join(R, 'build', 'android-res');
  const ORANGE = '#FF8F00';
  const rm = f => { try { fs.rmSync(f, { force: true }); } catch (e) { } };
  const dirs = fs.existsSync(RES) ? fs.readdirSync(RES) : [];
  for (const d of dirs) {
    const full = path.join(RES, d);
    if (!fs.statSync(full).isDirectory()) continue;
    for (const f of fs.readdirSync(full)) {
      if (/^ic_launcher(_round|_foreground|_background)?\.(png|webp|jpg)$/i.test(f)) rm(path.join(full, f));   // ikon bawaan
      if (/^splash\.(png|webp|jpg|xml)$/i.test(f)) rm(path.join(full, f));                                       // splash bawaan
    }
  }
  if (fs.existsSync(SRC)) fs.cpSync(SRC, RES, { recursive: true });
  const put = (rel, txt) => { const f = path.join(RES, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, txt); };
  const ADAPT = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n';
  put('mipmap-anydpi-v26/ic_launcher.xml', ADAPT);
  put('mipmap-anydpi-v26/ic_launcher_round.xml', ADAPT);
  put('values/ic_launcher_background.xml', '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">' + '#FFEE00' + '</color>\n</resources>\n');
  put('values/mr_splash.xml', '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="splash_orange">' + ORANGE + '</color>\n</resources>\n');
  // Android 11 ke bawah: windowBackground = oranye + logo di tengah (tanpa peregangan)
  put('drawable/splash.xml', '<?xml version="1.0" encoding="utf-8"?>\n<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n    <item android:drawable="@color/splash_orange"/>\n    <item>\n        <bitmap android:src="@drawable/splash_logo" android:gravity="center"/>\n    </item>\n</layer-list>\n');
  // Android 12+: SplashScreen API (latar oranye + ikon logo)
  const sf = path.join(RES, 'values', 'styles.xml');
  if (fs.existsSync(sf)) {
    let st = fs.readFileSync(sf, 'utf8');
    const re = /<style name="AppTheme\.NoActionBarLaunch"[^>]*>[\s\S]*?<\/style>/;
    const parent = (st.match(/<style name="AppTheme\.NoActionBarLaunch"\s+parent="([^"]+)"/) || [])[1] || 'Theme.SplashScreen';
    const blk = '<style name="AppTheme.NoActionBarLaunch" parent="' + parent + '">\n        <item name="android:background">@drawable/splash</item>\n' +
      (/SplashScreen/.test(parent) ? '        <item name="windowSplashScreenBackground">@color/splash_orange</item>\n        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_icon</item>\n' : '') + '    </style>';
    if (re.test(st)) st = st.replace(re, () => blk); else st = st.replace('</resources>', () => '    ' + blk + '\n</resources>');
    fs.writeFileSync(sf, st);
  }
  console.log('Ikon aplikasi + splash screen oranye dipasang.');
}
