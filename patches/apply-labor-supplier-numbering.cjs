'use strict';
const fs=require('fs');
function read(p){return fs.readFileSync(p,'utf8');}
function write(p,s){fs.writeFileSync(p,s,'utf8');}
function replaceOnce(s,a,b,label){if(!s.includes(a))throw new Error('Could not find '+label+' patch anchor.');return s.replace(a,()=>b);}

// Remove the redundant Back to Employees button from the dedicated Labor Management page.
let labor=read('js/views/labor.js');
labor=replaceOnce(labor,"el('div',{className:'labor-heading-actions'},[el('button',{className:'button button-secondary',type:'button',onClick:function(){window.App.Router.navigate('/employees');}},'Back to Employees'),el('button',{className:'button button-primary',type:'button',onClick:function(){window.App.Router.navigate('/labor-editor');}},'+ Add Labor')])","el('div',{className:'labor-heading-actions'},[el('button',{className:'button button-primary',type:'button',onClick:function(){window.App.Router.navigate('/labor-editor');}},'+ Add Labor')])",'Labor Management back button');
write('js/views/labor.js',labor);

// Cost Manager must use an existing supplier from the Suppliers database.
let cost=read('js/views/cost-manager.js');
cost=replaceOnce(cost,"var date=field(g,'Expense date','date',new Date().toISOString().slice(0,10),true),supplier=field(g,'Supplier name','text','',true,false,'Enter supplier name');","var date=field(g,'Expense date','date',new Date().toISOString().slice(0,10),true);var supplier=el('select',{className:'form-input',required:true});supplier.appendChild(el('option',{value:'',text:'Select a registered supplier'}));(Array.isArray(st.suppliers)?st.suppliers:[]).slice().sort(function(a,b){return String(a.name||'').localeCompare(String(b.name||''));}).forEach(function(x){supplier.appendChild(el('option',{value:x.id,text:x.name||'Unnamed supplier'}));});g.appendChild(el('div',{className:'form-group labor-field'},[el('label',{className:'form-label',text:'Supplier name *'}),supplier]));",'Cost Manager supplier dropdown');
cost=replaceOnce(cost,"if(!date.value||!supplier.value.trim()||!p||!type.value||!desc.value.trim()||!Number.isFinite(n)||n<=0||!Number.isFinite(price)||price<0||amount<=0||!acc||!leaf(acc,all)||String(acc.type||'').toLowerCase()!=='expense'||!dueDate||dueDate<date.value)","if(!date.value||!supplier.value||!p||!type.value||!desc.value.trim()||!Number.isFinite(n)||n<=0||!Number.isFinite(price)||price<0||amount<=0||!acc||!leaf(acc,all)||String(acc.type||'').toLowerCase()!=='expense'||!dueDate||dueDate<date.value)",'Cost Manager supplier validation');
cost=replaceOnce(cost,"var cur=s(),supplierList=(cur.suppliers||[]).slice(),name=supplier.value.trim(),contact=supplierList.find(function(x){return String(x.name||'').trim().toLowerCase()===name.toLowerCase();});if(!contact){contact={id:id('supplier'),name:name,telephone:'',email:'',address:'',createdAt:new Date().toISOString()};supplierList.push(contact);}","var cur=s(),supplierList=(cur.suppliers||[]).slice(),contact=supplierList.find(function(x){return x.id===supplier.value;});if(!contact){toast('Select a supplier already registered in the Suppliers section.','error');return;}",'Cost Manager existing supplier lookup');
cost=replaceOnce(cost,"var patch={suppliers:supplierList,supplierBills:bills,journalEntries:journals};","var patch={supplierBills:bills,journalEntries:journals};",'Cost Manager do not create suppliers');
const billHelper="  function nextSupplierBillReference(supplierId,dateValue){var date=String(dateValue||new Date().toISOString().slice(0,10)),key='BILL-'+date.slice(2,4)+date.slice(5,7),max=0;(Array.isArray(s().supplierBills)?s().supplierBills:[]).forEach(function(b){if(b.supplierId!==supplierId)return;var m=String(b.reference||'').match(new RegExp('^'+key+'(\\d{4})$'));if(m)max=Math.max(max,Number(m[1])||0);});return key+String(max+1).padStart(4,'0');}\n";
cost=replaceOnce(cost,"function openReceipt(meta)",billHelper+"function openReceipt(meta)",'Cost Manager bill reference generator');
cost=replaceOnce(cost,"var billId=id('bill'),ref='COST-'+new Date().toISOString().replace(/[-:TZ.]/g,'').slice(0,14)+'-'+Math.random().toString(36).slice(2,5).toUpperCase(),ap=payables(all),now=new Date().toISOString();","var billId=id('bill'),ref=nextSupplierBillReference(contact.id,date.value),ap=payables(all),now=new Date().toISOString();",'Cost Manager automatic bill number');
write('js/views/cost-manager.js',cost);

