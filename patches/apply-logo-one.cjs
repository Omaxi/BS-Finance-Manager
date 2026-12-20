'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = process.cwd();
const repoAssets = path.join(process.env.GITHUB_WORKSPACE || path.resolve(root, '..'), 'assets');
const appAssets = path.join(root, 'assets');
const desktop = path.join(root, 'desktop');
fs.mkdirSync(appAssets, { recursive: true });
fs.mkdirSync(desktop, { recursive: true });
const fullSvg = path.join(repoAssets, 'BS-Finance-Manager-Logo.svg');
const markSvg = path.join(repoAssets, 'BS-Finance-Manager-Mark.svg');
if (!fs.existsSync(fullSvg) || !fs.existsSync(markSvg)) throw new Error('Selected BS-Finance logo SVG files are missing from repository assets.');
const fullPng = path.join(appAssets, 'BS-Finance-Manager-Logo.png');
const markPng = path.join(appAssets, 'LOGO_BS_PNG.png');
const ico = path.join(appAssets, 'LOGO_BS_ICO.ico');
execFileSync('python', ['-c', [
  'import cairosvg',
  'from PIL import Image',
  'cairosvg.svg2png(url=r"' + fullSvg + '", write_to=r"' + fullPng + '", output_width=600, output_height=705)',
  'cairosvg.svg2png(url=r"' + markSvg + '", write_to=r"' + markPng + '", output_width=512, output_height=512)',
  'im=Image.open(r"' + markPng + '").convert("RGBA")',
  'im.save(r"' + ico + '", format="ICO", sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])',
  'assert (256,256) in Image.open(r"' + ico + '").ico.sizes(), "ICO is missing 256x256 frame"',
].join(';')], { stdio: 'inherit' });
fs.copyFileSync(markPng, path.join(desktop, 'tray.png'));
fs.copyFileSync(ico, path.join(desktop, 'LOGO_BS_ICO.ico'));
function edit(file, transform) {
  const full = path.join(root, file);
  const before = fs.readFileSync(full, 'utf8');
  const after = transform(before);
  if (after !== before) fs.writeFileSync(full, after, 'utf8');
}
edit('js/auth.js', source => {
  const marker = "    var card = U.createEl('section', { className: 'company-chooser auth-card' });\n";
  const logo = "    card.appendChild(U.createEl('img', { className: 'auth-brand-logo', src: 'assets/BS-Finance-Manager-Logo.png', alt: 'BS-Finance Manager' }));\n";
  if (source.includes('auth-brand-logo')) return source;
  if (!source.includes(marker)) throw new Error('Sign-in card insertion point not found.');
  return source.replace(marker, marker + logo);
});
edit('css/styles.css', source => source.includes('.auth-brand-logo') ? source : source + "\n/* Official BS-Finance Manager logo on sign-in */\n.auth-brand-logo { display:block; width:176px; max-width:58%; height:auto; object-fit:contain; margin:0 auto 16px; }\n");
edit('package.json', source => {
  const pkg = JSON.parse(source);
  pkg.version = '1.1.13';
  pkg.build = pkg.build || {};
  pkg.build.win = pkg.build.win || {};
  pkg.build.win.icon = 'desktop/LOGO_BS_ICO.ico';
  pkg.build.fileAssociations = (pkg.build.fileAssociations || []).filter(x => String(x.ext).toLowerCase() !== 'bsfm');
  pkg.build.fileAssociations.push({ ext: 'bsfm', name: 'Black Stone Finance Manager Backup', description: 'Encrypted Black Stone Finance Manager company backup', role: 'Editor', icon: 'assets/LOGO_BS_ICO.ico' });
  return JSON.stringify(pkg, null, 2);
});
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
if (pkg.version !== '1.1.13') throw new Error('Package version was not updated to 1.1.13.');
if (!pkg.build.fileAssociations || !pkg.build.fileAssociations.some(x => String(x.ext).toLowerCase() === 'bsfm' && x.icon === 'assets/LOGO_BS_ICO.ico')) throw new Error('BSFM backup file icon association was not configured.');
if (!fs.existsSync(path.join(desktop, 'LOGO_BS_ICO.ico'))) throw new Error('Desktop Windows icon was not generated.');
console.log('Applied selected sample 1 logo to app header, sign-in screen, tray, installer and .bsfm backup file association.');
