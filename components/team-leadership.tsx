'use client';

import { useEffect, useState } from 'react';
import { actionFetch } from '../lib/action-feedback';
import { AppIcon } from './ui/icon';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import styles from './team-leadership.module.scss';

type Person = { id: string; name: string };
type Election = { leaderId: string | null; needed: number; myVote: string; counts: { id: string; votes: number }[] };
type TeamLeadershipProps = {
  teamId: string;
  userId: string;
  people: Person[];
  lang: string;
  onChange: () => Promise<void>;
  embedded?: boolean;
};

function TeamLeadership({ teamId, userId, people, lang, onChange, embedded = false }: TeamLeadershipProps) {
  const t = (en: string, vi: string) => lang === 'vi' ? vi : en;
  const [data, setData] = useState<Election | null>(null);
  const [candidate, setCandidate] = useState(userId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    const response = await actionFetch(`/api/teams/${teamId}/leadership`, { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw Error(t('Could not load the election.', 'Không tải được cuộc bầu chọn.'));
    setData(result.data);
    if (result.data.myVote) setCandidate(result.data.myVote);
  }

  useEffect(() => {
    let active = true;
    actionFetch(`/api/teams/${teamId}/leadership`, { cache: 'no-store' })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw Error(t('Could not load the election.', 'Không tải được cuộc bầu chọn.'));
        if (active) {
          setData(result.data);
          setCandidate(result.data.myVote || userId);
        }
      })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Error'); });
    return () => { active = false; };
  }, [teamId, userId]);

  async function vote() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await actionFetch(`/api/teams/${teamId}/leadership`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId: candidate }),
      });
      const result = await response.json();
      if (!response.ok) throw Error(t('Your vote could not be saved. Refresh and try again.', 'Chưa lưu được phiếu. Hãy tải lại và thử lại.'));
      setNotice(result.data.elected
        ? t('A leader was elected. The next voting round starts with no votes.', 'Đã bầu được leader. Lượt bầu tiếp theo bắt đầu với số phiếu bằng 0.')
        : t('Vote saved. You can change your vote until someone wins a majority.', 'Đã lưu phiếu. Bạn có thể đổi lựa chọn trước khi có người đạt đa số.'));
      await load();
      await onChange();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  const name = (id: string | null) => people.find(person => person.id === id)?.name || t('No leader elected yet', 'Chưa bầu leader');
  const refresh = () => {
    setBusy(true);
    setError('');
    load().then(onChange).catch(reason => setError(reason instanceof Error ? reason.message : 'Error')).finally(() => setBusy(false));
  };

  return <section className={`${styles.card} ${embedded ? styles.embedded : ''}`}>
    <header className={styles.header}>
      <span className={styles.icon}><AppIcon name="users" size={1.2} /></span>
      <div className={styles.headingCopy}>
        <span className={styles.eyebrow}>{t('TEAM DECISION', 'QUYẾT ĐỊNH CỦA NHÓM')}</span>
        <h2>{t('Team leader', 'Leader của team')}</h2>
        <p>{t('One vote per member. A candidate needs a majority to become the team leader.', 'Mỗi thành viên có một phiếu. Ứng viên cần đa số phiếu để trở thành leader của nhóm.')}</p>
      </div>
      <Button type="button" variant="outline" size="icon" className={styles.refresh} disabled={busy} aria-label={t('Refresh election', 'Tải lại bầu chọn')} onClick={refresh}>
        <AppIcon name="loader-circle" className={busy ? styles.spinning : undefined} size={1} />
      </Button>
    </header>

    <div className={styles.currentLeader}>
      <span className={styles.leaderIcon}><AppIcon name="check-check" size={1} /></span>
      <div><small>{t('CURRENT LEADER', 'LEADER HIỆN TẠI')}</small><strong>{name(data?.leaderId ?? null)}</strong></div>
      {data && <span className={styles.needed}>{data.needed} {t('votes needed', 'phiếu cần')}</span>}
    </div>

    <div className={styles.body}>
      <div className={styles.votePanel}>
        <div className={styles.sectionHeading}><strong>{t('Cast your vote', 'Bỏ phiếu')}</strong><span>{t('You can update your choice until a majority is reached.', 'Bạn có thể đổi lựa chọn cho đến khi có người đạt đa số.')}</span></div>
        <form className={styles.voteForm} onSubmit={event => { event.preventDefault(); void vote(); }}>
          <label className={styles.fieldLabel} htmlFor="team-leader-candidate">{t('Choose a teammate', 'Chọn thành viên')}</label>
          <Select items={people.map(person => ({ value: person.id, label: person.name }))} value={candidate} onValueChange={value => setCandidate(String(value ?? ''))}>
            <SelectTrigger id="team-leader-candidate" className={styles.selectTrigger} disabled={busy || !data}>
              <SelectValue placeholder={t('Select a teammate', 'Chọn thành viên')} />
            </SelectTrigger>
            <SelectContent>{people.map(person => <SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>)}</SelectContent>
          </Select>
          <Button type="submit" variant="primary" size="medium" className={styles.voteButton} disabled={busy || !data || !candidate}>
            <AppIcon name="check" size={1} />{busy ? t('Saving…', 'Đang lưu…') : data?.myVote ? t('Change vote', 'Đổi phiếu') : t('Submit vote', 'Gửi phiếu')}
          </Button>
        </form>
        <p className={styles.permission}><AppIcon name="shield-check" size={.9} />{t('The elected leader can remove any task in this team.', 'Leader được bầu có thể xóa mọi nhiệm vụ trong nhóm.')}</p>
      </div>

      <div className={styles.results}>
        <div className={styles.sectionHeading}><strong>{t('Vote count', 'Kết quả phiếu')}</strong><span>{t('Votes in this round', 'Phiếu trong lượt này')}</span></div>
        {data?.counts.length ? <ul className={styles.candidateList}>{data.counts.map((entry, index) => {
          const personName = name(entry.id);
          const isLeader = data.leaderId === entry.id;
          return <li className={styles.candidate} key={entry.id}>
            <span className={styles.candidateAvatar}>{personName.slice(0, 1).toUpperCase()}</span>
            <span className={styles.candidateName}>{personName}{isLeader && <small>{t('Leader', 'Leader')}</small>}{data.myVote === entry.id && <small>{t('Your vote', 'Phiếu của bạn')}</small>}</span>
            <span className={styles.voteCount}>{entry.votes}<small>{t('votes', 'phiếu')}</small></span>
            <span className={styles.voteTrack}><i style={{ width: `${Math.min(100, (entry.votes / Math.max(1, people.length)) * 100)}%` }} /></span>
          </li>;
        })}</ul> : <div className={styles.empty}>{t('Votes will appear here when the team starts voting.', 'Kết quả sẽ hiển thị khi nhóm bắt đầu bỏ phiếu.')}</div>}
      </div>
    </div>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {notice && <p className={styles.notice} role="status"><AppIcon name="check-check" size={1} />{notice}</p>}
  </section>;
}

export default TeamLeadership;
