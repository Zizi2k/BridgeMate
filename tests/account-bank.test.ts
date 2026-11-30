import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {PDFDocument} from 'pdf-lib';
import {XMLValidator} from 'fast-xml-parser';
import {accountBank,payslipThanks,canEditAccountBank} from '../lib/account-bank.ts';
import {payrollQr} from '../lib/payroll-qr.ts';
import {payrollXlsx,payrollPdf} from '../lib/payroll-export.ts';
test('bank account accepts optional paired fields, preserves zeros and uses trusted bank name',()=>{
 assert.deepEqual(accountBank({}),{bankBin:'',bankName:'',accountNumber:''});assert.equal(accountBank({bankBin:'970416',bankName:'Fake',accountNumber:'0012345678'}).bankName,'ACB');assert.equal(accountBank({bankBin:'970416',accountNumber:'0012345678'}).accountNumber,'0012345678');
 for(const input of [{bankBin:'970416'},{accountNumber:'001234'},{bankBin:'999999',accountNumber:'12345'},{bankBin:'970416',accountNumber:'123;abc'},{bankBin:'970416',accountNumber:'1'.repeat(20)}])assert.throws(()=>accountBank(input));
});
test('QR without fixed amount omits amount field while payment QR retains amount and valid CRC',()=>{
 assert.equal(payrollQr('970416','0012345678',0,'LUONG'),null);const qr=payrollQr('970416','0012345678',0,'LUONG',true)!;assert.ok(qr);assert.match(qr,/0012345678/);let i=0;const fields:Record<string,string>={};while(i<qr.length){const tag=qr.slice(i,i+2),length=Number(qr.slice(i+2,i+4));fields[tag]=qr.slice(i+4,i+4+length);i+=4+length}assert.equal(fields['54'],undefined);assert.equal(fields['01'],'11');let crc=0xffff;for(const byte of new TextEncoder().encode(qr.slice(0,-4))){crc^=byte<<8;for(let b=0;b<8;b++)crc=((crc<<1)^((crc&0x8000)?0x1021:0))&0xffff}assert.equal(fields['63'],crc.toString(16).toUpperCase().padStart(4,'0'));assert.ok(payrollQr('970416','0012345678',500000,'LUONG'));
});
test('payslip exports contain scoped bank account, department branding and right-aligned thanks',async()=>{
 const row={id:'p',recipientId:'a',departmentId:'d',departmentName:'Ban A',worker:'Nhân viên A',employeeCode:'NV01',period:'2026-11',hours:8,total:500000,commission:0,advance:0,balance:500000};const branding={bankByUser:{a:accountBank({bankBin:'970416',accountNumber:'0012345678',accountName:'NGUYEN VAN A'})},byDepartment:{d:{departmentTitle:'BAN THỬ NGHIỆM',preparedBy:'Người lập'}}};
 const zip=await JSZip.loadAsync(await payrollXlsx([row],'slips','2026-11','BridgeMate',branding));for(const [name,file] of Object.entries(zip.files))if(name.endsWith('.xml')||name.endsWith('.rels'))assert.equal(XMLValidator.validate(await file.async('string')),true,name);
 assert.ok(zip.file('xl/media/qr2.png'));const sheet=await zip.file('xl/worksheets/sheet2.xml')!.async('string');assert.match(sheet,/0012345678/);assert.match(sheet,/ACB/);assert.match(sheet,/NGUYEN VAN A/);assert.match(sheet,/BAN THỬ NGHIỆM/);assert.ok(sheet.includes(payslipThanks));assert.doesNotMatch(sheet,/BridgeMate/);assert.match(sheet,/s="6"/);
 const pdf=await PDFDocument.load(await payrollPdf([row],'slips','2026-11',branding));assert.equal(pdf.getPageCount(),1);assert.ok(pdf.getPages()[0].node.Resources());
});

test('bank editing allows account owners and admin but never another ordinary or manager account',()=>{
 assert.equal(canEditAccountBank(false,'employee','employee'),true);assert.equal(canEditAccountBank(false,'manager','employee'),false);assert.equal(canEditAccountBank(false,'other','employee'),false);assert.equal(canEditAccountBank(true,'admin','employee'),true);
});
test('bank owner name accepts existing blank records and validates new names',()=>{
 const base={bankBin:'970416',accountNumber:'0012345678'};assert.equal(accountBank({...base,accountName:'A'.repeat(100)}).accountName?.length,100);assert.equal(accountBank({...base,accountName:'  NGUYỄN VĂN A  '}).accountName,'NGUYỄN VĂN A');assert.equal(accountBank(base).accountName,undefined);
 for(const name of ['A'.repeat(101),'A\nB',{},123])assert.throws(()=>accountBank({...base,accountName:name}));assert.throws(()=>accountBank({accountName:'A'}));
});
