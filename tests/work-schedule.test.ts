import test from 'node:test';
import assert from 'node:assert/strict';
import {scheduleWeek,addScheduleDays,plannedShift,scheduleOverlaps,scheduleCapacityAllows,validScheduleCapacity,canReopenSchedule,registrationDayPassed} from '../lib/work-schedule.ts';
const now=new Date('2026-11-26T00:00:00Z');
const input={day:'2026-11-30',start:'08:00',end:'17:00',overnight:false,breakMinutes:60,note:'Lắp đặt tại công trình A'};
test('week starts Monday, including Sunday and month/year boundaries',()=>{
 assert.equal(scheduleWeek('2026-11-26'),'2026-11-23');assert.equal(scheduleWeek('2026-11-29'),'2026-11-23');assert.equal(scheduleWeek('2026-11-30'),'2026-11-30');assert.equal(scheduleWeek('2027-01-01'),'2026-12-28');assert.equal(addScheduleDays('2026-12-28',6),'2027-01-03');assert.throws(()=>scheduleWeek('2026-02-30'));
});
test('future shifts are stored in Vietnam time and deduct planned lunch',()=>{
 const row=plannedShift(input,now);assert.equal(row.start,'2026-11-30T01:00:00.000Z');assert.equal(row.end,'2026-11-30T10:00:00.000Z');assert.equal(row.minutes,480);assert.equal(row.note,input.note);
});
test('overnight shifts may cross the selected week boundary',()=>{
 const row=plannedShift({...input,day:'2026-11-29',start:'22:00',end:'06:00',overnight:true,breakMinutes:30},now);assert.equal(row.start,'2026-11-29T15:00:00.000Z');assert.equal(row.end,'2026-11-29T23:00:00.000Z');assert.equal(row.minutes,450);
});
test('past or already-starting shifts cannot be newly registered',()=>{
 assert.throws(()=>plannedShift({...input,day:'2026-11-25'},now),/SCHEDULE_PAST/);assert.throws(()=>plannedShift({...input,day:'2026-11-26',start:'07:00'},now),/SCHEDULE_PAST/);
});
test('rejects invalid dates, time intervals, notes and lunch durations',()=>{
 for(const patch of [{day:'2026-02-30'},{start:'25:00'},{start:'17:00',end:'08:00'},{overnight:'1'},{breakMinutes:-1},{breakMinutes:1000},{breakMinutes:1.5},{note:'x'.repeat(1001)}])assert.throws(()=>plannedShift({...input,...patch},now));
});
test('overlap protection allows adjoining morning/afternoon shifts but rejects shared minutes',()=>{
 const row=plannedShift(input,now);assert.equal(scheduleOverlaps('2026-11-30T10:00:00.000Z','2026-11-30T12:00:00.000Z',[row]),false);assert.equal(scheduleOverlaps('2026-11-30T09:59:00.000Z','2026-11-30T12:00:00.000Z',[row]),true);assert.equal(scheduleOverlaps(row.start,row.end,[row]),true);
});

test('daily quota counts employees once and blocks unconfigured or full days',()=>{
 assert.equal(scheduleCapacityAllows(null,[],'a'),false);
 assert.equal(scheduleCapacityAllows(0,[],'a'),false);
 assert.equal(scheduleCapacityAllows(2,['a'],'b'),true);
 assert.equal(scheduleCapacityAllows(2,['a','a'],'b'),true);
 assert.equal(scheduleCapacityAllows(2,['a','b'],'c'),false);
 assert.equal(scheduleCapacityAllows(2,['a','b'],'a'),true);
 assert.equal(scheduleCapacityAllows(null,['a'],'a'),true);
});
test('daily quota accepts only bounded whole headcounts',()=>{
 for(const value of [0,1,10000])assert.equal(validScheduleCapacity(value),true);
 for(const value of [-1,1.5,10001,NaN,Infinity,'2',null])assert.equal(validScheduleCapacity(value),false);
});

