// Mengunduh three.js r128 ke lib/three.min.js supaya game & APK bisa jalan offline.
const https=require('https'),fs=require('fs'),path=require('path');
const URL_='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',OUT=path.join(__dirname,'..','lib','three.min.js');
fs.mkdirSync(path.dirname(OUT),{recursive:true});
function get(u,n){https.get(u,r=>{if(r.statusCode>=300&&r.statusCode<400&&r.headers.location&&n<5)return get(r.headers.location,n+1);
 if(r.statusCode!==200){console.error('Gagal: HTTP '+r.statusCode);process.exit(1)}
 const f=fs.createWriteStream(OUT);r.pipe(f);f.on('finish',()=>{console.log('OK -> '+OUT+' ('+fs.statSync(OUT).size+' byte)')})}).on('error',e=>{console.error('Gagal: '+e.message);process.exit(1)})}
get(URL_,0);
