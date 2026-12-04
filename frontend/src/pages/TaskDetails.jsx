
import {
  ArrowLeft,
  CalendarDays,
  Pencil,
  Trash2,
  UserRound,
  Clock3,
  MessageSquare,
  Send,
  History,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from '../services/api'
import BoardChat from '../components/BoardChat'

const STATUSES = ['Pending', 'In Progress', 'Completed']
const PRIORITIES = ['Low', 'Medium', 'High']

function localDate(value) {
  return new Date(value).toISOString().slice(0, 10)
}

function todayString() {
  const date = new Date()
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10)
}

function formatDateTime(value) {
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function statusClass(status) {
  return `status-${status.toLowerCase().replaceAll(' ', '-')}`
}

function TaskDetails() {
  const { taskId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const editRequested =
    new URLSearchParams(location.search).get('edit') === '1'

  const [duty, setDuty] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(false)

  // Organizer duty-editing state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [assignedVolunteerId, setAssignedVolunteerId] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [volunteers, setVolunteers] = useState([])

  // Progress tracking state
  const [updates, setUpdates] = useState([])
  const [updatesLoading, setUpdatesLoading] = useState(true)
  const [updatesError, setUpdatesError] = useState('')
  const [progressStatus, setProgressStatus] = useState('In Progress')
  const [updateComment, setUpdateComment] = useState('')
  const [postingUpdate, setPostingUpdate] = useState(false)

  useEffect(() => {
    let active = true

    async function loadDuty() {
      try {
        const { duty: data } = await api.get(`/duties/${taskId}`)

        if (!active) return

        setDuty(data)
        setTitle(data.title)
        setDescription(data.description)
        setAssignedVolunteerId(
          data.assignedVolunteer?.id ||
          data.assignedVolunteer?._id ||
          ''
        )
        setDueDate(localDate(data.dueDate))
        setStatus(data.status)
        setPriority(data.priority)
        setProgressStatus(data.status)

        // Only organizers can enter duty-editing mode.
        if (
          editRequested &&
          data.currentUserRole === 'organiser'
        ) {
          const { board } = await api.get(`/boards/${data.boardId}`)

          if (!active) return

          setVolunteers(
            board.members.filter((member) => member.role === 'volunteer')
          )

          setEditing(true)
        }

        // Organizers view progress from the Board Details modal.
        // Volunteers can view the progress history on this page.
        if (data.currentUserRole !== 'organiser') {
          try {
            const { updates: history } = await api.get(
              `/duties/${taskId}/updates`
            )

            if (active) {
              setUpdates(history || [])
            }
          } catch (historyError) {
            if (active) {
              setUpdatesError(
                historyError.message || 'Unable to load progress history.'
              )
            }
          } finally {
            if (active) {
              setUpdatesLoading(false)
            }
          }
        } else {
          setUpdatesLoading(false)
        }
      } catch (fetchError) {
        if (active) {
          setError(fetchError.message || 'Unable to load this duty.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadDuty()

    return () => {
      active = false
    }
  }, [taskId, editRequested])

  // Organizer-only quick status update.
  async function updateStatus(nextStatus) {
    try {
      setError('')
      setSaving(true)

      const { duty: updatedDuty } = await api.put(`/duties/${taskId}`, {
        status: nextStatus,
      })

      setDuty(updatedDuty)
      setStatus(updatedDuty.status)
      setProgressStatus(updatedDuty.status)
      setNotice('Duty status updated.')
    } catch (updateError) {
      setError(updateError.message || 'Could not update duty status.')
    } finally {
      setSaving(false)
    }
  }

  // Assigned volunteer-only progress update.
  async function postUpdate(event) {
    event.preventDefault()

    if (!updateComment.trim()) {
      setUpdatesError('Please enter a progress comment.')
      return
    }

    try {
      setPostingUpdate(true)
      setUpdatesError('')
      setNotice('')

      const { update, duty: updatedDuty } = await api.post(
        `/duties/${taskId}/updates`,
        {
          status: progressStatus,
          comment: updateComment.trim(),
        }
      )

      setUpdates((previous) => [update, ...previous])
      setDuty(updatedDuty)
      setStatus(updatedDuty.status)
      setUpdateComment('')
      setNotice('Progress update posted successfully.')
    } catch (postError) {
      setUpdatesError(
        postError.message || 'Could not post progress update.'
      )
    } finally {
      setPostingUpdate(false)
    }
  }

  // Organizer-only duty editing.
  async function saveDuty(event) {
    event.preventDefault()

    if (
      !title.trim() ||
      !description.trim() ||
      !assignedVolunteerId ||
      !dueDate
    ) {
      setError('Complete all required fields before saving.')
      return
    }

    try {
      setError('')
      setSaving(true)

      const { duty: updatedDuty } = await api.put(`/duties/${taskId}`, {
        title: title.trim(),
        description: description.trim(),
        assignedVolunteerId,
        dueDate,
        status,
        priority,
      })

      setDuty(updatedDuty)
      setStatus(updatedDuty.status)
      setProgressStatus(updatedDuty.status)
      setEditing(false)
      setNotice('Duty updated successfully.')
    } catch (updateError) {
      setError(updateError.message || 'Could not save this duty.')
    } finally {
      setSaving(false)
    }
  }

  // Organizer-only duty deletion.
  async function deleteDuty() {
    if (
      !window.confirm(
        'Delete this duty? This action cannot be undone.'
      )
    ) {
      return
    }

    try {
      setError('')
      setSaving(true)

      await api.delete(`/duties/${taskId}`)

      navigate(`/boards/${duty.boardId}`, {
        state: { notice: 'Duty deleted.' },
      })
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this duty.')
      setSaving(false)
    }
  }

  async function openEditor() {
    try {
      setError('')

      const { board } = await api.get(`/boards/${duty.boardId}`)

      setVolunteers(
        board.members.filter((member) => member.role === 'volunteer')
      )

      setEditing(true)
    } catch (loadError) {
      setError(loadError.message || 'Could not load board volunteers.')
    }
  }

  if (loading) {
    return (
      <main className="app-page">
        <p className="empty-note">Loading duty details...</p>
      </main>
    )
  }

  if (error && !duty) {
    return (
      <main className="app-page not-found">
        <span className="eyebrow">DUTY NOT FOUND</span>
        <h1>{error}</h1>

        <Link className="button button-primary" to="/dashboard">
          Back to events
        </Link>
      </main>
    )
  }

  if (!duty) return null

  // Keep organizer and volunteer permissions separate.
  const canManage = duty.currentUserRole === 'organiser'
  const canPostProgress = !canManage && Boolean(duty.canEdit)

  const createdDate = new Date(duty.createdAt).toLocaleDateString(
    'en-IN',
    {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  )

  const dueDateLabel = new Date(
    `${localDate(duty.dueDate)}T12:00:00`
  ).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <main className="app-page task-details-page">
      <Link className="back-link" to={`/boards/${duty.boardId}`}>
        <ArrowLeft size={16} />
        Back to {duty.boardName}
      </Link>

      {/* Hide duty details when the assigned volunteer is updating progress. */}
      {!canPostProgress && (
        <section className="task-detail-card">
          <span className="eyebrow">EVENT DUTY</span>

          <div className="task-detail-title">
            <h1>{duty.title}</h1>

            <div className="task-badges">
              <span className={`status-pill ${statusClass(duty.status)}`}>
                {duty.status}
              </span>

              <span
                className={`priority-pill priority-${duty.priority.toLowerCase()}`}
              >
                {duty.priority} priority
              </span>
            </div>
          </div>

          <p className="task-description">{duty.description}</p>

          {notice && (
            <p className="success-note" role="status">
              {notice}
            </p>
          )}

          <div className="task-detail-meta">
            <div className="assigned-profile">
              {duty.assignedVolunteer?.picture ? (
                <img src={duty.assignedVolunteer.picture} alt="" />
              ) : (
                <UserRound size={17} />
              )}

              <span>
                <small>ASSIGNED TO</small>
                <strong>
                  {duty.assignedVolunteer?.name || 'Unknown volunteer'}
                </strong>
                <small>{duty.assignedVolunteer?.email}</small>
              </span>
            </div>

            <div>
              <CalendarDays size={17} />
              <span>
                <small>DUE DATE</small>
                <strong>{dueDateLabel}</strong>
              </span>
            </div>

            <div>
              <CalendarDays size={17} />
              <span>
                <small>CREATED</small>
                <strong>{createdDate}</strong>
              </span>
            </div>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          {/* ORGANIZER CONTROLS */}
          {canManage && !editing && (
            <div className="task-detail-actions">
              <label
                className="status-edit-control"
                htmlFor="task-detail-status"
              >
                Update status

                <select
                  id="task-detail-status"
                  value={duty.status}
                  disabled={saving}
                  onChange={(event) => updateStatus(event.target.value)}
                >
                  {STATUSES.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>

              <button
                className="button button-secondary"
                type="button"
                onClick={openEditor}
              >
                <Pencil size={16} /> Edit duty
              </button>

              <button
                className="button button-danger"
                type="button"
                onClick={deleteDuty}
                disabled={saving}
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>
          )}

          {/* ORGANIZER EDIT FORM */}
          {canManage && editing && (
            <form
              className="task-update-form duty-edit-form"
              onSubmit={saveDuty}
            >
              <label htmlFor="edit-duty-title">Duty title</label>

              <input
                id="edit-duty-title"
                maxLength="120"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />

              <label htmlFor="edit-duty-description">Description</label>

              <textarea
                id="edit-duty-description"
                rows="4"
                maxLength="3000"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                required
              />

              <label htmlFor="edit-duty-status">Status</label>

              <select
                id="edit-duty-status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                {STATUSES.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>

              <label htmlFor="edit-duty-volunteer">
                Assigned volunteer
              </label>

              <select
                id="edit-duty-volunteer"
                value={assignedVolunteerId}
                onChange={(event) =>
                  setAssignedVolunteerId(event.target.value)
                }
                required
              >
                {volunteers.map((volunteer) => (
                  <option value={volunteer.id} key={volunteer.id}>
                    {volunteer.name} ({volunteer.email})
                  </option>
                ))}
              </select>

              <div className="duty-form-grid">
                <div>
                  <label htmlFor="edit-duty-date">Due date</label>

                  <input
                    id="edit-duty-date"
                    type="date"
                    min={
                      dueDate < todayString()
                        ? dueDate
                        : todayString()
                    }
                    value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="edit-duty-priority">Priority</label>

                  <select
                    id="edit-duty-priority"
                    value={priority}
                    onChange={(event) => setPriority(event.target.value)}
                  >
                    {PRIORITIES.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="duty-form-actions">
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </button>

                <button
                  className="button button-primary"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* PROGRESS TRACKING: visible to volunteers, not organizers. */}
      {!canManage && (
        <section className="duty-progress-section">
          <div className="duty-progress-heading">
            <div>
              <span className="eyebrow">KEEP EVERYONE UPDATED</span>

              <h2>
                <History size={22} /> Progress updates
              </h2>

              <p>Follow the work being done on this duty.</p>
            </div>

            <span className="update-count">
              {updates.length} {updates.length === 1 ? 'update' : 'updates'}
            </span>
          </div>

          {/* ONLY THE ASSIGNED VOLUNTEER CAN POST UPDATES */}
          {canPostProgress && (
            <form className="progress-update-form" onSubmit={postUpdate}>
              <h3>
                <MessageSquare size={18} /> Post a progress update
              </h3>

              <label htmlFor="progress-status">Current status</label>

              <select
                id="progress-status"
                value={progressStatus}
                onChange={(event) => setProgressStatus(event.target.value)}
                disabled={postingUpdate}
              >
                {STATUSES.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>

              <label htmlFor="progress-comment">
                What have you worked on?
              </label>

              <textarea
                id="progress-comment"
                rows="3"
                maxLength="2000"
                placeholder="Share what you've completed, what you're working on, or any blockers..."
                value={updateComment}
                onChange={(event) => setUpdateComment(event.target.value)}
                required
                disabled={postingUpdate}
              />

              <div className="progress-form-footer">
                <small>{updateComment.length}/2000 characters</small>

                <button
                  className="button button-primary"
                  type="submit"
                  disabled={postingUpdate || !updateComment.trim()}
                >
                  <Send size={16} />
                  {postingUpdate ? 'Posting...' : 'Post update'}
                </button>
              </div>

              {updatesError && (
                <p className="form-error" role="alert">
                  {updatesError}
                </p>
              )}
            </form>
          )}

          {!canPostProgress && updatesError && (
            <p className="form-error" role="alert">
              {updatesError}
            </p>
          )}

          {/* ALL VOLUNTEERS CAN VIEW PROGRESS HISTORY */}
          <div className="progress-history">
            {updatesLoading ? (
              <p className="empty-note">
                Loading progress history...
              </p>
            ) : updates.length === 0 ? (
              <div className="progress-empty-state">
                <History size={30} />
                <h3>No progress updates yet</h3>
                <p>Updates posted for this duty will appear here.</p>
              </div>
            ) : (
              updates.map((item) => (
                <article
                  className="progress-update-card"
                  key={item.id}
                >
                  <div className="progress-update-avatar">
                    {item.userPicture ? (
                      <img src={item.userPicture} alt="" />
                    ) : (
                      <UserRound size={19} />
                    )}
                  </div>

                  <div className="progress-update-content">
                    <div className="progress-update-top">
                      <div>
                        <strong>
                          {item.userName || 'Team member'}
                        </strong>

                        <span className="progress-update-time">
                          <Clock3 size={13} />
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>

                      <span
                        className={`status-pill ${statusClass(item.status)}`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <p>{item.comment}</p>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      )}

      {/* Keep board chat available except on the focused progress-editing view. */}
      {!canPostProgress && <BoardChat boardId={duty.boardId} />}
    </main>
  )
}

export default TaskDetails
