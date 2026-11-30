const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'android', 'app', 'google-services.json');
const b64 = process.env.GOOGLE_SERVICES_JSON_BASE64;
if (!b64) {
  console.log('[write-google-services] No GOOGLE_SERVICES_JSON_BASE64 set — skipping');
  process.exit(0);
}
try {
  const data = Buffer.from(b64, 'base64').toString('utf8');
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, data, 'utf8');
  console.log(`[write-google-services] Wrote ${OUT} (${Buffer.byteLength(data)} bytes)`);
} catch (e) {
  console.error('[write-google-services] Failed:', e);
  process.exit(1);
}
