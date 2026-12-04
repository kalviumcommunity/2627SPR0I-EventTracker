
import {
  Clock3,
  Eye,
  Pencil,
  Trash2,
  UserRound,
  AlertCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'

function TaskCard({
  task,
  onDelete,
  onView,
  currentUserRole,
}) {
  const isOrganizer = currentUserRole === 'organiser'
  const canPostProgress = !isOrganizer && Boolean(task.canEdit)

  const dueDateKey = String(task.dueDate || '').slice(0, 10)

  const dueDate = dueDateKey
    ? new Date(`${dueDateKey}T12:00:00`).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'No due date'

  const now = new Date()
  const todayKey = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')

  const overdue =
    task.status !== 'Completed' &&
    dueDateKey &&
    dueDateKey < todayKey

  const statusClass = task.status.toLowerCase().replace(' ', '-')
  const priorityClass = (task.priority || 'Medium').toLowerCase()

  return (
    <article className="duty-card">
      <div className="duty-card-content">
        <div className="duty-card-top">
          <span className={`status-pill status-${statusClass}`}>
            {task.status}
          </span>

          {overdue ? (
            <span className="overdue-pill">
              <AlertCircle size={13} /> Overdue
            </span>
          ) : (
            <span className={`priority-pill priority-${priorityClass}`}>
              {task.priority || 'Medium'}
            </span>
          )}
        </div>

        <h3>{task.title}</h3>

        <p className="duty-card-description">
          {task.description || 'No description provided.'}
        </p>

        <div className="duty-card-meta">
          <span>
            <UserRound size={15} />
            {task.assignedVolunteer?.name || 'Unassigned'}
          </span>

          <span className={overdue ? 'duty-overdue-date' : ''}>
            <Clock3 size={15} />
            {dueDate}
          </span>
        </div>

        {/* ALWAYS VISIBLE TO EVERYONE */}
        <button
          className="duty-card-view"
          type="button"
          onClick={() => onView?.(task)}
          aria-label={`View progress for ${task.title}`}
          style={{
            display: 'inline-flex',
            visibility: 'visible',
            opacity: 1,
          }}
        >
          View progress <Eye size={15} />
        </button>
      </div>

      {(isOrganizer || canPostProgress || task.canDelete) && (
        <div className="duty-card-actions">
          {isOrganizer && (
            <Link
              className="task-action-link"
              to={`/tasks/${task.id}?edit=1`}
            >
              <Pencil size={14} /> Edit duty
            </Link>
          )}

          {canPostProgress && (
            <Link
              className="task-action-link"
              to={`/tasks/${task.id}`}
            >
              <Pencil size={14} /> Edit progress
            </Link>
          )}

          {task.canDelete && (
            <button
              className="task-action-delete"
              type="button"
              onClick={() => onDelete?.(task.id)}
            >
              <Trash2 size={14} /> Delete
            </button>
          )}
        </div>
      )}
    </article>
  )
}

export default TaskCard
