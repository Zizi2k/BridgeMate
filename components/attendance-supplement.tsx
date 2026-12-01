'use client';
import AttendanceDialog from './attendance-dialog';
import EmployeePicker from './employee-picker';
import AttendancePhotoPicker from './attendance-photo-picker';
import {useEffect,useState} from 'react';
import {evidencePayload} from './attendance-evidence';
import {historicalAttendance} from '../lib/attendance-supplement';
import styles from './attendance-supplement.module.scss';
import {Button} from './ui/button';
import {actionFetch} from '../lib/action-feedback';
import {localDay} from '../lib/attendance';
const yesterday=()=>new Date(Date.parse(localDay()+'T00:00:00Z')-86400000).toISOString().slice(0,10);
export default function AttendanceSupplement({employees,busy,onSave,onEditExisting}:{onEditExisting?:(row:any)=>void;employees:{userId:string;name:string;code:string}[];busy:boolean;onSave:(body:object)=>Promise<void>}){
 const [kind,setKind]=useState('regular'),[workLabel,setWorkLabel]=useState('');
 const [photo,setPhoto]=useState<File|null>(null),[preparing,setPreparing]=useState(false),[error,setError]=useState('');
 const [open,setOpen]=useState(false),[userId,setUserId]=useState(''),[day,setDay]=useState(yesterday),[start,setStart]=useState('08:00'),[end,setEnd]=useState('17:00'),[overnight,setOvernight]=useState(false),[rest,setRest]=useState(0),[reason,setReason]=useState('');
 const [existing,setExisting]=useState<any>(null);
 useEffect(()=>{let active=true;setExisting(null);if(open&&userId&&day&&kind==='regular'){void actionFetch('/api/attendance?period='+day.slice(0,7),{cache:'no-store'}).then(async response=>{if(!response.ok)return;const payload=await response.json();if(active)setExisting(payload.data?.rows?.find((row:any)=>row.userId===userId&&row.day===day&&row.kind!=='other')||null)}).catch(()=>{});}return()=>{active=false}},[open,userId,day,kind]);
 return <section className={styles.section}><Button variant="outline" type="button" disabled={busy} onClick={()=>{setError('');setOpen(true)}}>Chấm công bổ sung</Button>
 {open&&<AttendanceDialog expandable title="Chấm công bổ sung" busy={busy||preparing} onClose={()=>setOpen(false)}><form onSubmit={async e=>{e.preventDefault();setPreparing(true);setError('');try{const body={userId,day,start,end,overnight,kind,workLabel,breakMinutes:Math.round(rest*60),reason};historicalAttendance(body);await onSave({...body,...photo?{photo:await evidencePayload(photo)}:{}});setOpen(false);setPhoto(null);setReason('')}catch(error){setError(error instanceof Error?({INVALID_PAST_ATTENDANCE:'Chọn ngày trước hôm nay; giờ ra phải kết thúc trước thời điểm hiện tại.',INVALID_SHIFT:'Giờ ra phải sau giờ vào. Nếu qua đêm, hãy chọn giờ ra thuộc ngày hôm sau.',INVALID_BREAK:'Thời gian nghỉ phải là số phút nguyên và không vượt thời lượng ca.',VALIDATION:'Vui lòng nhập lý do bổ sung.'} as Record<string,string>)[error.message]||error.message:'Không lưu được chấm công')}finally{setPreparing(false)}}} className={styles.form}>
 <p>Ca thường chỉ thêm ngày chưa có chấm công thường. Ca khác/ngoài giờ được thêm trong cùng ngày nếu không chồng giờ. Quản lý bổ sung cho nhân viên thuộc phòng ban mình; có thể đính kèm ảnh ban đầu khi bổ sung, không bắt buộc. Việc bổ sung không yêu cầu vị trí hiện tại.</p>
 <EmployeePicker employees={employees} value={userId} onChange={employee=>setUserId(employee?.userId||'')} disabled={busy||preparing}/>
 <label>Loại ca bổ sung <select value={kind} disabled={busy} onChange={event=>setKind(event.target.value)}><option value="regular">Chấm công thường</option><option value="other">Công khác / ngoài giờ</option></select></label>{kind==='other'&&<label>Tên công việc khác <input value={workLabel} required maxLength={180} onChange={event=>setWorkLabel(event.target.value)}/></label>}
 <label>Ngày cần bổ sung <input type="date" required max={yesterday()} value={day} onChange={e=>setDay(e.target.value)}/></label>
 {existing&&<div role="status"><p>Nhân viên đã có ca thường trong ngày này. Mở bản ghi để bổ sung giờ ra hoặc sửa thông tin; công việc riêng hãy chọn Công khác / ngoài giờ.</p>{onEditExisting&&<Button type="button" variant="outline" disabled={busy||preparing} onClick={()=>{setOpen(false);onEditExisting(existing)}}>Sửa chấm công đã có</Button>}</div>}
 <label>Giờ vào <input type="time" required value={start} onChange={e=>setStart(e.target.value)}/></label><label>Giờ ra <input type="time" required value={end} onChange={e=>setEnd(e.target.value)}/></label>
 <label><input type="checkbox" checked={overnight} onChange={e=>setOvernight(e.target.checked)}/> Giờ ra thuộc ngày hôm sau</label>
 <label>Nghỉ trưa (giờ) <input type="number" required min={0} max={24} step={0.25} value={rest} onChange={e=>setRest(Number(e.target.value))}/></label>
 <label>Lý do bổ sung <textarea required maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)}/></label>
 <AttendancePhotoPicker files={photo?[photo]:[]} onChange={files=>setPhoto(files[0]||null)} disabled={busy||preparing} onPreparingChange={setPreparing} label="Ảnh chấm công bù (không bắt buộc)"/>{error&&<p role="alert">{error}</p>}
 <Button type="submit" variant="primary" disabled={busy||preparing||!userId||!!existing}>{busy||preparing?'Đang lưu…':'Lưu chấm công bổ sung'}</Button></form></AttendanceDialog>}
 </section>;
}
