'use client';
import ManagementCommissionEditor from './management-commission-editor';
import AccountBankPanel from './account-bank';
import {actionFetch} from '../lib/action-feedback';
import PayrollBrandingEditor from './payroll-branding';
import DailyWork from './daily-work';
import {useEffect,useState,useRef} from 'react';
import PrintPayroll from './print-payroll';
import SalarySettlement from './salary-settlement';
import BulkSalarySettlement from './bulk-salary-settlement';
import {groupPayrollReport,payrollReportKey,payrollIdentityKey,type PayrollReportRow} from '../lib/payroll-report';
import {Button} from './ui/button';
import {AppIcon} from './ui/icon';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from './ui/select';
import gateStyles from './department-gate.module.scss';
export type Department={id:string;name:string;active:number};
export async function departmentRequest(path:string,method='GET',body?:object,lang='vi'){
 const res=await actionFetch('/api/'+path,{method,cache:'no-store',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 if(res.status===401)window.dispatchEvent(new Event('bm-session-expired'));
 const json=await res.json();if(!res.ok)throw Error(res.status===403?(lang==='vi'?'Bạn chưa được admin xác nhận phòng ban hoặc cấp quyền cho thao tác này.':'An admin must approve your department or access before you can continue.'):(lang==='vi'?'Không thực hiện được. Kiểm tra thông tin và thử lại.':'Could not complete this request. Check your information and try again.'));return json.data;
}
export function DepartmentGate({lang='vi',onSelected,onLogout}:{lang?:string;onSelected:()=>Promise<void>;onLogout:()=>Promise<void>}){
 const [departments,setDepartments]=useState<Department[]>([]),[selected,setSelected]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[retry,setRetry]=useState(0);
 const t=(en:string,vi:string)=>lang==='vi'?vi:en;
 useEffect(()=>{let active=true;setLoading(true);departmentRequest('departments','GET',undefined,lang).then(rows=>{if(active)setDepartments(rows)}).catch(e=>{if(active)setError(e.message)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[retry,lang]);
 async function submit(event:React.FormEvent<HTMLFormElement>){event.preventDefault();if(!selected)return;setBusy(true);setError('');try{await departmentRequest('departments/select','POST',{departmentId:selected},lang);await onSelected()}catch(e){setError(e instanceof Error?e.message:t('Could not confirm this department. Please try again.','Không xác nhận được phòng ban. Vui lòng thử lại.'))}finally{setBusy(false)}}
 async function logout(){setBusy(true);setError('');try{await onLogout()}catch(e){setError(e instanceof Error?e.message:t('Could not log out. Please try again.','Không thể đăng xuất. Vui lòng thử lại.'))}finally{setBusy(false)}}
 return <main className={gateStyles.page}>
  <div className={gateStyles.glow} aria-hidden="true"/>
  <div className={gateStyles.shell}>
   <a href="/" className={gateStyles.brand}><span className={gateStyles.brandMark}><img src="/brand/bridgemate-logo.png" alt=""/></span><span>BridgeMate</span><small>{t('WORKSPACE ACCESS','TRUY CẬP KHÔNG GIAN NHÓM')}</small></a>
   <section className={gateStyles.card}>
    <div className={gateStyles.icon}><AppIcon name="landmark"/></div>
    <p className={gateStyles.eyebrow}>{t('YOUR TEAM SPACE','KHÔNG GIAN ĐỘI NGŨ')}</p>
    <h1>{t('Choose your department','Chọn phòng ban')}</h1>
    <p className={gateStyles.description}>{t('Choose the department you work with. An admin will approve it before enabling attendance and department payroll access.','Chọn phòng ban bạn đang cộng tác. Admin sẽ xác nhận trước khi cấp quyền chấm công và xem bảng lương phòng ban.')}</p>
    <form className={gateStyles.form} onSubmit={submit}>
     <label htmlFor="department-select">{t('Department','Phòng ban')}</label>
     <Select items={departments.map(row=>({value:row.id,label:row.name}))} value={selected} onValueChange={value=>{if(typeof value==='string')setSelected(value)}}>
      <SelectTrigger id="department-select" className={gateStyles.select} aria-label={t('Choose a department','Chọn phòng ban')} disabled={loading||busy||departments.length===0}><SelectValue placeholder={loading?t('Loading departments…','Đang tải phòng ban…'):t('Choose a department','Chọn phòng ban')}/></SelectTrigger>
      <SelectContent className={gateStyles.options}>{departments.map(row=><SelectItem key={row.id} value={row.id}>{row.name}</SelectItem>)}</SelectContent>
     </Select>
     {loading&&<p className={gateStyles.status} role="status"><span className={gateStyles.spinner}/>{t('Loading departments…','Đang tải danh sách phòng ban…')}</p>}
     {!loading&&!departments.length&&!error&&<div className={gateStyles.empty} role="status"><AppIcon name="circle-question-mark"/><div><strong>{t('No departments yet','Chưa có phòng ban')}</strong><span>{t('Contact an admin to create a department, then try again.','Vui lòng liên hệ admin để tạo phòng ban rồi thử lại.')}</span></div></div>}
     {error&&<div className={gateStyles.error} role="alert"><AppIcon name="circle-question-mark"/><span>{error}</span>{!loading&&<button type="button" onClick={()=>{setError('');setRetry(value=>value+1)}}>{t('Try again','Thử lại')}</button>}</div>}
     <div className={gateStyles.permission}><AppIcon name="shield-check"/><span>{t('An admin must approve your request before attendance and payroll access are enabled.','Admin sẽ xác nhận yêu cầu trước khi quyền chấm công và xem lương được bật.')}</span></div>
     <div className={gateStyles.actions}>
      <Button type="submit" variant="primary" size="large" disabled={busy||loading||!selected||!departments.length}>{busy?<span className={gateStyles.spinnerLight}/>:null}{busy?t('Confirming…','Đang xác nhận…'):t('Confirm department','Xác nhận phòng ban')}<AppIcon name="arrow-right"/></Button>
      <Button type="button" variant="outline" size="large" disabled={busy} onClick={()=>void logout()}><AppIcon name="log-out"/>{t('Log out','Đăng xuất')}</Button>
     </div>
    </form>
   </section>
   <p className={gateStyles.footer}>{t('BridgeMate · Clear collaboration, moving forward together','BridgeMate · Cộng tác rõ ràng, cùng tiến xa')}</p>
  </div>
 </main>;
}
export function DepartmentAdmin({departments,onChanged}:{departments:Department[];onChanged:()=>Promise<void>}){
 const [name,setName]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function run(action:()=>Promise<void>){setBusy(true);setMessage('');try{await action();await onChanged();setMessage('Đã lưu phòng ban')}catch(e:any){setMessage(e.message)}finally{setBusy(false)}}
 return <fieldset className="review-card"><legend>Phòng ban</legend><form onSubmit={e=>{e.preventDefault();void run(async()=>{await departmentRequest('departments','POST',{name});setName('')})}}><label>Tên phòng ban mới <input required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label><button className="btn" disabled={busy}>Thêm phòng ban</button></form>
 {departments.map(row=><form key={row.id+row.name} onSubmit={e=>{e.preventDefault();const fields=new FormData(e.currentTarget);void run(async()=>{await departmentRequest('departments/'+row.id,'PATCH',{name:String(fields.get('name')),active:fields.get('active')==='on'})})}} style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:12}}>
 <label>Tên phòng ban <input name="name" required maxLength={120} defaultValue={row.name}/></label><label><input name="active" type="checkbox" defaultChecked={!!row.active}/> Hoạt động</label><button className="btn" disabled={busy}>Lưu phòng ban</button></form>)}
 {message&&<p role="status">{message}</p>}</fieldset>;
}
export default function DepartmentPayroll({ownerAdmin}:{ownerAdmin:boolean}){
 const [period,setPeriod]=useState(()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit'}).format(new Date())),[q,setQ]=useState(''),[departmentId,setDepartmentId]=useState(''),[departments,setDepartments]=useState<Department[]>([]);
 const [range,setRange]=useState('month'),[year,setYear]=useState(()=>String(new Date().getFullYear())),[kind,setKind]=useState<'ledger'|'slips'|'arrears'>('ledger'),[exporting,setExporting]=useState(false),[revision,setRevision]=useState(0);
 const [bulkPayment,setBulkPayment]=useState(false);
 const [paymentTarget,setPaymentTarget]=useState<PayrollReportRow|null>(null),[notice,setNotice]=useState('');
 const [result,setResult]=useState<any>(null),[error,setError]=useState(''),[slip,setSlip]=useState<any>(null);
 function filters(){return new URLSearchParams({...range==='year'?{year}:{period},q,departmentId})}
 useEffect(()=>{if(ownerAdmin)departmentRequest('departments').then(setDepartments).catch(e=>setError(e.message))},[ownerAdmin]);
 const loadedFilters=useRef('');
 useEffect(()=>{let active=true;const key=filters().toString();if(loadedFilters.current!==key){setResult(null);loadedFilters.current=key}setError('');const timer=setTimeout(()=>{departmentRequest('department-payroll?'+filters()).then(data=>{if(active)setResult(data)}).catch(e=>{if(active)setError(e.message)})},250);return()=>{active=false;clearTimeout(timer)}},[period,q,departmentId,range,year,revision]);
 async function download(format:'xlsx'|'pdf',selectedKind:'ledger'|'slips'|'arrears'=kind,row?:PayrollReportRow){
  setExporting(true);setError('');
  try{
   const params=filters();params.set('format',format);params.set('kind',selectedKind==='arrears'?'slips':selectedKind);if(selectedKind==='arrears')params.set('view','consolidated');
   if(row){params.delete('year');params.set('period',row.period);if(row.isConsolidated){params.set('view','consolidated');params.set('statementKey',payrollIdentityKey(row))}else params.set('reportKey',payrollReportKey(row));params.delete('q')}
   const res=await actionFetch('/api/department-payroll/export?'+params,{cache:'no-store'});
   if(!res.ok)throw Error('Không xuất được file. Kiểm tra quyền phòng ban và bộ lọc thời gian rồi thử lại.');
   const blob=await res.blob(),url=URL.createObjectURL(blob),link=document.createElement('a');
   link.href=url;link.download=(res.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1])||'Bang_luong.'+format;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch(e:any){setError(e.message)}finally{setExporting(false)}
 }
 const groups=groupPayrollReport(result?.rows||[]);
 const autoSlip=(row:PayrollReportRow)=>row.period===result?.asOf?(result.consolidated?.find((statement:PayrollReportRow)=>payrollIdentityKey(statement)===payrollIdentityKey(row))||row):row;
 if(slip&&result)return <PrintPayroll entry={slip} advance={false} readOnlyTemplate={{...result.template,...result.template.byDepartment?.[slip.departmentId]}} onClose={()=>setSlip(null)}/>;
 return <section>{ownerAdmin&&<ManagementCommissionEditor departments={departments} onSaved={()=>setRevision(value=>value+1)}/>}<h1>Bảng lương nhân viên {ownerAdmin?'theo phòng ban':'phòng ban'}</h1>{(departmentId||result?.brandingDepartmentId)?<PayrollBrandingEditor key={departmentId||result?.brandingDepartmentId} departmentId={departmentId||result?.brandingDepartmentId} onSaved={()=>setRevision(value=>value+1)}/>:<p>Chọn một phòng ban để cấu hình logo và người lập phiếu.</p>}{range==='month'&&<DailyWork period={period} onChanged={()=>setRevision(value=>value+1)}/>}<div className="board-toolbar" style={{flexWrap:'wrap'}}>
 <label>Thời gian <select value={range} onChange={e=>setRange(e.target.value)}><option value="month">Theo tháng</option><option value="year">Cả năm</option></select></label>
 {range==='month'?<label>Tháng <input type="month" required value={period} onChange={e=>{if(e.target.value)setPeriod(e.target.value)}}/></label>:<label>Năm <input type="number" min={1900} max={2100} value={year} onChange={e=>setYear(e.target.value)}/></label>}
 {ownerAdmin&&<label>Phòng ban <select value={departmentId} onChange={e=>setDepartmentId(e.target.value)}><option value="">Tất cả phòng ban</option>{departments.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>}
 <label>Tìm mã hoặc tên nhân viên <input type="search" maxLength={120} value={q} onChange={e=>setQ(e.target.value)} placeholder="Mã NV hoặc họ tên"/></label>
 <button className="btn" disabled={exporting} onClick={()=>{setQ('');setRevision(value=>value+1)}}>Xem toàn bộ nhân viên phòng ban</button></div>
 <div className="board-toolbar" style={{flexWrap:'wrap'}}><label>Nội dung xuất <select value={kind} onChange={e=>setKind(e.target.value as 'ledger'|'slips'|'arrears')}><option value="ledger">Bảng lương</option><option value="slips">Toàn bộ phiếu lương</option><option value="arrears">Phiếu cộng gộp nợ quá 2 tháng</option></select></label>
 <button className="btn" disabled={exporting||!groups.length} onClick={()=>void download('xlsx')}>{exporting?'Đang xuất…':'Xuất XLSX'}</button><button className="btn" disabled={exporting||!groups.length} onClick={()=>void download('pdf')}>Xuất PDF</button></div><p>File xuất áp dụng bộ lọc phòng ban, nhân viên và thời gian đang chọn. Mỗi phiếu lương được tách riêng theo nhân viên và tháng.</p>
 {range==='month'&&<button className="btn primary" disabled={!result||!(departmentId||result?.brandingDepartmentId)} onClick={()=>setBulkPayment(true)}>Chi ứng / trả lương nhiều nhân viên</button>}
 {bulkPayment&&result&&<BulkSalarySettlement bankByUser={result.template.bankByUser||{}} rows={groups} period={period} departmentId={departmentId||result.brandingDepartmentId} onClose={()=>setBulkPayment(false)} onSaved={()=>{setNotice('Đã cập nhật chi trả hàng loạt vào phiếu lương.');setRevision(v=>v+1)}}/>}
 {notice&&<p role="status">{notice}</p>}{paymentTarget&&<SalarySettlement key={payrollReportKey(paymentTarget)+String(paymentTarget.isConsolidated)} row={paymentTarget} onClose={()=>setPaymentTarget(null)} onSaved={()=>{setPaymentTarget(null);setNotice('Đã cập nhật ứng / thanh toán. Công nợ đã được tính lại.');setRevision(value=>value+1)}}/>}
 <p>Còn phải trả = tổng lương − tiền đã ứng − lương đã thanh toán. Hãy ghi nhận các khoản đã trả trước đây để công nợ đúng; khoản ứng đã có trong bảng lương không nhập lại.</p>
 {error&&<p role="alert">{error}</p>}{!error&&!result&&<p>Đang tải bảng lương…</p>}
 {result&&<><section className="review-card"><h2>Tổng cộng gộp công nợ</h2><p>Tính đến kỳ {result.asOf}: {result.consolidated.reduce((sum:number,row:any)=>sum+row.balance,0).toLocaleString('vi-VN')} đ còn phải trả khi có kỳ nợ quá 2 tháng.</p>
 {!result.consolidated.length&&<p>Chưa có công nợ quá 2 tháng cần cộng gộp.</p>}
 {result.consolidated.map((row:PayrollReportRow)=><article key={payrollIdentityKey(row)} className="review-card"><h3>{row.employeeCode} · {row.worker} · {row.departmentName}</h3><p>Kỳ gộp: {row.fromPeriod} đến {row.period}</p><p>Tổng lương: {row.total.toLocaleString('vi-VN')} đ · Đã ứng: {row.advance.toLocaleString('vi-VN')} đ · Đã thanh toán: {row.paid.toLocaleString('vi-VN')} đ</p><p><strong>Còn phải trả: {row.balance.toLocaleString('vi-VN')} đ</strong></p>
 <button className="btn" onClick={()=>setSlip(row)}>Xem phiếu cộng gộp</button><button className="btn" disabled={exporting} onClick={()=>void download('xlsx','arrears',row)}>Phiếu gộp XLSX</button><button className="btn" disabled={exporting} onClick={()=>void download('pdf','arrears',row)}>Phiếu gộp PDF</button><button type="button" className="btn" aria-haspopup="dialog" disabled={!row.recipientId||!row.departmentId} onClick={()=>setPaymentTarget(row)}>Ghi nhận thanh toán nợ</button></article>)}</section><p><strong>Tổng lương các phòng ban đang xem: {result.totals.reduce((sum:number,row:any)=>sum+row.total,0).toLocaleString('vi-VN')} đ</strong></p><div className="members-grid">{result.totals.map((row:any)=><article key={row.name} className="review-card"><h2>{row.name}</h2>{ownerAdmin&&<><p>Hoa hồng quản lý: {(row.managementCommission||0).toLocaleString('vi-VN')} đ</p><p>Tổng chi phí: {(row.managementGrossTotal??row.total).toLocaleString('vi-VN')} đ</p></>}<p>Tổng giờ: {row.hours.toFixed(2)}</p><p>Tổng lương: {row.total.toLocaleString('vi-VN')} đ</p><p>Đã ứng: {row.advance.toLocaleString('vi-VN')} đ · Đã thanh toán: {row.paid.toLocaleString('vi-VN')} đ</p><p>Còn phải trả: {row.balance.toLocaleString('vi-VN')} đ</p></article>)}</div>
 <div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:850,textAlign:'left'}}><thead><tr>{['Kỳ lương','Phòng ban','Mã NV','Nhân viên','Tổng giờ','Tổng lương','Tiền đã ứng','Đã thanh toán','Còn phải trả','Ngân hàng / QR','Phiếu lương'].map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>{groups.map(row=><tr key={payrollReportKey(row)}><td>{row.period}</td><td>{row.departmentName}</td><td>{row.employeeCode}</td><td>{row.worker}</td><td>{row.hours.toFixed(2)}</td><td>{row.total.toLocaleString('vi-VN')}{ownerAdmin&&typeof row.managementCommission==='number'&&<small style={{display:'block'}}>Hoa hồng quản lý: {row.managementCommission.toLocaleString('vi-VN')} · Tổng chi phí: {(row.managementGrossTotal??row.total).toLocaleString('vi-VN')}</small>}</td><td>{row.advance.toLocaleString('vi-VN')}</td><td>{row.paid.toLocaleString('vi-VN')}</td><td>{row.balance.toLocaleString('vi-VN')}</td><td><AccountBankPanel userId={row.recipientId} editable={ownerAdmin} initial={result.template.bankByUser?.[row.recipientId]} amount={Math.max(0,row.balance)}/></td><td><button className="btn" onClick={()=>setSlip(autoSlip(row))}>Xem phiếu lương</button><button className="btn" disabled={exporting} onClick={()=>void download('xlsx','slips',autoSlip(row))}>Phiếu XLSX</button><button className="btn" disabled={exporting} onClick={()=>void download('pdf','slips',autoSlip(row))}>Phiếu PDF</button><button type="button" className="btn" aria-haspopup="dialog" disabled={!row.recipientId||!row.departmentId} onClick={()=>setPaymentTarget(row)}>Ghi nhận ứng / trả lương</button></td></tr>)}</tbody></table></div>
 {!groups.length&&<p>Chưa có phiếu lương phù hợp. Tổng hợp giờ vào lương từ mục Chấm công để tạo phiếu.</p>}</>}
 </section>;
}
