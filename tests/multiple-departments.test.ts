import test from 'node:test';
import assert from 'node:assert/strict';
import {departmentSelection,attendanceDepartments} from '../lib/department-membership.ts';
import {payableAttendance} from '../lib/attendance-approval.ts';
import {settlePayroll,consolidateArrears} from '../lib/payroll-arrears.ts';
import {applyManagementCommission} from '../lib/management-commission.ts';

test('selecting departments is bounded, deduplicated and rejects malformed selections',()=>{
 assert.deepEqual(departmentSelection(['a','b','a']),['a','b']);
 for(const invalid of [[],[''],['a',null],['x'.repeat(37)],Array(51).fill('a'),null,'a'])assert.throws(()=>departmentSelection(invalid));
});
test('payroll closing retains historical departments after membership is removed',()=>{
 assert.deepEqual(attendanceDepartments('employee',[{userId:'employee',departmentId:'b'},{userId:'other',departmentId:'c'}],[{departmentId:'a'},{departmentId:'b'}]),['a','b']);
});
test('one employee receives separate department payslips and deductions even after arrears consolidation',()=>{
 const base={id:'a1',recipientId:'e',employeeCode:'NV01',worker:'Test',period:'2026-08',hours:10,rate:32000,total:320000,balance:320000,advance:0,commission:0};
 const rows=settlePayroll([{...base,departmentId:'a'},{...base,id:'b1',departmentId:'b'}],[{id:'payment',batchId:'batch',recipientId:'e',departmentId:'a',period:'2026-08',kind:'advance',amount:100000,voided:0}]);
 assert.equal(rows.length,2);assert.equal(rows.find(row=>row.departmentId==='a')?.balance,220000);assert.equal(rows.find(row=>row.departmentId==='b')?.balance,320000);
 const combined=consolidateArrears(rows,'2026-11');assert.equal(combined.length,2);assert.equal(combined.reduce((sum,row)=>sum+row.balance,0),540000);
 const employeeView=applyManagementCommission(rows,[],false);assert.ok(employeeView.every(row=>!('managementCommission' in row)&&!('managementGrossTotal' in row)));
});

test('a pending late checkout holds only that department workday',()=>{
 const rows=[{id:'a',userId:'e',departmentId:'a',day:'2026-11-01',approvalStatus:'pending'},{id:'b',userId:'e',departmentId:'b',day:'2026-11-01',approvalStatus:'approved'}];
 assert.deepEqual(payableAttendance(rows).map(row=>row.id),['b']);
});
