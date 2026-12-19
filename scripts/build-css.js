/* Safe CSS build for Cloudflare Pages.
 * - public/assets/css/tailwind.css is committed (pre-built), so deployment never depends on this step.
 * - If src.css exists we try to rebuild; if the rebuild is impossible we keep the pre-built file.
 * - Fails ONLY when there is no usable CSS at all, with a clear message.
 */
const fs = require('fs'), cp = require('child_process');
const src = 'public/assets/css/src.css', out = 'public/assets/css/tailwind.css';
const have = fs.existsSync(out) && fs.statSync(out).size > 1000;
if (fs.existsSync(src)) {
  try {
    cp.execSync('npx --no-install tailwindcss -c tailwind.config.js -i ' + src + ' -o ' + out + ' --minify', { stdio: 'inherit' });
    console.log('CSS rebuilt from src.css');
    process.exit(0);
  } catch (e) {
    if (!have) { console.error('ERROR: could not build CSS and no pre-built tailwind.css found.'); process.exit(1); }
    console.warn('WARNING: Tailwind rebuild failed; using the pre-built ' + out);
    process.exit(0);
  }
}
if (have) { console.log('src.css not found - using the pre-built ' + out + ' (this is fine).'); process.exit(0); }
console.error('ERROR: neither ' + src + ' nor a pre-built ' + out + ' exists.\nYour GitHub upload is missing files. Re-upload the project keeping the folder structure (see DEPLOY_GUIDE.md).');
process.exit(1);
