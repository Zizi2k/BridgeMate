'use client';

import { AppIcon } from '../ui/icon';
import { Button } from '../ui/button';
import { Dialog, DialogBackdrop, DialogClose, DialogDescription, DialogPopup, DialogPortal, DialogTitle } from '../ui/dialog';
import styles from './weekly-schedule.module.scss';

type Props = {
  open: boolean;
  row: any;
  registered: number;
  capacity?: number;
  lang: string;
  canEdit: boolean;
  canDelete:boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
};

function ScheduleDetailsDialog({ open, row, registered, capacity, lang, canEdit, canDelete, onOpenChange, onEdit, onDelete }: Props) {
  const t = (en: string, vi: string) => lang === 'vi' ? vi : en;
  if (!row) return null;
  const date = new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(`${row.day}T12:00:00+07:00`));
  const time = (value: string) => new Date(Date.parse(value) + 7 * 60 * 60 * 1000).toISOString().slice(11, 16);
  const remaining = capacity === undefined ? undefined : Math.max(0, capacity - registered);

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogPortal><DialogBackdrop/><DialogPopup className={styles.detailsModal}>
      <header className={styles.modalHeader}>
        <div><DialogTitle>{t('Your registered shift', 'Ca làm đã đăng ký')}</DialogTitle><DialogDescription>{date}</DialogDescription></div>
        <DialogClose render={<Button type="button" variant="ghost" size="icon" className={styles.closeButton} aria-label={t('Close', 'Đóng')}><AppIcon name="x"/></Button>}/>
      </header>
      <div className={styles.detailsContent}>
        <div className={styles.detailsBody}>
          <strong className={styles.detailsTime}><AppIcon name="calendar-days"/>{time(row.start)}–{time(row.end)}{row.overnight ? ` · ${t('next day', 'qua ngày hôm sau')}` : ''}</strong>
          <span className={styles.detailsMeta}>{t('Break', 'Nghỉ')}: {row.breakMinutes} {t('minutes', 'phút')}</span>
          {row.note && <p className={styles.detailsNote}>{row.note}</p>}
          <div className={styles.detailsCapacity}>
            <span>{t('Registered / capacity', 'Đã đăng ký / tổng slot')}</span>
            <strong>{registered}/{capacity ?? '—'}</strong>
            <small>{remaining === undefined ? t('Capacity not opened', 'Chưa mở slot') : `${remaining} ${t('slots remaining', 'slot còn lại')}`}</small>
          </div>
        </div>
        <div className={styles.detailsFooter}>
          {!canEdit&&!canDelete && <p className={styles.detailsRestriction}>{t('This shift has started or passed and can no longer be changed.', 'Ca này đã bắt đầu hoặc đã qua nên không thể sửa/xóa.')}</p>}
          <footer className={styles.detailsActions}>
            <Button type="button" variant="danger" disabled={!canDelete} onClick={onDelete}>{t('Cancel registration', 'Hủy đăng ký')}</Button>
            <Button type="button" variant="primary" disabled={!canEdit} onClick={onEdit}>{t('Edit shift', 'Sửa ca')}</Button>
          </footer>
        </div>
      </div>
    </DialogPopup></DialogPortal>
  </Dialog>;
}

export { ScheduleDetailsDialog };
