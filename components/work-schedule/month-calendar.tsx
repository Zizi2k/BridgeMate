'use client';

import { AppIcon } from '../ui/icon';
import { Button } from '../ui/button';
import styles from './weekly-schedule.module.scss';

type DayStatus = { capacity?: number; registered: number; own: boolean; allowed: boolean; hasSchedules: boolean; shiftRows?: any[] };
type WeekStatus = { unlocked: boolean; closed: boolean; hasSchedules: boolean; registered: boolean; shiftCount: number; days: Record<string, DayStatus> };
type Props = { month: string; selectedWeek: string; selectedDay: string; statuses: Record<string, WeekStatus>; loading: boolean; lang: string; onMonthChange: (month: string) => void; onSelectDay: (day: string, status?: DayStatus) => void };

function monthDate(month: string) { return `${month}-01`; }
function weekStarts(month: string) {
  const first = monthDate(month);
  const firstIndex = (new Date(`${first}T12:00:00+07:00`).getDay() + 6) % 7;
  const start = addDays(first, -firstIndex);
  const year = Number(month.slice(0, 4));
  const monthNumber = Number(month.slice(5, 7));
  const lastNumber = new Date(year, monthNumber, 0).getDate();
  const lastDay = `${month}-${String(lastNumber).padStart(2, '0')}`;
  const lastIndex = (new Date(`${lastDay}T12:00:00+07:00`).getDay() + 6) % 7;
  const last = addDays(lastDay, 6 - lastIndex);
  const rows: string[][] = [];
  for (let cursor = start; cursor <= last; cursor = addDays(cursor, 7)) rows.push(Array.from({ length: 7 }, (_, index) => addDays(cursor, index)));
  return rows;
}
function addDays(day: string, offset: number) {
  const date = new Date(`${day}T12:00:00+07:00`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}
function shiftMonth(month: string, offset: number) {
  const date = new Date(`${month}-01T12:00:00+07:00`);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}

function MonthCalendar({ month, selectedWeek, selectedDay, statuses, loading, lang, onMonthChange, onSelectDay }: Props) {
  const vi = lang === 'vi';
  const locale = vi ? 'vi-VN' : 'en-GB';
  const t = (en: string, vn: string) => vi ? vn : en;
  const rows = weekStarts(month);
  const weekdayNames = Array.from({ length: 7 }, (_, index) => {
    const monday = addDays('2024-01-01', index);
    return new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(`${monday}T12:00:00+07:00`));
  });
  const monthTitle = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(`${month}-15T12:00:00+07:00`));
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());

  return <section className={styles.monthShell} aria-label={t('Choose a week from the monthly calendar', 'Chọn tuần từ lịch tháng')}>
    <header className={styles.monthHeader}>
      <div className={styles.monthTitle}><span className={styles.monthIcon}><AppIcon name="calendar-days"/></span><div><strong>{t('Schedule calendar', 'Lịch đăng ký')}</strong><small>{t('Select a week to view or register shifts', 'Chọn tuần để xem hoặc đăng ký ca')}</small></div></div>
      <div className={styles.monthNavigation}>
        {loading && <span className={styles.monthLoading}><AppIcon name="loader-circle"/>{t('Updating', 'Đang cập nhật')}</span>}
        <Button type="button" variant="outline" size="icon" className={styles.monthArrow} aria-label={t('Previous month', 'Tháng trước')} onClick={() => onMonthChange(shiftMonth(month, -1))}><AppIcon name="chevron-down" className={styles.previous}/></Button>
        <strong className={styles.monthName}>{monthTitle}</strong>
        <Button type="button" variant="outline" size="icon" className={styles.monthArrow} aria-label={t('Next month', 'Tháng sau')} onClick={() => onMonthChange(shiftMonth(month, 1))}><AppIcon name="chevron-down" className={styles.next}/></Button>
      </div>
    </header>
    <div className={styles.monthGrid}>
      <div className={styles.weekdayRow}>{weekdayNames.map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div>
      {rows.map(days => {
        const week = days[0];
        const status = statuses[week];
        const selected = week === selectedWeek;
        const weekClasses = [styles.monthWeek, selected && styles.monthWeekSelected, status?.hasSchedules && styles.monthWeekScheduled, status && !status.unlocked && styles.monthWeekLocked].filter(Boolean).join(' ');
        return <div className={weekClasses} key={week}>
          {days.map(day => {
            const dayStatus = status?.days?.[day];
            const isSelected = selectedDay === day;
            const dayClasses = [styles.monthDate, day.slice(0, 7) !== month && styles.outsideMonth, day === today && styles.todayDate, isSelected && styles.monthDateSelected, dayStatus?.own && styles.monthDateRegistered, dayStatus?.hasSchedules && styles.monthDateScheduled, dayStatus && !dayStatus.allowed && styles.monthDateLocked].filter(Boolean).join(' ');
            const dateText = Number(day.slice(8, 10));
            const registrationExpired = day < today || new Date(`${day}T08:00:00+07:00`).getTime() <= Date.now();
            const remaining = dayStatus?.capacity === undefined ? undefined : Math.max(0, dayStatus.capacity - dayStatus.registered);
            const dayDescription = dayStatus ? `${dayStatus.registered}/${dayStatus.capacity ?? '—'} ${t('registered', 'đã đăng ký')}${remaining === undefined ? '' : `, ${remaining}/${dayStatus.capacity} ${t('slots remaining', 'slot còn lại')}`}${dayStatus.own ? `, ${t('you are registered', 'bạn đã đăng ký')}` : ''}` : t('Loading availability', 'Đang tải số chỗ');
            return <button type="button" className={dayClasses} key={day} aria-pressed={isSelected} aria-label={`${dateText} ${weekdayNames[(new Date(`${day}T12:00:00+07:00`).getDay() + 6) % 7]}, ${dayDescription}`} onClick={() => onSelectDay(day, dayStatus)}>
              <span className={styles.dateNumber}>{dateText}</span>
              {dayStatus && <span className={styles.dateSlots}>{remaining ?? '—'}/{dayStatus.capacity ?? '—'}</span>}
              {dayStatus && <span className={styles.dateRemaining}>{registrationExpired ? t('Expired', 'Đã quá thời gian') : remaining === undefined ? t('Not open', 'Chưa mở') : remaining > 0 ? t('left', 'còn') : t('Full', 'Đã đủ')}</span>}
              {dayStatus?.own && <span className={styles.ownDayTag}><AppIcon name="check-check"/></span>}
              {day === today && <i className={styles.todayDot}/>}
            </button>;
          })}
        </div>;
      })}
    </div>
    <div className={styles.monthLegend}>
      <span><i className={styles.legendSelected}/>{t('Selected week', 'Tuần đang chọn')}</span>
      <span><i className={styles.legendScheduled}/>{t('Week with shifts', 'Tuần có lịch')}</span>
      <span><i className={styles.legendRegistered}/>{t('You are registered', 'Bạn đã đăng ký')}</span>
      <span><i className={styles.legendLocked}/>{t('Not opened', 'Chưa mở')}</span>
      <span className={styles.slotLegend}>{t('x/n registered · remaining slots shown on each day', 'x/n đã đăng ký · số slot còn lại trên từng ngày')}</span>
    </div>
  </section>;
}

export { MonthCalendar, weekStarts };
export type { DayStatus, WeekStatus };
