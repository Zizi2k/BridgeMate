'use client';

import type { ReactNode } from 'react';
import { AppIcon } from './ui/icon';
import { Button } from './ui/button';
import { Input } from './ui/input';
import styles from './attendance-overview.module.scss';

type Props = {
  period: string;
  onPeriodChange: (period: string) => void;
  data: any;
  busy: boolean;
  totalHours: number;
  openCount: number;
  rowCount: number;
  message: string;
  onClockIn: () => void;
  onClockOut: () => void;
  supplement?: ReactNode;
};

function Metric({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: 'calendar-check' | 'check-check' | 'shield-check' }) {
  return <article className={styles.metric}>
    <span className={styles.metricIcon}><AppIcon name={icon} size={1.05} /></span>
    <div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>
  </article>;
}

export default function AttendanceOverview({ period, onPeriodChange, data, busy, totalHours, openCount, rowCount, message, onClockIn, onClockOut, supplement }: Props) {
  const activeShift = data?.activeShift;
  return <div className={styles.overview}>
    <header className={styles.header}>
      <div><span className={styles.eyebrow}>ATTENDANCE · {data?.departmentName || 'WORKSPACE'}</span><h1>Chấm công</h1><p>Ghi nhận giờ làm, ảnh minh chứng và vị trí trong cùng một luồng.</p></div>
      <label className={styles.period}><span>Kỳ chấm công</span><Input type="month" value={period} onChange={event => onPeriodChange(event.target.value)} aria-label="Chọn tháng chấm công" /></label>
    </header>

    <section className={styles.clockPanel} aria-label="Trạng thái và thao tác chấm công">
      <div className={styles.clockCopy}>
        <span className={styles.status}><i className={activeShift ? styles.statusLive : ''} />{activeShift ? 'CA ĐANG MỞ' : 'SẴN SÀNG CHẤM CÔNG'}</span>
        <h2>{activeShift ? 'Bạn đang trong ca làm.' : 'Bắt đầu ngày làm việc.'}</h2>
        <p>{activeShift ? `Giờ vào ${new Date(activeShift.start).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' })} · ${activeShift.kind === 'other' ? activeShift.workLabel || 'Công việc khác' : 'Ca thường'}` : 'Mỗi lượt chấm công cần một ảnh và vị trí hiện tại để xác minh.'}</p>
      </div>
      <div className={styles.clockActions}>
        <Button variant="primary" size="large" disabled={!data || busy || !!activeShift} onClick={onClockIn}><AppIcon name="camera" />Chấm công vào</Button>
        <Button variant="outline" size="large" disabled={!data || busy || !activeShift} onClick={onClockOut}><AppIcon name="camera" />Chấm công ra</Button>
      </div>
    </section>

    {message && <div className={styles.feedback} role="status"><AppIcon name={message.startsWith('Đã ghi nhận') ? 'check' : 'shield-check'} />{message}</div>}

    <section className={styles.metrics} aria-label="Tóm tắt chấm công tháng">
      <Metric label="Giờ công trong tháng" value={`${totalHours.toFixed(2)} giờ`} detail={`${period}`} icon="calendar-check" />
      <Metric label="Bản ghi trong tháng" value={String(rowCount)} detail="Ca đã ghi nhận" icon="check-check" />
      <Metric label="Chưa chấm ra" value={String(openCount)} detail={activeShift ? 'Có ca đang mở' : 'Không có ca trong ngày'} icon="shield-check" />
    </section>

    {supplement && <div className={styles.supplement}>{supplement}</div>}
  </div>;
}
