import React, { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import { ProductAttribute } from '@/types'
import './OrderDetail.css'

interface OrderItem {
  id: number
  productId: number
  productName: string
  productImage : string
  quantity: number
  totalPrice : number
  unitPrice : number
  selectedAttributes?: string | null // JSON string of selected attributes
}

interface Order {
  id: number
  orderNumber: string
  subTotal: number
  shippingFee: number
  totalAmount: number
  status: number
  paymentMethod: number
  isPaid: boolean
  paidAt?: string
  createdAt: string
  customerName: string
  customerPhone: string
  customerAddress: string
  notes?: string
  orderItems: OrderItem[]
}

const OrderDetail: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>()
  const { isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }

    if (orderId) {
      fetchOrderDetail()
    }
  }, [isLoggedIn, orderId, openAuthModal])

  const fetchOrderDetail = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`http://localhost:5000/api/user/orders/${orderId}`, {
        credentials: 'include'
      })

      if (response.ok) {
        const data = await response.json()
        setOrder(data)
      } else if (response.status === 401) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
      } else if (response.status === 404) {
        setError('Không tìm thấy đơn hàng')
      } else {
        const errorData = await response.json()
        setError(errorData.message || 'Có lỗi xảy ra khi tải chi tiết đơn hàng')
      }
    } catch (err) {
      console.error('Error fetching order detail:', err)
      setError('Không thể kết nối đến server')
    } finally {
      setLoading(false)
    }
  }

  const getStatusText = (status: number) => {
    switch (status) {
      case 0: return 'Chờ xử lý'
      case 1: return 'Đã xác nhận'
      case 2: return 'Đã giao hàng'
      case 3: return 'Đã nhận hàng'
      case 4: return 'Đã hủy'
      default: return 'Không xác định'
    }
  }

  const getStatusClass = (status: number) => {
    switch (status) {
      case 0: return 'status-pending'
      case 1: return 'status-confirmed'
      case 2: return 'status-shipped'
      case 3: return 'status-delivered'
      case 4: return 'status-cancelled'
      default: return 'status-unknown'
    }
  }

  const getPaymentMethodText = (method: number) => {
    switch (method) {
      case 0: return 'COD'
      case 1: return 'VnPay'
      default: return 'Không xác định'
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (!isLoggedIn) {
    return (
      <div className="order-detail-page">
        <div className="container">
          <div className="error-message">
            <p>Vui lòng đăng nhập để xem chi tiết đơn hàng.</p>
            <button onClick={() => openAuthModal('login')} className="btn btn-primary">Đăng nhập</button>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="order-detail-page">
        <div className="container">
          <div className="loading">
            <div className="loading-spinner"></div>
            <p>Đang tải chi tiết đơn hàng...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="order-detail-page">
        <div className="container">
          <div className="error-message">
            <h2>Có lỗi xảy ra</h2>
            <p>{error}</p>
            <div className="error-actions">
              <button onClick={fetchOrderDetail} className="btn btn-primary">
                Thử lại
              </button>
              <Link to="/profile/order" className="btn btn-secondary">
                Quay lại danh sách
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="order-detail-page">
        <div className="container">
          <div className="error-message">
            <h2>Không tìm thấy đơn hàng</h2>
            <p>Đơn hàng này không tồn tại hoặc bạn không có quyền xem.</p>
            <Link to="/profile/order" className="btn btn-primary">
              Quay lại danh sách
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="order-detail-page">
      <div className="container">
        {/* Back Button */}
        <div className="order-header">
          <Link to="/profile/order" className="back-link">
            ← Quay lại danh sách đơn hàng
          </Link>
          <h1>Chi tiết đơn hàng #{order.orderNumber}</h1>
        </div>

        <div className="order-layout">
          {/* Left Column */}
          <div className="order-left">
            {/* Status Card */}
            <div className="status-card">
              <div className="card-header">
                <h3>Trạng thái đơn hàng</h3>
                <div className={`status-badge ${getStatusClass(order.status)}`}>
                  {getStatusText(order.status)}
                </div>
              </div>
              <div className="status-info">
                <div className="info-item">
                  <span className="label">Ngày đặt</span>
                  <span className="value">{formatDate(order.createdAt)}</span>
                </div>
                {order.paidAt && (
                  <div className="info-item">
                    <span className="label">Ngày thanh toán</span>
                    <span className="value">{formatDate(order.paidAt)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Customer Info */}
            <div className="info-card">
              <div className="card-header">
                <h3>Thông tin khách hàng</h3>
              </div>
              <div className="info-grid">
                <div className="info-item">
                  <span className="label">Họ tên</span>
                  <span className="value">{order.customerName}</span>
                </div>
                <div className="info-item">
                  <span className="label">Số điện thoại</span>
                  <span className="value">{order.customerPhone}</span>
                </div>
                <div className="info-item full-width">
                  <span className="label">Địa chỉ</span>
                  <span className="value">{order.customerAddress}</span>
                </div>
                {order.notes && (
                  <div className="info-item full-width">
                    <span className="label">Ghi chú</span>
                    <span className="value">{order.notes}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Payment Info */}
            <div className="info-card">
              <div className="card-header">
                <h3>Thanh toán</h3>
              </div>
              <div className="info-grid">
                <div className="info-item">
                  <span className="label">Phương thức</span>
                  <span className="value">{getPaymentMethodText(order.paymentMethod)}</span>
                </div>
                <div className="info-item">
                  <span className="label">Trạng thái</span>
                  <span className={`value ${order.isPaid ? 'paid' : 'unpaid'}`}>
                    {order.paymentMethod === 0 ? 'Thanh toán khi nhận hàng' : (order.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="order-right">
            {/* Order Items */}
            <div className="items-card">
              <div className="card-header">
                <h3>Sản phẩm đã đặt</h3>
                <span className="items-count">{order.orderItems.length} sản phẩm</span>
              </div>
              <div className="items-list">
                {order.orderItems.map((item, index) => (
                  <div key={item.id} className="order-item">
                    <div className="item-number"><img src={item.productImage} /></div>
                    <div className="item-content">
                      <h4 className="item-name">{item.productName}</h4>
                      {item.selectedAttributes && (() => {
                        try {
                          const attributes = JSON.parse(item.selectedAttributes) as ProductAttribute[]
                          if (attributes && attributes.length > 0) {
                            return (
                              <div className="item-attributes">
                                {attributes.map((attr, idx) => (
                                  <span key={idx} className="attribute-tag">
                                    {attr.name}: {attr.value}
                                  </span>
                                ))}
                              </div>
                            )
                          }
                        } catch (e) {
                          console.error('Error parsing attributes:', e)
                        }
                        return null
                      })()}
                      <div className="item-details">
                        <span className="item-quantity">Số lượng: {item.quantity}</span>
                        <span className="item-price">{formatPrice(item.unitPrice)}</span>
                      </div>
                    </div>
                    <div className="item-total">
                      {formatPrice(item.totalPrice)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Summary */}
            <div className="summary-card">
              <div className="card-header">
                <h3>Tổng đơn hàng</h3>
              </div>
              <div className="summary-list">
                <div className="summary-item">
                  <span className="label">Tạm tính</span>
                  <span className="value">{formatPrice(order.subTotal)}</span>
                </div>
                <div className="summary-item">
                  <span className="label">Phí vận chuyển</span>
                  <span className="value">{formatPrice(order.shippingFee)}</span>
                </div>
                <div className="summary-divider"></div>
                <div className="summary-item total">
                  <span className="label">Tổng cộng</span>
                  <span className="value">{formatPrice(order.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrderDetail