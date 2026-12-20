'use strict';
const fs = require('fs');
const path = require('path');
const root = process.cwd();
function edit(file, transform) {
  const full = path.join(root, file);
  const before = fs.readFileSync(full, 'utf8');
  const after = transform(before);
  if (after === before) throw new Error('No change applied to ' + file);
  fs.writeFileSync(full, after, 'utf8');
}
edit('index.html', source => {
  const old = '<span class="brand-mark" aria-hidden="true">B</span>';
  if (!source.includes(old)) throw new Error('Header brand mark was not found');
  return source.replace(old, '<img class="brand-logo" src="assets/LOGO_BS_PNG.png" alt="" aria-hidden="true">');
});
edit('css/styles.css', source => source + `
/* Official Black Stone application logo */
.brand-logo {
  display: inline-block;
  width: 34px;
  height: 36px;
  object-fit: contain;
  flex: 0 0 auto;
  border-radius: 8px;
}
@media (max-width: 640px) {
  .brand-logo { width: 30px; height: 32px; }
}
`);
edit('desktop/main.cjs', source => {
  source = source.replace(
    'width: 1440, height: 920, minWidth: 980, minHeight: 680,',
    "width: 1440, height: 920, minWidth: 980, minHeight: 680,\n    icon: path.join(__dirname, '..', 'assets', 'LOGO_BS_ICO.ico'),"
  );
  source = source.replace(
    "tray = new Tray(path.join(__dirname, 'tray.png')); ",
    "tray = new Tray(path.join(__dirname, '..', 'assets', 'LOGO_BS_PNG.png')); "
  );
  source = source.replace(
    "tray = new Tray(path.join(__dirname, 'tray.png')); ",
    "tray = new Tray(path.join(__dirname, '..', 'assets', 'LOGO_BS_PNG.png')); "
  );
  if (source.includes("path.join(__dirname, 'tray.png')")) {
    source = source.replace("path.join(__dirname, 'tray.png')", "path.join(__dirname, '..', 'assets', 'LOGO_BS_PNG.png')");
  }
  return source;
});
edit('package.json', source => {
  const pkg = JSON.parse(source);
  pkg.build = pkg.build || {};
  pkg.build.win = pkg.build.win || {};
  // Keep the custom runtime icon, but do not pass the supplied 64px ICO to electron-builder (it requires at least 256px).
  pkg.build.files = pkg.build.files || [];
  if (!pkg.build.files.includes('assets/**/*')) pkg.build.files.push('assets/**/*');
  return JSON.stringify(pkg, null, 2);
});
console.log('Applied Black Stone logo to app header, window, tray and Windows installer metadata.');
