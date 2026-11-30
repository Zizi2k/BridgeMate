'use client';

import { AppIcon } from './ui/icon';
import { Button } from './ui/button';
import styles from './attendance-mobile-home.module.scss';

type Props = { activeShift: any; departmentName?: string | null; onOpenCamera: () => void };

export default function AttendanceMobileHome({ activeShift, departmentName, onOpenCamera }: Props) {
  const start = activeShift?.start ? new Date(activeShift.start).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }) : '';
  return <main className={styles.home}>
    <header><span className={styles.brand}><AppIcon name="camera" />BridgeMate</span><span className={styles.department}>{departmentName || 'Chấm công'}</span></header>
    <section className={styles.statusCard}>
      <span className={styles.eyebrow}>CHẤM CÔNG HÔM NAY</span>
      <span className={`${styles.state} ${activeShift ? styles.open : ''}`}><i />{activeShift ? 'ĐANG TRONG CA' : 'CHƯA CHECK-IN'}</span>
      <h1>{activeShift ? 'Ca làm đang mở' : 'Sẵn sàng bắt đầu?'}</h1>
      <p>{activeShift ? `Đã check-in lúc ${start}. Lượt kế tiếp sẽ ghi nhận checkout.` : 'Chụp ảnh để check-in. Ảnh và thời điểm chụp sẽ được lưu cùng vị trí hiện tại.'}</p>
      <Button variant="primary" size="large" onClick={onOpenCamera}><AppIcon name="camera" />{activeShift ? 'Mở camera check-out' : 'Mở camera check-in'}</Button>
    </section>
    <aside className={styles.hint}><AppIcon name="shield-check" /><p><strong>Ảnh tải lên được gắn theo ca đang mở.</strong><br />Buổi sáng chụp ảnh để check-in. Cuối ca, chọn <b>Tải ảnh checkout</b> bên trái nút chụp để ghi nhận giờ ra.</p></aside>
  </main>;
}
