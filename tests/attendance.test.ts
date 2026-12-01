import test from 'node:test';
import assert from 'node:assert/strict';
import {localDay,shiftMinutes,monthMinutes,netShiftMinutes,payableShiftMinutes,attendanceBounds,findOpenAttendance} from '../lib/attendance.ts';
test('Vietnam day crosses before UTC midnight',()=>assert.equal(localDay(new Date('2026-11-30T18:00:00Z')),'2026-12-01'));
test('counts exact minutes and rejects invalid, reversed and overlong shifts',()=>{
 assert.equal(shiftMinutes('2026-11-01T08:00:00+07:00','2026-11-01T17:30:00+07:00'),570);
 for(const end of ['bad','2026-11-01T07:00:00+07:00','2026-11-03T17:30:00+07:00'])assert.throws(()=>shiftMinutes('2026-11-01T08:00:00+07:00',end));
});
test('overnight shift splits correctly across salary months',()=>{
 const start='2026-11-30T22:00:00+07:00',end='2026-12-01T02:00:00+07:00';
 assert.equal(monthMinutes('2026-11-30',start,end,'2026-11'),120);
 assert.equal(monthMinutes('2026-11-30',start,end,'2026-12'),120);
});

test('deducts selected lunch duration from worked minutes',()=>{
 const start='2026-11-01T08:00:00+07:00',end='2026-11-01T17:00:00+07:00';
 assert.equal(netShiftMinutes(start,end,60),480);
 assert.equal(netShiftMinutes(start,end,90),450);
 assert.equal(netShiftMinutes(start,end),540);
 assert.equal(monthMinutes('2026-11-01',start,end,'2026-11',60),480);
});
test('rejects invalid breaks and permits a zero net shift',()=>{
 const start='2026-11-01T08:00:00+07:00',end='2026-11-01T09:00:00+07:00';
 for(const value of [-1,61,0.5,NaN,Infinity])assert.throws(()=>netShiftMinutes(start,end,value));
 assert.equal(netShiftMinutes(start,end,60),0);
});
test('allocates a lunch deduction across month boundaries exactly once',()=>{
 const start='2026-11-30T23:00:00+07:00',end='2026-12-01T02:00:00+07:00';
 const november=monthMinutes('2026-11-30',start,end,'2026-11',45);
 const december=monthMinutes('2026-11-30',start,end,'2026-12',45);
 assert.equal(november,45);assert.equal(december,90);assert.equal(november+december,135);
 assert.equal(monthMinutes('2026-11-30',start,end,'2026-10',45),0);
});

test('a sub-minute shift produces zero payable minutes',()=>{
 const start='2026-11-01T08:00:00+07:00',end='2026-11-01T08:00:30+07:00';
 assert.equal(netShiftMinutes(start,end,0),0);
 assert.equal(monthMinutes('2026-11-01',start,end,'2026-11',0),0);
});

test('attendance rounds checkin within ten minutes and checkout to the nearest half-hour',()=>{
 const d=(time:string)=>`2026-11-01T${time}+07:00`;
 assert.equal(payableShiftMinutes(d('08:10:00'),d('11:20:00')),210);
 assert.equal(payableShiftMinutes(d('08:01:00'),d('16:50:00'),60),480);
 assert.equal(payableShiftMinutes(d('08:10:01'),d('11:19:59')),199);
 assert.equal(payableShiftMinutes(d('08:40:00'),d('09:50:00')),90);
 assert.equal(netShiftMinutes(d('08:10:00'),d('11:20:00')),190);
 assert.equal(attendanceBounds(d('08:10:00'),d('11:20:00')).start,Date.parse(d('08:00:00')));
});
test('rounded month allocations conserve credited minutes across midnight',()=>{
 const start='2026-11-30T23:40:00+07:00',end='2026-12-01T00:20:00+07:00';
 assert.equal(monthMinutes('2026-11-30',start,end,'2026-11'),30);
 assert.equal(monthMinutes('2026-11-30',start,end,'2026-12'),30);
});

test('module visibility and approval are required even for a department manager',async()=>{
 const {canAccessModule,restrictedModules}=await import('../lib/module-access.ts');
 const context={ownerAdmin:false,manager:true,demo:false,hidden:false};
 for(const module of restrictedModules){
  assert.equal(canAccessModule(module,context),false);
  assert.equal(canAccessModule(module,{...context,status:'pending'}),false);
  assert.equal(canAccessModule(module,{...context,status:'approved'}),true);
  assert.equal(canAccessModule(module,{...context,status:'approved',hidden:true}),false);
  assert.equal(canAccessModule(module,{...context,status:'approved',demo:true}),false);
  assert.equal(canAccessModule(module,{...context,ownerAdmin:true,hidden:true}),true);
 }
 assert.equal(canAccessModule('payroll-team',context),true);
});

test('open attendance remains active across day and month boundaries',()=>{
 const closed={day:'2026-12-01',end:'2026-12-01T08:00:00+07:00'};
 const overnight={day:'2026-11-30',end:null};
 assert.equal(findOpenAttendance([closed,overnight]),overnight);
 assert.equal(findOpenAttendance([closed]),undefined);
});

