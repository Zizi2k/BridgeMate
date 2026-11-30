'use client';

import { AppIcon } from '../ui/icon';
import { Button } from '../ui/button';
import { Dialog, DialogBackdrop, DialogClose, DialogDescription, DialogPopup, DialogPortal, DialogTitle } from '../ui/dialog';
import styles from './weekly-schedule.module.scss';

function ScheduleConfirmDialog({ open, onOpenChange, title, description, confirmLabel, busy, destructive = false, onConfirm, lang }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; confirmLabel: string; busy: boolean; destructive?: boolean; onConfirm: () => void; lang: string }) {
  const t = (en: string, vi: string) => lang === 'vi' ? vi : en;
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogPortal><DialogBackdrop/><DialogPopup className={styles.formModal}>
    <header className={styles.modalHeader}><div><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></div><DialogClose render={<Button type="button" variant="ghost" size="icon" className={styles.closeButton} disabled={busy} aria-label={t('Close', 'Đóng')}><AppIcon name="x"/></Button>}/></header>
    <div className={styles.formActions}><Button type="button" variant={destructive ? 'danger' : 'primary'} disabled={busy} onClick={onConfirm}><AppIcon name={busy ? 'loader-circle' : 'check'} className={busy ? styles.spin : undefined}/>{confirmLabel}</Button><Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>{t('Cancel', 'Hủy')}</Button></div>
  </DialogPopup></DialogPortal></Dialog>;
}

export { ScheduleConfirmDialog };
