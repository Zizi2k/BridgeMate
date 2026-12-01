'use client';

import { AppIcon } from '../ui/icon';
import styles from './overview-summary.module.scss';

type Person = { id: string; name: string; avatar?: string };
type Props = {
  mine: number;
  clarify: number;
  completed: number;
  teamName?: string;
  people: Person[];
  t: (english: string, vietnamese: string) => string;
  onInvite: () => void;
};

const metrics = [
  { key: 'mine', icon: 'columns-3', tone: 'primary', en: 'MY OPEN TASKS', vi: 'VIỆC CỦA TÔI', noteEn: 'A little progress, every day', noteVi: 'Tiến bộ một chút mỗi ngày' },
  { key: 'clarify', icon: 'message-square', tone: 'warm', en: 'NEEDS CLARIFICATION', vi: 'CẦN LÀM RÕ', noteEn: 'A conversation can clear it up', noteVi: 'Trao đổi để hiểu rõ hơn' },
  { key: 'completed', icon: 'check-check', tone: 'quiet', en: 'COMPLETED TASKS', vi: 'VIỆC ĐÃ HOÀN THÀNH', noteEn: 'Good work, shared together', noteVi: 'Cùng nhau hoàn thành tốt' },
] as const;

function MemberAvatar({ person }: { person: Person }) {
  const initials = person.name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase();
  return <span className={styles.avatar}>{person.avatar ? <img src={person.avatar} alt={person.name}/> : initials}</span>;
}

function OverviewSummary({ mine, clarify, completed, teamName, people, t, onInvite }: Props) {
  const values = { mine, clarify, completed };

  return <section className={styles.summary} aria-label={t('Workspace summary','Tổng quan không gian làm việc')}>
    <div className={styles.metrics}>
      {metrics.map(metric => <article className={styles.metric} key={metric.key}>
        <div className={styles.metricTop}>
          <span className={styles.metricLabel}>{t(metric.en, metric.vi)}</span>
          <span className={`${styles.metricIcon} ${styles[metric.tone]}`}><AppIcon name={metric.icon}/></span>
        </div>
        <strong className={styles.metricValue}>{values[metric.key].toString().padStart(2, '0')}</strong>
        <span className={styles.metricNote}>{t(metric.noteEn, metric.noteVi)}</span>
      </article>)}
    </div>

    <div className={styles.team}>
      <div className={styles.teamIdentity}>
        <span className={styles.teamIcon}><AppIcon name="users"/></span>
        <div><span className={styles.teamEyebrow}>{t('YOUR WORKSPACE','KHÔNG GIAN CỦA BẠN')}</span><strong>{teamName}</strong></div>
      </div>
      <div className={styles.teamPeople}>
        <div className={styles.avatars} role="img" aria-label={`${people.length} ${t('members','thành viên')}`}>
          {people.slice(0, 5).map(person => <MemberAvatar key={person.id} person={person}/>)}
          {people.length > 5 && <span className={styles.avatarMore}>+{people.length - 5}</span>}
        </div>
        <span className={styles.memberCount}>{people.length} {t('members','thành viên')}</span>
        <button className={styles.invite} onClick={onInvite}><AppIcon name="plus"/><span>{t('Invite members','Mời thành viên')}</span></button>
      </div>
    </div>
  </section>;
}

export default OverviewSummary;
