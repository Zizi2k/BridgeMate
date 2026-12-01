'use client';
import {useEffect,useState} from 'react';
import {actionFetch} from '../lib/action-feedback';
import {Button} from './ui/button';
import {Input} from './ui/input';
import styles from './management-commission-editor.module.scss';
export default function ManagementCommissionEditor({departments,onSaved}:{departments:{id:string;name:string}[];onSaved:()=>void}){
 const [departmentId,setDepartmentId]=useState(''),[enabled,setEnabled]=useState(false),[rate,setRate]=useState(0),[busy,setBusy]=useState(false),[ready,setReady]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{let active=true;setReady(false);setMessage('');if(departmentId)void actionFetch('/api/management-commission?departmentId='+encodeURIComponent(departmentId),{cache:'no-store'}).then(async response=>{if(!response.ok)throw Error('Không tải được cấu hình');const data=(await response.json()).data;if(active){setEnabled(data.enabled);setRate(data.hourlyFee);setReady(true)}}).catch(error=>{if(active)setMessage(error.message)});return()=>{active=false}},[departmentId]);
 return <details className={styles.panel}><summary>Hoa hồng quản lý — chỉ admin</summary><form onSubmit={async event=>{event.preventDefault();setBusy(true);setMessage('');try{const response=await actionFetch('/api/management-commission',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({departmentId,enabled,hourlyFee:rate})});if(!response.ok)throw Error('Không lưu được. Số tiền phải là số nguyên từ 0 đến 1 tỷ.');setMessage('Đã lưu. Lương cũ và mới được tính theo cấu hình này; tiền đã ứng / trả được giữ nguyên.');onSaved()}catch(error){setMessage(error instanceof Error?error.message:'Không lưu được')}finally{setBusy(false)}}}>
 <label>Phòng ban<select required disabled={busy} value={departmentId} onChange={event=>setDepartmentId(event.target.value)}><option value="">Chọn phòng ban</option>{departments.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
 <label className={styles.check}><input type="checkbox" checked={enabled} disabled={!ready||busy} onChange={event=>setEnabled(event.target.checked)}/>Bật hoa hồng quản lý cho phòng ban</label>
 <label>Hoa hồng mỗi giờ công (đ)<Input type="number" min={0} max={1e9} step={1} required disabled={!ready||busy} value={rate} onChange={event=>setRate(Number(event.target.value))}/></label>
 <p>Ví dụ 32.000đ/giờ − 2.000đ/giờ = 30.000đ/giờ cho nhân viên. Tổng chi phí vẫn 32.000đ/giờ. Áp dụng cả kỳ cũ; khoản trừ tối đa bằng lương của kỳ để không tạo lương âm. Chỉ admin xem cấu hình và hoa hồng.</p>
 <Button type="submit" disabled={!ready||busy}>{busy?'Đang lưu…':'Lưu cấu hình'}</Button>{message&&<p role="status">{message}</p>}
 </form></details>;
}
