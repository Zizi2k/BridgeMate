'use client';

import { useEffect, useState } from 'react';
import BrandMark from './brand-mark';
import { BankFields } from './account-bank';
import { AppIcon } from './ui/icon';
import { Input } from './ui/input';
import { actionFetch } from '../lib/action-feedback';
import styles from './auth-dialog.module.scss';

type Mode = 'login' | 'register';
type Props = {
  mode: Mode;
  lang: string;
  busy: boolean;
  error: string;
  notice: string;
  onModeChange: (mode: Mode) => void;
  onClearError: () => void;
  onSubmit: (values: Record<string, FormDataEntryValue>) => void;
  onClose: () => void;
};

function AuthDialog({ mode, lang, busy, error, notice, onModeChange, onClearError, onSubmit, onClose }: Props) {
  const [view, setView] = useState<Mode | 'forgot'>(mode);
  const [registerStep, setRegisterStep] = useState(0);
  const [registrationDraft, setRegistrationDraft] = useState<Record<string, FormDataEntryValue>>({});
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const vi = lang === 'vi';
  const copy = (en: string, viText: string) => vi ? viText : en;

  useEffect(() => setView(mode), [mode]);

  const submitRecovery = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRecoveryBusy(true);
    setRecoveryMessage('');
    try {
      const email = new FormData(event.currentTarget).get('email');
      const response = await actionFetch('/api/auth/forgot-password', { cache: 'no-store', method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      const result = await response.json();
      if (!response.ok) throw new Error(copy('Could not submit this request. Check the email and try again.', 'Không gửi được yêu cầu. Hãy kiểm tra email và thử lại.'));
      setRecoveryMessage(result.data?.message || copy('Your request has been sent for review.', 'Yêu cầu đã được gửi để xác minh.'));
    } catch (cause) {
      setRecoveryMessage(cause instanceof Error ? cause.message : copy('Something went wrong. Please try again.', 'Có lỗi xảy ra. Vui lòng thử lại.'));
    } finally { setRecoveryBusy(false); }
  };

  return <div className={styles.overlay} onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className={`${styles.dialog} ${view === 'register' && registerStep === 2 ? styles.compact : ''}`} role="dialog" aria-modal="true" aria-labelledby="auth-dialog-title">
      <button type="button" className={styles.close} aria-label={copy('Close','Đóng')} onClick={onClose}><AppIcon name="x" /></button>
      <div className={styles.brand}><BrandMark/><span>BridgeMate</span></div>
      {view === 'forgot' ? <>
        <button type="button" className={styles.back} onClick={() => {setView('login');setRecoveryMessage('');}}><AppIcon name="arrow-right"/>{copy('Back to log in','Quay lại đăng nhập')}</button>
        <p className={styles.kicker}>{copy('ACCOUNT ACCESS','TRUY CẬP TÀI KHOẢN')}</p>
        <h2 id="auth-dialog-title">{copy('Reset your password','Lấy lại mật khẩu')}</h2>
        <p className={styles.description}>{copy('Send a request using the email on your account. An admin will verify it before issuing a temporary password.','Gửi yêu cầu bằng email tài khoản. Admin sẽ xác minh trước khi cấp mật khẩu tạm.')}</p>
        <form className={styles.form} onSubmit={submitRecovery}>
          <label>{copy('Account email','Email tài khoản')}<Input type="email" name="email" required maxLength={254} autoComplete="email" placeholder="name@example.com"/></label>
          <button className={styles.submit} disabled={recoveryBusy}>{recoveryBusy&&<span className={styles.spinner}/>} {recoveryBusy?copy('Sending…','Đang gửi…'):copy('Send recovery request','Gửi yêu cầu')}</button>
        </form>
        {recoveryMessage&&<p className={styles.notice} role="status"><AppIcon name="check"/>{recoveryMessage}</p>}
      </> : <>
        <p className={styles.kicker}>{view === 'register' && registerStep === 2 ? copy('FINAL STEP','BƯỚC CUỐI') : copy('A SHARED WAY FORWARD','CÙNG NHAU TIẾN VỀ PHÍA TRƯỚC')}</p>
        <h2 id="auth-dialog-title">{view === 'login' ? copy('Welcome back','Chào mừng trở lại') : view === 'register' && registerStep === 2 ? copy('Bank details','Thông tin ngân hàng') : copy('Create your account','Tạo tài khoản')}</h2>
        {!(view === 'register' && registerStep === 2)&&<p className={styles.description}>{view === 'login' ? copy('Pick up where your team left off.','Tiếp tục công việc cùng đội ngũ của bạn.') : copy('Join your team and make the next step clear.','Tham gia nhóm và cùng làm rõ bước tiếp theo.')}</p>}
        {error&&<p className={styles.error} role="alert"><AppIcon name="circle-question-mark"/>{error}<button type="button" aria-label={copy('Dismiss','Đóng')} onClick={onClearError}><AppIcon name="x"/></button></p>}
        {notice&&<p className={styles.notice} role="status"><AppIcon name="check"/>{notice}</p>}
        {view === 'register'&&<div className={styles.stepper} aria-label={copy(`Registration step ${registerStep+1} of 3`,`Bước ${registerStep+1} trên 3`)}><div className={styles.stepMeta}><strong>{copy(`Step ${registerStep+1} of 3`,`Bước ${registerStep+1} trên 3`)}</strong><span>{[copy('Your details','Thông tin'),copy('Account','Tài khoản'),copy('Banking','Ngân hàng')][registerStep]}</span></div><div className={styles.progressTrack}>{[0,1,2].map(index=><span key={index} className={index<=registerStep?styles.progressDone:''}/>)}</div></div>}
        <form className={styles.form} onSubmit={event => {
          event.preventDefault();
          const current = Object.fromEntries(new FormData(event.currentTarget));
          if (view === 'register') {
            const values = {...registrationDraft,...current};
            if (registerStep < 2) {setRegistrationDraft(values);setRegisterStep(registerStep+1);onClearError();return;}
            onSubmit(values);
            return;
          }
          onSubmit(current);
        }}>
          {view === 'login'&&<>
            <label>{copy('Email address','Địa chỉ email')}<Input type="email" name="email" required maxLength={254} autoComplete="email" placeholder="name@example.com"/></label>
            <label>{copy('Password','Mật khẩu')}<Input type="password" name="password" required minLength={8} maxLength={128} autoComplete="current-password" placeholder={copy('At least 8 characters','Ít nhất 8 ký tự')}/></label>
            <button type="button" className={styles.forgot} onClick={() => {onClearError();setRecoveryMessage('');setView('forgot');}}>{copy('Forgot password?','Quên mật khẩu?')}</button>
            <button className={styles.submit} disabled={busy}>{busy&&<span className={styles.spinner}/>} {busy?copy('Please wait…','Vui lòng chờ…'):copy('Log in','Đăng nhập')}<AppIcon name="arrow-right"/></button>
          </>}
          {view === 'register'&&<>
            {registerStep===0&&<label>{copy('Full name','Họ và tên')}<Input name="name" required maxLength={120} autoComplete="name" defaultValue={String(registrationDraft.name||'')} placeholder={copy('Your name','Tên của bạn')}/></label>}
            {registerStep===1&&<><label>{copy('Email address','Địa chỉ email')}<Input type="email" name="email" required maxLength={254} autoComplete="email" defaultValue={String(registrationDraft.email||'')} placeholder="name@example.com"/></label><label>{copy('Password','Mật khẩu')}<Input type="password" name="password" required minLength={8} maxLength={128} autoComplete="new-password" defaultValue={String(registrationDraft.password||'')} placeholder={copy('At least 8 characters','Ít nhất 8 ký tự')}/></label></>}
            {registerStep===2&&<><p className={styles.bankIntro}>{copy('Add your bank details for payroll. You can leave this step blank and add them later.','Thêm thông tin ngân hàng để nhận lương. Bạn có thể bỏ qua và bổ sung sau.')}</p><BankFields initial={{bankBin:String(registrationDraft.bankBin||''),bankName:String(registrationDraft.bankName||''),accountNumber:String(registrationDraft.accountNumber||''),accountName:String(registrationDraft.accountName||'')}}/></>}
            <div className={styles.stepActions}>
              {registerStep>0&&<button type="button" className={styles.stepBack} onClick={event=>{const current=Object.fromEntries(new FormData(event.currentTarget.form!));setRegistrationDraft(previous=>({...previous,...current}));setRegisterStep(registerStep-1);onClearError();}}><AppIcon name="arrow-right"/>{copy('Back','Quay lại')}</button>}
              <button className={styles.submit} disabled={busy}>{busy&&<span className={styles.spinner}/>} {busy?copy('Please wait…','Vui lòng chờ…'):registerStep<2?copy('Continue','Tiếp tục'):copy('Create account','Tạo tài khoản')}<AppIcon name="arrow-right"/></button>
            </div>
          </>}
        </form>
        {view === 'register'&&registerStep<2&&<p className={styles.stepHint}>{copy(`Step ${registerStep+1} of 3`,`Bước ${registerStep+1} trên 3`)}</p>}
        {!(view === 'register'&&registerStep===2)&&<p className={styles.switch}>{view === 'login'?copy('New to BridgeMate?','Chưa có tài khoản BridgeMate?'):copy('Already have an account?','Đã có tài khoản?')} <button type="button" onClick={() => {const next=view==='login'?'register':'login';setView(next);setRegisterStep(0);setRegistrationDraft({});onModeChange(next);onClearError();}}>{view === 'login'?copy('Create an account','Tạo tài khoản'):copy('Log in','Đăng nhập')}</button></p>}
      </>}
    </section>
  </div>;
}

export default AuthDialog;
