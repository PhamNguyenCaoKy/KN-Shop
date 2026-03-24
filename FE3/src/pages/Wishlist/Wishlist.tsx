import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import { useWishlist } from '@/context/WishlistContext'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import AccountLayout from '@/components/AccountLayout/AccountLayout'
import './Wishlist.css'
import '@/styles/ProductCardShared.css'

const Wishlist: React.FC = () => {
  const { isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()
  const { wishlistItems, isLoading, removeFromWishlistById, fetchWishlist } = useWishlist()
  const { addToCart } = useCart()
  const { showSuccess, showError } = useToast()
  const navigate = useNavigate()
  const [addingToCart, setAddingToCart] = useState<Set<number>>(new Set())

  useEffect(() => {
    if (!isLoggedIn) {
      openAuthModal('login')
    }
    fetchWishlist()
  }, [isLoggedIn, fetchWishlist, openAuthModal])

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price)
  }

  const calculateDiscount = (price: number, salePrice?: number) => {
    if (!salePrice || salePrice >= price) return 0
    return Math.round(((price - salePrice) / price) * 100)
  }

  const handleAddToCart = async (productId: number) => {
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }

    setAddingToCart(prev => new Set(prev).add(productId))
    try {
      const success = await addToCart(productId, 1)
      if (success) {
        showSuccess('Đã thêm vào giỏ hàng')
      } else {
        showError('Không thể thêm vào giỏ hàng')
      }
    } catch (error) {
      showError('Có lỗi xảy ra')
    } finally {
      setAddingToCart(prev => {
        const newSet = new Set(prev)
        newSet.delete(productId)
        return newSet
      })
    }
  }

  const handleRemoveFromWishlist = async (wishlistItemId: number) => {
    try {
      await removeFromWishlistById(wishlistItemId)
    } catch (error) {
      showError('Có lỗi xảy ra')
    }
  }

  const handleBuyNow = (productId: number) => {
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }
    navigate(`/products?productId=${productId}`)
  }

  if (!isLoggedIn) {
    return null
  }

  return (
    <AccountLayout activeTab="wishlist">
      <div className="wishlist-page">
        <div className="wishlist-header">
          <h2>Sản phẩm yêu thích</h2>
          <p className="wishlist-count">{wishlistItems.length} sản phẩm</p>
        </div>

        {isLoading ? (
          <div className="wishlist-loading">
            <div className="loading-spinner"></div>
            <p>Đang tải danh sách yêu thích...</p>
          </div>
        ) : wishlistItems.length === 0 ? (
          <div className="wishlist-empty">
            <div className="empty-icon">🤍</div>
            <h3>Chưa có sản phẩm yêu thích</h3>
            <p>Bắt đầu thêm sản phẩm vào danh sách yêu thích của bạn</p>
            <button 
              className="btn-primary"
              onClick={() => navigate('/products')}
            >
              Xem sản phẩm
            </button>
          </div>
        ) : (
          <div className="wishlist-grid">
            {wishlistItems.map((item) => {
              const discount = calculateDiscount(item.productPrice, item.productSalePrice)
              const displayPrice = item.productSalePrice || item.productPrice
              
              return (
                <div key={item.id} className="wishlist-card product-card-base">
                  <div className="wishlist-image product-image-base">
                    <img 
                      src={item.productImageUrl || '/placeholder-product.jpg'} 
                      alt={item.productName}
                      onClick={() => navigate(`/products?productId=${item.productId}`)}
                      onError={(e) => {
                        e.currentTarget.src = '/placeholder-product.jpg'
                      }}
                    />
                    {discount > 0 && (
                      <div className="discount-badge">
                        -{discount}%
                      </div>
                    )}
                    <button
                      className="wishlist-remove-btn"
                      onClick={() => handleRemoveFromWishlist(item.id)}
                      title="Xóa khỏi yêu thích"
                    >
                      ❌
                    </button>
                  </div>
                  
                  <div className="wishlist-info product-info-base">
                    <h3 
                      className="product-name product-name-base"
                      onClick={() => navigate(`/products?productId=${item.productId}`)}
                    >
                      {item.productName}
                    </h3>
                    
                    <div className="product-price product-price-base">
                      <span className="current-price current-price-base">{formatPrice(displayPrice)}</span>
                      {item.productSalePrice && (
                        <span className="original-price original-price-base">{formatPrice(item.productPrice)}</span>
                      )}
                    </div>
                    
                    <div className="product-stock">
                      <span className={`stock-text ${item.productStock > 0 ? 'in-stock' : 'out-of-stock'}`}>
                        {item.productStock > 0 ? `Còn ${item.productStock} sản phẩm` : 'Hết hàng'}
                      </span>
                    </div>
                    
                    <div className="wishlist-actions">
                      <button 
                        className="btn-add-cart"
                        onClick={() => handleAddToCart(item.productId)}
                        disabled={addingToCart.has(item.productId) || item.productStock === 0}
                      >
                        <span>{addingToCart.has(item.productId) ? '⏳' : '🛒'}</span>
                      </button>
                      <button 
                        className="btn-buy-now"
                        onClick={() => handleBuyNow(item.productId)}
                        disabled={item.productStock === 0}
                      >
                        Mua ngay
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </AccountLayout>
  )
}

export default Wishlist

