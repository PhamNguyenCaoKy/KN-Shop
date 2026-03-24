import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Product, ProductsResponse, Category } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import { useCart } from '@/context/CartContext'
import { useWishlist } from '@/context/WishlistContext'
import { useCompare } from '@/context/CompareContext'
import { useToast } from '@/context/ToastContext'
import QuickViewModal from '@/components/QuickViewModal/QuickViewModal'
import Banner from '@/components/Banner/Banner'
import './Products.css'
import '@/styles/ProductCardShared.css'

interface FilterState {
  search: string
  categoryId: number | null
  minPrice: number | null
  maxPrice: number | null
  sortBy: string
  sortOrder: string
}

const Products: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [flashSaleProductIds, setFlashSaleProductIds] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false)
  const [hoveredCategoryId, setHoveredCategoryId] = useState<number | null>(null)
  const [selectedCategoryName, setSelectedCategoryName] = useState('Tất cả')
  const [tempPriceRange, setTempPriceRange] = useState<{min: number | null, max: number | null}>({
    min: null,
    max: null
  })
  const [addingToCart, setAddingToCart] = useState<Set<number>>(new Set())
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null)
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)
  
  const { isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()
  const { addToCart } = useCart()
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist()
  const { addToCompare, isInCompare, removeFromCompare, canAddMore, canCompareProduct } = useCompare()
  const { showSuccess, showError } = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    categoryId: null,
    minPrice: null,
    maxPrice: null,
    sortBy: 'createdAt',
    sortOrder: 'desc'
  })

  // Read categoryId from URL query parameter on mount and when URL changes
  useEffect(() => {
    const categoryIdParam = searchParams.get('categoryId')
    if (categoryIdParam) {
      const categoryId = parseInt(categoryIdParam, 10)
      if (!isNaN(categoryId)) {
        setFilters(prev => ({ ...prev, categoryId }))
      }
    } else {
      setFilters(prev => ({ ...prev, categoryId: null }))
    }
  }, [searchParams])

  useEffect(() => {
    fetchCategories()
    fetchFlashSaleProducts()
  }, [])

  useEffect(() => {
    fetchProducts()
  }, [currentPage, filters, flashSaleProductIds])

  const fetchFlashSaleProducts = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/flashsale/products/all', {
        credentials: 'include'
      })
      
      if (response.ok) {
        const data = await response.json()
        const flashSaleIds = new Set<number>(data.map((p: any) => p.productId))
        setFlashSaleProductIds(flashSaleIds)
      }
    } catch (err) {
      // Silently fail - flash sale filtering is optional
    }
  }



  // Debounced function to apply price changes
  const debouncedApplyPriceChange = useCallback(() => {
    const timeoutId = setTimeout(() => {
      if (tempPriceRange.min !== null || tempPriceRange.max !== null) {
        setFilters(prev => ({
          ...prev,
          minPrice: tempPriceRange.min,
          maxPrice: tempPriceRange.max
        }))
        setCurrentPage(1) // Reset to first page
      }
    }, 500) // 500ms delay

    return () => clearTimeout(timeoutId)
  }, [tempPriceRange])

  // Apply price changes when tempPriceRange changes
  useEffect(() => {
    const cleanup = debouncedApplyPriceChange()
    return cleanup
  }, [debouncedApplyPriceChange])

  const fetchCategories = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/Product/categories/tree')
      
      if (response.ok) {
        const responseData = await response.json()
        
        // Handle different response formats
        let categoriesData: Category[]
        if (Array.isArray(responseData)) {
          categoriesData = responseData
        } else if (responseData.categories && Array.isArray(responseData.categories)) {
          categoriesData = responseData.categories
        } else if (responseData.data && Array.isArray(responseData.data)) {
          categoriesData = responseData.data
        } else {
          categoriesData = []
        }
        
        setCategories(categoriesData)
      } else {
        setError('Không thể tải danh mục sản phẩm')
      }
    } catch (error) {
      setError('Không thể kết nối đến server')
    }
  }

  const fetchProducts = async () => {
    try {
      setLoading(true)
      
      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: '15',
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder
      })

      if (filters.search) params.append('search', filters.search)
      if (filters.categoryId) params.append('categoryId', filters.categoryId.toString())
      if (filters.minPrice) params.append('minPrice', filters.minPrice.toString())
      if (filters.maxPrice) params.append('maxPrice', filters.maxPrice.toString())

      const response = await fetch(`http://localhost:5000/api/product?${params}`)
      
      if (!response.ok) {
        throw new Error('Không thể tải sản phẩm')
      }
      
      const data: ProductsResponse = await response.json()
      // Filter out products that are in active flash sales
      const filteredProducts = data.products.filter(product => 
        !flashSaleProductIds.has(product.id)
      )
      setProducts(filteredProducts)
      setTotalPages(data.totalPages)
      setTotalCount(filteredProducts.length)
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

  const handleFilterChange = (key: keyof FilterState, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setCurrentPage(1) // Reset to first page when filter changes
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const clearFilters = () => {
    setFilters({
      search: '',
      categoryId: null,
      minPrice: null,
      maxPrice: null,
      sortBy: 'createdAt',
      sortOrder: 'desc'
    })
    setTempPriceRange({
      min: null,
      max: null
    })
    setSelectedCategoryName('Tất cả')
    setCurrentPage(1)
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

  const handleBuyNow = async (productId: number) => {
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
    <div className="products-page">
      {/* Banner Section - Show category banner if categoryId is selected */}
      {filters.categoryId && (
        <Banner bannerType="Category" categoryId={filters.categoryId} />
      )}
      
      <div className="container">
        <div className="products-layout">
          {/* Sidebar Filters */}
          <div className="filters-sidebar">
            <div className="filters-header">
              <h3>Bộ lọc</h3>
              <button onClick={clearFilters} className="clear-filters">
                Xóa bộ lọc
              </button>
            </div>

            {/* Search */}
            <div className="filter-group">
              <label>Tìm kiếm</label>
              <input
                type="text"
                placeholder="Nhập tên sản phẩm..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>

            {/* Categories */}
            <div className="filter-group">
              <label>Danh mục</label>
              <div 
                className="category-list"
                onMouseEnter={() => setShowCategoryDropdown(true)}
                onMouseLeave={() => setShowCategoryDropdown(false)}
              >
                <button className="category-selected">
                  {selectedCategoryName}
                  <span className="dropdown-arrow">▼</span>
                </button>
                
                {/* Categories Dropdown */}
                {showCategoryDropdown && (
                  <div className="category-dropdown">
                    <div className="category-dropdown-content">
                      {/* Tất cả option */}
                      <button
                        className={`category-item ${filters.categoryId === null ? 'active' : ''}`}
                        onClick={() => {
                          handleFilterChange('categoryId', null)
                          setSelectedCategoryName('Tất cả')
                          setShowCategoryDropdown(false)
                        }}
                      >
                        Tất cả
                      </button>
                      
                      {/* Categories */}
                      {categories && Array.isArray(categories) && categories.length > 0 ? categories.map((category) => (
                        <div 
                          key={category.id} 
                          className="category-tree"
                          onMouseEnter={() => setHoveredCategoryId(category.id)}
                          onMouseLeave={() => setHoveredCategoryId(null)}
                        >
                          {/* Parent Category */}
                          <button
                            className={`category-item parent ${filters.categoryId === category.id ? 'active' : ''}`}
                            onClick={() => {
                              handleFilterChange('categoryId', category.id)
                              setSelectedCategoryName(category.name)
                              setShowCategoryDropdown(false)
                            }}
                          >
                            <span className="category-name">{category.name}</span>
                            {category.children && category.children.length > 0 && (
                              <span className="category-toggle">▼</span>
                            )}
                          </button>
                          
                          {/* Children Categories - Only show when hovering parent */}
                          {hoveredCategoryId === category.id && category.children && category.children.length > 0 && (
                            <div className="category-children">
                              {category.children.map((child) => (
                                <button
                                  key={child.id}
                                  className={`category-item child ${filters.categoryId === child.id ? 'active' : ''}`}
                                  onClick={() => {
                                    handleFilterChange('categoryId', child.id)
                                    setSelectedCategoryName(child.name)
                                    setShowCategoryDropdown(false)
                                  }}
                                >
                                  <span className="child-indicator">└─</span>
                                  {child.name}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )) : (
                        <div className="no-categories">
                          <p>Không có danh mục nào</p>
                          <small>Đang tải...</small>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Price Range */}
            <div className="filter-group">
              <label>Khoảng giá</label>
              <div className="price-slider-container">
                <div className="price-display">
                  <span className="price-label">Từ:</span>
                  <span className="price-value">
                    {(tempPriceRange.min !== null ? tempPriceRange.min : filters.minPrice) ? 
                      formatPrice(tempPriceRange.min !== null ? tempPriceRange.min : filters.minPrice || 0) : '0 ₫'}
                  </span>
                </div>
                
                <div className="dual-range-slider">
                  <div className="slider-track">
                    <div 
                      className="slider-range"
                      style={{
                        left: `${(((tempPriceRange.min !== null ? tempPriceRange.min : filters.minPrice) || 0) / 100000000) * 100}%`,
                        width: `${(((tempPriceRange.max !== null ? tempPriceRange.max : filters.maxPrice) || 100000000) - ((tempPriceRange.min !== null ? tempPriceRange.min : filters.minPrice) || 0)) / 100000000 * 100}%`
                      }}
                    ></div>
                  </div>
                  
                  <input
                    type="range"
                    min="0"
                    max="100000000"
                    step="100000"
                    value={tempPriceRange.min !== null ? tempPriceRange.min : (filters.minPrice || 0)}
                    onChange={(e) => {
                      const value = parseInt(e.target.value)
                      const currentMax = tempPriceRange.max !== null ? tempPriceRange.max : (filters.maxPrice || 100000000)
                      if (value <= currentMax) {
                        setTempPriceRange(prev => ({ ...prev, min: value }))
                      }
                    }}
                    className="slider-input min-input"
                  />
                  
                  <input
                    type="range"
                    min="0"
                    max="100000000"
                    step="100000"
                    value={tempPriceRange.max !== null ? tempPriceRange.max : (filters.maxPrice || 100000000)}
                    onChange={(e) => {
                      const value = parseInt(e.target.value)
                      const currentMin = tempPriceRange.min !== null ? tempPriceRange.min : (filters.minPrice || 0)
                      if (value >= currentMin) {
                        setTempPriceRange(prev => ({ ...prev, max: value }))
                      }
                    }}
                    className="slider-input max-input"
                  />
                </div>
                
                <div className="price-display">
                  <span className="price-label">Đến:</span>
                  <span className="price-value">
                    {(tempPriceRange.max !== null ? tempPriceRange.max : filters.maxPrice) ? 
                      formatPrice(tempPriceRange.max !== null ? tempPriceRange.max : filters.maxPrice || 100000000) : '100.000.000 ₫'}
                  </span>
                </div>
                
                
              </div>
            </div>

            {/* Sort */}
            <div className="filter-group">
              <label>Sắp xếp</label>
              <select
                value={`${filters.sortBy}-${filters.sortOrder}`}
                onChange={(e) => {
                  const [sortBy, sortOrder] = e.target.value.split('-')
                  handleFilterChange('sortBy', sortBy)
                  handleFilterChange('sortOrder', sortOrder)
                }}
              >
                <option value="createdAt-desc">Mới nhất</option>
                <option value="createdAt-asc">Cũ nhất</option>
                <option value="price-asc">Giá thấp đến cao</option>
                <option value="price-desc">Giá cao đến thấp</option>
                <option value="name-asc">Tên A-Z</option>
                <option value="name-desc">Tên Z-A</option>
              </select>
            </div>
          </div>

          {/* Main Content */}
          <div className="products-content">
            <div className="products-header">
              <h1>Sản phẩm</h1>
              <div className="products-info">
                <span>{totalCount} sản phẩm</span>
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
              <>
                <div className="products-grid">
                  {products && Array.isArray(products) && products.filter(product => product && product.id).map((product) => {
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
                          onClick={() => handleBuyNow(product.id)} 
                          className="btn-buy-now"
                          disabled={product.stock === 0}
                        >
                          Mua ngay
                        </button>
                        {canCompareProduct(product) && (
                          <button 
                            className={`btn-compare ${isInCompare(product.id) ? 'active' : ''}`}
                            onClick={() => {
                              if (isInCompare(product.id)) {
                                removeFromCompare(product.id)
                              } else {
                                if (!canAddMore) {
                                  showError('Chỉ có thể so sánh tối đa 4 sản phẩm')
                                  return
                                }
                                const success = addToCompare(product)
                                if (success) {
                                  showSuccess('Đã thêm vào so sánh')
                                } else {
                                  showError('Sản phẩm này chưa có cấu hình chi tiết để so sánh')
                                }
                              }
                            }}
                            title={isInCompare(product.id) ? 'Xóa khỏi so sánh' : 'Thêm vào so sánh'}
                          >
                            {isInCompare(product.id) ? '✓' : '⚖️'}
                          </button>
                        )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="pagination">
                    <div className="pagination-info">
                      <span>Trang {currentPage} / {totalPages}</span>
                      <span>•</span>
                      <span>{totalCount} sản phẩm</span>
                    </div>
                    
                    <div className="pagination-controls">
                      <button 
                        className="pagination-btn"
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                      >
                        ← Trước
                      </button>
                      
                      <div className="pagination-numbers">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNum
                          if (totalPages <= 5) {
                            pageNum = i + 1
                          } else if (currentPage <= 3) {
                            pageNum = i + 1
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i
                          } else {
                            pageNum = currentPage - 2 + i
                          }
                          
                          return (
                            <button
                              key={pageNum}
                              className={`pagination-number ${currentPage === pageNum ? 'active' : ''}`}
                              onClick={() => handlePageChange(pageNum)}
                            >
                              {pageNum}
                            </button>
                          )
                        })}
                      </div>
                      
                      <button 
                        className="pagination-btn"
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                      >
                        Sau →
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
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

export default Products