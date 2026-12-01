import {xlsxWorkbook,type Cell,type Sheet} from './payroll-export.ts';
import {netShiftMinutes} from './attendance.ts';
import {scheduleWeek,addScheduleDays} from './work-schedule.ts';
type Shift={id:string;userId:string;departmentId:string;locationId?:string;day:string;start:string;end:string;breakMinutes:number;employeeCode:string;employeeName:string;note:string};
type Place={id:string;name:string;address:string};
type Department={id:string;name:string};
const cell=(value:string|number,style=3):Cell=>({value,style});
const date=(value:string)=>value.split('-').reverse().join('/');
const time=(value:string)=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(value));
const hours=(minutes:number)=>Math.round(minutes/60*10000)/10000;
export async function workScheduleXlsx(week:string,rows:Shift[],locations:Place[],departments:Department[],scope=''){
 if(scheduleWeek(week)!==week)throw Error('INVALID_WEEK');
 const end=addScheduleDays(week,6);
 const shifts=rows.filter(row=>row.day>=week&&row.day<=end).sort((a,b)=>a.day.localeCompare(b.day)||a.start.localeCompare(b.start)||a.employeeName.localeCompare(b.employeeName,'vi'));
 if(!shifts.length)throw Error('NO_SCHEDULE');
 const department=(row:Shift)=>departments.find(item=>item.id===row.departmentId)?.name||'Chưa xác định';
 const place=(row:Shift)=>locations.find(item=>item.id===row.locationId);
 const placeName=(row:Shift)=>place(row)?.name||'Địa điểm chung / lịch cũ';
 const heading=()=>[[cell('LỊCH ĐĂNG KÝ LÀM VIỆC',1)],[cell('Tuần '+date(week)+' – '+date(end),1)],[cell(scope||'Theo phạm vi quyền xem và bộ lọc đã chọn')],[cell('Giờ Việt Nam (UTC+7). Giờ dự kiến đã trừ nghỉ giữa ca; lịch đăng ký không thay thế chấm công.')]];
 const detailHeaders=['STT','Ngày','Thứ','Mã nhân viên','Họ và tên','Phòng ban','Địa điểm','Địa chỉ','Bắt đầu (ngày giờ)','Kết thúc (ngày giờ)','Nghỉ (phút)','Giờ dự kiến','Ghi chú'];
 const detailRows:Cell[][]=[...heading(),detailHeaders.map(value=>cell(value,2))];
 const groups=new Map<string,{row:Shift;minutes:number;shifts:number;days:Set<string>;places:Set<string>}>();
 let total=0;
 shifts.forEach((row,index)=>{
  const minutes=netShiftMinutes(row.start,row.end,row.breakMinutes);total+=minutes;
  const weekday=['CN','T2','T3','T4','T5','T6','T7'][new Date(row.day+'T00:00:00Z').getUTCDay()];
  detailRows.push([cell(index+1),cell(date(row.day)),cell(weekday),cell(row.employeeCode),cell(row.employeeName),cell(department(row)),cell(placeName(row)),cell(place(row)?.address||''),cell(time(row.start)),cell(time(row.end)),cell(row.breakMinutes),cell(hours(minutes),4),cell(row.note)]);
  const key=row.userId+':'+row.departmentId;
  const item=groups.get(key)||{row,minutes:0,shifts:0,days:new Set<string>(),places:new Set<string>()};
  item.minutes+=minutes;item.shifts++;item.days.add(row.day);item.places.add(placeName(row));groups.set(key,item);
 });
 detailRows.push([cell('TỔNG'),...Array.from({length:10},()=>cell('')),cell(hours(total),4),cell(shifts.length+' ca đăng ký')]);
 const summary:Sheet={name:'Tong_hop_tuan',widths:[7,18,30,28,36,14,12,18],landscape:true,freeze:5,repeatRow:5,filter:'A5:H'+(groups.size+5),merges:['A1:H1','A2:H2','A3:H3','A4:H4'],rows:[...heading(),['STT','Mã nhân viên','Họ và tên','Phòng ban','Địa điểm','Ngày đăng ký','Số ca','Giờ dự kiến'].map(value=>cell(value,2)),...[...groups.values()].map((item,index)=>[cell(index+1),cell(item.row.employeeCode),cell(item.row.employeeName),cell(department(item.row)),cell([...item.places].join('\n')),cell(item.days.size),cell(item.shifts),cell(hours(item.minutes),4)]),[cell('TỔNG'),cell(''),cell(''),cell(''),cell(''),cell(''),cell(shifts.length),cell(hours(total),4)]]};
 const detail:Sheet={name:'Chi_tiet_dang_ky',rows:detailRows,widths:[7,14,7,18,30,28,28,42,25,25,14,16,55],landscape:true,freeze:5,repeatRow:5,filter:'A5:M'+(shifts.length+5),merges:['A1:M1','A2:M2','A3:M3','A4:M4']};
 return xlsxWorkbook([summary,detail]);
}
