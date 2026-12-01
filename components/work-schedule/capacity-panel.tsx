'use client';

import { useState } from 'react';
import { AppIcon } from '../ui/icon';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import styles from './weekly-schedule.module.scss';

type Props = { days: string[]; departmentId: string; departmentName: string; limits: any[]; counts: any[]; busy: boolean; lang: string; closed: boolean; canEdit: boolean; onSave: (values: { day: string; capacity: number }[]) => Promise<void>; onCloseWeek?: () => void; onReopenWeek?: () => void };

function CapacityPanel({ days, departmentId, departmentName, limits, counts, busy, lang, closed, canEdit, onSave, onCloseWeek, onReopenWeek }: Props) {
  const vi = lang === 'vi', t = (en: string, vn: string) => vi ? vn : en;
  const available = days.filter(day => day >= new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()));
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, number>>(() => Object.fromEntries(available.map(day => [day, limits.find(row => row.departmentId === departmentId && row.day === day)?.capacity ?? Number(counts.find(row => row.departmentId === departmentId && row.day === day)?.registered || 0)])));
  const formatted = (day: string) => new Intl.DateTimeFormat(vi ? 'vi-VN' : 'en-GB', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(`${day}T12:00:00+07:00`));

  return <section className={styles.panel}>
    <header className={styles.panelHeader}><div><h2>{t('Registration capacity', 'Số lượng đăng ký')}</h2><p>{departmentName || t('Choose a department to view capacity.', 'Chọn phòng ban để xem số lượng.')}{closed ? ` · ${t('Week closed', 'Tuần đã chốt')}` : ''}</p></div><div className={styles.formActions}>
      {canEdit && departmentId && available.length > 0 && <Button type="button" variant="outline" size="small" onClick={() => setOpen(!open)} aria-expanded={open}><AppIcon name="calendar-days"/>{open ? t('Hide setup', 'Ẩn cài đặt') : t('Set daily limits', 'Thiết lập số lượng')}</Button>}
      {canEdit && departmentId && !closed && onCloseWeek && <Button type="button" variant="outline" size="small" disabled={busy} onClick={() => void onCloseWeek()}><AppIcon name="check"/>{t('Close registration', 'Chốt lịch tuần')}</Button>}
      {canEdit && departmentId && closed && onReopenWeek && <Button type="button" variant="outline" size="small" className={styles.reopenButton} disabled={busy} onClick={() => void onReopenWeek()}><AppIcon name="calendar-check"/>{t('Reopen registration', 'Mở lại đăng ký')}</Button>}
    </div></header>
    {departmentId ? <div className={styles.capacityGrid}>{days.map(day => {
      const capacity = limits.find(row => row.departmentId === departmentId && row.day === day)?.capacity;
      const registered = Number(counts.find(row => row.departmentId === departmentId && row.day === day)?.registered || 0);
      return <div className={styles.capacityDay} key={day}><strong>{formatted(day)}</strong><span>{capacity === undefined ? t('Closed', 'Chưa mở') : `${registered}/${capacity} ${t('people', 'người')}`}</span></div>;
    })}</div> : <p className={styles.statusMessage}>{t('Select a department to view or manage capacity.', 'Chọn phòng ban để xem hoặc quản lý số lượng đăng ký.')}</p>}
    {open && canEdit && departmentId && <form onSubmit={event => { event.preventDefault(); void onSave(available.map(day => ({ day, capacity: values[day] ?? 0 }))); }}>
      <p className={styles.statusMessage}>{t('Set each day to 0 to close registration. Each employee uses one place per day, even when registering multiple shifts.', 'Đặt số lượng bằng 0 để đóng đăng ký. Mỗi nhân viên chỉ tính một chỗ mỗi ngày tại địa điểm đang chọn, kể cả khi đăng ký nhiều ca.')}</p>
      <div className={styles.capacityGrid}>{available.map(day => {
        const minimum = Number(counts.find(row => row.departmentId === departmentId && row.day === day)?.registered || 0);
        return <label className={styles.capacityDay} key={day}><strong>{formatted(day)}</strong><Input type="number" required min={minimum} max={10000} step={1} disabled={busy} value={values[day] ?? 0} onChange={event => setValues(current => ({ ...current, [day]: Number(event.target.value) }))}/><span>{t('Minimum', 'Tối thiểu')}: {minimum}</span></label>;
      })}</div>
      <div className={styles.panelActions}><Button type="submit" disabled={busy}><AppIcon name={busy ? 'loader-circle' : 'check'} className={busy ? styles.spin : undefined}/>{t('Save capacity', 'Lưu số lượng')}</Button></div>
    </form>}
  </section>;
}

export { CapacityPanel };
