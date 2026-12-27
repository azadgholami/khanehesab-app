// فایل‌های وب را در پوشهٔ www کپی می‌کند (ورودی Capacitor)
const fs = require('fs');
const files = ['index.html', 'privacy.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];
fs.rmSync('www', { recursive: true, force: true });
fs.mkdirSync('www', { recursive: true });
for (const f of files) {
  if (!fs.existsSync(f)) { console.error('فایل پیدا نشد: ' + f); process.exit(1); }
  fs.copyFileSync(f, 'www/' + f);
}
console.log('www آماده شد:', files.join(', '));
