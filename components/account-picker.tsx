'use client';
import {useState} from 'react';
import {Combobox} from '@base-ui/react/combobox';
import {AppIcon} from './ui/icon';
import {filterAccountDirectory,type AccountDirectoryEntry} from '../lib/account-directory';
import styles from './account-picker.module.scss';

export default function AccountPicker<T extends AccountDirectoryEntry>({accounts,value,onChange,disabled,lang}:{accounts:T[];value:string;onChange:(id:string)=>void;disabled:boolean;lang:string}){
 const vi=lang==='vi',[query,setQuery]=useState('');
 const selected=accounts.find(row=>row.id===value)||null;
 const label=(row:T)=>[row.employeeCode,row.employeeName||row.name].filter(Boolean).join(' · ');
 return <section className={styles.panel} aria-label={vi?'Chọn tài khoản quản trị':'Select an account to manage'}>
  <div className={styles.heading}><strong>{vi?'Danh sách tài khoản':'Account directory'}</strong><span>{accounts.length} {vi?'tài khoản':'accounts'}</span></div>
  <Combobox.Root<T> items={accounts} filteredItems={filterAccountDirectory(accounts,query)} filter={null} value={selected} inputValue={query} onInputValueChange={setQuery} onValueChange={row=>{onChange(row?.id||'');setQuery('')}} onOpenChangeComplete={open=>{if(!open)setQuery('')}} itemToStringLabel={label} itemToStringValue={row=>row.id} isItemEqualToValue={(row,other)=>row.id===other.id}>
   <Combobox.Trigger className={styles.trigger} disabled={disabled} aria-label={vi?'Chọn tài khoản':'Choose an account'}><span>{selected?label(selected)+(selected.email?' · '+selected.email:''):vi?'Chọn tài khoản cần quản lý…':'Choose an account to manage…'}</span><AppIcon name="chevron-down"/></Combobox.Trigger>
   <Combobox.Portal><Combobox.Positioner className={styles.positioner} sideOffset={6}><Combobox.Popup className={styles.popup}>
    <div className={styles.search}><AppIcon name="search"/><Combobox.Input className={styles.input} aria-label={vi?'Tìm theo tên, email hoặc mã nhân viên':'Search by name, email or employee code'} placeholder={vi?'Tìm tên, email hoặc mã nhân viên…':'Search name, email or employee code…'} autoComplete="off" autoFocus/></div>
    <Combobox.Empty className={styles.empty}>{vi?'Không tìm thấy tài khoản phù hợp.':'No matching account.'}</Combobox.Empty>
    <Combobox.List className={styles.list}>{(account:T)=><Combobox.Item key={account.id} value={account} className={styles.option}><span><strong>{label(account)}</strong><small>{account.email}</small></span><Combobox.ItemIndicator><AppIcon name="check"/></Combobox.ItemIndicator></Combobox.Item>}</Combobox.List>
   </Combobox.Popup></Combobox.Positioner></Combobox.Portal>
  </Combobox.Root>
 </section>;
}
