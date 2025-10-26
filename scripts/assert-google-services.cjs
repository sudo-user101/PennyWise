const fs = require('fs');
const p = 'android/app/google-services.json';
if (fs.existsSync(p)) {
  const { size } = fs.statSync(p);
  console.log(`[assert-google-services] FOUND ${p} (${size} bytes)`);
  try {
    const raw = fs.readFileSync(p, 'utf8');
    const pkg = /"package_name"\s*:\s*"([^"]+)"/.exec(raw)?.[1];
    console.log(`[assert-google-services] package_name=${pkg || 'UNKNOWN'}`);
  } catch {}
} else {
  console.log(`[assert-google-services] MISSING ${p}`);
}

