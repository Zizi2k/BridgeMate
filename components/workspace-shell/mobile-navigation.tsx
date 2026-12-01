'use client';

import { useEffect, useRef, useState } from 'react';
import { AppIcon, type IconName } from '../ui/icon';
import styles from './mobile-navigation.module.scss';

export type MobileNavigationItem = {
  id: string;
  label: string;
  icon: IconName;
  badge?: number;
  isNew?: boolean;
};

type Props = {
  items: MobileNavigationItem[];
  activePage: string;
  guideLabel: string;
  moreLabel: string;
  workspaceLabel: string;
  profileLabel: string;
  logoutLabel: string;
  userName: string;
  onNavigate: (page: string) => void;
  onProfile: () => void;
  onLogout: () => void;
};

function MobileNavigation({ items, activePage, guideLabel, moreLabel, workspaceLabel, profileLabel, logoutLabel, userName, onNavigate, onProfile, onLogout }: Props) {
  const [expanded, setExpanded] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const primaryIds = ['overview', 'tasks', items.some(item => item.id === 'attendance') ? 'attendance' : 'team', 'weekly-schedule'];
  const primary = primaryIds.map(id => items.find(item => item.id === id)).filter((item): item is MobileNavigationItem => Boolean(item));
  if (primary.length < 3) {
    const next = items.find(item => !primary.some(selected => selected.id === item.id));
    if (next) primary.push(next);
  }
  const moreItems = items.filter(item => !primary.some(selected => selected.id === item.id));

  useEffect(() => {
    if (!expanded) return;
    closeButton.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [expanded]);

  const navigate = (id: string) => {
    setExpanded(false);
    onNavigate(id);
  };

  return <>
    <nav className={styles.bar} aria-label="Workspace navigation">
      {primary.map(item => <button key={item.id} className={`${styles.item} ${item.id === 'attendance' ? styles.attendanceAction : ''} ${activePage === item.id ? styles.active : ''}`} aria-current={activePage === item.id ? 'page' : undefined} onClick={() => navigate(item.id)}>
        <span className={styles.icon}><AppIcon name={item.icon} />{item.badge ? <span className={styles.badge}>{item.badge > 99 ? '99+' : item.badge}</span> : null}</span>
        <span>{item.label}</span>
      </button>)}
      <button className={`${styles.item} ${expanded ? styles.active : ''}`} aria-expanded={expanded} aria-haspopup="dialog" onClick={() => setExpanded(true)}>
        <span className={styles.icon}><AppIcon name="ellipsis" /></span><span>{moreLabel}</span>
      </button>
    </nav>
    {expanded && <div className={styles.scrim} onClick={() => setExpanded(false)}>
      <section className={styles.sheet} role="dialog" aria-modal="true" aria-label={moreLabel} onClick={event => event.stopPropagation()}>
        <div className={styles.sheetHeader}><strong>{workspaceLabel}</strong><button ref={closeButton} className={styles.close} aria-label={moreLabel} onClick={() => setExpanded(false)}><AppIcon name="x" /></button></div>
        <div className={styles.links}>
          {moreItems.map(item => <button key={item.id} className={`${styles.link} ${activePage === item.id ? styles.selected : ''}`} aria-current={activePage === item.id ? 'page' : undefined} onClick={() => navigate(item.id)}>
            <AppIcon name={item.icon} /><span>{item.label}</span>{item.badge ? <small>{item.badge}</small> : null}{item.isNew ? <small className={styles.new}>{'New'}</small> : null}
          </button>)}
          <button className={`${styles.link} ${activePage === 'guide' ? styles.selected : ''}`} onClick={() => navigate('guide')}><AppIcon name="circle-question-mark" /><span>{guideLabel}</span></button>
        </div>
        <div className={styles.account}><span className={styles.userName}>{userName}</span><button className={styles.link} onClick={() => { setExpanded(false); onProfile(); }}><AppIcon name="user-round" /><span>{profileLabel}</span></button><button className={styles.link} onClick={() => { setExpanded(false); onLogout(); }}><AppIcon name="log-out" /><span>{logoutLabel}</span></button></div>
      </section>
    </div>}
  </>;
}

export default MobileNavigation;
