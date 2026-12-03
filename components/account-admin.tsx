'use client';
import {DepartmentChoices,type Membership} from './department-membership';
import AccountBankPanel from './account-bank';
import {actionFetch} from '../lib/action-feedback';
import {PasswordRecoveryAdmin} from './password-recovery';

import {useEffect,useState,type ReactNode} from 'react';
import {DepartmentAdmin,departmentRequest,type Department} from './departments';

import {modules,restrictedModules,moduleLabels,type Module,type Permission} from '../lib/module-access';
import {AptisBank} from './aptis';
import {PrintTemplateEditor} from './print-payroll';

type Account={id:string;name:string;email:string;accountRole:'admin'|'manager'|'member';employeeCode?:string;employeeName?:string;rate?:number;departmentId?:string;departmentStatus?:string;departments?:Membership[];suspended:boolean;permissions:Partial<Record<Module,Permission>>};

async function request(path:string, body?:object,method='PATCH'){
 const response=await actionFetch('/api/admin/accounts'+path,body?{
  method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
 }:{cache:'no-store'});
 if(response.status===401)window.dispatchEvent(new Event('bm-session-expired'));
 if(!response.ok)throw Error('ACCOUNT_REQUEST_FAILED');
 return (await response.json()).data;
}

function ModuleVisibility({lang}:{lang:string}){
 const vi=lang==='vi';
 const [state,setState]=useState<Record<string,boolean>|null>(null);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{
  actionFetch('/api/module-visibility',{cache:'no-store'}).then(async res=>{
   if(!res.ok)throw Error();
   setState((await res.json()).data);
  }).catch(()=>setMessage(vi?'Không tải được cấu hình hiển thị.':'Unable to load visibility settings.'));
 },[vi]);
 async function toggle(module:string,hidden:boolean){
  setBusy(true);setMessage('');
  try{
   const res=await actionFetch('/api/module-visibility',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({module,hidden})});
   if(!res.ok)throw Error();
   setState((await res.json()).data);
   setMessage(vi?'Đã lưu.':'Saved.');
  }catch{setMessage(vi?'Không lưu được thay đổi.':'Unable to save changes.')}
  finally{setBusy(false)}
 }
 return <fieldset className="review-card">
  <legend>{vi?'Hiển thị tính năng với tài khoản khác':'Feature visibility for other accounts'}</legend>
  {state&&<div style={{display:'flex',flexWrap:'wrap',gap:'1rem'}}>
   {[...restrictedModules,'payroll'].map(module=><label key={module}><input type="checkbox" checked={!!state[module]} disabled={busy} onChange={e=>void toggle(module,e.target.checked)}/> {vi?'Ẩn':'Hide'} {module==='payroll'?(vi?'Bảng lương':'Payroll'):moduleLabels[module as Module][vi?1:0]}</label>)}
  </div>}
  {message&&<p role="status">{message}</p>}
 </fieldset>;
}

