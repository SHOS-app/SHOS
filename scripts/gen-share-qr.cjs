const QRCode = require('qrcode');
const path = require('path');

const APK_URL = 'https://github.com/SHOS-app/SHOS/releases/download/secure/SHOS-secure.apk';
const WEB_URL = 'https://SHOS-app.github.io/SHOS/';

(async () => {
  await QRCode.toFile(path.join('public', 'share-qr-apk.png'), APK_URL, {
    width: 400, margin: 2,
    color: { dark: '#1B1B1F', light: '#FFFFFF' },
  });
  await QRCode.toFile(path.join('public', 'share-qr-web.png'), WEB_URL, {
    width: 400, margin: 2,
    color: { dark: '#1B1B1F', light: '#FFFFFF' },
  });
  console.log('generated');
  console.log('APK ->', APK_URL);
  console.log('WEB ->', WEB_URL);
})();
