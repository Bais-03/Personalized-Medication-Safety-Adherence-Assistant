import { createContext, useContext } from 'react'

export const AuthContext = createContext({
  user: null,
  authLoading: false,
})

export const useAuth = () => useContext(AuthContext)
