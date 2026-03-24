import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserFlashSaleProduct, Product } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { formatCurrency } from '@/utils'
import QuickViewModal from '@/components/QuickViewModal/QuickViewModal'
import './FlashSaleWidget.css'
import '@/styles/ProductCardShared.css'

const FlashSaleWidget: React.FC = () => {
  const [products, setProducts] = useState<UserFlashSaleProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [addingToCart, setAddingToCart] = useState<Set<number>>(new Set())
  const [countdowns, setCountdowns] = useState<Map<number, number>>(new Map())
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null)
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)
  const { isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()
  const { addToCart } = useCart()
  const { showSuccess, showError } = useToast()
  const navigate = useNavigate()

  useEffect(() => {
    fetchFlashSaleProducts()
  }, [])

  useEffect(() => {
    if (products.length === 0) return

    const interval = setInterval(() => {
      const newCountdowns = new Map<number, number>()
      let hasExpired = false

      products.forEach(product => {
        if (product.flashSaleEndTime) {
          const now = new Date().getTime()
          const endTime = new Date(product.flashSaleEndTime).getTime()
          const remaining = endTime - now

          if (remaining <= 0) {
            hasExpired = true
          } else {
            newCountdowns.set(product.productId, remaining)
          }
        }
      })

      setCountdowns(newCountdowns)

      if (hasExpired) {
        fetchFlashSaleProducts()
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [products])

  const fetchFlashSaleProducts = async () => {
    try {
      setLoading(true)
      const response = await fetch('http://localhost:5000/api/flashsale/products/all', {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Không thể tải flash sale')
      }
      
      const data: UserFlashSaleProduct[] = await response.json()
      setProducts(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra')
    } finally {
      setLoading(false)
    }
  }

  const handleAddToCart = async (product: UserFlashSaleProduct) => {
    if (!isLoggedIn) {
      showError('Vui lòng đăng nhập để mua hàng')
      return
    }

    if (product.availableQuantity === 0) {
      showError('Sản phẩm đã hết hàng')
      return
    }

    setAddingToCart(prev => new Set(prev).add(product.productId))
    
    try {
      const success = await addToCart(product.productId, 1)
      if (success) {
        showSuccess('Đã thêm sản phẩm vào giỏ hàng!')
      } else {
        showError('Không thể thêm sản phẩm vào giỏ hàng')
      }
    } finally {
      setAddingToCart(prev => {
        const newSet = new Set(prev)
        newSet.delete(product.productId)
        return newSet
      })
    }
  }

  const formatCountdown = (ms: number) => {
    const days = Math.floor(ms / (1000 * 60 * 60 * 24))
    const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60))
    const seconds = Math.floor((ms % (1000 * 60)) / 1000)

    if (days > 0) {
      return `${days} ngày ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
    }
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }

  const calculateProgress = (available: number) => {
    // Assume initial quantity was 100 for progress calculation
    // This is a display-only metric
    return Math.max(0, Math.min(100, (available / 100) * 100))
  }

  const handleQuickView = async (flashSaleProduct: UserFlashSaleProduct) => {
    try {
      // Fetch full product details
      const response = await fetch(`http://localhost:5000/api/product/${flashSaleProduct.productId}`, {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Không thể tải thông tin sản phẩm')
      }
      
      const product: Product = await response.json()
      
      // Update product with flash sale info
      const productWithFlashSale: Product = {
        ...product,
        salePrice: flashSaleProduct.salePrice,
        stock: flashSaleProduct.availableQuantity
      }
      
      setQuickViewProduct(productWithFlashSale)
      setIsQuickViewOpen(true)
    } catch (err) {
      showError('Không thể mở xem nhanh sản phẩm')
    }
  }

  const handleBuyNow = (flashSaleProduct: UserFlashSaleProduct) => {
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }

    // Create a product-like object for checkout
    const productForCheckout: any = {
      id: flashSaleProduct.productId,
      name: flashSaleProduct.productName,
      price: flashSaleProduct.originalPrice,
      salePrice: flashSaleProduct.salePrice,
      stock: flashSaleProduct.availableQuantity,
      imageUrl: flashSaleProduct.productImage,
      description: flashSaleProduct.productDescription,
      isFlashSale: true,
      flashSaleId: flashSaleProduct.flashSaleId
    }

    navigate('/checkout', {
      state: {
        buyNowProduct: productForCheckout,
        isBuyNow: true
      }
    })
  }

  const closeQuickView = () => {
    setIsQuickViewOpen(false)
    setQuickViewProduct(null)
  }

  if (loading) {
    return (
      <div className="flash-sale-widget">
        <div className="container">
          <div className="flash-sale-header">
            <div className="flash-sale-title">
              <span className="flash-sale-badge">⚡ FLASH SALE</span>
              <h2>Siêu Khuyến Mãi</h2>
            </div>
          </div>
          <div className="loading">
            <div className="loading-spinner"></div>
            <p>Đang tải flash sale...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error || products.length === 0) {
    return null
  }

  return (
    <div className="flash-sale-widget">
      <div className="container">
        <div className="flash-sale-header">
          <div className="flash-sale-title">
            <span className="flash-sale-badge">⚡ FLASH SALE</span>
            <h2>Siêu Khuyến Mãi</h2>
          </div>
        </div>

        <div className="flash-sale-grid">
          {products.slice(0, 6).map((product) => (
            <div key={product.productId} className="flash-sale-card product-card-base">
              <div 
                className="flash-sale-image product-image-base"
                onClick={() => handleQuickView(product)}
                style={{ cursor: 'pointer' }}
              >
                <img 
                  src={product.productImage || '/placeholder-product.jpg'} 
                  alt={product.productName}
                  onError={(e) => {
                    e.currentTarget.src = '/placeholder-product.jpg'
                  }}
                />
                <div className="flash-sale-discount-badge">
                  -{product.discountPercentage}%
                </div>
              </div>
              
              <div className="flash-sale-info product-info-base">
                <h3 
                  className="flash-sale-name product-name-base"
                  onClick={() => handleQuickView(product)}
                  style={{ cursor: 'pointer' }}
                >
                  {product.productName}
                </h3>
                
                <div className="flash-sale-price product-price-base">
                  <span className="flash-sale-sale-price current-price-base">
                    {formatCurrency(product.salePrice)}
                  </span>
                  <span className="flash-sale-original-price original-price-base">
                    {formatCurrency(product.originalPrice)}
                  </span>
                </div>

                <div className="flash-sale-progress">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${calculateProgress(product.availableQuantity)}%` }}
                    ></div>
                  </div>
                  <span className="progress-text">
                    Còn {product.availableQuantity} sản phẩm
                  </span>
                </div>

                <div className="flash-sale-timer">
                  <span className="timer-icon">⏰</span>
                  <span className="timer-text">
                    {countdowns.get(product.productId)
                      ? formatCountdown(countdowns.get(product.productId)!)
                      : 'Đã kết thúc'}
                  </span>
                </div>

                <div className="flash-sale-actions">
                  
                  <button
                    className="btn-flash-sale-buy"
                    onClick={() => handleBuyNow(product)}
                    disabled={product.availableQuantity === 0}
                  >
                    Mua ngay
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick View Modal */}
      <QuickViewModal 
        isOpen={isQuickViewOpen}
        onClose={closeQuickView}
        product={quickViewProduct}
      />
    </div>
  )
}

export default FlashSaleWidget


