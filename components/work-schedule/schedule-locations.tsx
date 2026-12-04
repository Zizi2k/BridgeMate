'use client';
import {workLocationMapUrl} from '../../lib/work-location-map';
import {useState} from 'react';
import {Button} from '../ui/button';
import {Input} from '../ui/input';
import styles from './schedule-locations.module.scss';
type Location={id:string;name:string;address:string;active:number};
export default function ScheduleLocations({locations,busy,onSave}:{locations:Location[];busy:boolean;onSave:(location:{id?:string;name:string;address:string;active:boolean})=>Promise<boolean>}){
 const [open,setOpen]=useState(false),[draft,setDraft]=useState({id:'',name:'',address:'',active:true});
 return <section className={styles.panel}><Button type="button" variant="outline" disabled={busy} onClick={()=>setOpen(!open)} aria-expanded={open}>Quản lý địa điểm làm việc</Button>{open&&<>
 <ul>{locations.map(location=><li key={location.id}><div><a href={workLocationMapUrl(location)} target="_blank" rel="noopener noreferrer"><strong>{location.name}</strong><span>{location.address}</span></a><small>{location.active?'Đang hoạt động':'Ngừng nhận đăng ký'}</small></div><Button type="button" variant="outline" size="small" disabled={busy} onClick={()=>setDraft({...location,active:!!location.active})}>Sửa</Button></li>)}</ul>
 <form className={styles.form} onSubmit={async event=>{event.preventDefault();if(await onSave({...draft,id:draft.id||undefined}))setDraft({id:'',name:'',address:'',active:true})}}>
 <h3>{draft.id?'Sửa địa điểm':'Thêm địa điểm'}</h3>
 <label>Tên địa điểm<Input required maxLength={120} value={draft.name} disabled={busy} onChange={event=>setDraft({...draft,name:event.target.value})}/></label>
 <label>Địa chỉ<Input maxLength={500} value={draft.address} disabled={busy} onChange={event=>setDraft({...draft,address:event.target.value})}/></label>
 <label className={styles.check}><input type="checkbox" checked={draft.active} disabled={busy} onChange={event=>setDraft({...draft,active:event.target.checked})}/>Cho phép nhận đăng ký</label>
 <div className={styles.actions}><Button type="submit" disabled={busy}>{busy?'Đang lưu…':'Lưu địa điểm'}</Button><Button type="button" variant="outline" disabled={busy} onClick={()=>setDraft({id:'',name:'',address:'',active:true})}>Nhập địa điểm mới</Button></div>
 </form></>}</section>;
}
