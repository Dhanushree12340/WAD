import { useEffect, useState } from 'react'
import { AdminAuthContext } from './AdminAuthContext.js'

export function AdminAuthProvider({ children }) {
  const [client, setClient] = useState(null)
  const [session, setSession] = useState(null)
  const [status, setStatus] = useState('loading')
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    let active = true
    let subscription

    import('../lib/supabase.js')
      .then(({ supabase: nextClient }) => {
        if (!active) return
        if (!nextClient) {
          setStatus('unavailable')
          return
        }

        setClient(nextClient)
        const { data: { subscription: authSubscription } } = nextClient.auth.onAuthStateChange((_event, nextSession) => {
          if (!active) return
          setSession(nextSession)
          setStatus(nextSession ? (nextSession.user.email ? 'checking' : 'denied') : 'signed_out')
          setAuthError('')
        })
        subscription = authSubscription

        return nextClient.auth.getSession()
      })
      .then((result) => {
        if (!active || !result) return
        if (result.error) {
          setAuthError(result.error.message)
          setStatus('error')
          return
        }
        setSession(result.data.session)
        setStatus(result.data.session
          ? (result.data.session.user.email ? 'checking' : 'denied')
          : 'signed_out')
      })
      .catch((error) => {
        if (!active) return
        console.error('Could not restore the admin session.', error)
        setAuthError('Could not verify the current sign-in session.')
        setStatus('error')
      })

    return () => {
      active = false
      subscription?.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!client || !session) return undefined

    let active = true
    const email = session.user.email?.trim().toLowerCase()
    if (!email) return undefined

    client
      .from('admin_users')
      .select('email')
      .eq('email', email)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setAuthError(error.message)
          setStatus('error')
        } else {
          setStatus(data ? 'admin' : 'denied')
        }
      })
      .catch((error) => {
        if (!active) return
        console.error('Could not verify admin membership.', error)
        setAuthError('Could not verify admin access. Please try again.')
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [client, session])

  async function signIn(email, password) {
    if (!client) throw new Error('Supabase is not configured for this site.')
    const { error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) throw error
  }

  async function signOut() {
    if (!client) return
    const { error } = await client.auth.signOut()
    if (error) throw error
  }

  return (
    <AdminAuthContext.Provider value={{
      session,
      supabase: client,
      user: session?.user || null,
      status,
      authError,
      signIn,
      signOut,
    }}>
      {children}
    </AdminAuthContext.Provider>
  )
}
