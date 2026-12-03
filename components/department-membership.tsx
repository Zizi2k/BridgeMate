'use client';

import {useState} from 'react';
import {Button} from './ui/button';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from './ui/select';
import FormDialog from './attendance-dialog';
import {departmentRequest,type Department} from './departments';
import styles from './department-membership.module.scss';

export type Membership={id:string;name?:string;status:string};
export function DepartmentChoices({departments,selected,onChange,disabled=false}:{departments:Department[];selected:string[];onChange:(ids:string[])=>void;disabled?:boolean}){
 return <div className={styles.choices} role="group" aria-label="Chọn các phòng ban">{departments.map(row=><Button key={row.id} type="button" variant={selected.includes(row.id)?'primary':'outline'} aria-pressed={selected.includes(row.id)} disabled={disabled} onClick={()=>onChange(selected.includes(row.id)?selected.filter(id=>id!==row.id):[...selected,row.id])}>{row.name}</Button>)}</div>;
}
export default function DepartmentMembership({memberships,active,onChanged}:{memberships:Membership[];active:string;onChanged:()=>Promise<void>}){
 const [open,setOpen]=useState(false),[departments,setDepartments]=useState<Department[]>([]),[selected,setSelected]=useState<string[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const approved=memberships.filter(row=>row.status==='approved');
 async function switchTo(id:string){setBusy(true);setError('');try{await departmentRequest('departments/active','POST',{departmentId:id});await onChanged()}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 async function show(){setBusy(true);setError('');try{setDepartments(await departmentRequest('departments'));setSelected(memberships.map(row=>row.id));setOpen(true)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 async function save(){setBusy(true);setError('');try{await departmentRequest('departments/select','POST',{departmentIds:selected});await onChanged();setOpen(false)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 return <section className={styles.panel} aria-label="Phòng ban của tôi"><label className={styles.field}><span>Ban đang làm việc</span><Select items={approved.map(row=>({value:row.id,label:row.name||row.id}))} value={approved.some(row=>row.id===active)?active:null} onValueChange={id=>{if(id)void switchTo(id)}}><SelectTrigger disabled={busy||!approved.length} aria-label="Ban đang làm việc"><SelectValue placeholder="Chờ admin duyệt ban"/></SelectTrigger><SelectContent>{approved.map(row=><SelectItem key={row.id} value={row.id}>{row.name||row.id}</SelectItem>)}</SelectContent></Select></label><Button variant="outline" disabled={busy} onClick={()=>void show()}>Chọn thêm ban</Button>{memberships.some(row=>row.status==='pending')&&<span>Đang có ban chờ admin duyệt</span>}{error&&<p role="alert">{error}</p>}{open&&<FormDialog title="Đăng ký tham gia các ban" busy={busy} onClose={()=>setOpen(false)}>{error&&<p role="alert">{error}</p>}<p>Các ban mới cần được admin duyệt. Ban đã duyệt được giữ nguyên.</p><DepartmentChoices departments={departments} selected={selected} onChange={setSelected} disabled={busy}/><Button disabled={busy||!selected.length} onClick={()=>void save()}>Gửi yêu cầu</Button></FormDialog>}</section>;
}