test('schedule requests handle empty and HTML error responses without raw JSON exceptions',async()=>{
 const {readScheduleResponse}=await import('../lib/work-schedule-response.ts');
 for(const body of ['', '<html>Gateway error</html>'])await assert.rejects(()=>readScheduleResponse(new Response(body,{status:405})),/HTTP 405/);
 await assert.rejects(()=>readScheduleResponse(new Response('null')),/không hợp lệ/);
 await assert.rejects(()=>readScheduleResponse(new Response('{}')),/không hợp lệ/);
 assert.deepEqual(await readScheduleResponse(Response.json({data:{saved:true}})),{data:{saved:true}});
 assert.deepEqual(await readScheduleResponse(Response.json({error:{code:'FORBIDDEN'}},{status:403})),{error:{code:'FORBIDDEN'}});
});

 test('closed schedules permit only admin changes, including managers own reservations',async()=>{const {canChangeSchedule,plannedShift}=await import('../lib/work-schedule.ts');assert.equal(canChangeSchedule(false,true,true),false);assert.equal(canChangeSchedule(false,false,true),false);assert.equal(canChangeSchedule(true,false,true),true);assert.equal(canChangeSchedule(false,true,false),true);assert.equal(canChangeSchedule(false,false,false),false);const shift={day:'2026-01-01',start:'08:00',end:'12:00',overnight:false,breakMinutes:0,note:''};assert.throws(()=>plannedShift(shift,new Date('2026-11-30')),/SCHEDULE_PAST/);assert.equal(plannedShift(shift,new Date('2026-11-30'),true).minutes,240)});

test('only owner admin may reopen a closed schedule',()=>{
 assert.equal(canReopenSchedule(false),false);
 assert.equal(canReopenSchedule(true),true);
});
test('today stays available for a future afternoon shift after 08:00',()=>{
 const morning=new Date('2026-11-26T03:00:00Z');
 assert.equal(registrationDayPassed('2026-11-26',morning),false);
 assert.equal(registrationDayPassed('2026-11-25',morning),true);
 assert.equal(registrationDayPassed('2026-11-27',morning),false);
 assert.equal(plannedShift({...input,day:'2026-11-26',start:'13:30'},morning).start,'2026-11-26T06:30:00.000Z');
});

test('managers may delete registrations only within their department, including closed weeks',async()=>{
 const {canDeleteSchedule}=await import('../lib/work-schedule.ts');
 assert.equal(canDeleteSchedule(false,true,true,false,true,false),true);
 assert.equal(canDeleteSchedule(false,true,false,false,false,true),false);
 assert.equal(canDeleteSchedule(false,false,true,false,false,true),false);
 assert.equal(canDeleteSchedule(false,false,true,true,true,true),false);
 assert.equal(canDeleteSchedule(false,false,true,true,false,false),false);
 assert.equal(canDeleteSchedule(false,false,true,true,false,true),true);
 assert.equal(canDeleteSchedule(true,false,false,false,true,false),true);
});
test('work location details require a named location with bounded address length',async()=>{
 const {scheduleLocationInput}=await import('../lib/work-schedule.ts');
 assert.deepEqual(scheduleLocationInput({name:' Cơ sở A ',address:' 123 Nguyễn Trãi '}),{name:'Cơ sở A',address:'123 Nguyễn Trãi'});
 for(const input of [{name:''},{name:' '.repeat(5)},{name:'A'.repeat(121)},{name:'A',address:'x'.repeat(501)}])assert.throws(()=>scheduleLocationInput(input));
});
test('independent location quotas count a repeated employee once per site and day',()=>{
 const a=['one','one'],b=['two'];
 assert.equal(scheduleCapacityAllows(1,a,'three'),false);
 assert.equal(scheduleCapacityAllows(2,b,'three'),true);
 assert.equal(scheduleCapacityAllows(1,a,'one'),true);
 assert.equal(scheduleCapacityAllows(0,[],'one'),false);
});

