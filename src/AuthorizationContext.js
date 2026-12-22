import React, { createContext, useContext, useCallback, useEffect, useMemo, useState } from 'react'
import { authenticatedRequest } from './authenticatedRequest'

const AuthorizationContext = createContext({ account: null, permissions: [], isLoading: true, hasPermission: () => false })

export const AuthorizationProvider = ({ children }) => {
  const [account, setAccount] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  const [revision, setRevision] = useState(0)
  const [photoUrl, setPhotoUrl] = useState(null)
  const refreshProfile = useCallback(() => setRevision(value => value + 1), [])

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const response = await authenticatedRequest('Auth/profile')
        if (!response.ok) throw new Error('Unable to load access permissions.')
        if (active) setAccount(await response.json())
      } catch {
        if (active) setAccount(null)
      } finally {
        if (active) setIsLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [revision])

  useEffect(() => {
    let active = true
    let url
    setPhotoUrl(null)
    if (account?.hasPhoto) {
      authenticatedRequest('Auth/profile/photo').then(async response => {
        if (!response.ok) return
        const photo = await response.blob()
        if (!active) return
        url = URL.createObjectURL(photo)
        setPhotoUrl(url)
      }).catch(() => { /* Initials remain visible if the photo cannot load. */ })
    }
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [account?.hasPhoto, revision])

  const value = useMemo(() => {
    const permissions = account?.permissions || []
    return {
      account,
      photoUrl,
      refreshProfile,
      permissions,
      isLoading,
      hasPermission: (permission) => !permission || permissions.includes(permission),
    }
  }, [account, isLoading, photoUrl, refreshProfile])

  return <AuthorizationContext.Provider value={value}>{children}</AuthorizationContext.Provider>
}

export const useAuthorization = () => useContext(AuthorizationContext)
