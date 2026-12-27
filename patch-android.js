// پروژهٔ اندرویدِ تازه‌ساخته را اصلاح می‌کند: شمارهٔ نسخه و (در صورت وجود کلید) امضای انتشار
const fs = require('fs');
const f = 'android/app/build.gradle';
let g = fs.readFileSync(f, 'utf8');
const code = process.env.GITHUB_RUN_NUMBER || '1';
const name = process.env.APP_VERSION || '1.0.' + code;
g = g.replace(/versionCode\s+\d+/, 'versionCode ' + code).replace(/versionName\s+"[^"]*"/, 'versionName "' + name + '"');
if (process.env.KS_FILE) {
  g += `
android {
    signingConfigs {
        release {
            storeFile file(System.getenv('KS_FILE'))
            storePassword System.getenv('KS_PASS')
            keyAlias System.getenv('KS_ALIAS')
            keyPassword System.getenv('KS_KEYPASS')
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
`;
}
fs.writeFileSync(f, g);
console.log('patch انجام شد: versionCode=' + code + ' versionName=' + name + (process.env.KS_FILE ? ' + signing' : ''));
