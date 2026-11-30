import {validDay} from './personal-workspace.ts';
import {localDay} from './attendance.ts';
export function bulkSalaryInput(body:any){
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(!body||!uuid.test(body.departmentId)||!/^20\d{2}-(0[1-9]|1[0-2])$/.test(body.period)||!['advance','salary','full'].includes(body.mode)||!validDay(body.paidAt)||body.paidAt>localDay()||typeof body.note!=='string'||body.note.length>1000||!Array.isArray(body.items)||!body.items.length||body.items.length>100)throw Error('INVALID_BULK_PAYMENT');
 const recipients=new Set(),batches=new Set();
 const items=body.items.map((item:any)=>{if(!item||!uuid.test(item.recipientId)||!uuid.test(item.batchId)||recipients.has(item.recipientId)||batches.has(item.batchId)||!Number.isSafeInteger(item.amount)||item.amount<=0||item.amount>1e12)throw Error('INVALID_BULK_PAYMENT');recipients.add(item.recipientId);batches.add(item.batchId);return {recipientId:item.recipientId,batchId:item.batchId,amount:item.amount}}).sort((a:any,b:any)=>a.recipientId.localeCompare(b.recipientId));
 return {departmentId:body.departmentId,period:body.period,mode:body.mode,paidAt:body.paidAt,note:body.note.trim(),items};
}
