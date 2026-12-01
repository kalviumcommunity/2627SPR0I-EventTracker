
import { useEffect, useState } from 'react'
import { AuthContext } from './context'

const API_BASE_URL = import.meta.env.VITE_API_URL

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Check the stored JWT when the app opens.
  useEffect(() => {
    async function checkAuth() {
      const token = localStorage.getItem('token')

      if (!token) {
        setLoading(false)
        return
      }

      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const data = await response.json()

        if (!response.ok) {
          localStorage.removeItem('token')
          setUser(null)
          return
        }

        setUser(data.user)
      } catch (error) {
        console.error('Authentication check failed:', error)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [])

  // Refresh user details after login.
  async function refreshUser() {
    const token = localStorage.getItem('token')

    if (!token) {
      setUser(null)
      throw new Error('Please log in again.')
    }

    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    const data = await response.json()

    if (!response.ok) {
      localStorage.removeItem('token')
      setUser(null)
      throw new Error(data.message || 'Could not fetch user.')
    }

    setUser(data.user)
    return data.user
  }

  // Logout.
  function logout() {
    localStorage.removeItem('token')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
