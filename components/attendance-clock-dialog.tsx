'use client';

import type { FormEvent } from 'react';
import AttendanceDialog from './attendance-dialog';
import AttendancePhotoPicker from './attendance-photo-picker';
import EmployeePicker from './employee-picker';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { AppIcon } from './ui/icon';
import styles from './attendance-clock-dialog.module.scss';

type Props = {
  action: 'in' | 'out';
  busy: boolean;
  photoPreparing: boolean;
  onClose: () => void;
  onSubmit: () => void;
  onPreparingChange: (busy: boolean) => void;
  message: string;
  employees: any[];
  currentUserId: string;
  code: string;
  name: string;
  onEmployeeChange: (employee: any) => void;
  kind: 'regular' | 'other';
  onKindChange: (kind: 'regular' | 'other') => void;
  workLabel: string;
  onWorkLabelChange: (value: string) => void;
  workReason: string;
  onWorkReasonChange: (value: string) => void;
  breakHours: number;
  onBreakChange: (value: number) => void;
  files: File[];
  onFilesChange: (files: File[]) => void;
  fileRevision: number;
};

export default function AttendanceClockDialog(props: Props) {
  const title = props.action === 'in' ? 'Chấm công vào' : 'Chấm công ra';
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (event.currentTarget.reportValidity()) props.onSubmit(); };
  return <AttendanceDialog title={title} busy={props.busy || props.photoPreparing} onClose={props.onClose}>
    <form className={styles.form} onSubmit={submit}>
      <div className={styles.intro}><span className={styles.introIcon}><AppIcon name="camera" /></span><div><strong>Ảnh và vị trí cho lượt chấm công</strong><p>Thông tin được ghi nhận cùng thời điểm gửi.</p></div></div>

      <label className={styles.field}><span>Loại chấm công</span>
        <Select items={[{ value: 'regular', label: 'Ca làm thường' }, { value: 'other', label: 'Công khác / ngoài giờ' }]} value={props.kind} onValueChange={value => { if (value === 'regular' || value === 'other') props.onKindChange(value); }} disabled={props.busy || props.action === 'out'}>
          <SelectTrigger aria-label="Loại chấm công"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="regular">Ca làm thường</SelectItem><SelectItem value="other">Công khác / ngoài giờ</SelectItem></SelectContent>
        </Select>
      </label>

      {props.kind === 'other' && <div className={styles.otherFields}>
        <label className={styles.field}><span>Tên công việc khác</span><Input required maxLength={180} value={props.workLabel} disabled={props.busy} onChange={event => props.onWorkLabelChange(event.target.value)} placeholder="Ví dụ: hỗ trợ sự kiện" /></label>
        <label className={styles.field}><span>Lý do / ghi chú</span><textarea required maxLength={1000} value={props.workReason} disabled={props.busy} onChange={event => props.onWorkReasonChange(event.target.value)} placeholder="Mô tả ngắn lý do làm ngoài giờ" /></label>
      </div>}

      <div className={styles.grid}>
        <EmployeePicker employees={props.employees.filter(employee => employee.userId === props.currentUserId)} value={props.code && props.name ? props.currentUserId : ''} disabled={props.busy} onChange={props.onEmployeeChange} />
        <label className={styles.field}><span>Nghỉ giữa ca (giờ)</span><Input type="number" min={0} max={24} step={.25} value={props.breakHours} disabled={props.busy || props.kind === 'other'} onChange={event => props.onBreakChange(Number(event.target.value))} /></label>
      </div>
      <p className={styles.note}>Chấm công trực tiếp cho tài khoản của bạn. Quản lý dùng tính năng chấm công bổ sung để ghi nhận cho nhân viên.</p>

      <div className={styles.upload}><AttendancePhotoPicker key={props.fileRevision} files={props.files} onChange={props.onFilesChange} disabled={props.busy} onPreparingChange={props.onPreparingChange} label="Ảnh minh chứng (bắt buộc)" /></div>
      <div className={styles.footer}><Button variant="outline" type="button" disabled={props.busy} onClick={props.onClose}>Hủy</Button><Button variant="primary" type="submit" disabled={props.busy || props.photoPreparing || !props.name.trim() || !props.code.trim() || !props.files.length || props.kind === 'other' && (!props.workLabel.trim() || !props.workReason.trim())}>{props.busy ? 'Đang ghi nhận…' : title}</Button></div>
      {props.message && <p className={styles.feedback} role="alert">{props.message}</p>}
    </form>
  </AttendanceDialog>;
}
