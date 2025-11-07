'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import { PublicClientApplication, AccountInfo } from '@azure/msal-browser'
import { MsalProvider } from '@azure/msal-react'
import { msalConfig } from './msalConfig'

// Initialize MSAL instance
const msalInstance = new PublicClientApplication(msalConfig)

interface AuthContextType {
  account: AccountInfo | null
  isAuthenticated: boolean
  isLoading: boolean
  login: () => Promise<void>
  logout: () => Promise<void>
  getAccessToken: () => Promise<string | null>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <MsalProvider instance={msalInstance}>
      <AuthProviderInner>{children}</AuthProviderInner>
    </MsalProvider>
  )
}

function AuthProviderInner({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<AccountInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    // Initialize MSAL and check if user is already logged in
    const initializeMsal = async () => {
      try {
        await msalInstance.initialize()
        setIsInitialized(true)
        const accounts = msalInstance.getAllAccounts()
        if (accounts.length > 0) {
          setAccount(accounts[0])
        }
      } catch (error) {
        console.error('Failed to initialize MSAL:', error)
      } finally {
        setIsLoading(false)
      }
    }

    initializeMsal()
  }, [])

  const login = async () => {
    try {
      setIsLoading(true)
      const loginResponse = await msalInstance.loginPopup({
        scopes: ['User.Read', 'Files.ReadWrite.All', 'Sites.ReadWrite.All'],
      })
      setAccount(loginResponse.account)
    } catch (error) {
      console.error('Login failed:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    try {
      setIsLoading(true)
      await msalInstance.logoutPopup()
      setAccount(null)
    } catch (error) {
      console.error('Logout failed:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const getAccessToken = async (): Promise<string | null> => {
    if (!account || !isInitialized) {
      console.warn('Cannot get token: not authenticated or MSAL not initialized')
      return null
    }

    try {
      const response = await msalInstance.acquireTokenSilent({
        scopes: ['User.Read', 'Files.ReadWrite.All', 'Sites.ReadWrite.All'],
        account,
      })
      return response.accessToken
    } catch (error) {
      console.error('Silent token acquisition failed, trying popup:', error)
      try {
        const response = await msalInstance.acquireTokenPopup({
          scopes: ['User.Read', 'Files.ReadWrite.All', 'Sites.ReadWrite.All'],
          account,
        })
        return response.accessToken
      } catch (popupError) {
        console.error('Token acquisition failed:', popupError)
        return null
      }
    }
  }

  const value: AuthContextType = {
    account,
    isAuthenticated: !!account,
    isLoading,
    login,
    logout,
    getAccessToken,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
