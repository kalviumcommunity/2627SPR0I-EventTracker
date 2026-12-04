import {
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Ellipsis,
  UsersRound,
} from 'lucide-react'

function Avatar({ initials, className = '' }) {
  return <span className={`auth-avatar ${className}`}>{initials}</span>
}

function AuthShowcase() {
  return (
    <section className="auth-showcase" aria-label="EventsSync event coordination preview">
      <div className="auth-showcase-copy">
        <h1>Great events don&apos;t happen by accident.</h1>
        <p className="auth-showcase-intro">
          Bring your people, plans, and event tasks together. Everything your
          team needs to make every event run smoothly.
        </p>
      </div>

      <div className="auth-showcase-stage" aria-hidden="true">
        <article className="showcase-card showcase-event">
          <div className="showcase-card-top">
            <div>
              <span className="showcase-overline">CAMPUS BOARD</span>
              <h2>Campus Fest 2026</h2>
            </div>
            <span className="showcase-status">
              <span />
              On track
            </span>
          </div>
          <div className="showcase-progress-meta">
            <span>Event preparation</span>
            <strong>78%</strong>
          </div>
          <div className="showcase-progress-track">
            <span />
          </div>
        </article>

        <article className="showcase-card showcase-tasks">
          <div className="showcase-card-heading">
            <div>
              <span className="showcase-overline">TODAY&apos;S FOCUS</span>
              <h2>Task board</h2>
            </div>
            <Ellipsis size={19} />
          </div>
          <div className="showcase-task-row showcase-task-complete">
            <span className="showcase-task-check"><Check size={12} /></span>
            <span>Stage setup</span>
            <small>Completed</small>
          </div>
          <div className="showcase-task-row">
            <span className="showcase-task-check showcase-task-pending"><Clock3 size={11} /></span>
            <span>Guest registration</span>
            <small>Pending</small>
          </div>
          <div className="showcase-task-row">
            <span className="showcase-task-check showcase-task-progress"><span /></span>
            <span>Decoration</span>
            <small>In progress</small>
          </div>
        </article>

        <article className="showcase-card showcase-team">
          <div className="showcase-card-heading">
            <div>
              <span className="showcase-overline">CREW</span>
              <h2>Volunteer team</h2>
            </div>
            <span className="showcase-bell"><Bell size={14} /><i /></span>
          </div>
          <div className="showcase-team-row">
            <div className="showcase-avatar-stack">
              <Avatar initials="AM" className="avatar-lime" />
              <Avatar initials="JK" className="avatar-cream" />
              <Avatar initials="RS" />
              <span className="showcase-avatar-more">+8</span>
            </div>
            <span><UsersRound size={14} /> 11 volunteers</span>
          </div>
          <div className="showcase-team-footer">
            <span><CheckCircle2 size={14} /> 24 tasks done</span>
            <span>Today</span>
          </div>
        </article>

        <article className="showcase-card showcase-calendar">
          <div className="showcase-calendar-heading">
            <CalendarDays size={17} />
            <strong>June 2026</strong>
          </div>
          <div className="showcase-calendar-grid">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
              <span className="showcase-weekday" key={`${day}-${index}`}>{day}</span>
            ))}
            {Array.from({ length: 20 }, (_, index) => (
              <span
                className={[
                  index === 8 ? 'showcase-date-highlight' : '',
                  index === 12 ? 'showcase-date-muted' : '',
                ].filter(Boolean).join(' ')}
                key={index}
              >
                {index + 1}
              </span>
            ))}
          </div>
        </article>

        <div className="showcase-notice">
          <span><Check size={12} /></span>
          <div>
            <strong>Task completed</strong>
            <small>Stage setup is ready</small>
          </div>
        </div>
      </div>
    </section>
  )
}

export default AuthShowcase