// Monthly numbering is independent for each customer and each supplier.
let docs=read('js/views/documents.js');
const helper=`  function nextDocumentReference(isInvoice,contactId,dateValue){
    var prefix=isInvoice?'INV-':'BILL-',date=String(dateValue||new Date().toISOString().slice(0,10)),stamp=date.slice(2,4)+date.slice(5,7),key=prefix+stamp,kind=isInvoice?'salesInvoices':'supplierBills';
    var list=Array.isArray(state()[kind])?state()[kind]:[],max=0;
    list.forEach(function(d){
      var sameContact=isInvoice?d.customerId===contactId:d.supplierId===contactId;
      var match=String(d.reference||'').match(new RegExp('^'+key+'(\\\\d{4})$'));
      if(sameContact&&match)max=Math.max(max,Number(match[1])||0);
    });
    return key+String(max+1).padStart(4,'0');
  }
`;
docs=replaceOnce(docs,"  function editor(kind,existing){\n",helper+"  function editor(kind,existing){\n",'document reference generator insertion');
const old="var contact=selectField(isInvoice?'Customer':'Supplier',contactItems),date=field(isInvoice?'Invoice Date':'Bill Date','date',existing?existing.date:new Date().toISOString().slice(0,10),true),due=field('Due date','date',existing?existing.dueDate:new Date(Date.now()+30*86400000).toISOString().slice(0,10),true),ref=field(isInvoice?'Invoice Number':'Bill Number','text',existing?existing.reference:(isInvoice?'INV-':'BILL-')+String(Date.now()).slice(-6),true);\n    if(existing){contact.input.value=isInvoice?existing.customerId:existing.supplierId;ref.input.readOnly=true;ref.input.title='Document reference cannot be changed after posting.';if(Number(existing.paidAmount||0)>0)contact.input.disabled=true;}";
const newer="var contact=selectField(isInvoice?'Customer':'Supplier',contactItems),date=field(isInvoice?'Invoice Date':'Bill Date','date',existing?existing.date:new Date().toISOString().slice(0,10),true),due=field('Due date','date',existing?existing.dueDate:new Date(Date.now()+30*86400000).toISOString().slice(0,10),true),ref=field(isInvoice?'Invoice Number':'Bill Number','text',existing?existing.reference:'',true);\n    ref.input.readOnly=true;ref.input.title='Generated automatically for this customer or supplier and month.';\n    if(existing){contact.input.value=isInvoice?existing.customerId:existing.supplierId;if(Number(existing.paidAmount||0)>0)contact.input.disabled=true;}\n    else {function refreshReference(){ref.input.value=contact.input.value?nextDocumentReference(isInvoice,contact.input.value,date.input.value):'Select a '+(isInvoice?'customer':'supplier')+' to generate a number';}contact.input.addEventListener('change',refreshReference);date.input.addEventListener('change',refreshReference);refreshReference();}";
docs=replaceOnce(docs,old,newer,'automatic document number field');
docs=replaceOnce(docs,"if(!selected||!refValue||!dateValue||!dueValue||dueValue<dateValue){toast('Check the contact, document number and dates.','error');return;}","if(!selected||!refValue||!dateValue||!dueValue||dueValue<dateValue){toast('Check the contact and dates. The document number is generated automatically.','error');return;}if(!existing&&refValue!==nextDocumentReference(isInvoice,selected.id,dateValue)){refValue=nextDocumentReference(isInvoice,selected.id,dateValue);ref.input.value=refValue;}",'automatic reference validation');
write('js/views/documents.js',docs);

// Release version.
const pkg=JSON.parse(read('package.json'));pkg.version='1.1.5';write('package.json',JSON.stringify(pkg,null,2)+'\n');
console.log('Applied Labor Management, supplier dropdown, and automatic per-contact monthly invoice/bill numbering. Version 1.1.5.');
