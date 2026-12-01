import test from 'node:test';
import assert from 'node:assert/strict';
import {settlePayroll,consolidateArrears,allocateSalary,type SalaryPayment} from '../lib/payroll-arrears.ts';
import {payrollXlsx,payrollPdf} from '../lib/payroll-export.ts';
import {PDFDocument} from 'pdf-lib';
import JSZip from 'jszip';
const base={id:'wage1',recipientId:'employee1',worker:'Nguyễn Văn An',employeeCode:'NV001',departmentId:'dept-a',departmentName:'Phòng Kỹ thuật',period:'2026-08',hours:160,total:8000000,advance:1000000,balance:7000000,commission:0};
const payment=(period:string,amount:number,kind='salary',extra:Partial<SalaryPayment>={}):SalaryPayment=>({id:'payment'+period+kind,batchId:'batch',recipientId:'employee1',departmentId:'dept-a',period,kind,amount,voided:0,...extra});
test('advances and salary payments are deducted once after grouping all wage entries',()=>{
 const rows=[base,{...base,id:'wage2',total:2000000,advance:500000,balance:1500000}];
 const payments=[payment('2026-08',2000000),payment('2026-08',500000,'advance')];
 const settled=settlePayroll(rows,payments)[0];
 assert.equal(settled.total,10000000);assert.equal(settled.advance,2000000);assert.equal(settled.paid,2000000);assert.equal(settled.balance,6000000);
 assert.equal(settlePayroll(rows,payments)[0].balance,6000000);assert.equal(rows[0].advance,1000000);
});
test('voided transactions do not reduce salary and other departments never receive the deduction',()=>{
 const rows=[base,{...base,id:'wage-b',departmentId:'dept-b'}];
 const settled=settlePayroll(rows,[payment('2026-08',2000000),payment('2026-08',3000000,'advance',{voided:1})]);
 assert.equal(settled.find(row=>row.departmentId==='dept-a')!.balance,5000000);
 assert.equal(settled.find(row=>row.departmentId==='dept-b')!.balance,7000000);
});
test('strictly over two months triggers a consolidated statement including each unpaid period once',()=>{
 const rows=[base,{...base,id:'sep',period:'2026-09',total:9000000,advance:2000000},{...base,id:'nov',period:'2026-11',total:10000000,advance:1000000}];
 const settled=settlePayroll(rows,[payment('2026-08',3000000)]);
 assert.equal(consolidateArrears(settled,'2026-10').length,0);
 const combined=consolidateArrears(settled,'2026-11')[0];
 assert.equal(combined.periods!.length,3);assert.equal(combined.total,27000000);assert.equal(combined.advance,4000000);assert.equal(combined.paid,3000000);assert.equal(combined.balance,20000000);
 assert.equal(combined.fromPeriod,'2026-08');assert.equal(combined.isConsolidated,true);
});
test('fully paid old months do not trigger overdue consolidation, including across year boundaries',()=>{
 const settled=settlePayroll([base],[payment('2026-08',7000000)]);
 assert.equal(consolidateArrears(settled,'2026-11').length,0);
 const year=settlePayroll([{...base,period:'2025-12'}],[]);
 assert.equal(consolidateArrears(year,'2026-02').length,0);assert.equal(consolidateArrears(year,'2026-03').length,1);
});
test('FIFO payments settle oldest balances first and reject overpayments',()=>{
 const settled=settlePayroll([base,{...base,id:'sep',period:'2026-09',total:9000000,advance:1000000}],[]);
 assert.deepEqual(allocateSalary(settled,10000000,'2026-11',true),[{period:'2026-08',amount:7000000},{period:'2026-09',amount:3000000}]);
 assert.throws(()=>allocateSalary(settled,16000000,'2026-11',true));
 assert.throws(()=>allocateSalary(settled,1,'2026-11',false));
 for(const amount of [-1,0,1.5,Infinity])assert.throws(()=>allocateSalary(settled,amount,'2026-11',true));
});
test('advance credit is retained in combined totals and caps FIFO payments',()=>{
 const settled=settlePayroll([base,{...base,id:'credit',period:'2026-10',total:1000000,advance:3000000}],[]);
 assert.equal(consolidateArrears(settled,'2026-11')[0].balance,5000000);
 assert.throws(()=>allocateSalary(settled,5000001,'2026-11',true));
 assert.deepEqual(allocateSalary(settled,5000000,'2026-11',true),[{period:'2026-08',amount:5000000}]);
});
test('payslip exports contain advances, paid salary and a separate per-period debt breakdown',async()=>{
 const combined=consolidateArrears(settlePayroll([base,{...base,id:'nov',period:'2026-11'}],[payment('2026-08',2000000)]),'2026-11');
 const zip=await JSZip.loadAsync(await payrollXlsx(combined,'slips','2026-11','Trung tâm Kiểm thử'));
 const workbook=await zip.file('xl/workbook.xml')!.async('string');assert.ok(workbook.includes('Chi_tiet_cong_no'));
 const sheet=await zip.file('xl/worksheets/sheet2.xml')!.async('string');assert.ok(sheet.includes('Đã thanh toán'));assert.ok(sheet.includes('<v>2000000</v>'));
 const pdf=await PDFDocument.load(await payrollPdf(combined,'slips','2026-11',{}));assert.equal(pdf.getPageCount(),2);
});

