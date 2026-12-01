import { AppIcon } from './ui/icon';
import { Button } from './ui/button';
import styles from './team-workspace.module.scss';

type TeamSummary = { id: string; name: string; description?: string };
type Teammate = { id: string; name: string; avatar?: string; role?: string; slogan?: string; demo?: boolean };

function initials(value: string) {
  return value.split(' ').filter(Boolean).map(part => part[0]).slice(0, 2).join('').toUpperCase();
}

function TeamWorkspaceHeader({ lang, onCreate }: { lang: string; onCreate: () => void }) {
  const t = (en: string, vi: string) => lang === 'vi' ? vi : en;
  return <header className={styles.pageHeader}>
    <div><span className={styles.eyebrow}>{t('VIETNAM × WCC', 'VIỆT NAM × WCC')}</span><h1>{t('Many perspectives. One team.', 'Nhiều góc nhìn. Một đội ngũ.')}</h1><p>{t('Make room for everyone’s contribution.', 'Trân trọng đóng góp của mỗi thành viên.')}</p></div>
    <Button onClick={onCreate}><AppIcon name="plus"/>{t('Create or join', 'Tạo hoặc tham gia')}</Button>
  </header>;
}

function TeamDirectory({ teams, activeId, lang, onSelect }: { teams: TeamSummary[]; activeId: string; lang: string; onSelect: (id: string) => void }) {
  const t = (en: string, vi: string) => lang === 'vi' ? vi : en;
  return <section className={styles.section}>
    <header className={styles.sectionHeading}><div><span className={styles.eyebrow}>{t('YOUR WORKSPACES', 'KHÔNG GIAN CỦA BẠN')}</span><h2>{t('Teams', 'Các nhóm')}</h2><p>{t('Choose a team to open its shared workspace.', 'Chọn một nhóm để mở không gian làm việc chung.')}</p></div><span className={styles.count}>{teams.length}</span></header>
    {teams.length ? <div className={styles.teamGrid}>{teams.map(team => <button type="button" className={`${styles.teamCard} ${activeId === team.id ? styles.active : ''}`} key={team.id} aria-pressed={activeId === team.id} onClick={() => onSelect(team.id)}>
      <span className={styles.teamMark}>{initials(team.name)}</span><span className={styles.teamCopy}><strong>{team.name}</strong><small>{team.description || t('A shared space for your team.', 'Không gian làm việc chung của nhóm.')}</small></span><span className={styles.teamAction}>{activeId === team.id ? t('Open', 'Đang mở') : t('View team', 'Xem nhóm')}<AppIcon name="arrow-up-right" /></span>
    </button>)}</div> : <div className={styles.empty}><AppIcon name="users"/><strong>{t('No teams yet', 'Chưa có nhóm')}</strong><span>{t('Create a team or join one with an invitation code.', 'Tạo nhóm mới hoặc tham gia nhóm bằng mã mời.')}</span></div>}
  </section>;
}

function TeamMemberCard({ person, isLeader, isOwner, isCurrentUser, lang, onOpen }: { person: Teammate; isLeader: boolean; isOwner: boolean; isCurrentUser: boolean; lang: string; onOpen: () => void }) {
  const t = (en: string, vi: string) => lang === 'vi' ? vi : en;
  const role = isLeader ? t('Team leader', 'Leader nhóm') : isOwner ? t('Team owner', 'Chủ nhóm') : t('Team member', 'Thành viên');
  return <article className={styles.memberCard}>
    <div className={styles.memberIdentity}>
      <span className={styles.avatar}>{person.avatar ? <img src={person.avatar} alt="" loading="lazy"/> : initials(person.name)}</span>
      <div className={styles.memberName}><strong>{person.name}</strong>{isCurrentUser && <small>{t('You', 'Bạn')}</small>}</div>
    </div>
    <span className={`${styles.role} ${isLeader ? styles.leaderRole : ''}`}>{role}</span>
    <p>{person.slogan || (person.demo ? t('Sample profile', 'Hồ sơ mẫu') : t('Ready to collaborate', 'Sẵn sàng cộng tác'))}</p>
    <Button type="button" variant="outline" size="small" className={styles.profileButton} onClick={onOpen}>{t('View profile', 'Xem hồ sơ')}<AppIcon name="arrow-up-right"/></Button>
  </article>;
}

function TeamMembersSection({ people, teamId, leaderId, ownerId, userId, inviteCode, lang, onCopy, onOpenProfile }: { people: Teammate[]; teamId: string; leaderId?: string; ownerId?: string; userId: string; inviteCode: string; lang: string; onCopy: () => void; onOpenProfile: (id: string) => void }) {
  const t = (en: string, vi: string) => lang === 'vi' ? vi : en;
  return <section className={styles.section}>
    <header className={styles.sectionHeading}><div><span className={styles.eyebrow}>{t('PEOPLE IN THIS SPACE', 'THÀNH VIÊN TRONG NHÓM')}</span><h2>{t('Meet your teammates', 'Thành viên nhóm')}</h2><p>{t('Get to know the people working alongside you.', 'Kết nối với những người đang cùng bạn làm việc.')}</p></div><span className={styles.count}>{people.length}</span></header>
    <div className={styles.inviteBar}><span className={styles.inviteIcon}><AppIcon name="link-2"/></span><div className={styles.inviteCopy}><small>{t('TEAM INVITATION CODE', 'MÃ MỜI THÀNH VIÊN')}</small><strong>{inviteCode}</strong></div><span className={styles.inviteHint}>{t('Share this code with teammates.', 'Chia sẻ mã này với thành viên nhóm.')}</span><Button type="button" variant="outline" size="small" onClick={onCopy}><AppIcon name="copy"/>{t('Copy code', 'Sao chép mã')}</Button></div>
    {people.length ? <div className={styles.memberGrid}>{people.map(person => <TeamMemberCard key={`${teamId}:${person.id}`} person={person} isLeader={person.id === leaderId} isOwner={person.id === ownerId} isCurrentUser={person.id === userId} lang={lang} onOpen={() => onOpenProfile(person.id)}/>)}</div> : <div className={styles.empty}><AppIcon name="users"/><strong>{t('No members yet', 'Chưa có thành viên')}</strong><span>{t('Share the invitation code to bring your team here.', 'Chia sẻ mã mời để kết nối thành viên trong nhóm.')}</span></div>}
  </section>;
}

export { TeamWorkspaceHeader, TeamDirectory, TeamMembersSection };
