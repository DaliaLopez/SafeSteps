import { createContext, useContext, useEffect, useState } from 'react'
import { loginService, logoutService } from '../services/auth.service'
import { SESSION_EXPIRED_EVENT, getAccessToken, getStoredUser, saveUser } from '../services/session'
import { stopSpeaking } from '../services/speech'
import { refreshCloudStatus } from '../services/cloudVoice'
import type { AuthUser } from '../types/auth.types'

interface AuthContextType {
  user: AuthUser | null
  token: string | null
  login: (email: string, password: string) => Promise<AuthUser>
  logout: () => void
  updateUserContext: (newUser: AuthUser) => void
}

const AuthContext = createContext<AuthContextType>(null!)

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setToken] = useState<string | null>(getAccessToken)
  const [user, setUser] = useState<AuthUser | null>(getStoredUser)

  // Con sesión, preguntar si el backend tiene voz en la nube (voz natural)
  useEffect(() => {
    if (token) refreshCloudStatus()
  }, [token])

  // Si la sesión expira y no se puede renovar, se cierra sesión en toda la app
  useEffect(() => {
    const onExpired = () => {
      setToken(null)
      setUser(null)
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  }, [])

  const login = async (email: string, password: string) => {
    const data = await loginService({ email, password })
    setToken(data.session.access_token)
    setUser(data.user)
    return data.user
  }

  const updateUserContext = (newUser: AuthUser) => {
    setUser(newUser)
    saveUser(newUser)
  }

  const logout = () => {
    stopSpeaking()
    logoutService()
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, updateUserContext }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
