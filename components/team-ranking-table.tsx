import { AppIcon } from './ui/icon';
import type { RankName, RankingRow } from '../lib/ranking';
import styles from './team-ranking.module.scss';

type TeamRankingTableProps = {
  rows: RankingRow[];
  userId: string;
  lang: string;
  t: (english: string, vietnamese: string) => string;
  showEmpty: boolean;
};

const rankLabels: Record<RankName, [string, string]> = {
  diamond: ['Diamond', 'Kim cương'],
  gold: ['Gold', 'Vàng'],
  platinum: ['Platinum', 'Bạch kim'],
  ruby: ['Ruby', 'Ruby'],
};

function RankBadge({ rank, label }: { rank: RankName; label: string }) {
  return <span className={`${styles.badge} ${styles[rank]}`}><AppIcon name="sparkles" size={0.85} />{label}</span>;
}

function TeamRankingTable({ rows, userId, lang, t, showEmpty }: TeamRankingTableProps) {
  const vi = lang === 'vi';

  return <div className={styles.scroll}>
    <table className={styles.table}>
      <caption className="sr-only">{t('Team members ranked by earned points', 'Thứ hạng thành viên theo điểm đã nhận')}</caption>
      <thead><tr>
        <th scope="col">{t('Position', 'Hạng')}</th>
        <th scope="col">{t('Member', 'Thành viên')}</th>
        <th scope="col">{t('Completed tasks', 'Nhiệm vụ đã hoàn thành')}</th>
        <th scope="col">{t('Points', 'Điểm')}</th>
        <th scope="col">{t('Rank', 'Danh hiệu')}</th>
      </tr></thead>
      <tbody>{rows.map(person => <tr key={person.id} className={person.id === userId ? styles.me : undefined}>
        <td><span className={styles.position}>{person.position ? String(person.position).padStart(2, '0') : '—'}</span></td>
        <th scope="row"><span className={styles.person}>
          {person.avatar ? <img src={person.avatar} alt="" /> : <span className={styles.initial}>{person.name.slice(0, 1).toUpperCase()}</span>}
          <span>{person.name}{person.id === userId && <small>{t('You', 'Bạn')}</small>}</span>
        </span></th>
        <td><span className={styles.metric}>{person.completedTasks}</span></td>
        <td><strong className={styles.points}>{person.points}<small> pts</small></strong></td>
        <td>{person.rank ? <RankBadge rank={person.rank} label={rankLabels[person.rank][vi ? 1 : 0]} /> : <span className={styles.muted}>{t('Unranked', 'Chưa có hạng')}</span>}</td>
      </tr>)}</tbody>
    </table>
    {showEmpty && rows.length === 0 && <p className={styles.empty}>{t('No members to rank yet.', 'Chưa có thành viên để xếp hạng.')}</p>}
  </div>;
}

export { RankBadge, TeamRankingTable };
