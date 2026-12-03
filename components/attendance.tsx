'use client';
import {actionFetch} from '../lib/action-feedback';
import AttendanceRate from './attendance-rate';
import AttendanceDialog from './attendance-dialog';
import AttendanceClockDialog from './attendance-clock-dialog';
import AttendanceOverview from './attendance-overview';
import AttendanceRecords from './attendance-records';
import AttendanceCamera from './attendance-camera';
import AttendanceImport from './attendance-import';
import AttendanceReport from './attendance-report';
import DailyWork from './daily-work';
import {useEffect,useState} from 'react';
import AttendanceSupplement from './attendance-supplement';
import {evidencePayload} from './attendance-evidence';
import {currentClockLocation} from '../lib/browser-location';
import {checkoutLate,payableAttendance} from '../lib/attendance-approval';
import AttendanceReview from './attendance-review';
import {monthMinutes} from '../lib/attendance';
const month=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7);
async function api(path:string,body?:object,method='POST'){
 const res=await actionFetch('/api/attendance'+path,body?{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
 const json=await res.json();if(!res.ok){const code=typeof json.error==='string'?json.error:json.error?.code;const messages:Record<string,string>={DATABASE_BUSY:'Hệ thống đang bận. Vui lòng chờ vài giây rồi thử lại.',DATABASE_UNAVAILABLE:'Kết nối dữ liệu tạm gián đoạn. Vui lòng thử lại.',EXPECTED_END_REQUIRED:'Nhập giờ ra dự kiến khi chấm công vào.',INVALID_EXPECTED_END:'Giờ ra dự kiến phải sau giờ vào và trong vòng 24 giờ.',LATE_REASON_REQUIRED:'Bạn ra muộn trên 15 phút. Vui lòng nhập lý do để quản lý duyệt.',NO_COMPLETED_SHIFT:'Ca chưa chấm ra; chỉ có thể điều chỉnh giờ dự kiến.',RATE_REASON_REQUIRED:'Nhập lý do hoặc ghi chú thay đổi đơn giá.',INVALID_SHIFT_RATE:'Đơn giá phải là số nguyên từ 0 đến 1 tỷ đồng.',SHIFT_RATE_CONFLICT:'Ngày này đã có phần giờ đổi đơn giá trong Công việc trong ngày. Xóa hoặc điều chỉnh phần đó trước khi đặt đơn giá cả buổi để tránh tính trùng.',WORK_LABEL_REQUIRED:'Nhập tên công việc khi chấm công khác/ngoài giờ.',ACTIVE_SHIFT_KIND:'Hãy chấm ra ca đang mở trước khi bắt đầu công việc khác.',INVALID_ATTENDANCE_KIND:'Chọn loại chấm công hợp lệ.',LOCATION_REQUIRED:'Cần lấy vị trí hiện tại. Bật quyền định vị và thử lại.',PHOTO_REQUIRED:'Cần chọn ảnh minh chứng hợp lệ, tối đa 3 MB, cho lần chấm công này.',PHOTO_LIMIT:'Ca đã đủ ảnh. Ca đang mở cần dành một chỗ cho ảnh chấm ra; liên hệ admin nếu dữ liệu cũ đã đủ 10 ảnh.',EMPLOYEE_MISMATCH:'Mã hoặc tên nhân viên không đúng thông tin admin cấp.',ALREADY_CLOCKED:'Cần chấm ra ca đang mở trước. Ca thường chỉ một lần mỗi ngày; làm thêm ca khác hãy chọn Chấm công khác / ngoài giờ.',NO_OPEN_SHIFT:'Bạn chưa có ca đang làm.',DEPARTMENT_REQUIRED:'Bạn cần được admin xác nhận phòng ban trước khi chấm công.',ATTENDANCE_OVERLAP:'Khoảng giờ này chồng với ca làm đã có. Hãy kiểm tra lại giờ vào và giờ ra.',ATTENDANCE_EXISTS:'Nhân viên đã có chấm công trong ngày này. Hãy sửa bản ghi hiện có nếu cần.',INVALID_PAST_ATTENDANCE:'Chọn ngày trước hôm nay và giờ vào/ra hợp lệ, không nằm trong tương lai.',EMPLOYEE_NOT_ASSIGNED:'Nhân viên chưa có mã hoặc thông tin do admin cấp.',INVALID_BREAK:'Giờ nghỉ trưa phải từ 0 đến thời lượng của ca làm.',INVALID_SHIFT:'Giờ ra phải sau giờ vào và ca không quá 24 giờ.',FORBIDDEN:'Bạn chưa được cấp quyền thực hiện thao tác này.',VALIDATION:'Thông tin chưa hợp lệ. Hãy kiểm tra lại.'};throw Error(messages[code]||'Không thực hiện được. Vui lòng thử lại.');}return json.data;
}
const inputTime=(value:string)=>{const date=new Date(Date.parse(value)+7*3600000);return date.toISOString().slice(0,16)};
export default function Attendance(){
 const [period,setPeriod]=useState(month),[data,setData]=useState<any>(null),[code,setCode]=useState(''),[name,setName]=useState('');
 const [expectedEnd,setExpectedEnd]=useState(()=>new Date(Date.now()+15*3600000).toISOString().slice(0,16)),[lateReason,setLateReason]=useState(''),[cameraReady,setCameraReady]=useState(false),[clockNow,setClockNow]=useState(Date.now()),[reviewRow,setReviewRow]=useState<any>(null);
 useEffect(()=>{const timer=setInterval(()=>setClockNow(Date.now()),15000);return()=>clearInterval(timer)},[]);
 const [rateRow,setRateRow]=useState<any>(null);
 const [clockAction,setClockAction]=useState<'in'|'out'|null>(null),[visibleCount,setVisibleCount]=useState(10);
 useEffect(()=>setVisibleCount(10),[period]);
 const [photoPreparing,setPhotoPreparing]=useState(false);
 const [files,setFiles]=useState<File[]>([]),[fileRevision,setFileRevision]=useState(0);
 const [breakHours,setBreakHours]=useState(0);
 const [kind,setKind]=useState<'regular'|'other'>('regular'),[workLabel,setWorkLabel]=useState(''),[workReason,setWorkReason]=useState('');
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[editing,setEditing]=useState<any>(null),[preview,setPreview]=useState<any[]|null>(null);
 const [mobile,setMobile]=useState(false);
 useEffect(()=>{const query=window.matchMedia('(max-width: 700px)');const update=()=>setMobile(query.matches);update();query.addEventListener('change',update);return()=>query.removeEventListener('change',update)},[]);
 useEffect(()=>{if(data?.activeShift){setBreakHours(data.activeShift.breakMinutes/60);setKind(data.activeShift.kind==='other'?'other':'regular');setWorkLabel(data.activeShift.workLabel||'');setWorkReason(data.activeShift.reason||'');setExpectedEnd(data.activeShift.expectedEnd?inputTime(data.activeShift.expectedEnd):'')}},[data?.activeShift?.id,data?.activeShift?.expectedEnd]);
 async function load(){setData(await api('?period='+period))}
 useEffect(()=>{setData(null);setPreview(null);api('?period='+period).then(setData).catch(e=>setMessage(e.message))},[period]);
 async function run(action:()=>Promise<void>){setBusy(true);setMessage('');try{await action();setPreview(null)}catch(e:any){setMessage(e.message)}finally{try{await load()}catch{}setBusy(false)}}
 useEffect(()=>{const self=data?.employees.find((employee:any)=>employee.userId===data.currentUserId);if(self){setCode(self.code);setName(self.name)}},[data?.currentUserId]);
 const employee=(id:string)=>data?.employees.find((e:any)=>e.userId===id);
 const payableIds=new Set(payableAttendance<any>(data?.rows||[]).map(row=>row.id));
 const hours=(row:any)=>row.end&&payableIds.has(row.id)?monthMinutes(row.day,row.start,row.end,period,row.breakMinutes??0)/60:0;
 const captureAndClock=async(file:File,location:{latitude:number;longitude:number;accuracy:number;capturedAt:string})=>{
  if(!clockAction)return;
  await run(async()=>{
   setMessage('Đang lấy vị trí và tải ảnh…');
   const photo=await evidencePayload(file);
   const saved=await api('/clock',{code,name,action:clockAction,kind,workLabel,workReason,breakMinutes:Math.round(breakHours*60),expectedEnd:expectedEnd?expectedEnd+':00+07:00':undefined,lateReason,photo,location});
   setClockAction(null);setCameraReady(false);setLateReason('');setFiles([]);setFileRevision(value=>value+1);
   setMessage(saved.approvalStatus==='pending'?'Đã chấm ra. Ngày công chờ quản lý / admin duyệt trước khi tính lương.':'Đã ghi nhận '+(clockAction==='in'?'giờ vào':'giờ ra')+' cùng ảnh và vị trí hiện tại.');
  });
 };
 if(mobile&&clockAction&&cameraReady)return <AttendanceCamera action={clockAction} busy={busy||photoPreparing} error={message} onClose={()=>{if(!busy)setCameraReady(false)}} onCapture={(file,location)=>void captureAndClock(file,location)}/>;
 return <section className="attendance-page">
 <AttendanceOverview period={period} onPeriodChange={setPeriod} data={data} busy={busy} totalHours={(data?.rows||[]).reduce((sum:number,row:any)=>sum+hours(row),0)} openCount={(data?.rows||[]).filter((row:any)=>!row.end).length} rowCount={(data?.rows||[]).length} message={message} onClockIn={()=>{setMessage('');setFiles([]);setExpectedEnd(new Date(Date.now()+15*3600000).toISOString().slice(0,16));setLateReason('');setClockAction('in')}} onClockOut={()=>{setMessage('');setFiles([]);setClockAction('out')}} supplement={data?.admin?<AttendanceSupplement onEditExisting={row=>{setMessage('');setEditing({...row,start:inputTime(row.start),end:row.end?inputTime(row.end):'',reason:''})}} employees={data.employees} busy={busy} onSave={async body=>{setBusy(true);try{await api('/supplement',body);const savedPeriod=(body as {day:string}).day.slice(0,7);if(savedPeriod!==period)setPeriod(savedPeriod);else await load().catch(()=>{});setMessage('Đã lưu chấm công bổ sung.')}finally{setBusy(false)}}}/>:null}/>
 {clockAction&&<AttendanceClockDialog cameraMode={mobile} expectedEnd={expectedEnd} onExpectedEndChange={setExpectedEnd} lateReason={lateReason} onLateReasonChange={setLateReason} late={!!data?.activeShift&&checkoutLate(data.activeShift.expectedEnd,new Date(clockNow).toISOString())} action={clockAction} busy={busy} photoPreparing={photoPreparing} onClose={()=>setClockAction(null)} onPreparingChange={setPhotoPreparing} message={message} employees={data?.employees||[]} currentUserId={data?.currentUserId||''} code={code} name={name} onEmployeeChange={employee=>{setCode(employee?.code||'');setName(employee?.name||'')}} kind={kind} onKindChange={value=>{setKind(value);if(value==='other')setBreakHours(0)}} workLabel={workLabel} onWorkLabelChange={setWorkLabel} workReason={workReason} onWorkReasonChange={setWorkReason} breakHours={breakHours} onBreakChange={setBreakHours} files={files} onFilesChange={setFiles} fileRevision={fileRevision} onSubmit={()=>{if(mobile){setMessage('');setCameraReady(true);return}const action=clockAction;void run(async()=>{setMessage('Đang lấy vị trí và chuẩn bị ảnh…');const photo=await evidencePayload(files[0]);const location=await currentClockLocation();const saved=await api('/clock',{code,name,action,kind,workLabel,workReason,breakMinutes:Math.round(breakHours*60),expectedEnd:expectedEnd?expectedEnd+':00+07:00':undefined,lateReason,photo,location});setClockAction(null);setCameraReady(false);setLateReason('');setFiles([]);setFileRevision(value=>value+1);if(action==='out'){setWorkLabel('');setWorkReason('');if(kind==='other')setBreakHours(0)}setMessage(saved.approvalStatus==='pending'?'Đã chấm ra. Ngày công chờ quản lý / admin duyệt trước khi tính lương.':'Đã ghi nhận '+(action==='in'?'giờ vào':'giờ ra')+' cùng ảnh và vị trí hiện tại.')})}}/>}
 <DailyWork period={period}/>
 {!data?<p>Đang tải…</p>:<>

 {data.ownerAdmin&&<AttendanceImport onImported={load}/>}
 {data.admin&&<AttendanceReport period={period} ownerAdmin={data.ownerAdmin}/>}

 <AttendanceRecords onReview={row=>{setMessage('');setReviewRow(row)}} rows={data.rows} employees={data.employees} currentUserId={data.currentUserId} admin={data.admin} ownerAdmin={data.ownerAdmin} busy={busy} photoChangeEntryIds={data.photoChangeEntryIds||[]} visibleCount={visibleCount} onLoadMore={()=>setVisibleCount(count=>count+10)} hours={hours} onSetRate={row=>setRateRow(row)} onEdit={row=>{setMessage('');setEditing({...row,start:inputTime(row.start),end:row.end?inputTime(row.end):'',reason:''})}} onToggleEditable={row=>void run(async()=>{await api('/'+row.id,{editable:!row.editable},'PATCH')})}/>

 {data.admin&&<div className="review-card"><h2>Tổng giờ vào phiếu lương</h2><p>Giờ nghỉ trưa tự động được trừ trước khi tính lương. Ca chưa có giờ ra không được tính. Tổng hợp lại sẽ cập nhật cùng phiếu, giữ các khoản tạm ứng và hoa hồng.</p>
 <button className="btn" disabled={busy} onClick={()=>{setBusy(true);setMessage('');api('/preview?period='+period,{}).then(setPreview).catch(e=>setMessage(e.message)).finally(()=>setBusy(false))}}>Xem trước tổng giờ vào lương</button>
 {preview&&<><div style={{overflowX:'auto'}}><table style={{width:'100%'}}><thead><tr><th>Mã NV</th><th>Họ tên</th><th>Giờ</th><th>Đơn giá</th><th>Tiền lương</th></tr></thead><tbody>{preview.map(row=><tr key={row.id}><td>{row.employeeCode}</td><td>{row.worker}</td><td>{row.hours.toFixed(2)}</td><td>{row.rate.toLocaleString('vi-VN')}</td><td>{row.total.toLocaleString('vi-VN')} đ</td></tr>)}</tbody></table></div>
 <button className="btn" disabled={busy} onClick={()=>void run(async()=>{await api('/sync?period='+period,{});setMessage('Đã cập nhật phiếu lương tháng '+period)})}>Cập nhật giờ vào phiếu lương</button></>}
 </div>}
 </>}
 {rateRow&&<AttendanceRate row={rateRow} employee={employee(rateRow.userId)} period={period} busy={busy} onClose={()=>setRateRow(null)} onSave={async values=>{setBusy(true);setMessage('');try{await api('/'+rateRow.id+'/rate',values,'PATCH');await load();setPreview(null);setRateRow(null);setMessage('Đã cập nhật đơn giá buổi và tổng hợp lại lương.')}catch(error){throw error}finally{setBusy(false)}}}/>}
 {reviewRow&&<AttendanceReview message={message} row={reviewRow} busy={busy} onClose={()=>setReviewRow(null)} onSave={body=>void run(async()=>{await api('/'+reviewRow.id+'/review',body);setReviewRow(null);setMessage('Đã cập nhật duyệt và đồng bộ lương.')} )}/>}
 {editing&&<AttendanceDialog title="Sửa chấm công" busy={busy} onClose={()=>setEditing(null)}><p><strong>{employee(editing.userId)?.code} · {employee(editing.userId)?.name}</strong></p><form onSubmit={e=>{e.preventDefault();void run(async()=>{await api('/'+editing.id,{start:editing.start+':00+07:00',end:editing.end+':00+07:00',reason:editing.reason,breakMinutes:editing.breakMinutes,workLabel:editing.workLabel},'PATCH');setEditing(null)})}}><fieldset disabled={busy} style={{border:0,padding:0,display:'grid',gap:12}}>{editing.kind==='other'&&<label>Tên công việc khác <input required maxLength={180} value={editing.workLabel} onChange={event=>setEditing({...editing,workLabel:event.target.value})}/></label>}
 <label>Giờ vào <input type="datetime-local" required value={editing.start} onChange={e=>setEditing({...editing,start:e.target.value})}/></label>
 <label>Giờ ra <input type="datetime-local" required value={editing.end} onChange={e=>setEditing({...editing,end:e.target.value})}/></label>
 <label>Nghỉ trưa (giờ) <input required type="number" min={0} max={24} step={0.25} value={(editing.breakMinutes??0)/60} onChange={e=>setEditing({...editing,breakMinutes:Math.round(Number(e.target.value)*60)})}/></label>
 <label>Lý do sửa <input required maxLength={1000} value={editing.reason} onChange={e=>setEditing({...editing,reason:e.target.value})}/></label>
 <div style={{display:'flex',gap:12}}><button type="submit" className="btn primary" disabled={busy}>{busy?'Đang lưu…':'Lưu thay đổi'}</button><button type="button" className="btn" disabled={busy} onClick={()=>setEditing(null)}>Hủy</button></div></fieldset>{message&&<p role="alert">{message}</p>}</form></AttendanceDialog>}
 </section>;
}

function ClockPosition({point,label}:{point:any;label:string}){return point?<details className="clock-position"><summary>{label}</summary><small><a href={'https://www.google.com/maps?q='+encodeURIComponent(point.latitude+','+point.longitude)} target="_blank" rel="noopener noreferrer">{label}: {Number(point.latitude).toFixed(6)}, {Number(point.longitude).toFixed(6)}</a><br/>Sai số thiết bị: ±{Math.round(point.accuracy)} m</small></details>:null}
