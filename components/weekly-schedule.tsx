'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { actionFetch } from '../lib/action-feedback';
import { scheduleWeek, addScheduleDays, registrationDayPassed } from '../lib/work-schedule';
import {workLocationMapUrl} from '../lib/work-location-map';
import { localDay, netShiftMinutes } from '../lib/attendance';
import { readScheduleResponse } from '../lib/work-schedule-response';
import { searchEmployee } from '../lib/department-policy';
import { AppIcon } from './ui/icon';
import { Button } from './ui/button';
import { SearchInput } from './ui/search-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { WeekCalendar, type DayState } from './work-schedule/week-calendar';
import { ScheduleRegistrationDialog, type ScheduleForm } from './work-schedule/schedule-registration-dialog';
import { ScheduleConfirmDialog } from './work-schedule/schedule-confirm-dialog';
import ScheduleLocations from './work-schedule/schedule-locations';
import { CapacityPanel } from './work-schedule/capacity-panel';
import { MonthCalendar, weekStarts, type DayStatus, type WeekStatus } from './work-schedule/month-calendar';
import { ScheduleDetailsDialog } from './work-schedule/schedule-details-dialog';
import styles from './work-schedule/weekly-schedule.module.scss';

type Language = 'vi' | 'en';
type ViewMode = 'week' | 'month';
type ConfirmTarget = { type: 'delete'; row: any } | { type: 'close' | 'reopen' } | null;

const ERROR_MESSAGES: Record<string, [string, string]> = {
  NO_SCHEDULE:['No registered shifts match the selected week and filters.','Không có lịch đăng ký trong tuần và bộ lọc đang chọn.'],
  LOCATION_EXISTS:['This department already has a location with that name.','Phòng ban đã có địa điểm trùng tên. Hãy chọn Sửa hoặc nhập tên khác.'],
  LOCATION_REQUIRED:['Choose an active location in your department.','Chọn địa điểm đang hoạt động thuộc phòng ban của bạn.'],
  INVALID_LOCATION:['Enter a location name up to 120 characters and an address up to 500.','Nhập tên địa điểm tối đa 120 ký tự và địa chỉ tối đa 500 ký tự.'],
  SCHEDULE_CLOSED: ['This week is closed. Only an admin can edit or delete shifts.', 'Lịch tuần đã chốt. Nhân viên không được sửa hoặc xóa; quản lý vẫn có thể xóa lịch thuộc ban mình.'],
  INVALID_CAPACITY: ['Capacity must be a whole number from 0 to 10,000.', 'Số lượng phải là số nguyên từ 0 đến 10.000.'],
  CAPACITY_BELOW_REGISTERED: ['Capacity cannot be lower than the number of registered employees.', 'Không thể giảm số lượng dưới số nhân viên đã đăng ký.'],
  SCHEDULE_FULL: ['This day is full. Choose another day or wait for an opening.', 'Ngày này đã đủ người đăng ký. Chọn ngày khác hoặc chờ có chỗ trống.'],
  SCHEDULE_NOT_OPEN: ['Registration is not open for this day yet.', 'Ngày này chưa mở đăng ký.'],
  SCHEDULE_OVERLAP: ['This shift overlaps another shift you registered.', 'Ca đăng ký chồng giờ với một ca khác của bạn.'],
  SCHEDULE_PAST: ['Only shifts that have not started can be changed or removed.', 'Chỉ đăng ký, sửa hoặc xóa ca chưa tới giờ bắt đầu.'],
  SCHEDULE_CHANGED: ['The schedule changed in another session. Refresh and try again.', 'Lịch đã được thay đổi ở phiên khác. Làm mới rồi thử lại.'],
  INVALID_SCHEDULE: ['Check the date, times, overnight setting and break duration.', 'Kiểm tra ngày, giờ vào/ra, ca qua đêm và nghỉ trưa.'],
  DEPARTMENT_REQUIRED: ['An admin must approve your department before you can register.', 'Cần được admin xác nhận phòng ban trước khi đăng ký.'],
  EMPLOYEE_NOT_ASSIGNED: ['An admin must assign your employee code before you can register.', 'Cần mã nhân viên do admin cấp trước khi đăng ký.'],
  FORBIDDEN: ['You can only change or remove your own schedule.', 'Bạn chỉ được sửa hoặc xóa lịch của chính mình.'],
};

