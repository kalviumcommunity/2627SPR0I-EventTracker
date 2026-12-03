import { Folder, UsersRound, SquareCheckBig } from 'lucide-react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import workstationArt from './assets/eventsync-workstation.png'
import Navbar from './components/Navbar'
import BoardDetails from './pages/BoardDetails'
import AddDuty from './pages/AddDuty'
import CreateBoard from './pages/CreateBoard'
import Dashboard from './pages/Dashboard'
import JoinBoard from './pages/JoinBoard'
import Login from './pages/Login'
import Register from './pages/Register'
import TaskDetails from './pages/TaskDetails'
import './App.css'

function LandingPage() {
  return (
    <main className="landing-page">
      <section className="landing-hero">
        <div className="hero-copy">
          <h1>
            Less chaos.
            <br />
            More getting
            <br />
            <span>things done.</span>
          </h1>
          <p>
            Create event boards, assign volunteer duties, track progress, and
            keep your crew in sync.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/boards/new">
              Create a Board <span aria-hidden="true">→</span>
            </Link>
            <Link className="button button-secondary" to="/dashboard">
              Explore Events
            </Link>
          </div>
        </div>
        <img
          className="workstation-art"
          src={workstationArt}
          alt="A pixel-art computer showing a checked event calendar, with a notepad and desk calendar"
        />
      </section>

      <section id="how-it-works" />

    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}

function AppContent() {
  const location = useLocation()
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register'

  return (
    <>
      {!isAuthPage && <Navbar />}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard/:userId?" element={<Dashboard />} />
        <Route path="/boards/new" element={<CreateBoard />} />
        <Route path="/boards/join" element={<JoinBoard />} />
        <Route path="/boards/:boardId" element={<BoardDetails />} />
        <Route path="/boards/:boardId/duties/new" element={<AddDuty />} />
        <Route path="/tasks/:taskId" element={<TaskDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<LandingPage />} />
      </Routes>
    </>
  )
}

export default App
