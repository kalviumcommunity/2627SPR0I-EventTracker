import {
  ArrowLeft,
  CalendarDays,
  Copy,
  MapPin,
  Plus,
  Users,
  Search,
  CheckCircle2,
  Clock3,
  AlertCircle,
  ClipboardList,
  X,
  UserRound,
  History,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import TaskCard from '../components/TaskCard'
import { api } from '../services/api'
import BoardChat from '../components/BoardChat'

const FILTERS = ['All', 'Pending', 'In Progress', 'Completed', 'Overdue']

function dateKey(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

function todayKey() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function isOverdue(duty) {
  return duty.status !== 'Completed' &&
    Boolean(duty.dueDate) &&
    dateKey(duty.dueDate) < todayKey()
}

function formatDate(value) {
  if (!value) return 'Not specified'

  const key = dateKey(value)
  const date = new Date(`${key}T12:00:00`)

  if (Number.isNaN(date.getTime())) return 'Not specified'

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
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

function BoardDetails() {
  const { boardId } = useParams()
  const location = useLocation()

  const [board, setBoard] = useState(null)
  const [duties, setDuties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState(location.state?.notice || '')
  const [copied, setCopied] = useState(false)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('All')

  // Read-only progress modal state
  const [selectedDuty, setSelectedDuty] = useState(null)
  const [updates, setUpdates] = useState([])
  const [updatesLoading, setUpdatesLoading] = useState(false)
  const [updatesError, setUpdatesError] = useState('')

  useEffect(() => {
    let active = true

    async function fetchBoard() {
      try {
        setLoading(true)
        setError('')

        const [boardResponse, dutiesResponse] = await Promise.all([
          api.get(`/boards/${boardId}`),
          api.get(`/duties/boards/${boardId}`),
        ])

        if (active) {
          setBoard({
            ...boardResponse.board,
            currentUserRole: boardResponse.currentUserRole,
          })

          setDuties(dutiesResponse.duties)
        }
      } catch (fetchError) {
        console.error('Unable to fetch board details:', fetchError)

        if (active) {
          setError(fetchError.message || 'Unable to load this event board.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchBoard()

    return () => {
      active = false
    }
  }, [boardId])

  // Close the modal when Escape is pressed.
  useEffect(() => {
    if (!selectedDuty) return

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setSelectedDuty(null)
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedDuty])

  async function copyCode() {
    if (!board?.inviteCode) return

    try {
      await navigator.clipboard.writeText(board.inviteCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (copyError) {
      console.error('Unable to copy the invite code.', copyError)
    }
  }

  async function openProgress(duty) {
    setSelectedDuty(duty)
    setUpdates([])
    setUpdatesError('')
    setUpdatesLoading(true)

    try {
      const { updates: data } = await api.get(
        `/duties/${duty.id}/updates`
      )

      setUpdates(data || [])
    } catch (fetchError) {
      setUpdatesError(
        fetchError.message || 'Unable to load progress history.'
      )
    } finally {
      setUpdatesLoading(false)
    }
  }

  function closeProgress() {
    setSelectedDuty(null)
    setUpdates([])
    setUpdatesError('')
  }

  async function deleteDuty(dutyId) {
    if (!window.confirm('Delete this duty? This action cannot be undone.')) return

    try {
      setActionError('')
      await api.delete(`/duties/${dutyId}`)

      setDuties((current) =>
        current.filter((duty) => duty.id !== dutyId)
      )

      setSelectedDuty((current) =>
        current?.id === dutyId ? null : current
      )

      setNotice('Duty deleted successfully.')
    } catch (deleteError) {
      setActionError(deleteError.message || 'Could not delete this duty.')
    }
  }

  if (loading) {
    return (
      <main className="app-page">
        <p className="empty-note">Loading your event board...</p>
      </main>
    )
  }

  if (error || !board) {
    return (
      <main className="app-page not-found">
        <span className="eyebrow">UNABLE TO OPEN BOARD</span>
        <h1>{error || 'Looks like this event went missing.'}</h1>
        <Link className="button button-primary" to="/dashboard">
          Back to events
        </Link>
      </main>
    )
  }

  const members = Array.isArray(board.members) ? board.members : []

  const volunteerCount = members.filter(
    (member) => member.role === 'volunteer'
  ).length

  const isOrganizer = board.currentUserRole === 'organiser'

  const total = duties.length

  const completed = duties.filter(
    (duty) => duty.status === 'Completed'
  ).length

  const inProgress = duties.filter(
    (duty) => duty.status === 'In Progress'
  ).length

  const overdue = duties.filter(isOverdue).length

  const pending = duties.filter(
    (duty) => duty.status === 'Pending'
  ).length

  const completion = total > 0
    ? Math.round((completed / total) * 100)
    : 0

  const formattedDate = board.date
    ? new Date(board.date).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Date to be announced'

  const filteredDuties = duties.filter((duty) => {
    const query = search.toLowerCase().trim()

    const matchesSearch = !query || [
      duty.title,
      duty.description,
      duty.assignedVolunteer?.name,
    ].some((value) => value?.toLowerCase().includes(query))

    const matchesFilter =
      activeFilter === 'All' ||
      (activeFilter === 'Overdue'
        ? isOverdue(duty)
        : duty.status === activeFilter)

    return matchesSearch && matchesFilter
  })

  const filterCounts = {
    All: total,
    Pending: pending,
    'In Progress': inProgress,
    Completed: completed,
    Overdue: overdue,
  }

  return (
    <main className="app-page board-details-page">
      <Link className="back-link" to="/dashboard">
        <ArrowLeft size={16} /> All events
      </Link>

      {notice && (
        <p className="success-note" role="status">
          {notice}
        </p>
      )}

      {/* Event header */}
      <section className="board-overview">
        <div className="board-hero-mark board-hero-mark-lime">
          <CalendarDays size={34} />
        </div>

        <div className="board-overview-copy">
          <span className="eyebrow">EVENT DUTY BOARD</span>
          <h1>{board.name}</h1>

          <div className="board-meta">
            <span>
              <CalendarDays size={15} /> {formattedDate}
            </span>

            <span>
              <MapPin size={15} />
              {board.location || 'Location to be announced'}
            </span>

            <span>
              <Users size={15} /> {volunteerCount} volunteers
            </span>
          </div>
        </div>

        {board.inviteCode && (
          <button
            className="invite-code"
            type="button"
            onClick={copyCode}
          >
            <span>INVITE CODE</span>
            <strong>{copied ? 'COPIED!' : board.inviteCode}</strong>
            <Copy size={15} aria-hidden="true" />
          </button>
        )}
      </section>

      {/* Event statistics */}
      <section className="board-stats-section">
        <div className="board-stats-heading">
          <div>
            <span className="eyebrow">THE BIG PICTURE</span>
            <h2>Event progress</h2>
          </div>

          <span className="board-completion-number">
            {completion}% complete
          </span>
        </div>

        <div className="board-completion-track">
          <span style={{ width: `${completion}%` }} />
        </div>

        <p className="board-progress-caption">
          {completed} of {total} duties completed
        </p>

        <div className="board-stats-grid">
          <article className="board-stat-card">
            <div className="board-stat-icon stat-icon-total">
              <ClipboardList size={20} />
            </div>
            <span>Total duties</span>
            <strong>{total}</strong>
          </article>

          <article className="board-stat-card">
            <div className="board-stat-icon stat-icon-progress">
              <Clock3 size={20} />
            </div>
            <span>In progress</span>
            <strong>{inProgress}</strong>
          </article>

          <article className="board-stat-card">
            <div className="board-stat-icon stat-icon-completed">
              <CheckCircle2 size={20} />
            </div>
            <span>Completed</span>
            <strong>{completed}</strong>
          </article>

          <article className="board-stat-card">
            <div className="board-stat-icon stat-icon-overdue">
              <AlertCircle size={20} />
            </div>
            <span>Overdue</span>
            <strong>{overdue}</strong>
          </article>
        </div>
      </section>

      {/* Duties */}
      <section className="task-panel">
        <div className="section-heading duty-section-heading">
          <div>
            <span className="eyebrow">EVERY LITTLE THING COUNTS</span>

            <h2>
              Event duties
              <span className="count-badge">{total}</span>
            </h2>

            <p>All the little things that make your event happen.</p>
          </div>

          {isOrganizer && (
            <Link
              className="button button-primary"
              to={`/boards/${boardId}/duties/new`}
            >
              <Plus size={18} /> Add a duty
            </Link>
          )}
        </div>

        {actionError && (
          <p className="form-error" role="alert">{actionError}</p>
        )}

        {/* Search and filters */}
        {total > 0 && (
          <>
            <div className="duty-search">
              <Search size={18} />

              <input
                type="search"
                placeholder="Search duties or volunteers..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search duties"
              />
            </div>

            <div className="duty-filters" aria-label="Filter duties">
              {FILTERS.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  className={`duty-filter ${activeFilter === filter ? 'active' : ''}`}
                  onClick={() => setActiveFilter(filter)}
                  aria-pressed={activeFilter === filter}
                >
                  {filter}
                  <span>{filterCounts[filter]}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* Duty cards */}
        {filteredDuties.length > 0 ? (
          <div className="duty-card-grid">
            {filteredDuties.map((duty) => (
              <TaskCard
                task={duty}
                key={duty.id}
                onDelete={deleteDuty}
                onView={openProgress}
                currentUserRole={board.currentUserRole}
              />
            ))}
          </div>
        ) : total === 0 ? (
          <div className="duty-empty-state">
            <div><ClipboardList size={30} /></div>
            <h3>No duties yet</h3>
            <p>
              {isOrganizer
                ? 'Add your first duty and get your crew moving.'
                : 'The organiser has not added any duties yet.'}
            </p>
          </div>
        ) : (
          <div className="duty-empty-state">
            <div><Search size={28} /></div>
            <h3>No duties found</h3>
            <p>Try changing your search or selecting another filter.</p>

            <button
              className="button button-secondary"
              type="button"
              onClick={() => {
                setSearch('')
                setActiveFilter('All')
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      {/* Read-only progress modal */}
      {selectedDuty && (
        <div
          className="duty-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeProgress()
            }
          }}
        >
          <section
            className="duty-details-modal progress-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="progress-modal-title"
          >
            <div className="duty-modal-header">
              <div>
                <span className="eyebrow">DUTY PROGRESS</span>
                <h2 id="progress-modal-title">
                  {selectedDuty.title}
                </h2>
              </div>

              <button
                className="duty-modal-close"
                type="button"
                onClick={closeProgress}
                aria-label="Close progress"
              >
                <X size={21} />
              </button>
            </div>

            <div className="duty-modal-badges">
              <span className={`status-pill ${statusClass(selectedDuty.status)}`}>
                {selectedDuty.status}
              </span>

              <span className={`priority-pill priority-${(selectedDuty.priority || 'medium').toLowerCase()}`}>
                {selectedDuty.priority || 'Medium'} priority
              </span>

              {isOverdue(selectedDuty) && (
                <span className="overdue-pill">
                  <AlertCircle size={13} /> Overdue
                </span>
              )}
            </div>


            <div className="duty-modal-info-grid">
              <div className="duty-modal-info">
                <span>
                  <UserRound size={16} /> ASSIGNED VOLUNTEER
                </span>

                <strong>
                  {selectedDuty.assignedVolunteer?.name || 'Unassigned'}
                </strong>

                {selectedDuty.assignedVolunteer?.email && (
                  <small>{selectedDuty.assignedVolunteer.email}</small>
                )}
              </div>

              <div className="duty-modal-info">
                <span>
                  <CalendarDays size={16} /> DUE DATE
                </span>

                <strong>{formatDate(selectedDuty.dueDate)}</strong>
              </div>

              <div className="duty-modal-info">
                <span>
                  <Clock3 size={16} /> CREATED ON
                </span>

                <strong>{formatDate(selectedDuty.createdAt)}</strong>
              </div>
            </div>

            {/* Progress history: read-only for everyone */}
            <section className="duty-progress-section modal-progress-history">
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

              {updatesLoading ? (
                <p className="empty-note">Loading progress history...</p>
              ) : updatesError ? (
                <p className="form-error" role="alert">
                  {updatesError}
                </p>
              ) : updates.length === 0 ? (
                <div className="progress-empty-state">
                  <History size={30} />
                  <h3>No progress updates yet</h3>
                  <p>Updates posted for this duty will appear here.</p>
                </div>
              ) : (
                <div className="progress-history">
                  {updates.map((item) => (
                    <article className="progress-update-card" key={item.id}>
                      <div className="progress-update-avatar">
                        {item.userPicture
                          ? <img src={item.userPicture} alt="" />
                          : <UserRound size={19} />}
                      </div>

                      <div className="progress-update-content">
                        <div className="progress-update-top">
                          <div>
                            <strong>{item.userName || 'Team member'}</strong>

                            <span className="progress-update-time">
                              <Clock3 size={13} />
                              {formatDateTime(item.createdAt)}
                            </span>
                          </div>

                          <span className={`status-pill ${statusClass(item.status)}`}>
                            {item.status}
                          </span>
                        </div>

                        <p>{item.comment}</p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <div className="duty-modal-actions">
              <button
                className="button button-secondary"
                type="button"
                onClick={closeProgress}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Board-wide group chat */}
      <BoardChat boardId={boardId} />
    </main>
  )
}

export default BoardDetails
