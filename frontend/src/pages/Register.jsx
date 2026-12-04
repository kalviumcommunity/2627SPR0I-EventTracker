import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { useAuth } from '../context/useAuth'
import AuthShowcase from '../components/AuthShowcase'

function Register() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { refreshUser } = useAuth()

  async function handleGoogleSuccess(response) {
    try {
      setError('')
      setLoading(true)

      if (!response.credential) {
        throw new Error('Google did not provide a credential.')
      }

      const result = await fetch(
        `${import.meta.env.VITE_API_URL}/auth/google`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            credential: response.credential,
          }),
        }
      )

      const data = await result.json()

      if (!result.ok) {
        throw new Error(data.message || 'Registration failed.')
      }
      if (!data.token) {
  throw new Error('Authentication token was not received.')
}

localStorage.setItem('token', data.token)

      const user = await refreshUser()
      navigate(`/dashboard/${user.id}`)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <AuthShowcase />
      <section className="auth-panel">
        <div className="auth-panel-top">
          <Link className="auth-back-link" to="/">
            <ArrowLeft size={16} /> Back to EventSync
          </Link>
        </div>

        <div className="auth-card">
          <span className="auth-eyebrow">MAKE ROOM FOR GOOD THINGS</span>
          <h1>Join the crew.</h1>
          <p className="auth-support">Create your account and start getting your next event in sync.</p>

          <div className="auth-divider"><span>Continue with Google</span></div>
          <div className="auth-google">
            <GoogleLogin
              text="signup_with"
              shape="rectangular"
              onSuccess={handleGoogleSuccess}
              onError={() => setError('Google sign-up failed. Please try again.')}
            />
          </div>

          {loading && <p className="auth-status">Creating your account...</p>}
          {error && <p className="auth-error" role="alert">{error}</p>}

          <p className="auth-switch">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export default Register
