import React, { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useCart } from '@/context/CartContext'
import './PaymentModal.css'

interface PaymentSuccessModalProps {
  isOpen: boolean
  onClose: () => void
  orderId: string
  transactionId: string
  paymentMethod: string
}

interface PaymentErrorModalProps {
  isOpen: boolean
  onClose: () => void
  orderId: string
  errorCode: string
  message: string
}

const PaymentSuccessModal: React.FC<PaymentSuccessModalProps> = ({
  isOpen,
  onClose,
  orderId,
  transactionId,
  paymentMethod
}) => {
  const { clearCart } = useCart()
  const navigate = useNavigate()

  useEffect(() => {
    if (isOpen) {
      // Clear cart when payment is successful
      clearCart()
      // Remove toast notification
      // showSuccess('Thanh toán thành công!')
      
      // Auto close after 5 seconds
      const timer = setTimeout(() => {
        onClose()
        navigate('/')
      }, 5000)

      return () => clearTimeout(timer)
    }
  }, [isOpen, clearCart, onClose, navigate])

  const handleClose = () => {
    onClose()
    navigate('/')
  }

  const getPaymentMethodName = (method: string) => {
    switch (method) {
      case '0':
        return 'Thanh toán khi nhận hàng (COD)'
      case 'VnPay':
        return 'Thanh toán qua VnPay'
      default:
        return 'Không xác định'
    }
  }

  if (!isOpen) return null

  return (
    <div className="payment-modal-overlay" onClick={handleClose}>
      <div className="payment-modal" onClick={(e) => e.stopPropagation()}>
        <div className="payment-modal-header success">
          <div className="payment-icon success">✅</div>
          <h2>Thanh toán thành công!</h2>
        </div>
        
        <div className="payment-modal-content">
          <div className="payment-info">
            <div className="info-row">
              <span className="label">Mã đơn hàng:</span>
              <span className="value">{orderId}</span>
            </div>
            
            {transactionId && (
              <div className="info-row">
                <span className="label">Mã giao dịch:</span>
                <span className="value">{transactionId}</span>
              </div>
            )}
            
            <div className="info-row">
              <span className="label">Phương thức thanh toán:</span>
              <span className="value">{getPaymentMethodName(paymentMethod)}</span>
            </div>
          </div>
          
          <div className="success-message">
            <p>Đơn hàng của bạn đã được xử lý thành công!</p>
            <p>Chúng tôi sẽ liên hệ với bạn để xác nhận và giao hàng.</p>
          </div>
        </div>
        
        <div className="payment-modal-actions">
          <button className="btn btn-primary" onClick={handleClose}>
            Tiếp tục mua sắm
          </button>
        </div>
        
        <div className="auto-close-timer">
          <span>Tự động đóng sau 5 giây...</span>
        </div>
      </div>
    </div>
  )
}

const PaymentErrorModal: React.FC<PaymentErrorModalProps> = ({
  isOpen,
  onClose,
  orderId,
  errorCode,
  message
}) => {
  const navigate = useNavigate()

  useEffect(() => {
    if (isOpen) {
      // Remove toast notification
      // showError('Thanh toán thất bại: ' + message)
      
      // Auto close after 5 seconds
      const timer = setTimeout(() => {
        onClose()
        navigate('/')
      }, 5000)

      return () => clearTimeout(timer)
    }
  }, [isOpen, onClose, navigate])

  const handleClose = () => {
    onClose()
    navigate('/')
  }

  const handleRetry = () => {
    onClose()
    navigate('/checkout')
  }

  if (!isOpen) return null

  return (
    <div className="payment-modal-overlay" onClick={handleClose}>
      <div className="payment-modal" onClick={(e) => e.stopPropagation()}>
        <div className="payment-modal-header error">
          <div className="payment-icon error">❌</div>
          <h2>Thanh toán thất bại</h2>
        </div>
        
        <div className="payment-modal-content">
          <div className="payment-info">
            <div className="info-row">
              <span className="label">Mã đơn hàng:</span>
              <span className="value">{orderId}</span>
            </div>
            
            <div className="info-row">
              <span className="label">Mã lỗi:</span>
              <span className="value error-code">{errorCode}</span>
            </div>
            
            <div className="info-row">
              <span className="label">Thông báo:</span>
              <span className="value error-message">{message}</span>
            </div>
          </div>
          
          <div className="error-message">
            <p>Rất tiếc, quá trình thanh toán không thành công.</p>
            <p>Vui lòng thử lại hoặc chọn phương thức thanh toán khác.</p>
          </div>
        </div>
        
        <div className="payment-modal-actions">
          <button className="btn btn-secondary" onClick={handleClose}>
            Về trang chủ
          </button>
          <button className="btn btn-primary" onClick={handleRetry}>
            Thử lại
          </button>
        </div>
        
        <div className="auto-close-timer">
          <span>Tự động đóng sau 5 giây...</span>
        </div>
      </div>
    </div>
  )
}

// Main PaymentModal component that handles URL parameters
const PaymentModal: React.FC = () => {
  const [searchParams] = useSearchParams()
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [showErrorModal, setShowErrorModal] = useState(false)

  useEffect(() => {
    // Check URL parameters regardless of current page
    const orderId = searchParams.get('orderId')
    const transactionId = searchParams.get('transactionId')
    const paymentMethod = searchParams.get('paymentMethod')
    const errorCode = searchParams.get('errorCode')
    const message = searchParams.get('message')
    
    // Show success modal if we have success parameters
    if (orderId && transactionId && paymentMethod && !errorCode) {
      setShowSuccessModal(true)
    }
    
    // Show error modal if we have error parameters
    if (orderId && errorCode && message) {
      setShowErrorModal(true)
    }
  }, [searchParams])

  const handleCloseSuccess = () => {
    setShowSuccessModal(false)
  }

  const handleCloseError = () => {
    setShowErrorModal(false)
  }

  return (
    <>
      <PaymentSuccessModal
        isOpen={showSuccessModal}
        onClose={handleCloseSuccess}
        orderId={searchParams.get('orderId') || ''}
        transactionId={searchParams.get('transactionId') || ''}
        paymentMethod={searchParams.get('paymentMethod') || ''}
      />
      
      <PaymentErrorModal
        isOpen={showErrorModal}
        onClose={handleCloseError}
        orderId={searchParams.get('orderId') || ''}
        errorCode={searchParams.get('errorCode') || ''}
        message={searchParams.get('message') || ''}
      />
    </>
  )
}

export default PaymentModal