test('weekly XLSX exports employee summary and full location-based shift details',async()=>{
 const {workScheduleXlsx}=await import('../lib/work-schedule-export.ts');
 const {default:JSZip}=await import('jszip');
 const row={id:'a',userId:'employee',departmentId:'d',locationId:'site-a',day:'2026-11-30',start:'2026-11-30T01:00:00Z',end:'2026-11-30T10:00:00Z',breakMinutes:60,employeeCode:'0001CD',employeeName:'Nguyễn Văn A',note:'Ghi chú\nxuống dòng'};
 const bytes=await workScheduleXlsx('2026-11-30',[row,{...row,id:'b',locationId:'site-b',day:'2026-12-01',start:'2026-12-01T01:00:00Z',end:'2026-12-01T05:00:00Z',breakMinutes:0}],[{id:'site-a',name:'Cơ sở A',address:'123 Nguyễn Trãi'},{id:'site-b',name:'Cơ sở B',address:'456 Lê Lợi'}],[{id:'d',name:'Ban kỹ thuật'}]);
 const zip=await JSZip.loadAsync(bytes),book=await zip.file('xl/workbook.xml')!.async('string');
 assert.match(book,/Tong_hop_tuan/);assert.match(book,/Chi_tiet_dang_ky/);assert.match(book,/localSheetId="1"/);
 const summary=await zip.file('xl/worksheets/sheet1.xml')!.async('string'),details=await zip.file('xl/worksheets/sheet2.xml')!.async('string');
 assert.match(summary,/0001CD/);assert.match(summary,/Cơ sở A/);assert.match(summary,/Cơ sở B/);assert.match(summary,/<c r="H6"[^>]*><v>12<\/v>/);
 assert.match(details,/123 Nguyễn Trãi/);assert.match(details,/456 Lê Lợi/);assert.match(details,/Ghi chú\nxuống dòng/);assert.match(details,/ySplit="5"/);assert.match(details,/orientation="landscape"/);assert.match(details,/autoFilter ref="A5:M7"/);
});
test('weekly XLSX preserves overnight Vietnam dates and treats notes as literal text',async()=>{
 const {workScheduleXlsx}=await import('../lib/work-schedule-export.ts');
 const {default:JSZip}=await import('jszip');
 const row={id:'a',userId:'employee',departmentId:'d',day:'2026-11-30',start:'2026-11-30T15:00:00Z',end:'2026-11-30T23:00:00Z',breakMinutes:30,employeeCode:'0001CD',employeeName:'Nguyễn Văn A',note:'=HYPERLINK("https://example.com")'};
 const zip=await JSZip.loadAsync(await workScheduleXlsx('2026-11-30',[row],[],[{id:'d',name:'Ban A'}]));
 const details=await zip.file('xl/worksheets/sheet2.xml')!.async('string');
 assert.match(details,/30\/11\/2026, 22:00/);assert.match(details,/01\/12\/2026, 06:00/);
 assert.match(details,/Địa điểm chung/);assert.match(details,/=HYPERLINK/);assert.doesNotMatch(details,/<f>/);
});
test('weekly XLSX omits shifts outside the selected week and reports empty selection',async()=>{
 const {workScheduleXlsx}=await import('../lib/work-schedule-export.ts');
 const row={id:'a',userId:'employee',departmentId:'d',day:'2026-11-29',start:'2026-11-29T01:00:00Z',end:'2026-11-29T10:00:00Z',breakMinutes:60,employeeCode:'0001CD',employeeName:'Nguyễn Văn A',note:''};
 await assert.rejects(()=>workScheduleXlsx('2026-11-30',[row],[],[]),/NO_SCHEDULE/);
 await assert.rejects(()=>workScheduleXlsx('2026-12-01',[row],[],[]),/INVALID_WEEK/);
});

 test('work locations open Google Maps using the configured address or name',async()=>{
 const {workLocationMapUrl}=await import('../lib/work-location-map.ts');
 const address='123 Đồng Khởi, Biên Hòa';
 const url=new URL(workLocationMapUrl({name:'Văn phòng',address}));
 assert.equal(url.origin,'https://www.google.com');
 assert.equal(url.searchParams.get('api'),'1');
 assert.equal(url.searchParams.get('query'),address);
 assert.equal(new URL(workLocationMapUrl({name:'Cơ sở Huỳnh Gia',address:' '})).searchParams.get('query'),'Cơ sở Huỳnh Gia');
 });
