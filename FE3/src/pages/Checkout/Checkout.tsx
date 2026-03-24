import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { BuyNowRequest, ProductAttribute } from '@/types'
import './Checkout.css'

interface CheckoutForm {
  customerName: string
  customerPhone: string
  customerEmail: string
  customerAddress: string
  notes: string
  paymentMethod: number // 0=COD, 1=VnPay
  shippingFee: number
  voucherCode: string
}

interface ValidationErrors {
  customerName?: string
  customerPhone?: string
  customerEmail?: string
  customerAddress?: string
  payment?: string
}

const Checkout: React.FC = () => {
  const { isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()
  const { cartItems, subTotal, fetchCart } = useCart()
  const { showSuccess, showError } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  // Check if this is a "Buy Now" checkout
  const buyNowData = location.state as { 
    buyNowProduct?: any, 
    buyNowQuantity?: number,
    buyNowAttributes?: ProductAttribute[],
    isBuyNow?: boolean 
  } | null
  const isBuyNow = buyNowData?.isBuyNow || false
  const buyNowProduct = buyNowData?.buyNowProduct || null
  const buyNowQuantity = buyNowData?.buyNowQuantity || 1
  const buyNowAttributes = buyNowData?.buyNowAttributes || []

  // Use buyNowProduct if available, otherwise use cartItems
  const displayItems = isBuyNow && buyNowProduct ? [buyNowProduct] : cartItems
  const displaySubTotal = isBuyNow && buyNowProduct 
    ? (buyNowProduct.salePrice ?? buyNowProduct.price) * buyNowQuantity 
    : subTotal

  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState<CheckoutForm>({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    customerAddress: '',
    notes: '',
    paymentMethod: 0,
    shippingFee: 30000,
    voucherCode: ''
  })

  const [errors, setErrors] = useState<ValidationErrors>({})
  const [loading, setLoading] = useState(false)

  // Redirect if not logged in or cart is empty
  useEffect(() => {
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }
    if (!displayItems || displayItems.length === 0) {
      const checkoutSuccess = location.state?.checkoutSuccess
      if (!checkoutSuccess) {
        navigate('/')
        showError('Giỏ hàng trống. Vui lòng thêm sản phẩm trước khi thanh toán.')
      } else {
        navigate('/')
      }
      return
    }
  }, [isLoggedIn, displayItems, navigate, showError, location.state, openAuthModal])

  // Refresh cart when component mounts
  useEffect(() => {
    if (isLoggedIn) {
      fetchCart()
    }
  }, [isLoggedIn, fetchCart])

  const validateStep1 = (): boolean => {
    const newErrors: ValidationErrors = {}

    if (!formData.customerName.trim()) {
      newErrors.customerName = 'Vui lòng nhập họ và tên của bạn'
    }

    if (!formData.customerPhone.trim()) {
      newErrors.customerPhone = 'Vui lòng nhập số điện thoại'
    } else if (!/^[0-9]{10,11}$/.test(formData.customerPhone.replace(/\s/g, ''))) {
      newErrors.customerPhone = 'Số điện thoại không hợp lệ'
    }

    if (!formData.customerEmail.trim()) {
      newErrors.customerEmail = 'Vui lòng nhập email'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.customerEmail)) {
      newErrors.customerEmail = 'Email không hợp lệ'
    }

    if (!formData.customerAddress.trim()) {
      newErrors.customerAddress = 'Địa chỉ là bắt buộc'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validateStep2 = (): boolean => {
    const newErrors: ValidationErrors = {}

    // Validate total amount for VnPay
    if (formData.paymentMethod === 1) {
      if (totalAmount < 5000) {
        newErrors.payment = 'Số tiền thanh toán phải từ 5,000 VND trở lên'
      } else if (totalAmount > 1000000000) {
        newErrors.payment = 'Số tiền thanh toán không được vượt quá 1 tỷ VND'
      } else if (totalAmount <= 0) {
        newErrors.payment = 'Số tiền thanh toán không hợp lệ'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    
    if (errors[name as keyof ValidationErrors]) {
      setErrors(prev => ({
        ...prev,
        [name]: undefined
      }))
    }
  }

  const handlePaymentMethodChange = (method: number) => {
    setFormData(prev => ({
      ...prev,
      paymentMethod: method
    }))
  }

  const handleStepClick = (step: number) => {
    setCurrentStep(step)
  }

  const handleNext = () => {
    if (currentStep === 1) {
      if (validateStep1()) {
        setCurrentStep(2)
      }
    } else if (currentStep === 2) {
      if (validateStep2()) {
        setCurrentStep(3)
      }
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (totalAmount <= 0) {
      showError('Số tiền thanh toán không hợp lệ. Vui lòng kiểm tra lại giỏ hàng.')
      return
    }
    
    if (!validateStep1() || !validateStep2()) {
      setCurrentStep(1)
      return
    }

    setLoading(true)
    
    try {
      let response: Response
      let requestBody: BuyNowRequest | CheckoutForm

      if (isBuyNow && buyNowProduct) {
        requestBody = {
          customerName: formData.customerName,
          customerPhone: formData.customerPhone,
          customerAddress: formData.customerAddress,
          notes: formData.notes,
          shippingFee: formData.shippingFee,
          paymentMethod: formData.paymentMethod,
          items: [
            {
              productId: buyNowProduct.id,
              quantity: buyNowQuantity,
              selectedAttributes: buyNowAttributes && buyNowAttributes.length > 0 
                ? JSON.stringify(buyNowAttributes) 
                : undefined
            }
          ]
        }
        
        response = await fetch('http://localhost:5000/api/order/test-buy-now', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(requestBody)
        })
      } else {
        requestBody = {
          customerName: formData.customerName,
          customerPhone: formData.customerPhone,
          customerAddress: formData.customerAddress,
          notes: formData.notes,
          paymentMethod: formData.paymentMethod,
          shippingFee: formData.shippingFee,
          voucherCode: formData.voucherCode,
          customerEmail: formData.customerEmail
        } as CheckoutForm
        
        response = await fetch('http://localhost:5000/api/order/checkout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(requestBody)
        })
      }

      const data = await response.json()

      if (response.ok) {
        showSuccess('Đặt hàng thành công!')
        
        if (formData.paymentMethod === 1) {
          // VnPay payment
          const orderAmount = data.totalAmount || data.amount || totalAmount
          
          if (orderAmount < 5000 || orderAmount > 1000000000) {
            showError('Số tiền thanh toán không hợp lệ cho VnPay')
            return
          }
          
          try {
            const vnpayResponse = await fetch(`http://localhost:5000/api/order/${data.orderId}/vnpay-url`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              credentials: 'include',
              body: JSON.stringify({
                amount: orderAmount,
                orderInfo: `Payment for order ${data.orderNumber}`
              })
            })

            const vnpayData = await vnpayResponse.json()
            
            if (vnpayResponse.ok) {
              window.location.href = vnpayData.paymentUrl
            } else {
              showError('Không thể tạo URL thanh toán VnPay: ' + (vnpayData.message || 'Unknown error'))
            }
          } catch (vnpayError) {
            console.error('VnPay URL error:', vnpayError)
            showError('Lỗi khi tạo URL thanh toán VnPay')
          }
        } else {
          // COD payment
          if (!isBuyNow) {
            await fetchCart()
          }
          navigate('/', { state: { checkoutSuccess: true } })
        }
      } else {
        if (data.errors) {
          setErrors(data.errors)
        } else {
          showError(data.message || 'Có lỗi xảy ra khi đặt hàng')
        }
      }
    } catch (error) {
      console.error('Checkout error:', error)
      showError('Không thể kết nối đến server')
    } finally {
      setLoading(false)
    }
  }

  const totalAmount = Math.max(0, (displaySubTotal || 0) + (formData.shippingFee || 0))

  if (!isLoggedIn || !displayItems || displayItems.length === 0) {
    return null
  }

  return (
    <div className="checkout-page">
      <div className="checkout-container">
        <div className="checkout-header">
          <button className="btn-back-to-cart" onClick={() => navigate(-1)}>
            ← Quay về
          </button>
          <h1>Thanh toán</h1>
        </div>

        <div className="checkout-steps">
          <div 
            className={`step ${currentStep >= 1 ? 'active' : ''}`} 
            onClick={() => handleStepClick(1)}
          >
            <div className="step-number">1</div>
            <div className="step-title">Địa chỉ giao hàng</div>
          </div>
          <div className="step-divider"></div>
          <div 
            className={`step ${currentStep >= 2 ? 'active' : ''}`} 
            onClick={() => handleStepClick(2)}
          >
            <div className="step-number">2</div>
            <div className="step-title">Thanh toán</div>
          </div>
          <div className="step-divider"></div>
          <div 
            className={`step ${currentStep >= 3 ? 'active' : ''}`} 
            onClick={() => handleStepClick(3)}
          >
            <div className="step-number">3</div>
            <div className="step-title">Hoàn tất</div>
          </div>
        </div>

        <div className="checkout-content-wrapper">
          <div className="checkout-form-section">
            {currentStep === 1 && (
              <div className="checkout-step-content">
                <h2 className="step-heading">Thông tin giao hàng</h2>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="customerName">
                      Họ và tên <span className="required">*</span>
                    </label>
                    <input
                      id="customerName"
                      type="text"
                      name="customerName"
                      value={formData.customerName}
                      onChange={handleInputChange}
                      className={errors.customerName ? 'error' : ''}
                      placeholder="Nhập họ và tên"
                    />
                    {errors.customerName && <span className="error-message">{errors.customerName}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="customerPhone">
                      Số điện thoại <span className="required">*</span>
                    </label>
                    <input
                      id="customerPhone"
                      type="tel"
                      name="customerPhone"
                      value={formData.customerPhone}
                      onChange={handleInputChange}
                      className={errors.customerPhone ? 'error' : ''}
                      placeholder="Nhập số điện thoại"
                    />
                    {errors.customerPhone && <span className="error-message">{errors.customerPhone}</span>}
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="customerEmail">
                    Email <span className="required">*</span>
                  </label>
                  <input
                    id="customerEmail"
                    type="email"
                    name="customerEmail"
                    value={formData.customerEmail}
                    onChange={handleInputChange}
                    className={errors.customerEmail ? 'error' : ''}
                    placeholder="Nhập email"
                  />
                  {errors.customerEmail && <span className="error-message">{errors.customerEmail}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="customerAddress">
                    Địa chỉ giao hàng <span className="required">*</span>
                  </label>
                  <textarea
                    id="customerAddress"
                    name="customerAddress"
                    value={formData.customerAddress}
                    onChange={handleInputChange}
                    className={errors.customerAddress ? 'error' : ''}
                    placeholder="Nhập địa chỉ giao hàng chi tiết"
                    rows={3}
                  />
                  {errors.customerAddress && <span className="error-message">{errors.customerAddress}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="notes">Ghi chú</label>
                  <textarea
                    id="notes"
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="Ghi chú cho đơn hàng (tùy chọn)"
                    rows={2}
                  />
                </div>

                <div className="step-actions">
                  <button type="button" className="btn-back" onClick={handleBack} disabled={currentStep === 1}>
                    Quay lại
                  </button>
                  <button type="button" className="btn-next" onClick={handleNext}>
                    Tiếp tục
                  </button>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="checkout-step-content">
                <h2 className="step-heading">Thanh toán</h2>
                <div className="payment-methods">
                  <div className="payment-option">
                    <input
                      type="radio"
                      id="cod"
                      name="paymentMethod"
                      value={0}
                      checked={formData.paymentMethod === 0}
                      onChange={() => handlePaymentMethodChange(0)}
                    />
                    <label htmlFor="cod">
                      <span className="payment-icon">💰</span>
                      <div className="payment-info">
                        <div className="payment-name">COD</div>
                        <div className="payment-desc">Thanh toán khi nhận hàng</div>
                      </div>
                    </label>
                  </div>

                  <div className="payment-option">
                    <input
                      type="radio"
                      id="vnpay"
                      name="paymentMethod"
                      value={1}
                      checked={formData.paymentMethod === 1}
                      onChange={() => handlePaymentMethodChange(1)}
                    />
                    <label htmlFor="vnpay">
                      <span className="payment-icon">💳</span>
                      <div className="payment-info">
                        <div className="payment-name">VnPay</div>
                        <div className="payment-desc">Thanh toán qua VnPay</div>
                      </div>
                    </label>
                  </div>
                </div>
                
                {formData.paymentMethod === 1 && totalAmount < 5000 && (
                  <div className="payment-warning">
                    ⚠️ Số tiền thanh toán phải từ 5,000 VND trở lên
                  </div>
                )}
                
                {errors.payment && <span className="error-message">{errors.payment}</span>}

                <div className="step-actions">
                  <button type="button" className="btn-back" onClick={handleBack}>
                    Quay lại
                  </button>
                  <button type="button" className="btn-next" onClick={handleNext}>
                    Tiếp tục
                  </button>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="checkout-step-content">
                <h2 className="step-heading">Hoàn tất</h2>
                <div className="order-summary-final">
                  <p>Vui lòng kiểm tra lại thông tin đơn hàng và nhấn "Đặt hàng" để hoàn tất.</p>
                </div>
                <div className="step-actions">
                  <button type="button" className="btn-back" onClick={handleBack}>
                    Quay lại
                  </button>
                  <button 
                    type="submit" 
                    className="btn-submit" 
                    onClick={handleSubmit}
                    disabled={loading}
                  >
                    {loading ? 'Đang xử lý...' : 'Đặt hàng'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="checkout-summary-section">
            <div className="order-summary-card">
              <h3 className="summary-title">Đơn hàng</h3>
              <div className="order-items">
                {displayItems.map((item, index) => (
                  <div key={index} className="order-item">
                    <div className="item-image">
                      <img 
                        src={isBuyNow ? item.imageUrl : item.product?.imageUrl || ''} 
                        alt={isBuyNow ? item.name : item.product?.name || ''} 
                      />
                    </div>
                    <div className="item-info">
                      <div className="item-name">{isBuyNow ? item.name : item.product?.name || ''}</div>
                      <div className="item-quantity">Số lượng: {isBuyNow ? buyNowQuantity : item.quantity}</div>
                      <div className="item-price">
                        {((isBuyNow ? (item.salePrice ?? item.price) : (item.product?.salePrice ?? item.product?.price)) ?? 0).toLocaleString('vi-VN')} VND
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="order-totals">
                <div className="total-row">
                  <span>Tạm tính:</span>
                  <span>{(displaySubTotal || 0).toLocaleString('vi-VN')} VND</span>
                </div>
                <div className="total-row">
                  <span>Phí vận chuyển:</span>
                  <span>{(formData.shippingFee || 0).toLocaleString('vi-VN')} VND</span>
                </div>
                <div className="total-row total-final">
                  <span>Tổng cộng:</span>
                  <span>{(totalAmount || 0).toLocaleString('vi-VN')} VND</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Checkout

