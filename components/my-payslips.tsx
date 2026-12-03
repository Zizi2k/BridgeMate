'use client';

import { useState, type FormEvent } from 'react';
import type { PrintTemplate } from '../lib/module-access';
import FormDialog from './attendance-dialog';
import PrintPayroll from './print-payroll';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { AppIcon } from './ui/icon';
import styles from './my-payslips.module.scss';

type Slip = Parameters<typeof PrintPayroll>[0]['entry'];
type Result = { slips: Slip[]; template: PrintTemplate };

export default function MyPayslips({ lang, request }: {
  lang: string;
  request: (path: string, method: string, body: { period: string }) => Promise<Result>;
}) {
  const t = (en: string, vi: string) => lang === 'vi' ? vi : en;
  const [result, setResult] = useState<Result | null>(null);
  const [showTotal,setShowTotal]=useState(false);
  const [selected, setSelected] = useState<Slip | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState(() => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()).slice(0, 7));

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(''); setResult(null);
    try {
      setResult(await request('my-payslips', 'POST', { period }));
    } catch (cause) {
      const code = cause instanceof Error ? cause.message : '';
      setError(code === 'EMPLOYEE_NOT_ASSIGNED'
        ? t('Your account does not have an employee code yet. Please contact an administrator.', 'Tài khoản chưa được gán mã nhân viên. Vui lòng liên hệ quản trị viên.')
        : t('We could not retrieve this payslip. Please try again.', 'Chưa tra cứu được phiếu lương. Vui lòng thử lại.'));
    } finally { setBusy(false); }
  }

  if (selected && result) return <PrintPayroll entry={selected} advance={false} readOnlyTemplate={{...result.template,...result.template.byDepartment?.[selected.departmentId||'']}} onClose={() => setSelected(null)} />;

  return <section className={styles.page}>
    <header className={styles.heading}>
      <span className={styles.eyebrow}>{t('YOUR PAY RECORDS', 'THÔNG TIN LƯƠNG CỦA BẠN')}</span>
      <h1>{t('My payslips', 'Phiếu lương của tôi')}</h1>
      <p>{t('Choose a pay period to view the payslip linked to your account.', 'Chọn kỳ lương để xem phiếu đã liên kết với tài khoản của bạn.')}</p>
    </header>

    <form className={styles.lookup} onSubmit={lookup}>
      <div className={styles.lookupIntro}>
        <span className={styles.lookupIcon}><AppIcon name="calendar-days" size={1.15} /></span>
        <div><strong>{t('Find a payslip', 'Tra cứu phiếu lương')}</strong><p>{t('Your employee code is matched automatically from your profile.', 'Mã nhân viên được hệ thống lấy tự động từ hồ sơ của bạn.')}</p></div>
      </div>
      <label className={styles.periodField}>
        <span>{t('Pay period', 'Kỳ lương')}</span>
        <Input type="month" value={period} onChange={event => { setPeriod(event.target.value); setResult(null); setError(''); }} required disabled={busy} />
      </label>
      <Button type="submit" size="large" disabled={busy || !period}>
        <AppIcon name={busy ? 'loader-circle' : 'search'} />
        {busy ? t('Searching…', 'Đang tra cứu…') : t('Find payslip', 'Tra phiếu lương')}
      </Button>
    </form>

    {error && <p className={styles.feedback} role="alert"><AppIcon name="shield-check" />{error}</p>}
    {result?.slips.length === 0 && <div className={styles.empty} role="status"><AppIcon name="file-text" size={1.35} /><strong>{t('No payslip found for this period', 'Chưa có phiếu lương trong kỳ này')}</strong><span>{t('Check another month or contact your administrator.', 'Hãy thử tháng khác hoặc liên hệ quản trị viên.')}</span></div>}
    {showTotal&&result&&<FormDialog title={'Tổng lương kỳ '+period} onClose={()=>setShowTotal(false)}><div className={styles.totalTable}><table><thead><tr><th>Ban</th><th>Tổng lương</th><th>Đã ứng</th><th>Đã trả</th><th>Còn nhận</th></tr></thead><tbody>{result.slips.map(slip=><tr key={slip.id}><td>{slip.departmentName||'Chưa phân phòng ban'}</td><td>{slip.total.toLocaleString('vi-VN')} đ</td><td>{slip.advance.toLocaleString('vi-VN')} đ</td><td>{(slip.paid||0).toLocaleString('vi-VN')} đ</td><td>{slip.balance.toLocaleString('vi-VN')} đ</td></tr>)}</tbody><tfoot><tr><th>Tất cả các ban</th>{(['total','advance','paid','balance'] as const).map(key=><td key={key}>{result.slips.reduce((sum,slip)=>sum+(slip[key]||0),0).toLocaleString('vi-VN')} đ</td>)}</tr></tfoot></table></div>{result.slips.some(slip=>slip.isConsolidated)&&<p>Bao gồm các kỳ lương chưa thanh toán được cộng gộp trên phiếu.</p>}</FormDialog>}
    {!!result?.slips.length && <section className={styles.results} aria-label={t('Payslip results', 'Kết quả phiếu lương')}>
      <Button variant="outline" onClick={()=>setShowTotal(true)}>Tổng lương</Button><div className={styles.resultsHeading}><div><span className={styles.eyebrow}>{t('READY TO VIEW', 'ĐÃ SẴN SÀNG')}</span><h2>{t('Payslip for', 'Phiếu lương kỳ')} {period}</h2></div><span className={styles.resultCount}>{result.slips.length}</span></div>
      {result.slips.map(slip => <article className={styles.slip} key={slip.id}>
        <span className={styles.slipIcon}><AppIcon name="file-text" size={1.1} /></span>
        <div className={styles.slipCopy}><strong>{slip.departmentName||'Chưa phân phòng ban'}</strong><span>{slip.work} · {slip.total.toLocaleString('vi-VN')} đ</span><span>{slip.period}{slip.employeeCode ? ` · ${t('Employee code', 'Mã nhân viên')} ${slip.employeeCode}` : ''}</span></div>
        <Button variant="outline" onClick={() => setSelected(slip)}>{t('View payslip', 'Xem phiếu lương')}<AppIcon name="arrow-right" /></Button>
      </article>)}
    </section>}
  </section>;
}
