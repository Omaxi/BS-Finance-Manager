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

/* Header actions use clean icon-only controls at every desktop width. */
.topbar-action{
  width:42px!important;
  min-width:42px!important;
  height:40px;
  min-height:40px!important;
  padding:0!important;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:0!important;
}
.topbar-action span{display:none!important;}
.topbar-action svg{width:19px;height:19px;}
@media(max-width:520px){
  .topbar-action{width:36px!important;min-width:36px!important;height:36px;min-height:36px!important;}
}
`);
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
pkg.version='1.1.11';
fs.writeFileSync('package.json',JSON.stringify(pkg,null,2)+'\\n','utf8');
console.log('Applied Profit & Loss subtotal colors and icon-only topbar actions; version 1.1.11.');
