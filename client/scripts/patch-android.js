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
