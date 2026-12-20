'use strict';
const fs=require('fs'),path=require('path');
function edit(file,fn){const a=fs.readFileSync(file,'utf8'),b=fn(a);if(a===b)throw Error('No patch applied: '+file);fs.writeFileSync(file,b,'utf8');}
fs.writeFileSync('desktop/print-preload.cjs',"'use strict';\nconst {contextBridge,ipcRenderer}=require('electron');\ncontextBridge.exposeInMainWorld('BSFMDesktopPrint',{openDocument:(html,title)=>ipcRenderer.invoke('bsfm:open-print-document',{html,title,autoPrint:false}),printCurrentPage:title=>ipcRenderer.invoke('bsfm:open-print-document',{html:'<!doctype html>'+document.documentElement.outerHTML,title:title||document.title||'Finance report',autoPrint:true})});\n",'utf8');
edit('desktop/main.cjs',s=>{
 s=s.replace("const { app, BrowserWindow, Tray, Menu, shell, dialog } = require('electron');","const { app, BrowserWindow, Tray, Menu, shell, dialog, ipcMain } = require('electron');\nconst fs=require('fs');\nconst os=require('os');\nconst {spawn}=require('child_process');\nconst {pathToFileURL}=require('url');");
 const block=[
"const browserPreference=()=>path.join(app.getPath('userData'),'printing-browser.json');",
"function installedBrowsers(){",
" const pf=process.env.ProgramFiles||'C:\\\\Program Files',pfx=process.env['ProgramFiles(x86)']||'C:\\\\Program Files (x86)',local=process.env.LOCALAPPDATA||path.join(os.homedir(),'AppData','Local');",
" const c={chrome:[path.join(pf,'Google','Chrome','Application','chrome.exe'),path.join(pfx,'Google','Chrome','Application','chrome.exe'),path.join(local,'Google','Chrome','Application','chrome.exe')],edge:[path.join(pf,'Microsoft','Edge','Application','msedge.exe'),path.join(pfx,'Microsoft','Edge','Application','msedge.exe'),path.join(local,'Microsoft','Edge','Application','msedge.exe')],firefox:[path.join(pf,'Mozilla Firefox','firefox.exe'),path.join(pfx,'Mozilla Firefox','firefox.exe'),path.join(local,'Mozilla Firefox','firefox.exe')]};",
" const found={};Object.keys(c).forEach(k=>{const p=c[k].find(x=>fs.existsSync(x));if(p)found[k]=p;});return found;",
"}",
"async function choosePrintingBrowser(force){",
" const found=installedBrowsers(),labels={chrome:'Google Chrome',edge:'Microsoft Edge',firefox:'Mozilla Firefox'};let saved=null;try{saved=JSON.parse(fs.readFileSync(browserPreference(),'utf8'));}catch(_){}",
" if(!force&&saved&&found[saved.browser])return{browser:saved.browser,executable:found[saved.browser]};",
" const keys=Object.keys(found);if(!keys.length)throw Error('Chrome, Edge and Firefox were not found. Install one of these browsers first.');",
" const buttons=keys.map(k=>labels[k]);buttons.push('Cancel');",
" const r=await dialog.showMessageBox(mainWindow&&!mainWindow.isDestroyed()?mainWindow:undefined,{type:'question',title:'Choose your printing browser',message:'Which browser should Finance Manager use for invoices, supplier bills and reports?',detail:'Your choice is saved for future printing. You can change it from the Finance Manager tray menu.',buttons,defaultId:0,cancelId:buttons.length-1,noLink:true});",
" if(r.response>=keys.length)throw Error('Browser selection was cancelled.');const browser=keys[r.response];fs.mkdirSync(path.dirname(browserPreference()),{recursive:true});fs.writeFileSync(browserPreference(),JSON.stringify({browser},null,2),'utf8');return{browser,executable:found[browser]};",
"}",
"async function openPrintableDocument(p){",
" if(!p||typeof p.html!=='string'||p.html.length>20971520)throw Error('Printable document is empty or too large.');",
" const selected=await choosePrintingBrowser(false),dir=path.join(app.getPath('userData'),'printouts');fs.mkdirSync(dir,{recursive:true});",
" const name=String(p.title||'Black-Stone-document').replace(/[^a-z0-9_-]+/gi,'-').slice(0,70)||'document',file=path.join(dir,name+'-'+Date.now()+'.html');let html=p.html;",
" if(p.autoPrint){const script='<script>window.addEventListener(\"load\",function(){setTimeout(function(){window.print();},700);});<\\\\/script>';html=/<\\\\/body>/i.test(html)?html.replace(/<\\\\/body>/i,script+'</body>'):html+script;}",
" fs.writeFileSync(file,html,'utf8');const url=pathToFileURL(file).href,args=selected.browser==='firefox'?['-new-window',url]:['--new-window',url];",
" const child=spawn(selected.executable,args,{detached:true,stdio:'ignore',windowsHide:true});child.on('error',e=>console.error('Could not open printing browser:',e));child.unref();return{ok:true,browser:selected.browser};",
"}",
"ipcMain.handle('bsfm:open-print-document',(_event,p)=>openPrintableDocument(p));"
].join('\n');
 if(!s.includes('function openDesktopWindow()'))throw Error('Electron insertion anchor missing.');
 s=s.replace('function openDesktopWindow() {',block+'\nfunction openDesktopWindow() {');
 s=s.replace('webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }',"webPreferences: { preload: path.join(__dirname,'print-preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true }");
 s=s.replace("{ label: 'Open in browser', click: () => shell.openExternal('http://127.0.0.1:43127/') },","{ label: 'Open in browser', click: () => shell.openExternal('http://127.0.0.1:43127/') },\n    { label: 'Choose printing browser…', click: () => choosePrintingBrowser(true).catch(e => dialog.showErrorBox('Printing browser',e.message)) },");
 return s;
});
edit('js/views/documents.js',s=>{
 s=s.replace("var win=window.open('','_blank');if(!win){toast('Please allow pop-ups to view and print documents.','error');return;}","var printHtml='';");
 s=s.replace('    win.document.open();\n    win.document.write(','    printHtml+=(');
 s=s.replace('    win.document.close();',"    if(window.BSFMDesktopPrint)window.BSFMDesktopPrint.openDocument(printHtml,doc.reference+' - '+title).catch(function(e){toast(e.message||'Could not open printing browser.','error');});else toast('Desktop printing is unavailable. Please restart Finance Manager.','error');");
 if(s.includes('win.document.write')||s.includes('Please allow pop-ups to view and print documents.'))throw Error('Old invoice/bill popup path remains.');return s;
});
edit('js/views/accounting.js',s=>{
 const a="window.print();}},'Print Report'";
 const b="if(window.BSFMDesktopPrint)window.BSFMDesktopPrint.printCurrentPage(document.title||'Finance report').catch(function(e){toast(e.message||'Could not open printing browser.','error');});else toast('Desktop printing is unavailable. Please restart Finance Manager.','error');}},'Print Report'";
 if(!s.includes(a))throw Error('Report print anchor missing.');return s.replace(a,b);
});
edit('js/views/projects.js',s=>{
 const a="window.print();}},'Print Cost Report'";
 const b="if(window.BSFMDesktopPrint)window.BSFMDesktopPrint.printCurrentPage(project.name+' Cost Report').catch(function(e){toast(e.message||'Could not open printing browser.','error');});else toast('Desktop printing is unavailable. Please restart Finance Manager.','error');}},'Print Cost Report'";
 if(!s.includes(a))throw Error('Project print anchor missing.');return s.replace(a,b);
});
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));pkg.version='1.1.6';fs.writeFileSync('package.json',JSON.stringify(pkg,null,2)+'\n','utf8');
console.log('Added first-use browser choice and external browser printing.');
