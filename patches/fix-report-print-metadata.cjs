'use strict';
const fs = require('fs');
const file = 'desktop/print-preload.cjs';
const source = `'use strict';
const {contextBridge,ipcRenderer}=require('electron');

function printableHtml(requestedTitle,selector){
 const source=document.querySelector(selector||'.report-print-area');
 if(!source)throw new Error('The report content could not be be found for printing.');
 const styles=[];
 document.querySelectorAll('style').forEach(node=>styles.push(node.textContent||''));
 Array.from(document.styleSheets).forEach(sheet=>{try{styles.push(Array.from(sheet.cssRules).map(rule=>rule.cssText).join('\\n'));}catch(_){if(sheet.href)styles.push('@import url("'+sheet.href+'");');}});
 const content=source.cloneNode(true);
 content.querySelectorAll('.project-detail-toolbar,.report-print-action,.document-row-actions,.actions,button').forEach(node=>node.remove());

 // Prefer the actual report heading on screen when callers pass the generic app title.
 const pageHeading=document.querySelector('main h1, .page-content h1, .page-title, h1');
 const headingText=pageHeading&&pageHeading.textContent?pageHeading.textContent.trim():'';
 const genericTitles=['','finance report','black stone architects - finance manager','black stone finance manager','finance manager'];
 const isGeneric=value=>genericTitles.includes(String(value||'').trim().toLowerCase());
 const title=isGeneric(requestedTitle)&&headingText?headingText:(requestedTitle||headingText||document.title||'Finance report');
 const safeTitle=String(title).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

 // Read the active date filters from the full report page, not only the cloned table area.
 const dateInputs=Array.from(document.querySelectorAll('input[type="date"]'));
 const values=dateInputs.map(node=>(node.value||'').trim()).filter(Boolean);
 const formatDate=value=>value?value.split('-').reverse().join('/'): 'All dates';
 let fromDate=values[0]||'',toDate=values[1]||'';
 // Some report filters use explicit From/To text instead of date input labels.
 const filterText=(document.querySelector('.report-filter-panel, .report-filter-grid, .filters, .filter-panel')||document.body).innerText||'';
 if(!fromDate){const m=filterText.match(/From\\s*:\\s*(\\d{4}-\\d{2}-\\d{2}|\\d{2}\\/\\d{2}\\/\\d{4})/i);if(m)fromDate=m[1].includes('-')?m[1].split('-').reverse().join('/'):m[1];}
 if(!toDate){const m=filterText.match(/To\\s*:\\s*(\\d{4}-\\d{2}-\\d{2}|\\d{2}\\/\\d{2}\\/\\d{4})/i);if(m)toDate=m[1].includes('-')?m[1].split('-').reverse().join('/'):m[1];}
 const printedAt=new Intl.DateTimeFormat(undefined,{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date());
 const reportHeader='<header class="bsfm-report-header"><h1>'+safeTitle+'</h1><div class="bsfm-report-meta"><span><strong>From:</strong> '+formatDate(fromDate)+'</span><span><strong>To:</strong> '+formatDate(toDate)+'</span><span><strong>Printed:</strong> '+printedAt+'</span></div></header>';
 const printLayout='.bsfm-report-header,.bsfm-report-header *{visibility:visible!important}.bsfm-report-header{display:block!important;visibility:visible!important;margin:0 0 16px;padding:0 0 10px;border-bottom:1px solid #cbd5df;break-after:avoid-page;page-break-after:avoid}.bsfm-report-header h1{font-size:20px!important;margin:0 0 8px!important;color:#202334!important}.bsfm-report-meta{display:flex;flex-wrap:wrap;gap:8px 22px;color:#596879;font:11px Arial,sans-serif}.bsfm-report-meta strong{color:#263445}.bsfm-print-document .report-kpi-grid{display:grid!important;width:100%!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:12px!important}.bsfm-print-document .report-kpi-grid-three{grid-template-columns:repeat(3,minmax(0,1fr))!important}.bsfm-print-document .report-kpi{width:100%!important;min-width:0!important;box-sizing:border-box!important}.bsfm-print-document .contact-document-summary{width:100%!important;grid-template-columns:repeat(3,minmax(0,1fr))!important}.bsfm-print-document .project-summary-grid,.bsfm-print-document .project-detail-stats{width:100%!important}.bsfm-print-document .report-kpi-value{overflow-wrap:anywhere!important}';
 return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safeTitle+'</title><style>'+styles.join('\\n')+'\\n'+printLayout+'\\n@page{size:A4 landscape;margin:12mm}html,body{height:auto!important;min-height:0!important;overflow:visible!important;background:#fff!important;color:#202334!important}body{margin:0!important;padding:0!important}.bsfm-print-document{display:block!important;width:100%!important;max-width:none!important;height:auto!important;overflow:visible!important;padding:0!important;margin:0!important}.bsfm-print-document h1{font:700 20px Arial,sans-serif;margin:0 0 16px;color:#202334}.bsfm-print-document .data-panel{box-shadow:none!important;overflow:visible!important;border:0!important;padding:0!important}.bsfm-print-document .table-wrap{overflow:visible!important}.bsfm-print-document table{width:100%!important;border-collapse:collapse!important}.bsfm-print-document th,.bsfm-print-document td{font-size:10px!important;padding:7px 6px!important;white-space:normal!important}.bsfm-print-document tr{break-inside:avoid!important;page-break-inside:avoid!important}@media print{.bsfm-print-document{break-inside:auto!important}.bsfm-print-document .report-kpi,.bsfm-print-document .report-financial-section{break-inside:avoid!important;box-shadow:none!important}}</style></head><body><main class="bsfm-print-document">'+reportHeader+content.outerHTML+'</main></body></html>';
}
contextBridge.exposeInMainWorld('BSFMDesktopPrint',{openDocument:(html,title)=>ipcRenderer.invoke('bsfm:open-print-document',{html,title,autoPrint:false}),printCurrentPage:(title,selector)=>ipcRenderer.invoke('bsfm:open-print-document',{html:printableHtml(title,selector),title:title||document.title||'Finance report',autoPrint:true})});
`;
fs.writeFileSync(file,source,'utf8');
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
pkg.version='1.1.10';
fs.writeFileSync('package.json',JSON.stringify(pkg,null,2)+'\n','utf8');
console.log('Updated shared report printing: visible report title, active From/To filters and print timestamp.');
