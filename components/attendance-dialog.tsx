'use client';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
export default function AttendanceDialog({title,busy=false,onClose,children,expandable=false}:{expandable?:boolean;title:string;busy?:boolean;onClose:()=>void;children:ReactNode}){
 const [expanded,setExpanded]=useState(false);
 const ref=useRef<HTMLDialogElement>(null),titleId=useId();
 useEffect(()=>{const dialog=ref.current;dialog?.showModal();const previous=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{dialog?.close();document.body.style.overflow=previous}},[]);
 return <dialog ref={ref} className="attendance-dialog" style={expanded?{width:'calc(100vw - 24px)',maxWidth:'none',height:'calc(100dvh - 24px)',maxHeight:'calc(100dvh - 24px)'}:undefined} aria-labelledby={titleId} onCancel={event=>{event.preventDefault();if(!busy)onClose()}}><header><h2 id={titleId}>{title}</h2><div style={{display:'flex',gap:8}}>{expandable&&<button type="button" className="btn" aria-pressed={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Thu nhỏ':'Phóng to'}</button>}<button type="button" className="btn" aria-label="Đóng form" disabled={busy} onClick={onClose}>Đóng</button></div></header>{children}</dialog>;
}
