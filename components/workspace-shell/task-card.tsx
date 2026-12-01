import { AppIcon } from '../ui/icon';

type Task = Record<string, any>;
type TaskCardProps = {
  task: Task;
  t: (english: string, vietnamese: string) => string;
  underName: (status: string) => string;
  member: (id: string) => string;
  avatar: (id: string) => string | undefined;
  formatDate: (value: string) => string;
  onOpen: (id: string) => void;
};

function MemberAvatar({ name, src, small = false }: { name: string; src?: string; small?: boolean }) {
  const initials = name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase();
  return <span className={`avatar${small ? ' small' : ''}`}>{src ? <img src={src} alt={name} /> : initials}</span>;
}

function TaskCard({ task, t, underName, member, avatar, formatDate, onOpen }: TaskCardProps) {
  const owner = member(task.assigneeId);
  const priority = task.priority === 'high' ? t('High priority', 'Ưu tiên cao') : task.priority === 'medium' ? t('Medium priority', 'Ưu tiên vừa') : t('Low priority', 'Ưu tiên thấp');

  return <button type="button" className="task-card" onClick={() => onOpen(task.id)}>
    <div className="task-top"><span className={`priority ${task.priority}`}><span />{priority}</span><AppIcon name="ellipsis" /></div>
    <h3>{task.title}</h3>
    <p>{task.description}</p>
    <div className={`under-label ${task.understanding}`}><AppIcon name={task.understanding === 'confirmed' ? 'check-check' : 'message-square'} />{underName(task.understanding)}</div>
    {task.subtaskTotal > 0 && <div className="task-subtask-count"><AppIcon name="check-check" />{task.subtaskDone}/{task.subtaskTotal} {t('subtasks', 'việc nhỏ')}</div>}
    <div className="task-bottom"><span className="task-person"><MemberAvatar src={avatar(task.assigneeId)} name={owner} small />{owner.split(' ')[0]}{task.collaboratorIds?.length > 0 && <span title={task.collaboratorIds.map((id: string) => member(id)).join(', ')}>+{task.collaboratorIds.length}</span>}</span><span className={new Date(task.dueAt) < new Date() && task.status !== 'done' ? 'overdue' : ''}><AppIcon name="calendar-days" />{formatDate(task.dueAt)}</span></div>
  </button>;
}

export { MemberAvatar, TaskCard };
