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
 s=s.replace(/<button\b(?=[^>]*(?:id|class|title|aria-label)=["'][^"']*(?:theme|dark|light)[^"']*["'])[^>]*>/gi, tag => {
   if(/class=["'][^"']*topbar-action/.test(tag)) return tag;
   return tag.replace(/class=["']([^"']*)["']/, 'class="$1 topbar-action"').replace(/^(<button\b)(?![^>]*class=)/i, '$1 class="topbar-action"');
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

/* Header actions: match the theme switch exactly, including border, opacity, and hover behavior. */
.topbar-actions #save-backup,
.topbar-actions #company-switch,
.topbar-actions #logout-button,
.topbar-actions #theme-toggle {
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
  border:1px solid var(--color-border)!important;
  border-radius:12px!important;
  background:var(--color-surface)!important;
  color:var(--color-muted)!important;
  opacity:1!important;
  cursor:pointer!important;
  box-shadow:none!important;
  transition:background var(--motion-fast),color var(--motion-fast),border-color var(--motion-fast),opacity var(--motion-fast)!important;
}
.topbar-actions #save-backup:hover,
.topbar-actions #company-switch:hover,
.topbar-actions #logout-button:hover,
.topbar-actions #theme-toggle:hover {
  background:var(--color-accent-soft)!important;
  border-color:color-mix(in srgb,var(--color-accent) 28%,var(--color-border))!important;
  color:var(--color-accent)!important;
  opacity:1!important;
}
.topbar-actions #save-backup:focus-visible,
.topbar-actions #company-switch:focus-visible,
.topbar-actions #logout-button:focus-visible,
.topbar-actions #theme-toggle:focus-visible {
  outline:2px solid var(--color-accent)!important;
  outline-offset:2px!important;
}
.topbar-actions #save-backup svg,
.topbar-actions #company-switch svg,
.topbar-actions #logout-button svg,
.topbar-actions #theme-toggle svg {
  width:20px!important;
  height:20px!important;
  flex:0 0 20px!important;
  color:inherit!important;
  stroke:currentColor!important;
}
.topbar-actions #save-backup span,
.topbar-actions #company-switch span,
.topbar-actions #logout-button span {display:none!important;}
@media(max-width:520px){
  .topbar-actions #save-backup,
  .topbar-actions #company-switch,
  .topbar-actions #logout-button,
  .topbar-actions #theme-toggle {
    width:38px!important;min-width:38px!important;max-width:38px!important;
    height:38px!important;min-height:38px!important;max-height:38px!important;
  }
}
`);
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
pkg.version='1.1.12';
fs.writeFileSync('package.json',JSON.stringify(pkg,null,2)+'\n','utf8');
console.log('Applied Profit & Loss subtotal colors and icon-only topbar actions; version 1.1.12.');
