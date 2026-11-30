'use client';
import {useEffect,useId,useState} from 'react';
import {vietQrBanks} from '../lib/vietqr-banks';
import {payrollQr} from '../lib/payroll-qr';
import {actionFetch} from '../lib/action-feedback';
import styles from './account-bank.module.css';
import type {AccountBank} from '../lib/account-bank';
export function BankFields({initial}:{initial?:AccountBank}){
 const listId=useId(),[query,setQuery]=useState(initial?.bankName||'');
 const fold=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase().trim();
 const bank=vietQrBanks.find(item=>item.transferSupported&&[item.name,item.fullName,item.code,item.bin].some(name=>fold(name)===fold(query)));
 return <div className={styles.fields}>
 <label className={styles.bankField}>Tên ngân hàng<input type="text" list={listId} value={query} autoComplete="off" placeholder="Nhập tên ngân hàng, ví dụ: ACB, Vietcombank…" maxLength={160} onChange={e=>{const value=e.target.value;setQuery(value);const matched=vietQrBanks.some(item=>item.transferSupported&&[item.name,item.fullName,item.code,item.bin].some(name=>fold(name)===fold(value)));e.target.setCustomValidity(!value.trim()||matched?'':'Chọn ngân hàng phù hợp trong danh sách gợi ý để tạo đúng mã QR.')}}/><datalist id={listId}>{vietQrBanks.filter(item=>item.transferSupported).map(item=><option key={item.bin} value={item.name}>{item.fullName} · {item.code} · {item.bin}</option>)}</datalist><input type="hidden" name="bankBin" value={bank?.bin||''}/><small>Gõ tên, mã ngân hàng hoặc BIN để tìm nhanh.</small></label>
 <label>Số tài khoản<input name="accountNumber" defaultValue={initial?.accountNumber||''} inputMode="numeric" pattern="[0-9]{4,19}" maxLength={19} placeholder="Nhập số tài khoản" autoComplete="off"/></label>
 <label>Tên chủ tài khoản<input name="accountName" defaultValue={initial?.accountName||''} maxLength={100} placeholder="Nhập họ tên chủ tài khoản" autoComplete="off"/><small>Tối đa 100 ký tự.</small></label>
 </div>;
}

export default function AccountBankPanel({userId,editable=false,initial,amount=0}:{userId:string;editable?:boolean;initial?:AccountBank;amount?:number}){
 const [bank,setBank]=useState<AccountBank|null>(initial||null),[qr,setQr]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[editing,setEditing]=useState(false);
 useEffect(()=>{if(initial){setBank(initial);return}let active=true;actionFetch('/api/account-bank/'+userId,{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();const j=await r.json();if(active)setBank(j.data)}).catch(()=>{if(active)setMessage('Không tải được ngân hàng.')});return()=>{active=false}},[userId,initial]);
 useEffect(()=>{let active=true;setQr('');const payload=bank&&payrollQr(bank.bankBin,bank.accountNumber,Number.isSafeInteger(amount)&&amount>0?amount:0,'LUONG',true);if(payload)import('qrcode').then(q=>q.toDataURL(payload,{width:132,margin:2})).then(image=>{if(active)setQr(image)}).catch(()=>{if(active)setMessage('Không tạo được QR.')});return()=>{active=false}},[bank,amount]);
 return <section className={styles.panel}><div className={styles.summary}><div className={styles.info}>{bank?.bankBin?<><strong>{bank.bankName}</strong><div>STK: {bank.accountNumber}</div>{bank.accountName&&<div>Chủ tài khoản: {bank.accountName}</div>}</>:<span>Chưa có thông tin ngân hàng</span>}{editable&&<button type="button" className="btn" disabled={!bank||busy} onClick={()=>{setEditing(!editing);setMessage('')}}>Sửa thông tin ngân hàng</button>}</div>{qr&&<img src={qr} width={132} height={132} className={styles.qr} alt={'QR ngân hàng '+bank?.accountNumber}/>}</div>{editing&&bank&&<form className={styles.form} onSubmit={async e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));setBusy(true);try{const r=await actionFetch('/api/account-bank/'+userId,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)});if(!r.ok)throw Error();setBank((await r.json()).data);setEditing(false);setMessage('Đã lưu ngân hàng.')}catch{setMessage('Không lưu được. Kiểm tra tên ngân hàng và số tài khoản 4–19 chữ số.')}finally{setBusy(false)}}}><fieldset disabled={busy} className={styles.fieldset}><BankFields initial={bank}/><div className={styles.actions}><button className="btn primary">{busy?'Đang lưu…':'Lưu ngân hàng'}</button><button className="btn" type="button" onClick={()=>{setEditing(false);setMessage('')}}>Hủy</button></div></fieldset></form>}{message&&<p role="status">{message}</p>}</section>
}
