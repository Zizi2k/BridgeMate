'use client';

import { useMemo, useState } from 'react';
import AttendanceEvidence from './attendance-evidence';
import { AppIcon } from './ui/icon';
import { Button } from './ui/button';
import { SearchInput } from './ui/search-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import styles from './attendance-records.module.scss';

type Props = {
  onReview:(row:any)=>void;
  rows: any[];
  employees: any[];
  currentUserId: string;
  admin: boolean;
  ownerAdmin: boolean;
  busy: boolean;
  photoChangeEntryIds: string[];
  visibleCount: number;
  onLoadMore: () => void;
  hours: (row: any) => number;
  onSetRate: (row: any) => void;
  onEdit: (row: any) => void;
  onToggleEditable: (row: any) => void;
};

const time = (value: string | null) => value ? new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Chưa chấm ra';

export default function AttendanceRecords({ onReview, rows, employees, currentUserId, admin, ownerAdmin, busy, photoChangeEntryIds, visibleCount, onLoadMore, hours, onSetRate, onEdit, onToggleEditable }: Props) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const people = useMemo(() => new Map(employees.map(person => [person.userId, person])), [employees]);
  const filtered = useMemo(() => [...rows]
    .filter(row => status === 'all' || (status === 'pending' ? row.approvalStatus==='pending' : status === 'open' ? !row.end : !!row.end))
    .filter(row => {
      const person = people.get(row.userId);
      const search = `${person?.name || ''} ${person?.code || ''} ${row.workLabel || ''}`.toLocaleLowerCase('vi');
      return search.includes(query.trim().toLocaleLowerCase('vi'));
    })
    .sort((a, b) => b.day.localeCompare(a.day) || a.start.localeCompare(b.start)), [people, query, rows, status]);

  return <section className={styles.section} aria-label="Bản ghi chấm công">
    <header className={styles.sectionHeader}><div><span className={styles.eyebrow}>LỊCH SỬ</span><h2>Bản ghi chấm công</h2><p>{filtered.length} bản ghi phù hợp · ảnh minh chứng được lưu theo từng ca</p></div><span className={styles.count}>{rows.length}</span></header>
    <div className={styles.filters}>
      <SearchInput value={query} onChange={event => setQuery(event.target.value)} placeholder="Tìm theo tên, mã nhân viên…" aria-label="Tìm bản ghi chấm công" containerClassName={styles.search} />
      <Select items={[{ value: 'all', label: 'Tất cả trạng thái' }, { value: 'pending', label: 'Chờ duyệt công' }, { value: 'open', label: 'Chưa chấm ra' }, { value: 'complete', label: 'Đã hoàn tất' }]} value={status} onValueChange={value => value && setStatus(value)}>
        <SelectTrigger className={styles.statusSelect} aria-label="Lọc trạng thái"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">Tất cả trạng thái</SelectItem><SelectItem value="pending">Chờ duyệt công</SelectItem><SelectItem value="open">Chưa chấm ra</SelectItem><SelectItem value="complete">Đã hoàn tất</SelectItem></SelectContent>
      </Select>
    </div>
    <div className={styles.scroller} tabIndex={0} aria-label="Danh sách bản ghi chấm công, cuộn ngang để xem thêm" onScroll={event=>{const element=event.currentTarget;if(element.scrollHeight-element.scrollTop-element.clientHeight<80&&visibleCount<filtered.length)onLoadMore()}}>
      <table className={styles.table}>
        <thead><tr><th>Ngày</th><th>Nhân viên</th><th>Giờ vào / ra</th><th>Nghỉ</th><th>Giờ công</th><th>Đơn giá</th><th>Thao tác</th></tr></thead>
        <tbody>{filtered.slice(0, visibleCount).map(row => {
          const person = people.get(row.userId);
          return <tr key={row.id}>
            <td><strong>{row.day.split('-').reverse().join('/')}</strong><div className={styles.rowMeta}>{row.kind === 'other' ? row.workLabel || 'Công khác / ngoài giờ' : 'Ca thường'}{row.supplemented ? ' · Bổ sung' : ''}</div></td>
            <td><strong>{person?.name || 'Nhân viên'}</strong><div className={styles.rowMeta}>{person?.code || 'Chưa có mã'}</div></td>
            <td><div className={styles.timePair}><span><i className={styles.dotIn} />{time(row.start)}</span><span><i className={row.end ? styles.dotOut : styles.dotPending} />{time(row.end)}</span></div><div className={styles.positions}><ClockPosition point={row.locations?.in} label="Vị trí vào" />{row.locations?.out&&<ClockPosition point={row.locations?.out} label="Vị trí ra" />}</div></td>
            <td>{((row.breakMinutes ?? 0) / 60).toFixed(2)} giờ</td>
            <td><strong>{hours(row).toFixed(2)} giờ</strong></td>
            <td>{row.payBasis ? <><strong>{Number(row.payRate).toLocaleString('vi-VN')} đ</strong><div className={styles.rowMeta}>{row.payBasis === 'hour' ? 'Theo giờ' : 'Theo buổi'}</div></> : <span className={styles.rowMeta}>Theo thiết lập</span>}{row.payNote&&<div className={styles.rowMeta}>{row.payNote}</div>}</td>
            <td>{row.expectedEnd&&<div className={styles.rowMeta}>Dự kiến ra: {time(row.expectedEnd)}</div>}{row.approvalStatus==='pending'&&<strong>Chờ duyệt · chưa tính công ngày này</strong>}{row.approvalStatus==='rejected'&&<strong>Không duyệt · chưa tính công ngày này</strong>}{row.lateReason&&<p className={styles.reason}>Lý do ra muộn: {row.lateReason}</p>}{row.reviewNote&&<p className={styles.reason}>Ý kiến duyệt: {row.reviewNote}</p>}<div className={styles.actions}>{admin&&<Button variant="outline" size="small" disabled={busy} onClick={()=>onReview(row)}>Duyệt / giờ dự kiến</Button>}{admin&&<Button variant="outline" size="small" disabled={busy} onClick={()=>onSetRate(row)}>Đơn giá</Button>}{(admin||!!row.editable)&&<Button variant="outline" size="small" disabled={busy} onClick={()=>onEdit(row)}>Sửa</Button>}{admin&&<Button variant="ghost" size="small" disabled={busy} onClick={()=>onToggleEditable(row)}>{row.editable?'Thu hồi quyền sửa':'Cho sửa 1 lần'}</Button>}<AttendanceEvidence entryId={row.id} canUpload={ownerAdmin||row.userId===currentUserId&&(!row.end||Date.now()-Date.parse(row.end)<15*60000||!!row.editable||!!row.supplemented)} owns={row.userId===currentUserId} canAdminReplace={ownerAdmin} canRequestChange={ownerAdmin||admin&&row.userId!==currentUserId} changeRequested={photoChangeEntryIds.includes(row.id)}/></div>{row.reason&&<small className={styles.reason}>Lý do: {row.reason}</small>}</td>
          </tr>;
        })}</tbody>
      </table>
      {!filtered.length&&<div className={styles.empty}><AppIcon name="calendar-check" size={1.4}/><strong>Không tìm thấy bản ghi</strong><span>Thử đổi từ khóa hoặc trạng thái lọc.</span></div>}
    </div>
    {visibleCount < filtered.length && <Button variant="outline" className={styles.loadMore} disabled={busy} onClick={onLoadMore}>Xem thêm {Math.min(10, filtered.length-visibleCount)} bản ghi <span>({Math.min(visibleCount, filtered.length)}/{filtered.length})</span></Button>}
  </section>;
}

function ClockPosition({ point, label }: { point: any; label: string }) {
  return point ? <details className={styles.position}><summary>{label}</summary><small><a href={'https://www.google.com/maps?q=' + encodeURIComponent(point.latitude + ',' + point.longitude)} target="_blank" rel="noopener noreferrer">{Number(point.latitude).toFixed(5)}, {Number(point.longitude).toFixed(5)} · ±{Math.round(point.accuracy)} m</a></small></details> : null;
}
