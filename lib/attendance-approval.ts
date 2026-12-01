export type ApprovalShift={userId?:string;day:string;approvalStatus?:string|null;end?:string|null};
export function expectedCheckout(value:unknown,start:string){
 if(typeof value!=='string'||!/(?:Z|[+-]\d{2}:\d{2})$/.test(value))throw Error('EXPECTED_END_REQUIRED');
 const time=Date.parse(value),from=Date.parse(start);
 if(!Number.isFinite(time)||!Number.isFinite(from)||time<=from||time-from>86400000)throw Error('INVALID_EXPECTED_END');
 return new Date(time).toISOString();
}
export function checkoutLate(expected:string|null|undefined,end:string){return !!expected&&Date.parse(end)-Date.parse(expected)>15*60000}
export function checkoutApproval(expected:string|null|undefined,end:string,reason:unknown){
 const late=checkoutLate(expected,end),note=typeof reason==='string'?reason.trim():'';
 if(note.length>1000||late&&!note)throw Error('LATE_REASON_REQUIRED');
 return {approvalStatus:late?'pending':'approved',lateReason:late?note:''};
}
// A late shift awaiting approval holds attendance pay for that employee's whole workday.
export function payableAttendance<T extends ApprovalShift>(rows:T[]):T[]{
 const key=(row:T)=>(row.userId||'')+':'+row.day;
 const blocked=new Set(rows.filter(row=>row.approvalStatus==='pending'||row.approvalStatus==='rejected').map(key));
 return rows.filter(row=>!blocked.has(key(row)));
}