export default function AccountAdmin({lang,ownerAdmin=false}:{lang:string;ownerAdmin?:boolean}){
 const t=(en:string,vi:string)=>lang==='vi'?vi:en;
 const [departments,setDepartments]=useState<Department[]>([]);
 async function loadDepartments(){setDepartments(await departmentRequest('departments'))}
 useEffect(()=>{loadDepartments().catch(()=>setError(true))},[]);
 const [page,setPage]=useState(1),[rows,setRows]=useState<Account[]>([]),[hasMore,setHasMore]=useState(false);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(''),[error,setError]=useState(false);
 useEffect(()=>{
  let active=true;
  request('?page='+page).then(data=>{if(active){setRows(data.rows);setHasMore(data.hasMore)}})
   .catch(()=>{if(active)setError(true)}).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[page]);
 function move(next:number){setError(false);setLoading(true);setPage(next)}
 async function toggle(account:Account){
  const suspended=!account.suspended;
  if(suspended&&!window.confirm(t('Suspend account: ','Khóa tài khoản: ')+account.email+'?'))return;
  setBusy(account.id);setError(false);
  try{
   await request('/'+encodeURIComponent(account.id),{suspended});
   setRows(current=>current.map(row=>row.id===account.id?{...row,suspended}:row));
  }catch{setError(true)}
  finally{setBusy('')}
 }
 async function changeAccess(account:Account,module:Module,status:'approved'|'denied'){
  setBusy(account.id);setError(false);
  try{
   await request('/'+encodeURIComponent(account.id),{module,status});
   setRows(current=>current.map(row=>row.id===account.id?{...row,permissions:{...row.permissions,[module]:status}}:row));
  }catch{setError(true)}finally{setBusy('')}
 }
 async function remove(account:Account){
  if(!window.confirm(t('Remove access and hide this account: ','Xóa tài khoản, thu hồi quyền truy cập và giữ lịch sử công việc của: ')+account.email+'?'))return;
  setBusy(account.id);setError(false);
  try{
   await request('/'+encodeURIComponent(account.id),{},'DELETE');
   setRows(current=>current.filter(row=>row.id!==account.id));
  }catch{setError(true)}finally{setBusy('')}
 }
 return <section className="account-admin-page">
  <div className="page-heading"><div><h1>{t('Account administration','Quản trị tài khoản')}</h1></div></div>
  {ownerAdmin&&<AdminSection title={t('Feature visibility','Ẩn / hiện tính năng')}><ModuleVisibility lang={lang}/></AdminSection>}
  {ownerAdmin&&<><AdminSection title={t('Password recovery requests','Yêu cầu cấp lại mật khẩu')}><PasswordRecoveryAdmin/></AdminSection><AdminSection title={t('Departments','Quản lý phòng ban')}><DepartmentAdmin departments={departments} onChanged={loadDepartments}/></AdminSection></>}
  <AdminSection title={t('Payslip template','Mẫu phiếu lương')}><PrintTemplateEditor/></AdminSection>
  <AdminSection title={t('Aptis configuration','Cấu hình Aptis')}><AptisBank lang={lang}/></AdminSection>
  {error&&<p role="alert">{t('Could not complete the request. Reload and try again.','Không thể thực hiện thao tác. Tải lại trang và thử lại.')}</p>}
  {loading?<p role="status">{t('Loading accounts…','Đang tải tài khoản…')}</p>:
   <div className="members-grid account-admin-grid">{rows.map(account=><article className="member-card" key={account.id}>
    <h3>{account.name}</h3><p style={{overflowWrap:'anywhere'}}>{account.email}</p>
    <p>{account.accountRole==='admin'?t('Administrator','Quản trị viên'):account.accountRole==='manager'?t('Manager','Người quản lý'):t('Member','Thành viên')} · {account.suspended?t('Suspended','Đã khóa'):t('Active','Đang hoạt động')}</p>
    {ownerAdmin&&account.accountRole!=='admin'&&<AdminSection title={t('Employee & department','Thông tin nhân viên / phòng ban')+(account.departmentStatus==='pending'?t(' · Pending',' · Chờ duyệt'):'')}><EmployeeSetup account={account} departments={departments} saved={updated=>setRows(rows=>rows.map(row=>row.id===account.id?{...row,...updated}:row))}/></AdminSection>}
    {ownerAdmin&&<AdminSection title="Thông tin ngân hàng"><AccountBankPanel userId={account.id} editable/></AdminSection>}
    {account.accountRole!=='admin'&&<AccountPermissions account={account} ownerAdmin={ownerAdmin} lang={lang} busy={!!busy} onChange={(module,status)=>changeAccess(account,module,status)}/>}
    {account.accountRole!=='admin'&&<AdminSection title={t('Account actions','Thao tác tài khoản')}><div className="admin-account-actions"><button type="button" className="btn" disabled={!!busy} onClick={()=>void remove(account)}>{t('Delete account','Xóa tài khoản')}</button>
    <button className="btn" disabled={!!busy} onClick={()=>void toggle(account)}>{account.suspended?t('Restore access','Mở khóa'):t('Suspend','Khóa tài khoản')}</button></div></AdminSection>}
   </article>)}</div>}
  <div className="board-toolbar">
   <button className="btn" disabled={page===1||loading||!!busy} onClick={()=>move(page-1)}>{t('Previous','Trang trước')}</button>
   <span>{page}</span>
   <button className="btn" disabled={!hasMore||loading||!!busy} onClick={()=>move(page+1)}>{t('Next','Trang sau')}</button>
  </div>
 </section>;
}

function EmployeeSetup({account,departments,saved}:{account:Account;departments:Department[];saved:(value:Partial<Account>)=>void}){
 const [departmentIds,setDepartmentIds]=useState(account.departments?.map(row=>row.id)||(account.departmentId?[account.departmentId]:[]));
 const [code,setCode]=useState(account.employeeCode||''),[name,setName]=useState(account.employeeName||account.name),[rate,setRate]=useState(account.rate||0),[manager,setManager]=useState(account.accountRole==='manager'),[status,setStatus]=useState('');
 return <form onSubmit={async e=>{e.preventDefault();try{await request('/'+account.id,{employeeCode:code,employeeName:name,rate,manager,departmentIds});saved({departmentId:departmentIds[0]||'',departments:departmentIds.map(id=>({id,status:'approved'})),departmentStatus:'approved',employeeCode:code,employeeName:name,rate,accountRole:manager?'manager':'member'});setStatus('Đã lưu')}catch{setStatus('Không lưu được. Kiểm tra mã nhân viên có trùng không.')}}}>
 <h4>Thông tin nhân viên và quyền quản lý</h4>
 <p>{account.departmentStatus==='pending'?'Đang chờ admin xác nhận phòng ban.':''}</p>
 <fieldset><legend>Phòng ban (chọn nhiều)</legend><DepartmentChoices departments={departments.filter(row=>row.active||departmentIds.includes(row.id))} selected={departmentIds} onChange={setDepartmentIds}/></fieldset>
 <label>Mã nhân viên <input required maxLength={32} value={code} onChange={e=>setCode(e.target.value.toUpperCase())}/></label>
 <label>Tên nhân viên <input required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
 <label>Lương mỗi giờ (đ) <input required type="number" min={0} max={1000000000} value={rate} onChange={e=>setRate(Number(e.target.value))}/></label>
 <label><input type="checkbox" checked={manager} onChange={e=>setManager(e.target.checked)}/> Người quản lý</label><button className="btn primary">{manager?'Duyệt phòng ban và cấp quyền quản lý':account.departmentStatus==='pending'?'Lưu và duyệt phòng ban':'Lưu thông tin và phòng ban'}</button><p role="status">{status}</p>
 </form>;
}


function AdminSection({title,children}:{title:string;children:ReactNode}){
 return <details className="admin-disclosure"><summary>{title}</summary><div className="admin-disclosure-body">{children}</div></details>;
}
function AccountPermissions({account,ownerAdmin,lang,busy,onChange}:{account:Account;ownerAdmin:boolean;lang:string;busy:boolean;onChange:(module:Module,status:'approved'|'denied')=>Promise<void>}){
 const vi=lang==='vi',available=modules.filter(module=>ownerAdmin||module.startsWith('payroll-'));
 const [selected,setSelected]=useState<Module>(()=>available.find(module=>account.permissions[module]==='pending')||available[0]);
 const module=available.includes(selected)?selected:available[0],status=account.permissions[module];
 const pending=available.filter(module=>account.permissions[module]==='pending').length;
 const statusLabel=(value:Permission|undefined)=>value==='pending'?(vi?'Chờ duyệt':'Pending'):value==='approved'?(vi?'Đã cấp':'Approved'):(vi?'Chưa cấp':'No access');
 return <AdminSection title={(vi?'Quyền truy cập':'Access permissions')+(pending?' · '+pending+(vi?' chờ duyệt':' pending'):'')}><label>{vi?'Chọn tính năng':'Choose feature'}<select value={module} disabled={busy} onChange={event=>setSelected(event.target.value as Module)}>{available.map(item=><option key={item} value={item}>{moduleLabels[item][vi?1:0]} · {statusLabel(account.permissions[item])}</option>)}</select></label><p role="status">{statusLabel(status)}</p><div className="admin-account-actions"><button type="button" className="btn" disabled={busy||status==='approved'} onClick={()=>void onChange(module,'approved')}>{vi?'Hiện / cấp quyền':'Show / approve'}</button><button type="button" className="btn" disabled={busy||!['pending','approved'].includes(status||'')} onClick={()=>void onChange(module,'denied')}>{vi?'Ẩn / thu hồi':'Hide / revoke'}</button></div></AdminSection>;
}
