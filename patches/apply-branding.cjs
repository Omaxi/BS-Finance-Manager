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
const assets = path.join(root, 'assets');
const desktop = path.join(root, 'desktop');
const png = path.join(assets, 'LOGO_BS_PNG.png');
const ico = path.join(assets, 'LOGO_BS_ICO.ico');
if (!fs.existsSync(png) || !fs.existsSync(ico)) throw new Error('Brand assets missing from build input.');
fs.copyFileSync(png, path.join(desktop, 'tray.png'));
fs.copyFileSync(ico, path.join(desktop, 'LOGO_BS_ICO.ico'));
edit('index.html', source => {
  const old = '<span class="brand-mark" aria-hidden="true">B</span>';
  if (!source.includes(old) && source.includes('assets/LOGO_BS_PNG.png')) return source;
  if (!source.includes(old)) throw new Error('Header brand mark was not found');
  return source.replace(old, '<img class="brand-logo" src="assets/LOGO_BS_PNG.png" alt="" aria-hidden="true">');
});
edit('css/styles.css', source => source.includes('.brand-logo {') ? source : source + `
/* Official Black Stone application logo */
.brand-logo { display:inline-block; width:34px; height:36px; object-fit:contain; flex:0 0 auto; border-radius:8px; }
@media (max-width:640px) { .brand-logo { width:30px; height:32px; } }
`);
edit('desktop/main.cjs', source => {
  source = source.replace(/icon:\s*path\.join\(__dirname, '\.\.', 'assets', 'LOGO_BS_ICO\.ico'\),?\s*/g, '');
  source = source.replace(
    'width: 1440, height: 920, minWidth: 980, minHeight: 680,',
    "width: 1440, height: 920, minWidth: 980, minHeight: 680,\n    icon: path.join(__dirname, 'LOGO_BS_ICO.ico'),"
  );
  source = source.replace(/tray = new Tray\([^;]+\);/, "tray = new Tray(path.join(__dirname, 'tray.png'));");
  if (!source.includes("path.join(__dirname, 'LOGO_BS_ICO.ico')") || !source.includes("path.join(__dirname, 'tray.png')")) throw new Error('Desktop logo references were not set.');
  source = source.replace("const { app, BrowserWindow, Tray, Menu, shell } = require('electron');",
    "const { app, BrowserWindow, Tray, Menu, shell, dialog } = require('electron');");
  if (!source.includes("app.setAppUserModelId(")) source = source.replace("let mainWindow = null;", "app.setAppUserModelId('com.blackstone.finance.manager');\n\nlet mainWindow = null;");
  source = source.replace(
    "    console.error('Could not start Black Stone local database service:', error);\n    app.quit();",
    "    console.error('Could not start Black Stone local database service:', error);\n    try { dialog.showErrorBox('Black Stone Finance Manager could not start', String(error && error.stack || error)); } catch (_) {}\n    app.quit();"
  );
  source = source.replace(
    "  mainWindow.loadURL('http://127.0.0.1:43127/');",
    "  mainWindow.loadURL('http://127.0.0.1:43127/').catch(error => { console.error('Finance Manager window failed to load:', error); try { dialog.showErrorBox('Finance Manager could not open', String(error && error.stack || error)); } catch (_) {} });"
  );
  return source;
});
edit('desktop/local-service.cjs', source => {
  const old = "const publicFile = relative === 'index.html' || relative.startsWith('js/') || relative.startsWith('css/');";
  const next = "const publicFile = relative === 'index.html' || relative.startsWith('js/') || relative.startsWith('css/') || relative.startsWith('assets/');";
  if (source.includes(next)) return source;
  if (!source.includes(old)) throw new Error('Static asset allow-list was not found.');
  return source.replace(old, next);
});
edit('desktop/main.cjs', source => {
  const lock = "const hasSingleInstanceLock = app.requestSingleInstanceLock();\nif (!hasSingleInstanceLock) app.quit();\n";
  if (!source.includes('requestSingleInstanceLock')) {
    source = source.replace("app.setAppUserModelId('com.blackstone.finance.manager');", "app.setAppUserModelId('com.blackstone.finance.manager');\n" + lock + "\napp.on('second-instance', () => openDesktopWindow());");
  }
  return source;
});
edit('package.json', source => {
  const pkg = JSON.parse(source);
  pkg.version = '1.1.2';
  pkg.build = pkg.build || {};
  pkg.build.win = pkg.build.win || {};
  pkg.build.win.icon = 'desktop/LOGO_BS_ICO.ico';
  pkg.build.files = pkg.build.files || [];
  if (!pkg.build.files.includes('assets/**/*')) pkg.build.files.push('assets/**/*');
  if (!pkg.build.files.includes('desktop/**/*')) pkg.build.files.push('desktop/**/*');
  return JSON.stringify(pkg, null, 2);
});
console.log('Applied verified Black Stone branding, bundled runtime icons, installer icon and startup diagnostics.');