test('legacy wages without linked accounts keep separate employee identities in consolidated exports',async()=>{
 const {payrollIdentityKey}=await import('../lib/payroll-report.ts');
 const one={...base,recipientId:'',departmentId:'',worker:'Nhân viên A'},two={...base,id:'other',recipientId:'',departmentId:'',worker:'Nhân viên B'};
 const statements=consolidateArrears(settlePayroll([one,two],[]),'2026-11');
 assert.equal(statements.length,2);assert.notEqual(payrollIdentityKey(statements[0]),payrollIdentityKey(statements[1]));
 assert.equal(statements.find(row=>payrollIdentityKey(row)===payrollIdentityKey(two))!.worker,'Nhân viên B');
});

test('department management commission deducts hourly fee but preserves gross cost for admin',async()=>{
 const {applyManagementCommission}=await import('../lib/management-commission.ts');
 const rows=settlePayroll([{id:'a',recipientId:'employee',departmentId:'d',period:'2026-11',worker:'An',hours:10,total:320000,advance:20000}],[]);
 const configs=[{departmentId:'d',enabled:true,hourlyFee:2000}];
 const admin=applyManagementCommission(rows,configs,true)[0];
 assert.equal(admin.total,300000);assert.equal(admin.balance,280000);assert.equal(admin.managementCommission,20000);assert.equal(admin.managementGrossTotal,320000);
 const employee=applyManagementCommission(rows,configs,false)[0];
 assert.equal(employee.total,300000);assert.equal(employee.balance,280000);
 assert.ok(!('managementCommission' in employee));assert.ok(!('managementGrossTotal' in employee));assert.ok(!('managementHourlyFee' in employee));
 assert.equal(rows[0].total,320000);
});
test('commission changes apply to historical periods, retain payments and can be disabled without compounding',async()=>{
 const {applyManagementCommission}=await import('../lib/management-commission.ts');
 const original=settlePayroll([{id:'a',recipientId:'employee',departmentId:'d',period:'2025-01',worker:'An',hours:10,total:320000}], [{id:'p',batchId:'b',recipientId:'employee',departmentId:'d',period:'2025-01',kind:'salary',amount:100000,voided:0}]);
 const config=[{departmentId:'d',enabled:true,hourlyFee:2000}];
 const first=applyManagementCommission(original,config,true)[0],again=applyManagementCommission(original,config,true)[0];
 assert.equal(first.total,again.total);assert.equal(first.paid,100000);assert.equal(first.balance,200000);
 const disabled=applyManagementCommission(original,[{...config[0],enabled:false}],true)[0];
 assert.equal(disabled.total,320000);assert.equal(disabled.balance,220000);
 assert.equal(applyManagementCommission(original,[{...config[0],departmentId:'other'}],false)[0].total,320000);
});
test('commission never makes earned wages negative and arrears sum internal costs correctly',async()=>{
 const {applyManagementCommission,managementCommissionInput}=await import('../lib/management-commission.ts');
 const base=settlePayroll([{id:'a',recipientId:'e',departmentId:'d',period:'2026-01',worker:'An',hours:10,total:1000},{id:'b',recipientId:'e',departmentId:'d',period:'2026-05',worker:'An',hours:10,total:320000}],[]);
 const net=applyManagementCommission(base,[{departmentId:'d',enabled:true,hourlyFee:2000}],true);
 assert.equal(net[0].total,0);
 const combined=consolidateArrears(net,'2026-09')[0];
 assert.equal(combined.managementCommission,20000);assert.equal(combined.managementGrossTotal,320000);
 for(const input of [{enabled:true,hourlyFee:-1},{enabled:true,hourlyFee:0.5},{enabled:'yes',hourlyFee:2000}])assert.throws(()=>managementCommissionInput(input));
});

test('non-admin preview and work details contain only employee-facing rates and profit',async()=>{
 const {applyManagementCommission}=await import('../lib/management-commission.ts');
 const data={id:'a',departmentId:'d',rate:32000,hours:10,total:320000,advance:0,revenue:0,profit:-320000,requestHash:'private-hash',workDetails:[{id:'x',basis:'hour',minutes:600,rate:32000,earned:320000,amount:0}]};
 const visible=applyManagementCommission([data],[{departmentId:'d',enabled:true,hourlyFee:2000}],false)[0];
 assert.equal(visible.rate,30000);assert.equal(visible.profit,-300000);assert.equal(visible.workDetails[0].rate,30000);assert.equal(visible.workDetails[0].earned,300000);
 assert.ok(!('requestHash' in visible));
});
