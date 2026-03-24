import React, { useState } from 'react'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import { useNavigate } from 'react-router-dom'
import { ProductAttribute } from '@/types'
import './CartModal.css'

interface CartModalProps {
  isOpen: boolean
  onClose: () => void
}

const CartModal: React.FC<CartModalProps> = ({ isOpen, onClose }) => {
  const { cartItems, totalItems, subTotal, updateCartItem, removeFromCart, isLoading } = useCart()
  const { showSuccess, showError, showWarning } = useToast()
  const { isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()
  const navigate = useNavigate()
  const [updatingItems, setUpdatingItems] = useState<Set<number>>(new Set())
  const [confirmDelete, setConfirmDelete] = useState<{id: number, name: string} | null>(null)

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price)
  }

  const handleQuantityChange = async (cartItemId: number, newQuantity: number) => {
    if (newQuantity < 1) return

    setUpdatingItems(prev => new Set(prev).add(cartItemId))
    
    try {
      const success = await updateCartItem(cartItemId, newQuantity)
      if (success) {
        showSuccess('Đã cập nhật số lượng sản phẩm!')
      } else {
        showError('Không thể cập nhật số lượng sản phẩm')
      }
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev)
        newSet.delete(cartItemId)
        return newSet
      })
    }
  }

  const handleRemoveItem = async (cartItemId: number, productName: string) => {
    setConfirmDelete({ id: cartItemId, name: productName })
  }

  const confirmDeleteItem = async () => {
    if (!confirmDelete) return

    setUpdatingItems(prev => new Set(prev).add(confirmDelete.id))
    
    try {
      const success = await removeFromCart(confirmDelete.id)
      if (success) {
        // Remove toast notification
        // showSuccess(`Đã xóa "${confirmDelete.name}" khỏi giỏ hàng!`)
      } else {
        // Remove toast notification
        // showError('Không thể xóa sản phẩm khỏi giỏ hàng')
      }
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev)
        newSet.delete(confirmDelete.id)
        return newSet
      })
      setConfirmDelete(null)
    }
  }

  const cancelDelete = () => {
    setConfirmDelete(null)
  }

  const handleCheckout = () => {
    if (!isLoggedIn) {
      onClose()
      openAuthModal('login')
      return
    }
    
    if (cartItems.length === 0) {
      // Remove toast notification
      // showError('Giỏ hàng trống')
      return
    }
    
    onClose()
    navigate('/checkout')
  }

  if (!isOpen) return null

  return (
    <div className="cart-modal-overlay" onClick={onClose}>
      {/* Confirmation Dialog */}
      {confirmDelete && (
        <div className="confirm-dialog-overlay" onClick={cancelDelete}>
          <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-dialog-header">
              <h3>Xác nhận xóa</h3>
            </div>
            <div className="confirm-dialog-content">
              <p>Bạn có chắc muốn xóa sản phẩm "{confirmDelete.name}" khỏi giỏ hàng?</p>
            </div>
            <div className="confirm-dialog-actions">
              <button className="btn btn-secondary" onClick={cancelDelete}>
                Hủy
              </button>
              <button className="btn btn-danger" onClick={confirmDeleteItem}>
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="cart-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cart-modal-header">
          <h2>Giỏ Hàng</h2>
          <button className="cart-modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="cart-modal-content">
          {cartItems.length === 0 ? (
            <div className="cart-empty">
              <p>Giỏ hàng của bạn đang trống</p>
              <button className="btn btn-primary" onClick={onClose}>
                Tiếp tục mua sắm
              </button>
            </div>
          ) : (
            <>
              <div className="cart-items">
                <div className="cart-item-header">
                  <div className="header-product">Sản Phẩm</div>
                  <div className="header-price">Giá</div>
                  <div className="header-quantity">Số Lượng</div>
                  <div className="header-actions">Thao Tác</div>
                </div>

                {cartItems.map((item) => {
                  const displayPrice = item.product.salePrice ?? item.product.price
                  const isUpdating = updatingItems.has(item.id)

                  return (
                    <div key={item.id} className={`cart-item ${isUpdating ? 'updating' : ''}`}>
                      <div className="item-product">
                        <img 
                          src={item.product.imageUrl || '/placeholder-product.jpg'} 
                          alt={item.product.name}
                          className="product-image-cart"
                          onError={(e) => {
                            e.currentTarget.src = '/placeholder-product.jpg'
                          }}
                        />
                        <div className="product-info">
                          <h4 className="product-name">{item.product.name}</h4>
                          <p className="product-category">{item.product.category.name}</p>
                          {item.selectedAttributes && (() => {
                            try {
                              const attributes = JSON.parse(item.selectedAttributes) as ProductAttribute[]
                              if (attributes && attributes.length > 0) {
                                return (
                                  <div className="product-attributes">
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
                        </div>
                      </div>

                      <div className="item-price">
                        <span className="current-price">{formatPrice(displayPrice)}</span>
                        {item.product.salePrice && (
                          <span className="original-price">{formatPrice(item.product.price)}</span>
                        )}
                      </div>

                      <div className="item-quantity">
                        <button 
                          className="quantity-btn"
                          onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                          disabled={isUpdating || item.quantity <= 1}
                        >
                          -
                        </button>
                        <span className="quantity-value">{item.quantity}</span>
                        <button 
                          className="quantity-btn"
                          onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                          disabled={isUpdating || item.quantity >= item.product.stock}
                        >
                          +
                        </button>
                      </div>

                      <div className="item-actions">
                        <button 
                          className="remove-btn"
                          onClick={() => handleRemoveItem(item.id, item.product.name)}
                          disabled={isUpdating}
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="cart-summary">
                <div className="summary-row">
                  <span>Tổng Cộng:</span>
                  <span className="total-price">{formatPrice(subTotal)}</span>
                </div>
              </div>

              <div className="cart-actions">
                <button className="btn btn-secondary" onClick={onClose}>
                  Đóng
                </button>
                <button className="btn btn-primary" onClick={handleCheckout}>
                  Thanh Toán
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default CartModal
