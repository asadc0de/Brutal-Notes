import type { User } from '@supabase/supabase-js'
import { useState } from 'react'

interface HeaderProps {
  user?: User | null
  onSignOut?: () => Promise<void>
}

export function Header({ user, onSignOut }: HeaderProps) {
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    if (!onSignOut) return
    setSigningOut(true)
    try {
      await onSignOut()
    } catch (err) {
      console.error('Failed to sign out:', err)
    } finally {
      setSigningOut(false)
    }
  }

  const avatarUrl = user?.user_metadata?.avatar_url
  const email = user?.email ?? ''

  return (
    <header className="header">
      <div className="header__container">
        <div className="header__brand">
          <span className="header__icon">■</span>
          <div className="header__title-group">
            <h1 className="header__title">Brutal Notes</h1>
            <p className="header__tagline">Your notes, neo-brutalist style.</p>
          </div>
        </div>

        {user && (
          <div className="header__user">
            <div className="user-profile">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Profile"
                  className="user-profile__avatar"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="user-profile__avatar-placeholder">
                  {email.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="user-profile__email" title={email}>
                {email}
              </span>
            </div>
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="btn btn--danger btn--sm header__signout-btn"
            >
              {signingOut ? 'Signing out...' : 'Sign out'}
            </button>
          </div>
        )}
      </div>
    </header>
  )
}

