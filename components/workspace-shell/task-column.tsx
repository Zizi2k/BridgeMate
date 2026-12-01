import { AppIcon } from '../ui/icon';
import { TaskCard } from './task-card';

type TaskColumnProps = {
  status: string;
  tasks: Record<string, any>[];
  statusName: (status: string) => string;
  underName: (status: string) => string;
  member: (id: string) => string;
  avatar: (id: string) => string | undefined;
  formatDate: (value: string) => string;
  t: (english: string, vietnamese: string) => string;
  onCreateTask: () => void;
  onOpenTask: (id: string) => void;
};

function TaskColumn({ status, tasks, statusName, underName, member, avatar, formatDate, t, onCreateTask, onOpenTask }: TaskColumnProps) {
  return <section className={`kanban-column ${status}`} aria-label={`${statusName(status)} (${tasks.length})`}>
    <header className="column-title"><span><i />{statusName(status)}<b>{tasks.length}</b></span><button type="button" title={t('Add task', 'Thêm nhiệm vụ')} onClick={onCreateTask}><AppIcon name="plus" /></button></header>
    <div className="column-content">
      {tasks.map(task => <TaskCard key={task.id} task={task} t={t} underName={underName} member={member} avatar={avatar} formatDate={formatDate} onOpen={onOpenTask} />)}
      {tasks.length === 0 && <div className="empty-column">{t('A little room for what’s next.', 'Sẵn sàng cho bước tiếp theo.')}</div>}
      <button type="button" className="add-task" onClick={onCreateTask}><AppIcon name="plus" />{t('Add a task', 'Thêm nhiệm vụ')}</button>
    </div>
  </section>;
}

export { TaskColumn };
