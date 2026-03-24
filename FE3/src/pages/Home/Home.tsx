import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Product, ProductsResponse } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import { useCart } from '@/context/CartContext'
import { useWishlist } from '@/context/WishlistContext'
import { useToast } from '@/context/ToastContext'
import QuickViewModal from '@/components/QuickViewModal/QuickViewModal'
import FlashSaleWidget from '@/components/FlashSaleWidget/FlashSaleWidget'
import Banner from '@/components/Banner/Banner'
import './Home.css'
import '@/styles/ProductCardShared.css'

const Home: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [addingToCart, setAddingToCart] = useState<Set<number>>(new Set())
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null)
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)

  const { isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()
  const { addToCart, fetchCart } = useCart()
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist()
  const { showSuccess, showError } = useToast()
  const navigate = useNavigate()

  useEffect(() => {
    fetchProducts()
    // Refresh cart when home page loads (in case user came from checkout)
    if (isLoggedIn) {
      fetchCart()
    }
  }, [isLoggedIn, fetchCart])

  const fetchProducts = async () => {
    try {
      setLoading(true)
      const response = await fetch(`http://localhost:5000/api/product?page=1&pageSize=10&sortBy=createdAt&sortOrder=desc`)

      if (!response.ok) {
        throw new Error('Không thể tải sản phẩm')
      }

      const data: ProductsResponse = await response.json()
      setProducts(data.products)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra')
    } finally {
      setLoading(false)
    }
  }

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

    // Check if product has attributes - if yes, open quick view
    const product = products.find(p => p.id === productId)
    if (product && product.attributes && product.attributes.length > 0) {
      setQuickViewProduct(product)
      setIsQuickViewOpen(true)
      return
    }

    setAddingToCart(prev => new Set(prev).add(productId))

    try {
      const success = await addToCart(productId, 1)
      if (success) {
        showSuccess('Đã thêm sản phẩm vào giỏ hàng!')
      } else {
        showError('Không thể thêm sản phẩm vào giỏ hàng')
      }
    } finally {
      setAddingToCart(prev => {
        const newSet = new Set(prev)
        newSet.delete(productId)
        return newSet
      })
    }
  }

  const handleBuyNow = (productId: number) => {
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }

    // Find the product to buy
    const product = products.find(p => p.id === productId)
    if (!product) {
      showError('Không tìm thấy sản phẩm')
      return
    }

    // If product has attributes, open quick view to select
    if (product.attributes && product.attributes.length > 0) {
      setQuickViewProduct(product)
      setIsQuickViewOpen(true)
      return
    }

    // Navigate directly to checkout with this specific product
    navigate('/checkout', {
      state: {
        buyNowProduct: product,
        isBuyNow: true
      }
    })
  }

  const handleQuickView = (product: Product) => {
    setQuickViewProduct(product)
    setIsQuickViewOpen(true)
  }

  const closeQuickView = () => {
    setIsQuickViewOpen(false)
    setQuickViewProduct(null)
  }

  return (
    <div className="home">
      {/* Banner Section */}
      <Banner bannerType="Home" />

      {/* Flash Sale Widget */}
      <FlashSaleWidget />

      <section className="featured-products">
        <div className="container">
          <div className="section-header">
            <div>
              <h2>Sản phẩm nổi bật</h2>
              <p>Những sản phẩm được yêu thích nhất</p>
            </div>
            <div className="view-all-flash-sale">
              <Link to="/products?flashSale=true">
                Xem tất cả →
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="loading">
              <div className="loading-spinner"></div>
              <p>Đang tải sản phẩm...</p>
            </div>
          ) : error ? (
            <div className="error">
              <p>{error}</p>
              <button onClick={fetchProducts} className="btn btn-secondary">Thử lại</button>
            </div>
          ) : (
            <div className="products-grid">
              {products.filter(product => product && product.id).map((product) => {
                const discount = calculateDiscount(product.price, product.salePrice)
                const displayPrice = product.salePrice ?? product.price

                return (
                  <div key={product.id} className="product-card product-card-base">
                    <div className="product-image-home product-image-base">
                      <img
                        src={product.imageUrl || '/placeholder-product.jpg'}
                        alt={product.name || 'Sản phẩm'}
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
                        className={`wishlist-btn ${isInWishlist(product.id) ? 'active' : ''}`}
                        onClick={async (e) => {
                          e.stopPropagation()
                          if (!isLoggedIn) {
                            openAuthModal('login')
                            return
                          }
                          if (isInWishlist(product.id)) {
                            await removeFromWishlist(product.id)
                          } else {
                            await addToWishlist(product.id)
                          }
                        }}
                        title={isInWishlist(product.id) ? 'Xóa khỏi yêu thích' : 'Thêm vào yêu thích'}
                      >
                        {isInWishlist(product.id) ? '❤️' : '🤍'}
                      </button>
                      <div className="product-overlay">
                        <button
                          className="btn-quick-view"
                          onClick={() => handleQuickView(product)}
                        >
                          Xem nhanh
                        </button>
                      </div>
                    </div>

                    <div className="product-info product-info-base">
                      <h3 className="product-name product-name-base">{product.name || 'Tên sản phẩm'}</h3>

                      <div className="product-price product-price-base">
                        <span className="current-price current-price-base">{formatPrice(displayPrice)}</span>
                        {product.salePrice && (
                          <span className="original-price original-price-base">{formatPrice(product.price)}</span>
                        )}
                      </div>

                      <div className="product-stock">
                        <span className="stock-text">
                          {product.stock > 0 ? `Còn ${product.stock} sản phẩm` : 'Hết hàng'}
                        </span>
                      </div>

                      <div className="product-actions">
                        <button
                          className="btn-add-cart"
                          onClick={() => handleAddToCart(product.id)}
                          disabled={addingToCart.has(product.id) || product.stock === 0}
                        >
                          <span>{addingToCart.has(product.id) ? '⏳' : '🛒'}</span>
                        </button>
                        <button
                          className="btn-buy-now"
                          onClick={() => handleBuyNow(product.id)}
                          disabled={product.stock === 0}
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
      </section>

      {/* Quick View Modal */}
      <QuickViewModal
        isOpen={isQuickViewOpen}
        onClose={closeQuickView}
        product={quickViewProduct}
      />
    </div>
  )
}

export default Home