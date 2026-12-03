import {attendanceDepartments} from './department-membership.ts';
import {payableAttendance} from './attendance-approval.ts';
import {attendanceShiftPay} from './attendance-rates.ts';
import {priceApprovedReplacements,type WorkDetail} from './daily-work.ts';
import {createHash} from 'node:crypto';
import {and,eq,lt} from 'drizzle-orm';
import {getDb} from '../db/index.ts';
import {attendanceEntries,employeeAssignments,payrollEntries,accountDepartments} from '../db/schema.ts';
import {localDay,monthMinutes,ATTENDANCE_ROUNDING_VERSION} from './attendance.ts';
export async function attendancePayroll(period:string,commit=false,onlyMissing=false,departmentId?:string,employeeId?:string,keepRate=false){
 const db=getDb();
 const employees=await db.select().from(employeeAssignments);
 const memberships=await db.select().from(accountDepartments).where(eq(accountDepartments.status,'approved'));
 const result:Array<Record<string,any>>=[];
 for(const employee of employees){
  if(employeeId&&employee.userId!==employeeId)continue;
  const priorEntries=await db.select({departmentId:attendanceEntries.departmentId}).from(attendanceEntries).where(eq(attendanceEntries.userId,employee.userId));
  const departmentIds=attendanceDepartments(employee.userId,memberships,priorEntries);
  for(const employeeDepartment of departmentIds){
  if(departmentId&&employeeDepartment!==departmentId)continue;
  await db.transaction(async tx=>{
  const [freshEmployee]=await tx.select().from(employeeAssignments).where(eq(employeeAssignments.userId,employee.userId)).for('update');if(!freshEmployee)return;
  const entries=await tx.select().from(attendanceEntries).where(and(eq(attendanceEntries.userId,employee.userId),eq(attendanceEntries.departmentId,employeeDepartment),lt(attendanceEntries.day,period+'-32')));
  const shifts=payableAttendance(entries).filter(row=>row.userId===employee.userId&&row.end);
  const minutes=shifts.reduce((sum,row)=>sum+monthMinutes(row.day,row.start,row.end!,period,row.breakMinutes),0);
  const legacyId=createHash('sha256').update('attendance:'+employee.userId+':'+period).digest('hex').slice(0,36);
  const [legacy]=await tx.select().from(payrollEntries).where(eq(payrollEntries.id,legacyId));
  const id=legacy&&((legacy.data as any).departmentId||employeeDepartment)===employeeDepartment?legacyId:createHash('sha256').update('attendance:'+employee.userId+':'+period+':'+employeeDepartment).digest('hex').slice(0,36);
  const [existing]=await tx.select().from(payrollEntries).where(eq(payrollEntries.id,id));
  if(!existing&&!shifts.some(row=>monthMinutes(row.day,row.start,row.end!,period,row.breakMinutes)>0))return;
  const previous=(existing?.data||{}) as Record<string,any>;
  const payrollDepartment=previous.departmentId||employeeDepartment;
  if(departmentId&&payrollDepartment!==departmentId)return;
  const workRows=await tx.select().from(payrollEntries).where(eq(payrollEntries.scopeId,'team:daily-work'));
  const works=workRows.filter(row=>{const d=row.data as any;return d.recipientId===employee.userId&&d.period===period&&d.departmentId===payrollDepartment});
  if(onlyMissing&&existing&&previous.roundingVersion===ATTENDANCE_ROUNDING_VERSION&&previous.syncedAt&&entries.every(row=>row.updatedAt<=previous.syncedAt)&&works.every(row=>(row.data as any).updatedAt<=previous.syncedAt))return;
  const rate=(onlyMissing||keepRate)&&existing?previous.rate:freshEmployee.rate;
  const priced=attendanceShiftPay(shifts,period,rate);
  const total=priced.total+(previous.commission||0);
  const data={work:'Chấm công tháng '+period,worker:employee.name,period,recipientId:employee.userId,employeeCode:employee.code,
   departmentId:payrollDepartment,mode:'hour',rate,hours:minutes/60,workDate:'',start:'',end:'',plan:'',advance:previous.advance||0,revenue:previous.revenue||0,
   commission:previous.commission||0,workDetails:priced.details,total,balance:total-(previous.advance||0),profit:(previous.revenue||0)-total,source:'attendance',roundingVersion:ATTENDANCE_ROUNDING_VERSION,syncedAt:new Date().toISOString()};
  if(commit)await tx.insert(payrollEntries).values({id,scopeId:'team:attendance',data}).onDuplicateKeyUpdate({set:{data}});
  const blockedDays=new Set(entries.filter(row=>row.approvalStatus==='pending'||row.approvalStatus==='rejected').map(row=>row.day));
  const details=priceApprovedReplacements(works.map(row=>(row.data as any).workDetails[0] as WorkDetail).sort((a,b)=>a.id.localeCompare(b.id)),rate,blockedDays);
  if(commit)for(const work of works){const old=work.data as any,detail=details.find(item=>item.id===work.id)!;await tx.update(payrollEntries).set({data:{...old,total:detail.amount,balance:detail.amount,profit:-detail.amount,workDetails:[detail]}}).where(eq(payrollEntries.id,work.id))}
  result.push({...data,id,total:data.total+details.reduce((sum,item)=>sum+item.amount,0),balance:data.total+details.reduce((sum,item)=>sum+item.amount,0)-data.advance,hours:data.hours+details.filter(item=>item.kind==='extra').reduce((sum,item)=>sum+item.minutes/60,0),workDetails:[...priced.details,...details]});
  });
  }
 }
 return result;
}
export async function closeAttendanceMonths(departmentId?:string,employeeId?:string,includeCurrent=false){
 const rows=await getDb().select({day:attendanceEntries.day}).from(attendanceEntries);
 const workRows=await getDb().select().from(payrollEntries).where(eq(payrollEntries.scopeId,'team:daily-work'));
 const current=localDay().slice(0,7);
 const periods=rows.flatMap(row=>{const start=row.day.slice(0,7);const next=new Date(row.day+'T00:00:00Z');next.setUTCDate(next.getUTCDate()+1);return [start,next.toISOString().slice(0,7)]});
 for(const period of [...new Set([...periods,...workRows.map(row=>(row.data as any).period as string)])].filter(period=>includeCurrent?period<=current:period<current))await attendancePayroll(period,true,true,departmentId,employeeId);
}
