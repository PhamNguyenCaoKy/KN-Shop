import React, { useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import ProfileContent from '@/components/ProfileContent/ProfileContent'

const Profile: React.FC = () => {
  const { isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()

  useEffect(() => {
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }
  }, [isLoggedIn, openAuthModal])

  if (!isLoggedIn) {
    return null
  }

  return <ProfileContent />
}

export default Profile
