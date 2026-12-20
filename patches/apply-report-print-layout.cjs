'use strict';
const fs=require('fs');
function edit(file,fn){const before=fs.readFileSync(file,'utf8');const after=fn(before);if(before===after)throw new Error('No change applied to '+file);fs.writeFileSync(file,after,'utf8');}

edit('js/views/documents.js',s=>{
 if(!s.includes("var printSlot=U.createEl('div',{className:'form-group report-print-action'});"))throw new Error('Customer/supplier list print control not found.');
 const start=s.indexOf("var printSlot=U.createEl('div',{className:'form-group report-print-action'});");
 const end=s.indexOf('filter.appendChild(grid);root.appendChild(filter);',start);
 if(end<0)throw new Error('Customer/supplier filter insertion point not found.');
 return s.slice(0,start)+s.slice(end);
});

edit('js/views/accounting.js',s=>{
 if(!s.includes('function addPrintButton(container,statementPrint){'))throw new Error('Shared report print function not found.');
 s=s.replace('function addPrintButton(container,statementPrint){','function addPrintButton(container,statementPrint,reportTitle){');
 s=s.replace("window.BSFMDesktopPrint.printCurrentPage(document.title||'Finance report','.report-print-area')","window.BSFMDesktopPrint.printCurrentPage(reportTitle||'Finance report','.report-print-area')");
 s=s.replace('addPrintButton(grid,isContactStatement);','addPrintButton(grid,isContactStatement,def[1]);');
 const ledger="addPrintButton(grid);filters.appendChild(grid);root.appendChild(filters);";
 const ledgerAt=s.indexOf(ledger);
 if(ledgerAt<0)throw new Error('General Ledger print button not found.');
 s=s.slice(0,ledgerAt)+s.slice(ledgerAt).replace(ledger,"addPrintButton(grid,false,'General Ledger');filters.appendChild(grid);root.appendChild(filters);",1);
 const plAt=s.indexOf(ledger,ledgerAt+1);
 if(plAt<0)throw new Error('Profit & Loss print button not found.');
 s=s.slice(0,plAt)+s.slice(plAt).replace(ledger,"addPrintButton(grid,false,'Profit & Loss');filters.appendChild(grid);root.appendChild(filters);",1);
 return s;
});

edit('desktop/print-preload.cjs',()=>`'use strict';
const {contextBridge,ipcRenderer}=require('electron');
function printableHtml(title,selector){
 const source=document.querySelector(selector||'.report-print-area');
 if(!source)throw new Error('The report content could not be found for printing.');
 const styles=[];
 document.querySelectorAll('style').forEach(node=>styles.push(node.textContent||''));
 Array.from(document.styleSheets).forEach(sheet=>{try{styles.push(Array.from(sheet.cssRules).map(rule=>rule.cssText).join('\\n'));}catch(_){if(sheet.href)styles.push('@import url("'+sheet.href+'");');}});
 const content=source.cloneNode(true);
 content.querySelectorAll('.project-detail-toolbar,.report-print-action,.document-row-actions,.actions,button').forEach(node=>node.remove());
 const safeTitle=String(title||document.title||'Finance report').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const dateFields=Array.from(document.querySelectorAll('.report-filter-panel input[type="date"],.report-filter-grid input[type="date"]')).map(node=>node.value||'').slice(0,2);
 const formatDate=value=>value?value.split('-').reverse().join('/'): 'All dates';
 const printedAt=new Intl.DateTimeFormat(undefined,{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date());
 const reportHeader='<header class="bsfm-report-header"><h1>'+safeTitle+'</h1><div class="bsfm-report-meta"><span><strong>From:</strong> '+formatDate(dateFields[0])+'</span><span><strong>To:</strong> '+formatDate(dateFields[1])+'</span><span><strong>Printed:</strong> '+printedAt+'</span></div></header>';
 const printLayout='.bsfm-report-header{margin:0 0 16px;padding:0 0 10px;border-bottom:1px solid #cbd5df}.bsfm-report-header h1{font-size:20px;margin:0 0 8px}.bsfm-report-meta{display:flex;flex-wrap:wrap;gap:8px 22px;color:#596879;font:11px Arial,sans-serif}.bsfm-report-meta strong{color:#263445}.bsfm-print-document .report-kpi-grid{display:grid!important;width:100%!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:12px!important}.bsfm-print-document .report-kpi-grid-three{grid-template-columns:repeat(3,minmax(0,1fr))!important}.bsfm-print-document .report-kpi{width:100%!important;min-width:0!important;box-sizing:border-box!important}.bsfm-print-document .contact-document-summary{width:100%!important;grid-template-columns:repeat(3,minmax(0,1fr))!important}.bsfm-print-document .project-summary-grid,.bsfm-print-document .project-detail-stats{width:100%!important}.bsfm-print-document .report-kpi-value{overflow-wrap:anywhere!important}';
 return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safeTitle+'</title><style>'+styles.join('\\n')+'\\n'+printLayout+'\\n@page{size:A4 landscape;margin:12mm}html,body{height:auto!important;min-height:0!important;overflow:visible!important;background:#fff!important;color:#202334!important}body{margin:0!important;padding:0!important}.bsfm-print-document{display:block!important;width:100%!important;max-width:none!important;height:auto!important;overflow:visible!important;padding:0!important;margin:0!important}.bsfm-print-document h1{font:700 20px Arial,sans-serif;margin:0 0 16px;color:#202334}.bsfm-print-document .data-panel{box-shadow:none!important;overflow:visible!important;border:0!important;padding:0!important}.bsfm-print-document .table-wrap{overflow:visible!important}.bsfm-print-document table{width:100%!important;border-collapse:collapse!important}.bsfm-print-document th,.bsfm-print-document td{font-size:10px!important;padding:7px 6px!important;white-space:normal!important}.bsfm-print-document tr{break-inside:avoid!important;page-break-inside:avoid!important}@media print{.bsfm-print-document{break-inside:auto!important}.bsfm-print-document .report-kpi,.bsfm-print-document .report-financial-section{break-inside:avoid!important;box-shadow:none!important}}</style></head><body><main class="bsfm-print-document">'+reportHeader+content.outerHTML+'</main></body></html>';
}
contextBridge.exposeInMainWorld('BSFMDesktopPrint',{openDocument:(html,title)=>ipcRenderer.invoke('bsfm:open-print-document',{html,title,autoPrint:false}),printCurrentPage:(title,selector)=>ipcRenderer.invoke('bsfm:open-print-document',{html:printableHtml(title,selector),title:title||document.title||'Finance report',autoPrint:true})});
`);

const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));pkg.version='1.1.8';fs.writeFileSync('package.json',JSON.stringify(pkg,null,2)+'\n','utf8');
edit('css/styles.css',s=>s+`\n\n/* Consistent full-row metric cards across statements, reports and project summaries. */\n.report-kpi-grid{width:100%;grid-template-columns:repeat(4,minmax(0,1fr));}\n.report-kpi-grid-three{grid-template-columns:repeat(3,minmax(0,1fr));}\n.report-kpi-grid>.report-kpi{width:100%;min-width:0;box-sizing:border-box;}\n.contact-document-summary{width:100%;grid-template-columns:repeat(3,minmax(0,1fr));}\n.project-summary-grid,.project-detail-stats{width:100%;}\n@media print{.report-kpi-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important;}.report-kpi-grid-three{grid-template-columns:repeat(3,minmax(0,1fr))!important;}.report-kpi-grid>.report-kpi{width:100%!important;min-width:0!important;}}\n`);
console.log('Applied report headers, removed customer/supplier list print controls, and fixed KPI card widths.');
