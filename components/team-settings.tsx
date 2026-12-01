'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { actionFetch } from '../lib/action-feedback';
import { AppIcon } from './ui/icon';
import { Button } from './ui/button';
import { Input } from './ui/input';
import styles from './team-settings.module.scss';

type Team = { id: string; name: string; description: string; website?: string };
async function send(path: string, method: string, body?: unknown) {
  const response = await actionFetch('/api/teams' + path, { method, cache: 'no-store', headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const result = await response.json();
  if (!response.ok) throw Error(result.error?.code || 'SERVER_ERROR');
  return result.data;
}

function message(code: string, vi: boolean) {
  const texts: Record<string, [string, string]> = {
    WEBSITE_INVALID: ['Enter a valid HTTP or HTTPS website without credentials.', 'Nhập link website HTTP/HTTPS hợp lệ, không kèm thông tin đăng nhập.'],
    FORBIDDEN: ['Only the team creator can do this.', 'Chỉ người tạo team mới có quyền thực hiện.'],
    TEAM_CONFIRMATION: ['The team name does not match. Refresh and try again.', 'Tên team xác nhận chưa khớp. Hãy tải lại và thử lại.'],
    VALIDATION: ['Enter a name of 1–80 characters and a description of at most 500 characters.', 'Nhập tên từ 1–80 ký tự và mô tả tối đa 500 ký tự.'],
  };
  return (texts[code] || ['Could not save. Refresh and try again.', 'Chưa lưu được. Hãy tải lại và thử lại.'])[vi ? 1 : 0];
}

export default function TeamSettings({ team, lang, onSaved, onDeleted }: { team: Team; lang: string; onSaved: () => Promise<void>; onDeleted: () => Promise<void> }) {
  const vi = lang === 'vi';
  const t = (en: string, vn: string) => vi ? vn : en;
  const [editing, setEditing] = useState(false), [deleting, setDeleting] = useState(false);
  const [name, setName] = useState(team.name), [description, setDescription] = useState(team.description), [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  useEffect(() => { setName(team.name); setDescription(team.description); setConfirmation(''); }, [team.id, team.name, team.description]);

  async function run(action: () => Promise<void>) {
    setBusy(true); setError(''); setNotice('');
    try { await action(); } catch (reason) { setError(message(reason instanceof Error ? reason.message : '', vi)); }
    finally { setBusy(false); }
  }

  return <section className={styles.panel}>
    <header className={styles.panelHeading}><span className={styles.panelIcon}><AppIcon name="file-text"/></span><div><h2>{t('Team settings', 'Cài đặt team')}</h2><p>{t('Only the person who created this team can edit or delete it.', 'Chỉ tài khoản tạo team có quyền sửa hoặc xóa team này.')}</p></div></header>
    <div className={styles.actions}>
      <Button type="button" variant="outline" size="small" disabled={busy} onClick={() => { setEditing(!editing); setDeleting(false); setError(''); setNotice(''); }}><AppIcon name="file-text"/>{t('Edit team', 'Sửa team')}</Button>
      <Button type="button" variant="outline" size="small" className={styles.dangerButton} disabled={busy} onClick={() => { setDeleting(!deleting); setEditing(false); setConfirmation(''); setError(''); setNotice(''); }}><AppIcon name="x"/>{t('Delete team', 'Xóa team')}</Button>
    </div>
    {editing && <form className={styles.form} onSubmit={event => { event.preventDefault(); void run(async () => { await send('/' + team.id, 'PATCH', { name, description }); setEditing(false); await onSaved(); setNotice(t('Team updated.', 'Đã cập nhật team.')); }); }}>
      <label>{t('Team name', 'Tên team')}<Input required maxLength={80} value={name} onChange={event => setName(event.target.value)} disabled={busy}/></label>
      <label>{t('Description', 'Mô tả')}<textarea maxLength={500} rows={3} value={description} onChange={event => setDescription(event.target.value)} disabled={busy}/></label>
      <div className={styles.actions}><Button size="small" disabled={busy || !name.trim()}>{t('Save changes', 'Lưu thay đổi')}</Button><Button type="button" variant="outline" size="small" disabled={busy} onClick={() => setEditing(false)}>{t('Cancel', 'Hủy')}</Button></div>
    </form>}
    {deleting && <form className={styles.deletePanel} onSubmit={event => { event.preventDefault(); void run(async () => { await send('/' + team.id, 'DELETE', { confirmName: confirmation }); await onDeleted(); }); }}>
      <h3>{t('Confirm team deletion', 'Xác nhận xóa team')}</h3><p>{t('This team, its tasks and conversations will be hidden from every member. Its invitation code will stop working. You can restore the team in Deleted teams.', 'Team cùng các nhiệm vụ và trao đổi sẽ bị ẩn với mọi thành viên. Mã mời sẽ ngừng hoạt động. Bạn có thể khôi phục tại Team đã xóa.')}</p>
      <label>{t('Type the exact team name to confirm', 'Nhập chính xác tên team để xác nhận')}: <strong>{team.name}</strong><Input required autoComplete="off" value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={busy}/></label>
      <div className={styles.actions}><Button size="small" variant="danger" disabled={busy || confirmation !== team.name}>{t('Confirm delete team', 'Xác nhận xóa team')}</Button><Button type="button" variant="outline" size="small" disabled={busy} onClick={() => setDeleting(false)}>{t('Cancel', 'Hủy')}</Button></div>
    </form>}
    {error && <p className={styles.error} role="alert">{error}</p>}{notice && <p className={styles.notice} role="status">{notice}</p>}
  </section>;
}

export function DeletedTeams({ lang, onRestored, refreshKey }: { lang: string; onRestored: (id: string) => Promise<void>; refreshKey: string }) {
  const vi = lang === 'vi', t = (en: string, vn: string) => vi ? vn : en;
  const [rows, setRows] = useState<Team[]>([]), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { let active = true; send('/trash', 'GET').then(data => { if (active) setRows(data); }).catch(reason => { if (active) setError(message(reason instanceof Error ? reason.message : '', vi)); }); return () => { active = false; }; }, [refreshKey]);
  async function restore(id: string) {
    setBusy(true); setError('');
    try { await send('/' + id + '/restore', 'POST', {}); setRows(old => old.filter(team => team.id !== id)); await onRestored(id); }
    catch (reason) { setError(message(reason instanceof Error ? reason.message : '', vi)); }
    finally { setBusy(false); }
  }
  return <section className={styles.panel}>
    <Button type="button" variant="ghost" className={styles.disclosure} aria-expanded={open} onClick={() => setOpen(!open)}><AppIcon name="x"/><span>{t('Deleted teams', 'Team đã xóa')}</span><span className={styles.deletedCount}>{rows.length}</span><AppIcon className={open ? styles.rotated : ''} name="chevron-down"/></Button>
    {open && <div className={styles.deletedContent}><p>{t('Only teams you created appear here. Restoring brings back the team and its data.', 'Chỉ hiển thị team do bạn tạo. Khôi phục sẽ đưa team và dữ liệu trở lại.')}</p>
      {rows.length === 0 && <div className={styles.empty}>{t('No deleted teams.', 'Không có team đã xóa.')}</div>}
      {rows.map(team => <article className={styles.deletedRow} key={team.id}><div><strong>{team.name}</strong><p>{team.description}</p></div><Button type="button" variant="outline" size="small" disabled={busy} onClick={() => void restore(team.id)}><AppIcon name="arrow-right"/>{t('Restore team', 'Khôi phục team')}</Button></article>)}
    </div>}
    {error && <p className={styles.error} role="alert">{error}</p>}
  </section>;
}

export function TeamWebsite({ team, canEdit, lang, onSaved }: { team: Team; canEdit: boolean; lang: string; onSaved: () => Promise<void> }) {
  const vi = lang === 'vi', t = (en: string, vn: string) => vi ? vn : en;
  const [website, setWebsite] = useState(team.website || ''), [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [error, setError] = useState('');
  useEffect(() => { setWebsite(team.website || ''); }, [team.id, team.website]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(''); setError('');
    try { await send('/' + team.id + '/website', 'PATCH', { website }); await onSaved(); setNotice(t('Website saved.', 'Đã lưu link website của nhóm.')); }
    catch (reason) { setError(message(reason instanceof Error ? reason.message : '', vi)); }
    finally { setBusy(false); }
  }
  return <section className={styles.panel}>
    <header className={styles.panelHeading}><span className={styles.panelIcon}><AppIcon name="link-2"/></span><div><h2>{t('Team activity website', 'Website hoạt động của nhóm')}</h2><p>{t('A shared link to your team’s work.', 'Liên kết chung cho hoạt động của nhóm.')}</p></div></header>
    {team.website ? <a className={styles.websiteLink} href={team.website} target="_blank" rel="noopener noreferrer"><span>{team.website}</span><AppIcon name="arrow-up-right"/></a> : <p className={styles.empty}>{t('This team has not added a website.', 'Nhóm chưa có link website hoạt động.')}</p>}
    {canEdit && <form className={styles.form} onSubmit={save}><label>{t('Paste the team website', 'Dán link website hoạt động')}<Input type="url" inputMode="url" maxLength={2048} placeholder="https://example.com" value={website} onChange={event => setWebsite(event.target.value)}/></label><Button type="submit" variant="outline" size="small" disabled={busy}><AppIcon name="check"/>{t('Save website link', 'Lưu link website')}</Button><small>{t('Clear the field and save to remove the link.', 'Để trống rồi lưu nếu muốn gỡ link.')}</small></form>}
    {notice && <p className={styles.notice} role="status">{notice}</p>}{error && <p className={styles.error} role="alert">{error}</p>}
  </section>;
}