function text(lang: Language, en: string, vi: string) { return lang === 'vi' ? vi : en; }
const clock = (value: string) => new Date(Date.parse(value) + 7 * 60 * 60 * 1000).toISOString().slice(11, 16);
const plannedHours = (rows: any[]) => rows.reduce((sum, row) => sum + netShiftMinutes(row.start, row.end, row.breakMinutes) / 60, 0).toFixed(2);


async function api(path: string, method = 'GET', body?: object, lang: Language = 'vi') {
  const response = await actionFetch('/api/work-schedules' + path, { method, cache: 'no-store', ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  const result = await readScheduleResponse(response);
  if (response.status === 401) window.dispatchEvent(new Event('bm-session-expired'));
  if (!response.ok) {
    const code = result.error?.code || '';
    if (code === 'INVALID_WEEK') throw Error(text(lang, 'The selected week is not valid.', 'Ngày trong tuần chưa hợp lệ.'));
    throw Error(ERROR_MESSAGES[code]?.[lang === 'vi' ? 1 : 0] || text(lang, 'Could not load or save the schedule. Please try again.', 'Không tải hoặc lưu được lịch. Vui lòng thử lại.'));
  }
  return result.data;
}

function WeeklySchedule({ lang = 'vi' }: { lang?: string }) {
  const locale: Language = lang === 'vi' ? 'vi' : 'en';
  const t = (en: string, vi: string) => text(locale, en, vi);
  const today = localDay();
  const [week, setWeek] = useState(() => scheduleWeek());
  const [selectedDay, setSelectedDay] = useState(() => localDay());
  const [month, setMonth] = useState(() => scheduleWeek().slice(0, 7));
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [monthStatuses, setMonthStatuses] = useState<Record<string, WeekStatus>>({});
  const [monthLoading, setMonthLoading] = useState(true);
  const [departmentId, setDepartmentId] = useState('');
  const [locationId,setLocationId]=useState('');
  const [departments, setDepartments] = useState<any[]>([]);
  const [data, setData] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [loadError, setLoadError] = useState('');
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState<any>(null);
  const [viewingRow, setViewingRow] = useState<any>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget>(null);
  const createDraft = (selectedWeek: string, selectedDay?: string): ScheduleForm => ({
    id: crypto.randomUUID(),
    day: selectedDay || (today >= selectedWeek && today <= addScheduleDays(selectedWeek, 6) ? today : selectedWeek),
    start: '08:00', end: '17:00', overnight: false, breakHours: 1, note: '',
  });
  const [draft, setDraft] = useState<ScheduleForm>(() => createDraft(scheduleWeek()));
  const activeWeek = useRef(week);
  activeWeek.current = week;
  const weekEnd = addScheduleDays(week, 6);
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => addScheduleDays(week, index)), [week]);

  useEffect(() => {
    setDraft(createDraft(week, selectedDay >= week && selectedDay <= addScheduleDays(week, 6) ? selectedDay : undefined));
    setEditing((current: any) => current && scheduleWeek(current.day) === week ? current : null);
  }, [week]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    setData(null);
    const query = new URLSearchParams({ week, departmentId, locationId });
    api('?' + query, 'GET', undefined, locale)
      .then(result => { if (active) setData(result); })
      .catch(error => { if (active) setLoadError(error instanceof Error ? error.message : t('Could not load the schedule.', 'Không tải được lịch.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [week, departmentId, locationId, revision, locale]);

  useEffect(() => {
    let active = true;
    const weeks = weekStarts(month).map(days => days[0]);
    setMonthLoading(true);
    setMonthStatuses({});
    const loadMonth = async () => {
      const results = await Promise.all(weeks.map(async weekStart => {
        try {
          const query = new URLSearchParams({ week: weekStart, departmentId, locationId });
          const result = await api('?' + query, 'GET', undefined, locale);
          const ownDepartmentId = result.registrationDepartmentId || result.capacityDepartmentId || '';
          const closed = !!result.closures?.some((item: any) => item.departmentId === ownDepartmentId);
          const rows = result.rows || [];
          const registered = !!result.viewerId && rows.some((row: any) => row.userId === result.viewerId && row.departmentId === ownDepartmentId);
          const capacityByDay = result.capacities || [];
          const countByDay = result.capacityCounts || [];
          const hasOpenSeat = Array.from({ length: 7 }, (_, index) => addScheduleDays(weekStart, index)).some(day => {
            if (day < today || registrationDayPassed(day)) return false;
            const capacity = capacityByDay.find((item: any) => item.departmentId === (result.capacityDepartmentId || ownDepartmentId) && item.day === day)?.capacity;
            const count = Number(countByDay.find((item: any) => item.departmentId === (result.capacityDepartmentId || ownDepartmentId) && item.day === day)?.registered || 0);
            return capacity !== undefined && count < capacity;
          });
          const weekEndDate = addScheduleDays(weekStart, 6);
          const dayStatuses = Object.fromEntries(Array.from({ length: 7 }, (_, index) => {
            const day = addScheduleDays(weekStart, index);
            const dayCapacity = capacityByDay.find((item: any) => item.departmentId === (result.capacityDepartmentId || ownDepartmentId) && item.day === day)?.capacity;
            const dayRegistered = Number(countByDay.find((item: any) => item.departmentId === (result.capacityDepartmentId || ownDepartmentId) && item.day === day)?.registered || 0);
            const own = rows.some((row: any) => row.userId === result.viewerId && row.departmentId === ownDepartmentId && row.day === day);
            const hasSchedules = dayRegistered > 0;
            const dayClosed = closed;
            const past = day < today;
            const startTimePassed = registrationDayPassed(day);
            const full = !result.ownerAdmin && !own && (dayCapacity === undefined || dayRegistered >= dayCapacity);
            const allowed = !!result.canRegister && weekEndDate >= today && !past && !startTimePassed && (result.ownerAdmin || !dayClosed) && (result.ownerAdmin || !full);
            return [day, { capacity: dayCapacity, registered: dayRegistered, own, allowed, hasSchedules, shiftRows: rows.filter((row: any) => row.day === day) }];
          }));
          return [weekStart, {
            unlocked: !!result.canRegister && weekEndDate >= today && !closed && (hasOpenSeat || registered),
            closed,
            hasSchedules: countByDay.some((item: any) => Number(item.registered) > 0),
            registered,
            shiftCount: countByDay.reduce((sum: number, item: any) => sum + Number(item.registered || 0), 0),
            days: dayStatuses,
          } satisfies WeekStatus] as const;
        } catch {
          return [weekStart, { unlocked: false, closed: false, hasSchedules: false, registered: false, shiftCount: 0, days: {} } satisfies WeekStatus] as const;
        }
      }));
      if (active) setMonthStatuses(Object.fromEntries(results));
      if (active) setMonthLoading(false);
    };
    void loadMonth();
    return () => { active = false; };
  }, [month, departmentId, locationId, revision, locale, today]);

  useEffect(() => {
    if (!data?.ownerAdmin) return;
    let active = true;
    actionFetch('/api/departments', { cache: 'no-store' }).then(async response => {
      if (response.ok && active) setDepartments((await response.json()).data);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [data?.ownerAdmin]);

  useEffect(() => {
    if (data?.ownerAdmin && !departmentId && departments.length === 1) {
      setDepartmentId(String(departments[0].id));
    }
  }, [data?.ownerAdmin, departmentId, departments]);

  const employeeMap = new Map<string, any>();
  for (const person of data?.employees || []) employeeMap.set(person.id, person);
  for (const row of data?.rows || []) if (!employeeMap.has(row.userId)) employeeMap.set(row.userId, { id: row.userId, code: row.employeeCode, name: row.employeeName, departmentId: row.departmentId, departmentName: departments.find(item => item.id === row.departmentId)?.name || t('Previously registered department', 'Phòng ban đã đăng ký') });
  const people = [...employeeMap.values()]
    .filter(person => !search || searchEmployee(`${person.code} ${person.name}`).includes(searchEmployee(search)))
    .sort((a, b) => a.name.localeCompare(b.name, locale === 'vi' ? 'vi' : 'en'));
  const visibleIds = new Set(people.map(person => person.id));
  const rows = (data?.rows || []).filter((row: any) => visibleIds.has(row.userId));
  const ownerAdmin = !!data?.ownerAdmin;
  const ownDepartment = data?.registrationDepartmentId || '';
  const capacityDepartment = data?.capacityDepartmentId || '';
  const ownClosed = !!data?.closures?.some((item: any) => item.departmentId === ownDepartment);
  const capacityClosed = !!data?.closures?.some((item: any) => item.departmentId === capacityDepartment);
  const currentForm = editing || draft;
  const formDay = currentForm.day;
  const alreadyBooked = (data?.rows || []).some((row: any) => row.userId === data?.viewerId && row.departmentId === ownDepartment && row.day === formDay);
  const ownCapacity = (data?.capacities || []).find((item: any) => item.departmentId === ownDepartment && item.day === formDay)?.capacity;
  const ownRegistered = Number((data?.capacityCounts || []).find((item: any) => item.departmentId === ownDepartment && item.day === formDay)?.registered || 0);
  const noSeat = !!data && data.week === week && !ownerAdmin && !alreadyBooked && (ownCapacity === undefined || ownRegistered >= ownCapacity);

  const dayState: Record<string, DayState> = Object.fromEntries(days.map(day => {
    const capacity = (data?.capacities || []).find((item: any) => item.departmentId === capacityDepartment && item.day === day)?.capacity;
    const registered = Number((data?.capacityCounts || []).find((item: any) => item.departmentId === capacityDepartment && item.day === day)?.registered || 0);
    const already = (data?.rows || []).some((row: any) => row.userId === data?.viewerId && row.departmentId === ownDepartment && row.day === day);
    const isPast = day < today;
    const startTimePassed = registrationDayPassed(day);
    const isClosed = ownClosed;
    const full = !ownerAdmin && !already && (ownCapacityFor(day) === undefined || ownCountFor(day) >= ownCapacityFor(day)!);
    const allowed = !!data?.canRegister && weekEnd >= today && !isPast && !startTimePassed && (ownerAdmin || !isClosed) && (ownerAdmin || !full);
    const registrationStatus = data?.registrationStatus;
    const approvalPending = registrationStatus === 'pending';
    const label = allowed ? t('Open', 'Đang mở') : approvalPending ? t('Account awaiting approval', 'Tài khoản chờ duyệt') : ownerAdmin && !data?.canRegister ? t('Admin view', 'Chế độ quản trị') : isPast || startTimePassed ? t('Registration time passed', 'Đã quá thời gian') : registrationStatus === 'employee_unassigned' ? t('Employee setup required', 'Chờ cấp mã nhân viên') : registrationStatus === 'no_department' ? t('Department approval required', 'Chưa có phòng ban được duyệt') : !data?.canRegister ? t('Admin setup required', 'Chờ admin xử lý') : weekEnd < today ? t('Past week', 'Tuần đã qua') : isClosed && !ownerAdmin ? t('Closed', 'Đã chốt') : full ? ownCapacityFor(day) === undefined ? t('Not open', 'Chưa mở') : t('Full', 'Đã đủ') : t('Unavailable', 'Chưa mở');
    return [day, { allowed, label, buttonLabel: allowed ? t('Register', 'Đăng ký') : label, registered, capacity, registeredByViewer: already, today: day === today }];
  }));

  function ownCapacityFor(day: string) { return (data?.capacities || []).find((item: any) => item.departmentId === ownDepartment && item.day === day)?.capacity; }
  function ownCountFor(day: string) { return Number((data?.capacityCounts || []).find((item: any) => item.departmentId === ownDepartment && item.day === day)?.registered || 0); }
  function navigateWeek(next: string, focusDay?: string, keepFormOpen = false, preserveMonth = false) {
    const monday = scheduleWeek(next);
    const focus = focusDay || (today >= monday && today <= addScheduleDays(monday, 6) ? today : monday);
    if (!keepFormOpen) { setFormOpen(false); setEditing(null); }
    const nextMonth = monday.slice(0, 7);
    setWeek(monday); setSelectedDay(focus); if (!preserveMonth) setMonth(nextMonth); setMessage(''); setLoadError('');
  }
  function selectDay(day: string, status?: DayStatus) {
    navigateWeek(day, day, !!status?.allowed, true);
    const ownShift = status?.shiftRows?.find(row => row.userId === data?.viewerId && row.day === day);
    if (ownShift) setViewingRow(ownShift);
    else if (status?.allowed) startRegistration(day, true);
  }
  function startRegistration(day: string, knownAllowed = false) {
    if (!(knownAllowed || dayState[day]?.allowed)) return;
    setEditing(null);
    setDraft(createDraft(week, day));
    setMessage('');
    setFormOpen(true);
  }
  function startEditing(row: any) {
    const rowWeek = scheduleWeek(row.day);
    if (rowWeek !== week) navigateWeek(row.day, row.day, true);
    setEditing({ ...row, start: clock(row.start), end: clock(row.end), overnight: !!row.overnight, breakHours: row.breakMinutes / 60 });
    setMessage('');
    setFormOpen(true);
  }
  function canEdit(row: any) {
    return ownerAdmin || (row.userId === data?.viewerId && !data?.closures?.some((item: any) => item.departmentId === row.departmentId) && Date.parse(row.start) > Date.now());
  }

  function canDelete(row:any){
    return ownerAdmin||!!data?.canDeleteDepartment&&row.departmentId===ownDepartment||canEdit(row);
  }
  async function save(method: 'POST' | 'PATCH' | 'DELETE', row: any) {
    setBusy(true);
    setMessage('');
    try {
      const target = method === 'DELETE' ? row : { ...row, ...(editing ? { id: editing.id, version: editing.version } : {}) };
      const payload = method === 'DELETE' ? { version: target.version } : { id: target.id, version: target.version, locationId:target.locationId??locationId, day: target.day, start: target.start, end: target.end, overnight: target.overnight, breakMinutes: Math.round(target.breakHours * 60), note: target.note };
      await api(method === 'POST' ? '' : '/' + target.id, method, payload, locale);
      setMessage(method === 'DELETE' ? t('Shift deleted.', 'Đã xóa ca đăng ký.') : t('Weekly schedule saved.', 'Đã lưu đăng ký lịch làm tuần.'));
      setFormOpen(false);
      setEditing(null);
      setDraft(createDraft(activeWeek.current));
      setRevision(value => value + 1);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('Could not save this shift.', 'Không lưu được lịch.'));
    } finally { setBusy(false); }
  }

  async function submitSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing && new Date(`${currentForm.day}T${currentForm.start}:00+07:00`).getTime() <= Date.now()) {
      setMessage(t('This start time has passed. Choose a future time.', 'Giờ bắt đầu đã qua. Hãy chọn thời gian trong tương lai.'));
      return;
    }
    await save(editing ? 'PATCH' : 'POST', currentForm);
  }

  async function exportExcel(){
    setBusy(true);setMessage('');
    try{
      const query=new URLSearchParams({week,departmentId,locationId,q:search,format:'xlsx'});
      const response=await actionFetch('/api/work-schedules?'+query,{cache:'no-store'});
      if(!response.ok){const result=await readScheduleResponse(response);throw Error(ERROR_MESSAGES[result.error?.code||'']?.[locale==='vi'?1:0]||t('Could not export the schedule.','Không xuất được lịch đăng ký.'))}
      const url=URL.createObjectURL(await response.blob()),link=document.createElement('a');
      link.href=url;link.download='Lich_dang_ky_'+week+'.xlsx';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      setMessage(t('Excel file exported.','Đã xuất file Excel lịch đăng ký.'));
    }catch(error){setMessage(error instanceof Error?error.message:'Không xuất được file.')}finally{setBusy(false)}
  }

  async function saveCapacity(values: { day: string; capacity: number }[]) {
    setBusy(true); setMessage('');
    try { await api('/capacity', 'PATCH', { departmentId: capacityDepartment, locationId, days: values }, locale); setRevision(value => value + 1); setMessage(t('Daily registration limits saved.', 'Đã lưu số lượng đăng ký theo ngày.')); }
    catch (error) { setMessage(error instanceof Error ? error.message : t('Could not save the daily limits.', 'Không lưu được số lượng.')); }
    finally { setBusy(false); }
  }

  async function confirmAction() {
    if (!confirmTarget) return;
    if (confirmTarget.type === 'delete') { await save('DELETE', confirmTarget.row); setConfirmTarget(null); return; }
    setBusy(true); setMessage('');
    const reopen = confirmTarget.type === 'reopen';
    try { await api('/close', reopen ? 'DELETE' : 'POST', { departmentId: capacityDepartment, week }, locale); setEditing(null); setFormOpen(false); setRevision(value => value + 1); setMessage(reopen ? t('Registration reopened for this week.', 'Đã mở lại đăng ký tuần này.') : t('Week registration closed.', 'Đã chốt lịch tuần.')); }
    catch (error) { setMessage(error instanceof Error ? error.message : reopen ? t('Could not reopen this week.', 'Không mở lại được lịch tuần.') : t('Could not close this week.', 'Không chốt được lịch.')); }
    finally { setBusy(false); setConfirmTarget(null); }
  }

  const dateInput = (day: string) => new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', { day: '2-digit', month: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(`${day}T12:00:00+07:00`));
  const departmentName = departments.find(item => item.id === capacityDepartment)?.name || data?.employees?.find((person: any) => person.departmentId === capacityDepartment)?.departmentName || '';
  const registeredEmployeeCount = people.filter(person => rows.some((row: any) => row.userId === person.id)).length;
  const formLocation = data?.locations?.find((item:any)=>item.id===(editing?.locationId??locationId));
  const selectedLocation = data?.locations?.find((item:any)=>item.id===locationId);
  const weekLabel = `${dateInput(week)} — ${dateInput(weekEnd)}`;

  function jumpToMonth(nextMonth: string) {
    setMonth(nextMonth);
  }

  return <section className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>{t('TEAM AVAILABILITY', 'LỊCH CỦA NHÓM')}</span><h1>{t('Weekly work schedule', 'Lịch làm việc tuần')}</h1><p>{t('Choose a day on the calendar to register a shift. Planned shifts do not replace attendance records or calculate payroll.', 'Chọn ngày trên lịch để đăng ký ca. Lịch dự kiến không thay thế chấm công và không tự tính vào lương.')}</p></div></header>

    <div className={styles.controls}>
      <div className={styles.weekNavigation}>
        <div className={styles.weekNavigationFooter}>
          <Button type="button" variant="outline" size="icon" className={styles.iconButton} disabled={busy} aria-label={t('Previous week', 'Tuần trước')} onClick={() => navigateWeek(addScheduleDays(week, -7))}><AppIcon name="chevron-down" className={styles.previous}/></Button>
          <strong>{weekLabel}</strong>
          <Button type="button" variant="outline" size="icon" className={styles.iconButton} disabled={busy} aria-label={t('Next week', 'Tuần sau')} onClick={() => navigateWeek(addScheduleDays(week, 7))}><AppIcon name="chevron-down" className={styles.next}/></Button>
          <Button type="button" variant="outline" className={styles.toolbarButton} disabled={busy} onClick={() => navigateWeek(scheduleWeek())}>{t('This week', 'Tuần này')}</Button>
        </div>
      </div>
      <Button type="button" variant="outline" className={styles.toolbarButton} disabled={busy || loading} onClick={() => setRevision(value => value + 1)}><AppIcon name={loading ? 'loader-circle' : 'calendar-days'} className={loading ? styles.spin : undefined}/>{t('Refresh', 'Làm mới')}</Button>
      <Button type="button" variant="outline" disabled={busy||loading||!data} onClick={()=>void exportExcel()}><AppIcon name="file-text"/>{t('Export Excel','Xuất Excel lịch đăng ký')}</Button>
      {data?.ownerAdmin && <Select items={[{ value: '', label: t('All departments', 'Tất cả phòng ban') }, ...departments.map(item => ({ value: item.id, label: item.name }))]} value={departmentId} onValueChange={value => { setDepartmentId(String(value ?? ''));setLocationId('');setFormOpen(false);setEditing(null); setMessage(''); }}>
        <SelectTrigger className={styles.departmentSelect} aria-label={t('Filter by department', 'Lọc phòng ban')}><SelectValue placeholder={t('All departments', 'Tất cả phòng ban')}/></SelectTrigger>
        <SelectContent><SelectItem value="">{t('All departments', 'Tất cả phòng ban')}</SelectItem>{departments.map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
      </Select>}
      {data?.canViewDepartment && <SearchInput containerClassName={styles.search} aria-label={t('Search employees', 'Tìm nhân viên')} placeholder={t('Employee code or name', 'Mã nhân viên hoặc họ tên')} value={search} onChange={event => setSearch(event.target.value)}/>}
      <span className={styles.toolbarSpacer}/>
      <div className={styles.viewToggle} role="group" aria-label={t('Calendar view', 'Chế độ lịch')}>
        <Button type="button" variant="ghost" className={`${styles.viewButton} ${viewMode === 'week' ? styles.viewButtonActive : ''}`} aria-pressed={viewMode === 'week'} onClick={() => setViewMode('week')}><AppIcon name="calendar-days"/>{t('Week', 'Tuần')}</Button>
        <Button type="button" variant="ghost" className={`${styles.viewButton} ${viewMode === 'month' ? styles.viewButtonActive : ''}`} aria-pressed={viewMode === 'month'} onClick={() => setViewMode('month')}><AppIcon name="calendar-check"/>{t('Month', 'Tháng')}</Button>
      </div>
    </div>

    {data&&<section className={styles.panel}><label>{t('Work location','Địa điểm làm việc')}<Select items={[{value:'',label:t('General / existing schedules','Địa điểm chung / lịch cũ')},...(data.locations||[]).filter((item:any)=>item.departmentId===(capacityDepartment||ownDepartment)&&item.active).map((item:any)=>({value:item.id,label:item.name}))]} value={locationId} onValueChange={value=>{setLocationId(String(value??''));setFormOpen(false);setEditing(null);setMessage('')}}><SelectTrigger aria-label={t('Work location','Địa điểm làm việc')}><SelectValue/></SelectTrigger><SelectContent><SelectItem value="">{t('General / existing schedules','Địa điểm chung / lịch cũ')}</SelectItem>{(data.locations||[]).filter((item:any)=>item.departmentId===(capacityDepartment||ownDepartment)&&item.active).map((item:any)=><SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select></label>{selectedLocation&&<p><a href={workLocationMapUrl(selectedLocation)} target="_blank" rel="noopener noreferrer">{selectedLocation.name}{selectedLocation.address?' · '+selectedLocation.address:''} ↗ Google Maps</a></p>}</section>}
    {data?.canManageCapacity&&capacityDepartment&&<ScheduleLocations locations={(data.locations||[]).filter((item:any)=>item.departmentId===capacityDepartment)} busy={busy} onSave={async(location:any)=>{setBusy(true);setMessage('');try{await api('/locations'+(location.id?'/'+location.id:''),location.id?'PATCH':'POST',{...location,departmentId:capacityDepartment},locale);setRevision(value=>value+1);setMessage(t('Location saved.','Đã lưu địa điểm làm việc.'));return true}catch(error){setMessage(error instanceof Error?error.message:'Không lưu được địa điểm');return false}finally{setBusy(false)}}}/>}
    {message && !formOpen && <p className={styles.statusMessage} role="status">{message}</p>}
    {loadError && <div className={styles.error} role="alert">{loadError}<Button type="button" variant="outline" size="small" onClick={() => setRevision(value => value + 1)}>{t('Try again', 'Thử lại')}</Button></div>}
    {viewMode === 'month'
      ? <MonthCalendar month={month} selectedWeek={week} selectedDay={selectedDay} statuses={monthStatuses} loading={monthLoading} lang={locale} onMonthChange={jumpToMonth} onSelectDay={selectDay}/>
      : loading && !data
        ? <div className={styles.emptyState} role="status"><AppIcon name="loader-circle" className={styles.spin}/><strong>{t('Loading the week…', 'Đang tải lịch tuần…')}</strong></div>
        : data && <>
          <WeekCalendar periodLabel={weekLabel} days={days} rows={rows} lang={locale} canViewDepartment={!!data.canViewDepartment} selectedDay={selectedDay} viewerId={data.viewerId} dayState={dayState} hours={plannedHours} employeeCount={people.length} registeredEmployeeCount={registeredEmployeeCount} onRegister={startRegistration} canEdit={canEdit} canDelete={canDelete} onEdit={startEditing} onDelete={row => setConfirmTarget({ type: 'delete', row })}/>
        </>}
    {data?.canManageCapacity && <CapacityPanel key={`${week}:${capacityDepartment}:${locationId}:${revision}`} days={days} departmentId={capacityDepartment} departmentName={departmentName+' · '+(data?.locations?.find((item:any)=>item.id===locationId)?.name||t('General / existing schedules','Địa điểm chung / lịch cũ'))} limits={data.capacities || []} counts={data.capacityCounts || []} busy={busy} lang={locale} closed={capacityClosed} canEdit={!!data.canManageCapacity} onSave={saveCapacity} onCloseWeek={() => setConfirmTarget({ type: 'close' })} onReopenWeek={ownerAdmin ? () => setConfirmTarget({ type: 'reopen' }) : undefined}/>}
    {data && !data.canRegister && !data.ownerAdmin && <div className={styles.closedBanner}><AppIcon name="shield-check"/>{data.registrationStatus === 'pending' ? t('Your account is waiting for a workspace admin to approve your department request.', 'Tài khoản của bạn đang chờ admin không gian làm việc duyệt yêu cầu phòng ban.') : data.registrationStatus === 'employee_unassigned' ? t('A workspace admin needs to assign your employee code before you can register a shift.', 'Admin không gian làm việc cần cấp mã nhân viên trước khi bạn đăng ký ca.') : t('An approved department and employee code are required before you can register a shift.', 'Cần phòng ban được duyệt và mã nhân viên trước khi bạn đăng ký ca.')}</div>}
    {data && !people.length && <div className={styles.emptyState}><AppIcon name="users"/><strong>{t('No employees or shifts match this view.', 'Không có nhân viên hoặc ca làm phù hợp với bộ lọc.')}</strong></div>}

    <ScheduleRegistrationDialog locationMapUrl={formLocation?workLocationMapUrl(formLocation):undefined} locationName={data?.locations?.find((item:any)=>item.id===(editing?.locationId??locationId))?.name||t('General / existing schedules','Địa điểm chung / lịch cũ')} open={formOpen} onOpenChange={open => { if (!open && !busy) { setFormOpen(false); setEditing(null); setMessage(''); } }} editing={editing} form={currentForm} onChange={patch => editing ? setEditing((current: any) => ({ ...current, ...patch })) : setDraft(current => ({ ...current, ...patch }))} busy={busy} noSeat={noSeat && !editing} timePassed={!editing && new Date(`${currentForm.day}T${currentForm.start}:00+07:00`).getTime() <= Date.now()} message={message} lang={locale} onSave={event => void submitSchedule(event)}/>
    <ScheduleDetailsDialog open={!!viewingRow} row={viewingRow} registered={monthStatuses[scheduleWeek(viewingRow?.day || week)]?.days?.[viewingRow?.day]?.registered ?? ownCountFor(viewingRow?.day || week)} capacity={monthStatuses[scheduleWeek(viewingRow?.day || week)]?.days?.[viewingRow?.day]?.capacity ?? ownCapacityFor(viewingRow?.day || week)} lang={locale} canEdit={!!viewingRow && canEdit(viewingRow)} canDelete={!!viewingRow&&canDelete(viewingRow)} onOpenChange={open => { if (!open) setViewingRow(null); }} onEdit={() => { if (viewingRow) startEditing(viewingRow); setViewingRow(null); }} onDelete={() => { if (viewingRow) setConfirmTarget({ type: 'delete', row: viewingRow }); setViewingRow(null); }}/>
    <ScheduleConfirmDialog open={!!confirmTarget} onOpenChange={open => { if (!open && !busy) setConfirmTarget(null); }} title={confirmTarget?.type === 'close' ? t('Close this week?', 'Chốt lịch tuần này?') : confirmTarget?.type === 'reopen' ? t('Reopen registration?', 'Mở lại đăng ký?') : t('Delete this shift?', 'Xóa ca đăng ký này?')} description={confirmTarget?.type === 'close' ? t('Users will no longer be able to register or change shifts this week.', 'User sẽ không thể đăng ký hoặc sửa ca trong tuần này.') : confirmTarget?.type === 'reopen' ? t('Users who meet the department and employee requirements will be able to register again.', 'User đủ điều kiện phòng ban và mã nhân viên sẽ có thể đăng ký lại.') : t('This removes the shift from the weekly calendar.', 'Ca làm sẽ bị xóa khỏi lịch tuần.')} confirmLabel={confirmTarget?.type === 'close' ? t('Close week', 'Chốt lịch tuần') : confirmTarget?.type === 'reopen' ? t('Reopen registration', 'Mở lại đăng ký') : t('Delete shift', 'Xóa ca')} destructive={confirmTarget?.type === 'delete'} busy={busy} lang={locale} onConfirm={() => void confirmAction()}/>
  </section>;
}

export default WeeklySchedule;
