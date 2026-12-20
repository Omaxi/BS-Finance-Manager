'use strict';
const fs=require('fs');
function edit(file,fn){const before=fs.readFileSync(file,'utf8');const after=fn(before);if(before===after)throw new Error('No change applied to '+file);fs.writeFileSync(file,after,'utf8');}

edit('js/views/accounting.js',s=>{
 const old="className:'journal-totals',style:'justify-content:flex-end;padding:12px 18px'"; 
 if(!s.includes(old))throw new Error('Profit & Loss subtotal row was not found.');
 return s.replace(old,"className:'journal-totals '+(type==='Expense'?'profit-loss-expense-total':'profit-loss-revenue-total'),style:'justify-content:flex-end;padding:12px 18px'");
});

edit('index.html',s=>{
 const replacements=[
  ['id="save-backup" type="button" title="Save backup"><svg','id="save-backup" type="button" title="Save backup" aria-label="Save backup"><svg'],
  ['id="company-switch" type="button" title="Switch company"><svg','id="company-switch" type="button" title="Switch company" aria-label="Switch company"><svg'],
  ['id="logout-button" type="button" title="Sign out" hidden><svg','id="logout-button" type="button" title="Sign out" aria-label="Sign out" hidden><svg']
 ];
 for(const [a,b] of replacements){if(!s.includes(a))throw new Error('Topbar action not found: '+a);s=s.replace(a,b);}
 s=s.replace('<span>Save backup</span>','').replace('<span>Switch company</span>','').replace('<span>Sign out</span>','');
 // Ensure the theme control joins the same icon-only header action group.
 s=s.replace(/<button\\b(?=[^>]*(?:id|class|title|aria-label)=["'][^"']*(?:theme|dark|light)[^"']*["'])[^>]*>/gi, tag => {
   if(/class=["'][^"']*topbar-action/.test(tag)) return tag;
   return tag.replace(/class=["']([^"']*)["']/, 'class="$1 topbar-action"').replace(/^(<button\\b)(?![^>]*class=)/i, '$1 class="topbar-action"');
 });
 return s;
});

edit('css/styles.css',s=>s+`

/* Profit & Loss subtotal bands: distinguish expenses from revenue at a glance. */
.profit-loss-expense-total{
  background:#fff0f0!important;
  border:1px solid #f2caca!important;
  border-radius:9px;
  color:#a83232!important;
}
.profit-loss-expense-total strong{color:#a83232!important;}
.profit-loss-revenue-total{
  background:#eaf7ef!important;
  border:1px solid #c4e6d0!important;
  border-radius:9px;
  color:#187447!important;
}
.profit-loss-revenue-total strong{color:#187447!important;}

/* Header actions: one consistent, borderless icon-button treatment. */
.topbar-action,
#save-backup,
#company-switch,
#logout-button,
#theme-toggle,
#theme-switch,
#toggle-theme,
.theme-toggle,
button[id*="theme" i],
button[aria-label*="theme" i],
button[title*="theme" i]{
  box-sizing:border-box!important;
  width:42px!important;
  min-width:42px!important;
  max-width:42px!important;
  height:42px!important;
  min-height:42px!important;
  max-height:42px!important;
  padding:0!important;
  margin:0!important;
  display:inline-flex!important;
  align-items:center!important;
  justify-content:center!important;
  gap:0!important;
  color:var(--text-secondary, #64748b)!important;
  background:transparent!important;
  border:0!important;
  outline:0;
  box-shadow:none!important;
  border-radius:8px!important;
  font:inherit!important;
}
.topbar-action:hover,
#save-backup:hover,
#company-switch:hover,
#logout-button:hover,
#theme-toggle:hover,
#theme-switch:hover,
#toggle-theme:hover,
.theme-toggle:hover,
button[id*="theme" i]:hover,
button[aria-label*="theme" i]:hover,
button[title*="theme" i]:hover{
  color:var(--text-primary, #334155)!important;
  background:var(--surface-hover, rgba(100,116,139,.09))!important;
}
.topbar-action svg,
#save-backup svg,
#company-switch svg,
#logout-button svg,
#theme-toggle svg,
#theme-switch svg,
#toggle-theme svg,
.theme-toggle svg,
button[id*="theme" i] svg,
button[aria-label*="theme" i] svg,
button[title*="theme" i] svg{
  width:20px!important;
  height:20px!important;
  flex:0 0 20px!important;
  color:inherit!important;
  stroke:currentColor!important;
}
.topbar-action span,
#save-backup span,
#company-switch span,
#logout-button span{display:none!important;}
@media(max-width:520px){
  .topbar-action,
  #save-backup,
  #company-switch,
  #logout-button,
  #theme-toggle,
  #theme-switch,
  #toggle-theme,
  .theme-toggle,
  button[id*="theme" i],
  button[aria-label*="theme" i],
  button[title*="theme" i]{
    width:38px!important;min-width:38px!important;max-width:38px!important;
    height:38px!important;min-height:38px!important;max-height:38px!important;
  }
}
`);
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
pkg.version='1.1.11';
fs.writeFileSync('package.json',JSON.stringify(pkg,null,2)+'\n','utf8');
console.log('Applied Profit & Loss subtotal colors and icon-only topbar actions; version 1.1.11.');
