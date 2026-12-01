'use client';
import {useState} from 'react';
import AttendanceDialog from './attendance-dialog';
import {Button} from './ui/button';
import {Input} from './ui/input';
import styles from './attendance-clock-dialog.module.scss';
const local=(value:string)=>new Date(Date.parse(value)+7*3600000).toISOString().slice(0,16);
export default function AttendanceReview({row,busy,message,onClose,onSave}:{row:any;busy:boolean;message:string;onClose:()=>void;onSave:(body:object)=>void}){
 const [expected,setExpected]=useState(row.expectedEnd?local(row.expectedEnd):''),[note,setNote]=useState(''),[decision,setDecision]=useState(row.end?'approve':'adjust');
 return <AttendanceDialog title="Duyệt / điều chỉnh ngày công" busy={busy} onClose={onClose}><form className={styles.form} onSubmit={event=>{event.preventDefault();onSave({decision,note,...expected?{expectedEnd:expected+':00+07:00'}:{}})}}>
 <p>Ngày {row.day} · Trạng thái: {row.approvalStatus==='pending'?'Chờ duyệt':row.approvalStatus==='rejected'?'Không duyệt':'Đã duyệt'}</p>
 <p>Lý do ra muộn: {row.lateReason||'Không có'}</p>
 <label className={styles.field}>Giờ ra dự kiến<Input type="datetime-local" value={expected} onChange={event=>setExpected(event.target.value)} disabled={busy}/></label>
 <label className={styles.field}>Quyết định<select value={decision} onChange={event=>setDecision(event.target.value)} disabled={busy}><option value="approve" disabled={!row.end}>Duyệt tính công và cập nhật lương</option><option value="reject" disabled={!row.end}>Không duyệt tính công</option><option value="adjust">Chỉ điều chỉnh giờ dự kiến</option></select></label>
 <label className={styles.field}>Ghi chú / lý do điều chỉnh<textarea required maxLength={1000} value={note} onChange={event=>setNote(event.target.value)} disabled={busy}/></label>
 {message&&<p role="alert">{message}</p>}
 <Button type="submit" disabled={busy||!note.trim()||!row.end&&decision!=='adjust'}>Lưu quyết định</Button>
 </form></AttendanceDialog>;
}
