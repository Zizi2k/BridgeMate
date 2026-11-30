'use client';

import { AppIcon } from '../ui/icon';
import { SearchInput } from '../ui/search-input';
import { MemberAvatar } from './task-card';
import { TaskColumn } from './task-column';
import styles from './task-board.module.scss';

type Task = Record<string, any>;
type Props = {
  page: 'overview' | 'tasks';
  tasks: Task[];
  filtered: Task[];
  pending: Task[];
  loading: boolean;
  filter: string;
  search: string;
  view: 'board' | 'list' | string;
  t: (english: string, vietnamese: string) => string;
  statusName: (status: string) => string;
  underName: (status: string) => string;
  member: (id: string) => string;
  avatar: (id: string) => string | undefined;
  formatDate: (value: string) => string;
  onFilterChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  onToggleView: () => void;
  onNavigate: (page: string) => void;
  onRefresh: () => void;
  onCreateTask: () => void;
  onOpenTask: (id: string) => void;
  onCopyPhrase: () => void;
};

function TaskBoard({ page, tasks, filtered, pending, loading, filter, search, view, t, statusName, underName, member, avatar, formatDate, onFilterChange, onSearchChange, onToggleView, onNavigate, onRefresh, onCreateTask, onOpenTask, onCopyPhrase }: Props) {
  return <div className={`workspace-grid ${page === 'tasks' ? 'wide' : ''} ${styles.grid} ${page === 'overview' ? styles.overview : ''} ${page === 'tasks' ? styles.board : ''}`}>
    <section className="board-section">
      <div className="section-title"><h2>{t('Our task board','Bảng nhiệm vụ')}<span className="count">{tasks.length}</span></h2><button className="text-button" onClick={()=>page==='overview'?onNavigate('tasks'):onRefresh()}>{page==='overview'?t('View all tasks','Xem tất cả'):t('Refresh','Tải lại')}<AppIcon name="arrow-up-right"/></button></div>
      <div className="board-toolbar"><div className="tabs"><button className={filter==='all'?'active':''} onClick={()=>onFilterChange('all')}>{t('All tasks','Tất cả')}</button><button className={filter==='mine'?'active':''} onClick={()=>onFilterChange('mine')}>{t('Assigned to me','Giao cho tôi')}</button></div><div className="toolbar-right"><SearchInput containerClassName="search-box" aria-label={t('Search tasks','Tìm nhiệm vụ')} placeholder={t('Search tasks…','Tìm nhiệm vụ…')} value={search} onChange={event=>onSearchChange(event.target.value)}/><button className="icon-btn" title={t('Toggle view','Đổi chế độ xem')} onClick={onToggleView}><AppIcon name="columns-3"/></button></div></div>
      {loading?<div className="empty"><AppIcon name="loader-circle" className="spin"/>{t('Loading tasks…','Đang tải nhiệm vụ…')}</div>:view==='board'?<div className="kanban">{['todo','progress','done'].map(status=><TaskColumn key={status} status={status} tasks={filtered.filter(task=>task.status===status)} statusName={statusName} underName={underName} member={member} avatar={avatar} formatDate={formatDate} t={t} onCreateTask={onCreateTask} onOpenTask={onOpenTask}/>)}</div>:<div className="task-list">{filtered.length?filtered.map(task=><button key={task.id} onClick={()=>onOpenTask(task.id)}><span className={'status-dot '+task.status}/><strong>{task.title}</strong><span>{statusName(task.status)}</span><MemberAvatar src={avatar(task.assigneeId)} name={member(task.assigneeId)} small/><span>{formatDate(task.dueAt)}</span><AppIcon name="chevron-right"/></button>):<div className="empty">{t('No matching tasks','Không có nhiệm vụ phù hợp')}</div>}</div>}
    </section>
    {page==='overview'&&<aside className="right-rail">
      <section className="phrase-spot"><div className="section-title"><h2><AppIcon name="book-open"/>{t('A little language help','Một chút hỗ trợ ngôn ngữ')}</h2><AppIcon name="sparkles" className="spark"/></div><span className="eyebrow">{t('WHEN YOU NEED CLARITY','KHI BẠN CẦN LÀM RÕ')}</span><blockquote>{t('“Could you clarify what I need to deliver?”','“Bạn có thể làm rõ sản phẩm mình cần bàn giao không?”')}</blockquote><p>{t('A quick question can make the next step clearer.','Một câu hỏi ngắn giúp làm rõ bước tiếp theo.')}</p><button className="btn full" onClick={onCopyPhrase}><AppIcon name="copy"/>{t('Copy phrase','Sao chép mẫu câu')}</button><button className="text-button" onClick={()=>onNavigate('phrases')}>{t('Explore the phrasebook','Khám phá cẩm nang')}<AppIcon name="arrow-right"/></button></section>
      <section className="review-card"><div className="section-title"><h2>{t('On the same page','Cùng hiểu rõ')}</h2><AppIcon name="message-square"/></div><p>{t('Check in before you dive in.','Hiểu rõ trước khi bắt đầu.')}</p>{pending.length?pending.slice(0,2).map(task=><button className="review-item" key={task.id} onClick={()=>onOpenTask(task.id)}><MemberAvatar name={member(task.assigneeId)}/><span><strong>{task.title}</strong><small>{t('Ready for review','Chờ duyệt')}</small></span><AppIcon name="chevron-right"/></button>):<div className="review-empty"><span className="circle-check"><AppIcon name="check-check"/></span><strong>{t('All caught up','Không có yêu cầu chờ duyệt')}</strong><p>{t('New understanding requests will appear here.','Các yêu cầu xác nhận hiểu mới sẽ xuất hiện ở đây.')}</p></div>}</section>
      <div className="gentle-note"><AppIcon name="leaf"/><p>{t('“Alone we can do so little; together we can do so much.”','“Cùng nhau, chúng ta có thể làm được nhiều điều hơn.”')}<small>— Helen Keller</small></p></div>
    </aside>}
  </div>;
}

export default TaskBoard;

