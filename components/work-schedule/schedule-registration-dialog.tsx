'use client';

import type { FormEvent } from 'react';
import { AppIcon } from '../ui/icon';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Dialog, DialogBackdrop, DialogClose, DialogDescription, DialogPopup, DialogPortal, DialogTitle } from '../ui/dialog';
import styles from './weekly-schedule.module.scss';

type ScheduleForm = { id?: string; day: string; start: string; end: string; overnight: boolean; breakHours: number; note: string };
type Props = {
  locationName:string;
  locationMapUrl?:string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: any;
  form: ScheduleForm;
  onChange: (patch: Partial<ScheduleForm>) => void;
  busy: boolean;
  noSeat: boolean;
  timePassed: boolean;
  message: string;
  lang: string;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
};

function ScheduleRegistrationDialog({ locationName, locationMapUrl, open, onOpenChange, editing, form, onChange, busy, noSeat, timePassed, message, lang, onSave }: Props) {
  const t = (en: string, vi: string) => lang === 'vi' ? vi : en;
  const localizedDate = new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(`${form.day}T12:00:00+07:00`));
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const currentTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogPortal><DialogBackdrop/><DialogPopup className={styles.formModal}>
      <header className={styles.modalHeader}><div><DialogTitle>{editing ? t('Edit shift', 'Sửa ca làm') : t('Register a shift', 'Đăng ký ca làm')}</DialogTitle><DialogDescription>{editing?.employeeName || t('Set the day and working hours for this week.', 'Chọn ngày và khung giờ làm việc trong tuần.')}</DialogDescription></div><DialogClose render={<Button type="button" variant="ghost" size="icon" className={styles.closeButton} aria-label={t('Close', 'Đóng')} disabled={busy}><AppIcon name="x"/></Button>}/></header>
      <form className={styles.scheduleForm} onSubmit={onSave}>
        <p>{t('Work location','Địa điểm làm việc')}: <strong>{locationMapUrl?<a href={locationMapUrl} target="_blank" rel="noopener noreferrer">{locationName} ↗ Google Maps</a>:locationName}</strong></p>
        {message && <p className={styles.formMessage} role="alert">{message}</p>}
        <div className={styles.scheduleDayCard}><AppIcon name="calendar-days"/><span><small>{t('Work date', 'Ngày làm')}</small><strong>{localizedDate}</strong></span></div>
        <div className={styles.formGrid}>
          <label>{t('Start time', 'Giờ bắt đầu')}<Input type="time" min={form.day === today && !editing ? currentTime : undefined} value={form.start} required disabled={busy} onChange={event => onChange({ start: event.target.value })}/></label>
          <label>{t('End time', 'Giờ kết thúc')}<Input type="time" value={form.end} required disabled={busy} onChange={event => onChange({ end: event.target.value })}/></label>
          <label>{t('Break (hours)', 'Nghỉ giữa ca (giờ)')}<Input type="number" min="0" max="24" step="0.25" required disabled={busy} value={form.breakHours} onChange={event => onChange({ breakHours: Number(event.target.value) })}/></label>
          <span className={styles.checkField}><input id="schedule-overnight" type="checkbox" checked={form.overnight} disabled={busy} onChange={event => onChange({ overnight: event.target.checked })}/><label htmlFor="schedule-overnight">{t('Ends the next day', 'Giờ kết thúc thuộc ngày hôm sau')}</label></span>
        </div>
        <label>{t('Work note or expected location', 'Ghi chú công việc hoặc địa điểm dự kiến')}<textarea maxLength={1000} value={form.note} disabled={busy} onChange={event => onChange({ note: event.target.value })}/></label>
        {noSeat && <p className={styles.error}>{t('This day is closed or has reached its registration limit.', 'Ngày này chưa mở đăng ký hoặc đã đủ số người.')}</p>}
        {timePassed && <p className={styles.error}>{t('This start time has passed. Choose a future time.', 'Giờ bắt đầu đã qua. Hãy chọn thời gian trong tương lai.')}</p>}
        <div className={styles.formActions}><Button type="submit" disabled={busy || noSeat || timePassed}><AppIcon name={busy ? 'loader-circle' : 'check'} className={busy ? styles.spin : undefined}/>{editing ? t('Save changes', 'Lưu thay đổi') : t('Register shift', 'Đăng ký ca')}</Button><Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>{t('Cancel', 'Hủy')}</Button></div>
      </form>
    </DialogPopup></DialogPortal>
  </Dialog>;
}

export { ScheduleRegistrationDialog };
export type { ScheduleForm };