test('expected checkout is required, timezone-qualified, after checkin and at most 24h away',async()=>{
 const {expectedCheckout}=await import('../lib/attendance-approval.ts');
 const start='2026-11-30T08:00:00+07:00';
 assert.equal(expectedCheckout('2026-11-30T17:00:00+07:00',start),'2026-11-30T10:00:00.000Z');
 for(const value of [undefined,'bad','2026-11-30T17:00','2026-11-30T08:00:00+07:00','2026-12-01T08:01:00+07:00'])assert.throws(()=>expectedCheckout(value,start));
 assert.equal(expectedCheckout('2026-12-01T08:00:00+07:00',start),'2026-12-01T01:00:00.000Z');
});
test('checkout approval uses raw timestamps with an exact 15 minute grace period',async()=>{
 const {checkoutApproval}=await import('../lib/attendance-approval.ts');
 const expected='2026-11-30T17:00:00+07:00';
 assert.equal(checkoutApproval(expected,'2026-11-30T17:15:00+07:00','').approvalStatus,'approved');
 assert.throws(()=>checkoutApproval(expected,'2026-11-30T17:15:01+07:00',' '),/LATE_REASON_REQUIRED/);
 assert.deepEqual(checkoutApproval(expected,'2026-11-30T17:15:01+07:00',' Hoàn tất công việc '),{approvalStatus:'pending',lateReason:'Hoàn tất công việc'});
 assert.equal(checkoutApproval(null,'2026-11-30T17:30:00+07:00','').approvalStatus,'approved');
});
test('overnight late checkout remains pending across month boundaries',async()=>{
 const {checkoutApproval}=await import('../lib/attendance-approval.ts');
 assert.equal(checkoutApproval('2026-12-01T00:00:00+07:00','2026-11-30T17:16:00Z','Hoàn tất bàn giao').approvalStatus,'pending');
});
test('pending and rejected shifts hold the entire employee workday, approval restores pay',async()=>{
 const {payableAttendance}=await import('../lib/attendance-approval.ts');
 const rows=[{id:'am',userId:'a',day:'2026-11-30',approvalStatus:'approved'},{id:'pm',userId:'a',day:'2026-11-30',approvalStatus:'pending'},{id:'other-person',userId:'b',day:'2026-11-30'},{id:'other-day',userId:'a',day:'2026-11-29'}];
 assert.deepEqual(payableAttendance(rows).map(row=>row.id),['other-person','other-day']);
 rows[1].approvalStatus='rejected';assert.equal(payableAttendance(rows).length,2);
 rows[1].approvalStatus='approved';assert.equal(payableAttendance(rows).length,4);
});
test('pending day earns neither hourly nor fixed session wages',async()=>{
 const {attendanceShiftPay}=await import('../lib/attendance-rates.ts');
 const shift={id:'am',userId:'a',day:'2026-11-30',start:'2026-11-30T08:00:00+07:00',end:'2026-11-30T12:00:00+07:00',breakMinutes:0,payBasis:'session',payRate:500000,approvalStatus:'approved'};
 const late={...shift,id:'pm',start:'2026-11-30T13:00:00+07:00',end:'2026-11-30T18:00:00+07:00',approvalStatus:'pending'};
 assert.equal(attendanceShiftPay([shift,late],'2026-11',32000).total,0);
 assert.equal(attendanceShiftPay([shift,{...late,approvalStatus:'approved'}],'2026-11',32000).total,1000000);
});

test('checkin rounds in both directions only within inclusive ten-minute windows',()=>{
 const d=(time:string)=>`2026-11-01T${time}+07:00`;
 for(const [raw,credited] of [['07:50:00','08:00:00'],['08:10:00','08:00:00'],['08:20:00','08:30:00'],['08:40:00','08:30:00'],['08:10:01','08:10:01'],['08:19:59','08:19:59']]){
  assert.equal(attendanceBounds(d(raw),d('17:00:00')).start,Date.parse(d(credited)));
 }
});
test('checkout uses nearest half-hour with exact quarter-hour ties to the previous mark',()=>{
 const d=(time:string)=>`2026-11-01T${time}+07:00`;
 for(const [raw,credited] of [['17:15:00','17:00:00'],['17:15:01','17:30:00'],['17:20:00','17:30:00'],['17:45:00','17:30:00'],['17:45:01','18:00:00']]){
  assert.equal(attendanceBounds(d('08:00:00'),d(raw)).end,Date.parse(d(credited)));
 }
});
test('rounding short shifts and lunch deductions never creates negative paid hours',()=>{
 const d=(time:string)=>`2026-11-01T${time}+07:00`;
 assert.equal(payableShiftMinutes(d('08:14:00'),d('08:15:00')),0);
 assert.equal(monthMinutes('2026-11-01',d('08:14:00'),d('08:15:00'),'2026-11'),0);
 assert.equal(payableShiftMinutes(d('08:20:00'),d('08:45:00'),20),0);
});
test('new rounding conserves paid minutes across month boundaries with lunch',()=>{
 const start='2026-11-30T23:50:00+07:00',end='2026-12-01T00:45:00+07:00';
 assert.equal(payableShiftMinutes(start,end,15),15);
 assert.equal(monthMinutes('2026-11-30',start,end,'2026-11',15),0);
 assert.equal(monthMinutes('2026-11-30',start,end,'2026-12',15),15);
});
