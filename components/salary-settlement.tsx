'use client';
import {actionFetch} from '../lib/action-feedback';
import {useEffect,useState} from 'react';
import FormDialog from './attendance-dialog';
import {localDay} from '../lib/attendance';
import type {PayrollReportRow} from '../lib/payroll-report';
async function departmentRequest(path:string,method='GET',body?:object){const res=await actionFetch('/api/'+path,{method,cache:'no-store',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});if(!res.ok)throw Error('Không thực hiện được. Kiểm tra quyền phòng ban và thử lại.');return (await res.json()).data}
export default function SalarySettlement({row,onClose,onSaved,canEditAdvance}:{canEditAdvance:boolean;row:PayrollReportRow;onClose:()=>void;onSaved:()=>void}){
 const [amount,setAmount]=useState(Math.max(0,row.balance)),[kind,setKind]=useState('salary'),[paidAt,setPaidAt]=useState(localDay),[note,setNote]=useState(''),[batchId]=useState(()=>crypto.randomUUID());
 const [history,setHistory]=useState<any[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[voidBatch,setVoidBatch]=useState(''),[voidReason,setVoidReason]=useState('');
 const [advanceEdit,setAdvanceEdit]=useState<{batchId:string;previous:number;value:string;reason:string}|null>(null);
 async function saveAdvance(event:React.FormEvent){
  event.preventDefault();
  if(!advanceEdit||busy)return;
  setBusy(true);setError('');
  try{
   const response=await actionFetch('/api/salary-payments/'+advanceEdit.batchId+'/advance',{
    method:'PATCH',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({amount:Number(advanceEdit.value),expectedAmount:advanceEdit.previous,reason:advanceEdit.reason}),
   });
   if(response.status===409)throw Error('Khoản ứng đã thay đổi hoặc đã bị hủy. Mở lại lịch sử để xem số tiền mới nhất.');
   if(!response.ok)throw Error('Không thể sửa khoản ứng. Kiểm tra số tiền và thử lại.');
   onSaved();
  }catch(err){
   setError(err instanceof Error?err.message:'Không thể sửa khoản ứng.');
  }finally{setBusy(false)}
 }
 useEffect(()=>{departmentRequest('salary-payments?'+new URLSearchParams({employeeId:row.recipientId,departmentId:row.departmentId,period:row.period})).then(setHistory).catch(e=>setError(e.message))},[row.recipientId,row.departmentId,row.period]);
 async function receipt(format:string,batchId:string){setBusy(true);setError('');try{const response=await actionFetch('/api/salary-payment-receipts?'+new URLSearchParams({format,batchId}),{cache:'no-store'});if(!response.ok)throw Error('Không xuất được phiếu.');const url=URL.createObjectURL(await response.blob()),link=document.createElement('a');link.href=url;link.download='Phieu_chi_luong.'+format;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}catch(e:any){setError(e.message)}finally{setBusy(false)}}
 const batches=new Map<string,any>();for(const record of history){const group=batches.get(record.batchId)||{...record,amount:0,periods:[]};group.amount+=record.amount;group.periods.push(record.period);batches.set(record.batchId,group)}
 const money=(value:number)=>value.toLocaleString('vi-VN')+' đ';
 return <FormDialog title="Ghi nhận ứng / trả lương" busy={busy} onClose={onClose}><p><strong>{row.employeeCode} · {row.worker}</strong>{row.departmentName?' · '+row.departmentName:''}</p><p>Kỳ: {row.isConsolidated?row.fromPeriod+' đến '+row.period:row.period} · Còn phải trả: {money(row.balance)}</p>
 <p>Nhập số tiền thực tế đã chi trả. Khoản ứng đã nhập trong bảng lương được tính sẵn, không ghi nhận lại.</p>
 {row.isConsolidated&&<p>Thanh toán được phân bổ cho các kỳ còn nợ, từ tháng cũ nhất trước.</p>}
 <form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{const res=await actionFetch('/api/salary-payments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({batchId,recipientId:row.recipientId,departmentId:row.departmentId,period:row.period,kind,amount,paidAt,note,oldestFirst:!!row.isConsolidated})});if(!res.ok){const json=await res.json();throw Error(json.error?.code==='PAYMENT_EXCEEDS_BALANCE'?'Số thanh toán vượt số lương còn phải trả.':'Không ghi nhận được. Kiểm tra kỳ lương, quyền phòng ban và số tiền.')}onSaved()}catch(e:any){setError(e.message)}finally{setBusy(false)}}} style={{display:'grid',gap:12}}>
 <fieldset disabled={busy} className="salary-settlement-fields"><label>Khoản chi <select value={kind} disabled={!!row.isConsolidated} onChange={e=>setKind(e.target.value)}><option value="salary">Lương đã thanh toán</option>{!row.isConsolidated&&<option value="advance">Ứng thêm cho kỳ này</option>}</select></label>
 <label>Số tiền (đ) <input type="number" required min={1} max={1000000000000} step={1} value={amount} onChange={e=>setAmount(Number(e.target.value))}/></label><label>Ngày chi thực tế <input type="date" required max={localDay()} value={paidAt} onChange={e=>setPaidAt(e.target.value)}/></label><label>Ghi chú <textarea maxLength={1000} value={note} onChange={e=>setNote(e.target.value)}/></label><button className="btn primary" disabled={busy||amount<=0}>{busy?'Đang lưu…':'Lưu ghi nhận'}</button></fieldset>
 </form>{error&&<p role="alert">{error}</p>}<h3>Lịch sử ứng / thanh toán đã ghi nhận</h3>{!batches.size&&<p>Chưa có ghi nhận bổ sung; các khoản ứng đã có trong bảng lương vẫn được tính.</p>}
 {[...batches.values()].map(record=><article className="review-card" key={record.batchId}><p>{record.paidAt} · {record.kind==='advance'?'Ứng lương':'Thanh toán lương'} · {money(record.amount)} · Kỳ {record.periods.join(', ')}</p><p>{record.note}</p>{record.metadata?.corrections?.length>0&&<p>Đã điều chỉnh · Trước khi sửa lần gần nhất: {money(record.metadata.corrections.at(-1).from)}</p>}{record.voided?<p>Đã hủy ghi nhận: {record.voidReason}</p>:<><button className="btn" disabled={busy} onClick={()=>void receipt('xlsx',record.batchId)}>Phiếu chi XLSX</button><button className="btn" disabled={busy} onClick={()=>void receipt('pdf',record.batchId)}>Phiếu chi PDF</button> {canEditAdvance&&record.kind==='advance'&&record.periods.length===1&&(
   <button type="button" className="btn" disabled={busy} onClick={()=>{
    setVoidBatch('');setError('');
    setAdvanceEdit({batchId:record.batchId,previous:record.amount,value:String(record.amount),reason:''});
   }}>Sửa tiền đã ứng</button>
  )}
  {advanceEdit && advanceEdit.batchId===record.batchId&&(
   <form onSubmit={saveAdvance} className="salary-settlement-fields">
    <label>Số tiền ứng đúng (đ) <input type="number" required min={1} max={1e12} step={1}
     value={advanceEdit.value} onChange={e=>setAdvanceEdit({...advanceEdit,value:e.target.value})}/></label>
    <label>Lý do điều chỉnh <input required maxLength={1000} value={advanceEdit.reason}
     onChange={e=>setAdvanceEdit({...advanceEdit,reason:e.target.value})}/></label>
    <button type="submit" className="btn primary" disabled={busy||Number(advanceEdit.value)===advanceEdit.previous||!advanceEdit.reason.trim()}>Lưu số tiền đã sửa</button>
    <button type="button" className="btn" disabled={busy} onClick={()=>setAdvanceEdit(null)}>Hủy sửa</button>
   </form>
  )}
  <button className="btn" disabled={busy} onClick={()=>{setAdvanceEdit(null);setVoidBatch(record.batchId);setVoidReason('')}}>Hủy ghi nhận sai</button>{voidBatch===record.batchId&&<form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{await departmentRequest('salary-payments/'+record.batchId+'/void','POST',{reason:voidReason});onSaved()}catch(e:any){setError(e.message)}finally{setBusy(false)}}}><label>Lý do hủy <input required maxLength={1000} value={voidReason} onChange={e=>setVoidReason(e.target.value)}/></label><button className="btn" disabled={busy}>Xác nhận hủy ghi nhận</button></form>}</>}</article>)}
 </FormDialog>;
}
