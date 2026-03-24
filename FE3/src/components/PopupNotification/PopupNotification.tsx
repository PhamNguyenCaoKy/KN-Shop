import React, { useState, useEffect } from 'react'
import { PopupNotification as PopupNotificationType } from '@/types'
import './PopupNotification.css'

const PopupNotification: React.FC = () => {
  const [popup, setPopup] = useState<PopupNotificationType | null>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [isClosed, setIsClosed] = useState(false)

  useEffect(() => {
    // Check if popup was closed in this session
    const closedPopupId = sessionStorage.getItem('closedPopupId')
    
    // Only fetch once when component mounts
    fetchActivePopup()
  }, [])

  const fetchActivePopup = async () => {
    try {
      // Check if popup was closed in this session
      const closedPopupId = sessionStorage.getItem('closedPopupId')
      
      const response = await fetch('http://localhost:5000/api/popup-notification/active')
      
      if (response.ok) {
        const data = await response.json()
        
        // Only show if popup exists and not closed in this session
        if (data && data.id && data.id.toString() !== closedPopupId) {
          setPopup(data)
          setIsVisible(true)
        }
      }
    } catch (error) {
      // Silently fail - don't show popup if error
      console.error('Error fetching popup notification:', error)
    }
  }

  const handleClose = () => {
    setIsVisible(false)
    if (popup) {
      // Remember that this popup was closed in this session
      sessionStorage.setItem('closedPopupId', popup.id.toString())
    }
    setIsClosed(true)
  }

  const handleImageClick = () => {
    if (popup?.linkUrl) {
      window.open(popup.linkUrl, '_blank')
    }
  }

  if (!popup || !isVisible || isClosed) {
    return null
  }

  return (
    <div className="popup-notification-overlay" onClick={handleClose}>
      <div className="popup-notification-container" onClick={(e) => e.stopPropagation()}>
        <button className="popup-notification-close" onClick={handleClose}>
          ✕
        </button>
        <div 
          className="popup-notification-image"
          onClick={handleImageClick}
          style={{ cursor: popup.linkUrl ? 'pointer' : 'default' }}
        >
          <img src={popup.imageUrl} alt="Popup notification" />
        </div>
      </div>
    </div>
  )
}

export default PopupNotification

