'use client';

import { AppIcon } from '../ui/icon';
import { Button } from '../ui/button';
import styles from './weekly-schedule.module.scss';

type DayState = { allowed: boolean; label: string; buttonLabel: string; registered?: number; capacity?: number; registeredByViewer?: boolean; today: boolean };
type WeekCalendarProps = {
  periodLabel: string;
  days: string[];
  rows: any[];
  lang: string;
  canViewDepartment: boolean;
  dayState: Record<string, DayState>;
  hours: (rows: any[]) => string;
  employeeCount: number;
  registeredEmployeeCount: number;
  selectedDay: string;
  viewerId: string;
  onRegister: (day: string) => void;
  canEdit: (row: any) => boolean;
  canDelete:(row:any)=>boolean;
  onEdit: (row: any) => void;
  onDelete: (row: any) => void;
};

function localizedDay(day: string, lang: string) {
  const date = new Date(`${day}T12:00:00+07:00`);
  return {
    weekday: new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', { weekday: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(date),
    number: new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', { day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }).format(date),
  };
}

function time(value: string) {
  return new Date(Date.parse(value) + 7 * 60 * 60 * 1000).toISOString().slice(11, 16);
}

function ScheduleEntry({ row, lang, canEdit, canDelete, isOwn, onEdit, onDelete }: { row: any; lang: string; canEdit: boolean; canDelete:boolean; isOwn: boolean; onEdit: () => void; onDelete: () => void }) {
  const t = (en: string, vi: string) => lang === 'vi' ? vi : en;
  return <article className={`${styles.entry} ${isOwn ? styles.entryRegistered : ''}`}>
    <div className={styles.entryTime}><AppIcon name="calendar-days"/>{time(row.start)}–{time(row.end)}{!!row.overnight && <small>{t('+1 day', '+1 ngày')}</small>}</div>
    {row.employeeName && <strong className={styles.entryName}>{row.employeeName}{isOwn && <small className={styles.ownEntryTag}>{t('You', 'Bạn')}</small>}</strong>}
    {row.employeeCode && <span className={styles.entryMeta}>{row.employeeCode}</span>}
    {!row.preview && <span className={styles.entryMeta}>{t('Break', 'Nghỉ')}: {row.breakMinutes} {t('min', 'phút')}</span>}
    {row.note && <p className={styles.entryNote}>{row.note}</p>}
    {(canEdit||canDelete) && <div className={styles.entryActions}>{canEdit&&<Button type="button" variant="outline" size="small" onClick={onEdit}>{t('Edit', 'Sửa')}</Button>}{canDelete&&<Button type="button" variant="outline" size="small" onClick={onDelete}>{t('Delete', 'Xóa')}</Button>}</div>}
  </article>;
}

function WeekCalendar({ periodLabel, days, rows, lang, canViewDepartment, selectedDay, viewerId, dayState, hours, employeeCount, registeredEmployeeCount, onRegister, canEdit, canDelete, onEdit, onDelete }: WeekCalendarProps) {
  const t = (en: string, vi: string) => lang === 'vi' ? vi : en;
  const labels: Record<string, string> = {
    today: t('Today', 'Hôm nay'),
    booked: t('registered', 'đã đăng ký'),
    remaining: t('left', 'còn'),
    noTasks: t('No shifts', 'Trống'),
    register: t('Register', 'Đăng ký'),
    closed: t('Closed', 'Đã chốt'),
    full: t('Full', 'Đã đủ người'),
    notOpen: t('Not open', 'Chưa mở'),
    past: t('Past date', 'Ngày đã qua'),
    unavailable: t('Unavailable', 'Chưa thể đăng ký'),
  };

  return <section className={styles.calendarShell} aria-label={t('Weekly work schedule', 'Lịch làm việc trong tuần')}>
    <header className={styles.calendarHeader}>
      <div className={styles.calendarHeading}><AppIcon name="calendar-days"/>{t('Weekly calendar', 'Lịch theo tuần')}<strong className={styles.calendarPeriod}>{periodLabel}</strong></div>
      <div className={styles.calendarLegend}><span className={styles.legendItem}><i className={styles.legendDot}/>{t('Scheduled shift', 'Ca đã đăng ký')}</span><span>{t('Select a day to register', 'Chọn ngày để đăng ký')}</span></div>
    </header>
    <div className={styles.weekGrid}>
      {days.map(day => {
        const info = localizedDay(day, lang);
        const state = dayState[day];
        const dayRows = rows.filter(row => row.day === day).sort((a, b) => a.start.localeCompare(b.start));
        return <article className={`${styles.day} ${state.today ? styles.dayToday : ''} ${selectedDay === day ? styles.daySelected : ''}`} key={day}>
          <header className={styles.dayHeader}>
            <div className={styles.dayHeaderTop}><span className={styles.weekday}>{info.weekday}</span>{state.today && <small className={styles.todayTag}>{labels.today}</small>}</div>
            <strong className={styles.dayNumber}>{info.number}</strong>
            <span className={styles.capacity}>{state.capacity === undefined ? state.label : `${Math.max(0, state.capacity - (state.registered ?? 0))}/${state.capacity} ${labels.remaining}`}</span>
          </header>
          {dayRows.length ? <div className={styles.entries}>{dayRows.map(row => <ScheduleEntry key={row.id} row={row} lang={lang} canEdit={canEdit(row)} canDelete={canDelete(row)} isOwn={row.userId === viewerId} onEdit={() => onEdit(row)} onDelete={() => onDelete(row)}/>)}</div> : <div className={styles.emptyDay}>{labels.noTasks}</div>}
          {!state.registeredByViewer && <Button type="button" variant="outline" className={styles.registerButton} disabled={!state.allowed} aria-disabled={!state.allowed} onClick={() => onRegister(day)}>
            <AppIcon name={state.allowed ? 'plus' : 'shield-check'}/>{state.allowed ? labels.register : state.buttonLabel || labels.unavailable}
          </Button>}
        </article>;
      })}
    </div>
    <div className={styles.summary}>
      {canViewDepartment && <span className={styles.summaryItem}><strong>{registeredEmployeeCount}/{employeeCount}</strong>{t('employees registered', 'nhân viên đã đăng ký')}</span>}
      <span className={styles.summaryItem}><AppIcon name="calendar-days"/><strong>{hours(rows)}</strong>{t('planned hours', 'giờ dự kiến')}</span>
      <span className={styles.summaryItem}><AppIcon name="calendar-check"/><strong>{rows.length}</strong>{t('shifts', 'ca làm')}</span>
    </div>
  </section>;
}

export { WeekCalendar };
export type { DayState };
