import test from 'node:test';
import assert from 'node:assert/strict';
import {bulkSalaryInput} from '../lib/bulk-salary.ts';
import {paymentReceipts,paymentReceiptXlsx,paymentReceiptPdf} from '../lib/payment-receipt.ts';
import {settlePayroll} from '../lib/payroll-arrears.ts';
import {PDFDocument} from 'pdf-lib';
import JSZip from 'jszip';
import {XMLValidator} from 'fast-xml-parser';
const employee='11111111-1111-4111-8111-111111111111',second='22222222-2222-4222-8222-222222222222',dept='33333333-3333-4333-8333-333333333333',batch='44444444-4444-4444-8444-444444444444';
const input={departmentId:dept,period:'2026-11',mode:'advance',paidAt:'2026-11-01',note:'Chi lương',items:[{recipientId:employee,batchId:batch,amount:100000}]};
test('bulk input rejects duplicate people, reused batch IDs, invalid amounts and unbounded lists',()=>{
 assert.equal(bulkSalaryInput(input).items.length,1);
 for(const items of [[],[input.items[0],input.items[0]],[input.items[0],{...input.items[0],recipientId:second}],[{...input.items[0],amount:0}],[{...input.items[0],amount:NaN}],[{...input.items[0],amount:1.5}],Array(101).fill(input.items[0])])assert.throws(()=>bulkSalaryInput({...input,items}));
 assert.throws(()=>bulkSalaryInput({...input,paidAt:'2099-01-01'}));assert.throws(()=>bulkSalaryInput({...input,mode:'other'}));
});
test('receipts combine allocations once and payroll updates only the matching employee',()=>{
 const entries=[{id:'p',recipientId:employee,departmentId:dept,worker:'A',period:'2026-11',total:500000,advance:0,commission:0,hours:8},{id:'q',recipientId:second,departmentId:dept,worker:'B',period:'2026-11',total:400000,advance:0,commission:0,hours:8}];
 const payment={id:'1',batchId:batch,recipientId:employee,departmentId:dept,period:'2026-11',kind:'advance',amount:100000,voided:0,metadata:{worker:'A'}};
 const rows=settlePayroll(entries,[payment]);assert.equal(rows.find(r=>r.recipientId===employee)!.balance,400000);assert.equal(rows.find(r=>r.recipientId===second)!.balance,400000);
 const receipts=paymentReceipts([payment,{...payment,id:'2',period:'2026-10',amount:50000},{...payment,id:'3',batchId:'void',voided:1}]);assert.equal(receipts.length,1);assert.equal(receipts[0].amount,150000);assert.equal(receipts[0].periods.length,2);
});
test('individual and collective receipt exports retain amount, people, literal notes and branding',async()=>{
 const logo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
 const rows=paymentReceipts([{batchId:batch,recipientId:employee,departmentId:dept,period:'2026-11',kind:'advance',amount:100000,paidAt:'2026-11-01',note:'=SUM(A1) Ghi chú',metadata:{worker:'Nhân viên A',employeeCode:'NV01',departmentName:'Ban A'}},{batchId:'other',recipientId:second,departmentId:dept,period:'2026-11',kind:'salary',amount:200000,paidAt:'2026-11-01',metadata:{worker:'Nhân viên B',employeeCode:'NV02',departmentName:'Ban A'}}]);
 const branding={[dept]:{departmentTitle:'Ban thử nghiệm',preparedBy:'Người lập phiếu',logo}};
 const zip=await JSZip.loadAsync(await paymentReceiptXlsx(rows,branding));for(const [name,file] of Object.entries(zip.files))if(name.endsWith('.xml')||name.endsWith('.rels'))assert.equal(XMLValidator.validate(await file.async('string')),true,name);
 assert.ok(zip.file('xl/media/logo2.png'));const sheet=await zip.file('xl/worksheets/sheet2.xml')!.async('string');assert.match(sheet,/Nhân viên A/);assert.match(sheet,/100\.000/);assert.match(sheet,/=SUM\(A1\)/);assert.doesNotMatch(sheet,/<f>/);assert.doesNotMatch(sheet,/Nhân viên B/);
 assert.equal((await PDFDocument.load(await paymentReceiptPdf(rows,branding))).getPageCount(),2);assert.equal((await PDFDocument.load(await paymentReceiptPdf(rows.slice(0,1),branding))).getPageCount(),1);
});
