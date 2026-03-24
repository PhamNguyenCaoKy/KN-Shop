import React, { useState, useEffect, useRef } from 'react'
import AdminLayout from './AdminLayout'
import { FlashSale, FlashSaleDetailResponse, Product } from '@/types'
import { useToast } from '@/context/ToastContext'
import ConfirmationModal from '@/components/ConfirmationModal/ConfirmationModal'
import './AdminFlashSales.css'

interface CreateFlashSaleRequest {
  name: string
  description: string
  startTime: string
  endTime: string
}

interface AddProductRequest {
  productId: number
  discountPercentage: number
  quantity: number
}

const AdminFlashSales: React.FC = () => {
  const { showSuccess, showError } = useToast()
  const [flashSales, setFlashSales] = useState<FlashSale[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedFlashSale, setSelectedFlashSale] = useState<FlashSaleDetailResponse | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [showProductModal, setShowProductModal] = useState(false)
  const [showAddProductModal, setShowAddProductModal] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [formData, setFormData] = useState<CreateFlashSaleRequest>({
    name: '',
    description: '',
    startTime: '',
    endTime: ''
  })
  const [productFormData, setProductFormData] = useState<AddProductRequest>({
    productId: 0,
    discountPercentage: 0,
    quantity: 0
  })
  const [confirmDelete, setConfirmDelete] = useState<{ type: 'flashSale' | 'product', id: number } | null>(null)
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false)
  const [productError, setProductError] = useState(false)
  const [productSearchTerm, setProductSearchTerm] = useState('')
  const [productPage, setProductPage] = useState(1)
  const [productHasMore, setProductHasMore] = useState(true)
  const [productLoading, setProductLoading] = useState(false)
  const productDropdownRef = useRef<HTMLDivElement>(null)
  const productDropdownListRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (productDropdownRef.current && !productDropdownRef.current.contains(event.target as Node)) {
        setIsProductDropdownOpen(false)
      }
    }

    if (isProductDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isProductDropdownOpen])

  useEffect(() => {
    fetchFlashSales()
  }, [currentPage, searchTerm])

  const fetchFlashSales = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: '10',
        ...(searchTerm && { search: searchTerm })
      })

      const response = await fetch(`http://localhost:5000/api/admin/flashsale?${params}`, {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch flash sales')
      }
      
      const data = await response.json()
      setFlashSales(data.flashSales || data)
      setTotalPages(data.totalPages || 1)
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Không thể tải flash sales')
    } finally {
      setLoading(false)
    }
  }

  const fetchProducts = async (page: number = 1, search: string = '', append: boolean = false) => {
    try {
      setProductLoading(true)
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: '15',
        ...(search && { search })
      })

      const response = await fetch(`http://localhost:5000/api/admin/product?${params}`, {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch products')
      }
      
      const data = await response.json()
      const fetchedProducts = data.Products || data.products || data.items || []
      const totalCount = data.totalCount || data.total || 0
      const totalPages = data.totalPages || Math.ceil(totalCount / 15)
      
      if (append) {
        setProducts(prev => [...prev, ...fetchedProducts])
      } else {
        setProducts(fetchedProducts)
      }
      
      // Check if there are more pages to load
      setProductHasMore(page < totalPages && fetchedProducts.length === 15)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Đã xảy ra lỗi'
      showError(`Không thể tải danh sách sản phẩm: ${errorMessage}`)
    } finally {
      setProductLoading(false)
    }
  }

  const loadMoreProducts = () => {
    if (!productLoading && productHasMore) {
      const nextPage = productPage + 1
      setProductPage(nextPage)
      fetchProducts(nextPage, productSearchTerm, true)
    }
  }

  // Handle scroll to load more
  const handleProductDropdownScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget
    const scrollTop = target.scrollTop
    const scrollHeight = target.scrollHeight
    const clientHeight = target.clientHeight
    
    // Calculate how close we are to the bottom (in pixels)
    const scrollBottom = scrollHeight - scrollTop - clientHeight
    
    // Load more when within 50px of bottom
    if (scrollBottom <= 50 && !productLoading && productHasMore) {
      loadMoreProducts()
    }
  }

  const fetchFlashSaleDetails = async (id: number) => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/flashsale/${id}`, {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch flash sale details')
      }
      
      const data = await response.json()
      setSelectedFlashSale(data)
      setShowProductModal(true)
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Không thể tải chi tiết flash sale')
    }
  }

  const handleCreateFlashSale = () => {
    setFormData({
      name: '',
      description: '',
      startTime: '',
      endTime: ''
    })
    setIsEditing(false)
    setShowModal(true)
  }

  const handleEditFlashSale = (flashSale: FlashSale) => {
    const startDate = new Date(flashSale.startTime)
    const endDate = new Date(flashSale.endTime)
    
    setFormData({
      name: flashSale.name,
      description: flashSale.description || '',
      startTime: startDate.toISOString().slice(0, 16),
      endTime: endDate.toISOString().slice(0, 16)
    })
    setIsEditing(true)
    setSelectedFlashSale({ ...flashSale, products: [] } as FlashSaleDetailResponse)
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const url = isEditing 
        ? `http://localhost:5000/api/admin/flashsale/${selectedFlashSale?.id}`
        : 'http://localhost:5000/api/admin/flashsale'
      
      const method = isEditing ? 'PUT' : 'POST'
      
      // Convert to ISO format for API
      const payload = {
        ...formData,
        startTime: new Date(formData.startTime).toISOString(),
        endTime: new Date(formData.endTime).toISOString(),
        ...(isEditing && { isActive: selectedFlashSale?.isActive })
      }
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || `Không thể ${isEditing ? 'cập nhật' : 'tạo'} flash sale`)
      }
      
      setShowModal(false)
      showSuccess(isEditing ? 'Cập nhật flash sale thành công!' : 'Tạo flash sale thành công!')
      fetchFlashSales()
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
    }
  }

  const handleAddProduct = async () => {
    if (!selectedFlashSale) return
    
    setProductFormData({
      productId: 0,
      discountPercentage: 0,
      quantity: 0
    })
    setProductSearchTerm('')
    setProductPage(1)
    setProductHasMore(true)
    await fetchProducts(1, '', false)
    setProductError(false)
    setShowAddProductModal(true)
  }

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedFlashSale) return
    
    if (productFormData.productId === 0) {
      setProductError(true)
      showError('Vui lòng chọn sản phẩm')
      return
    }
    
    setProductError(false)
    try {
      const response = await fetch(`http://localhost:5000/api/admin/flashsale/${selectedFlashSale.id}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(productFormData)
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Không thể thêm sản phẩm')
      }
      
      fetchFlashSaleDetails(selectedFlashSale.id)
      setProductFormData({ productId: 0, discountPercentage: 0, quantity: 0 })
      setIsProductDropdownOpen(false)
      setProductError(false)
      setShowAddProductModal(false)
      showSuccess('Thêm sản phẩm vào flash sale thành công!')
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
    }
  }

  const handleRemoveProduct = (productId: number) => {
    setConfirmDelete({ type: 'product', id: productId })
  }

  const confirmRemoveProduct = async () => {
    if (!selectedFlashSale || !confirmDelete || confirmDelete.type !== 'product') return
    
    try {
      const response = await fetch(
        `http://localhost:5000/api/admin/flashsale/${selectedFlashSale.id}/products/${confirmDelete.id}`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      )
      
      if (!response.ok) {
        throw new Error('Không thể xóa sản phẩm')
      }
      
      fetchFlashSaleDetails(selectedFlashSale.id)
      showSuccess('Xóa sản phẩm khỏi flash sale thành công!')
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
    } finally {
      setConfirmDelete(null)
    }
  }

  const handleToggleStatus = async (flashSale: FlashSale) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/admin/flashsale/${flashSale.id}/toggle-status`,
        {
          method: 'PATCH',
          credentials: 'include'
        }
      )
      
      if (!response.ok) {
        throw new Error('Không thể thay đổi trạng thái')
      }
      
      fetchFlashSales()
      showSuccess(`Flash sale đã được ${flashSale.isActive ? 'vô hiệu hóa' : 'kích hoạt'} thành công!`)
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
    }
  }

  const handleDeleteFlashSale = (id: number) => {
    setConfirmDelete({ type: 'flashSale', id })
  }

  const confirmDeleteFlashSale = async () => {
    if (!confirmDelete || confirmDelete.type !== 'flashSale') return
    
    try {
      const response = await fetch(`http://localhost:5000/api/admin/flashsale/${confirmDelete.id}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Không thể xóa flash sale')
      }
      
      fetchFlashSales()
      showSuccess('Xóa flash sale thành công!')
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
    } finally {
      setConfirmDelete(null)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <AdminLayout>
      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmDelete !== null}
        title={confirmDelete?.type === 'flashSale' ? 'Xác nhận xóa Flash Sale' : 'Xác nhận xóa sản phẩm'}
        message={
          confirmDelete?.type === 'flashSale'
            ? 'Bạn có chắc chắn muốn xóa flash sale này?'
            : 'Bạn có chắc chắn muốn xóa sản phẩm này khỏi flash sale?'
        }
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
        onConfirm={() => {
          if (confirmDelete?.type === 'flashSale') {
            confirmDeleteFlashSale()
          } else {
            confirmRemoveProduct()
          }
        }}
        onCancel={() => setConfirmDelete(null)}
      />
      
      <div className="admin-flashsales">
        <div className="admin-header">
          <h1>Flash Sales</h1>
          <button className="btn btn-primary" onClick={handleCreateFlashSale}>
            + Create Flash Sale
          </button>
        </div>

        <div className="admin-filters">
          <input
            type="text"
            placeholder="Search flash sales..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        {loading ? (
          <div className="loading">
            <div className="loading-spinner"></div>
            <p>Loading flash sales...</p>
          </div>
        ) : (
          <>
            <div className="flashsales-table">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Start Time</th>
                    <th>End Time</th>
                    <th>Products</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {flashSales.map((flashSale) => (
                    <tr key={flashSale.id}>
                      <td>{flashSale.name}</td>
                      <td>{formatDate(flashSale.startTime)}</td>
                      <td>{formatDate(flashSale.endTime)}</td>
                      <td>{flashSale.totalProducts}</td>
                      <td>
                        <span className={`status-badge ${flashSale.isActive ? 'active' : 'inactive'}`}>
                          {flashSale.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button 
                            className="btn-icon"
                            onClick={() => fetchFlashSaleDetails(flashSale.id)}
                            title="View Products"
                          >
                            👁️
                          </button>
                          <button 
                            className="btn-icon"
                            onClick={() => handleEditFlashSale(flashSale)}
                            title="Edit"
                          >
                            ✏️
                          </button>
                          <button 
                            className="btn-icon"
                            onClick={() => handleToggleStatus(flashSale)}
                            title={flashSale.isActive ? 'Deactivate' : 'Activate'}
                          >
                            {flashSale.isActive ? '⏸️' : '▶️'}
                          </button>
                          <button 
                            className="btn-icon btn-danger"
                            onClick={() => handleDeleteFlashSale(flashSale.id)}
                            title="Delete"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <button 
                className="btn-pagination"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {currentPage} of {totalPages}
              </span>
              <button 
                className="btn-pagination"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          </>
        )}

        {/* Flash Sale Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>{isEditing ? 'Edit Flash Sale' : 'Create Flash Sale'}</h2>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label>Start Time *</label>
                  <input
                    type="datetime-local"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>End Time *</label>
                  <input
                    type="datetime-local"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    required
                  />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {isEditing ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Products Modal */}
        {showProductModal && selectedFlashSale && (
          <div className="modal-overlay" onClick={() => setShowProductModal(false)}>
            <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
              <h2>{selectedFlashSale.name} - Products</h2>
              <button className="btn btn-primary" onClick={handleAddProduct}>
                + Add Product
              </button>
              
              {selectedFlashSale.products && selectedFlashSale.products.length > 0 ? (
                <div className="flashsale-products-list">
                  {selectedFlashSale.products.map((product) => (
                    <div key={product.id} className="flashsale-product-item">
                      <img
                        src={product.productImage || '/placeholder-product.jpg'}
                        alt={product.productName}
                        className="product-thumbnail"
                        onError={(e) => {
                          e.currentTarget.src = '/placeholder-product.jpg'
                        }}
                      />
                      <div className="product-info">
                        <h4>{product.productName}</h4>
                        <p>Discount: {product.discountPercentage}%</p>
                        <p>Quantity: {product.quantity} | Sold: {product.soldQuantity}</p>
                      </div>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleRemoveProduct(product.productId)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No products in this flash sale</p>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowProductModal(false)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Product Modal */}
        {showAddProductModal && (
          <div className="modal-overlay" onClick={() => {
            setIsProductDropdownOpen(false)
            setShowAddProductModal(false)
          }}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Add Product to Flash Sale</h2>
              <form onSubmit={handleSubmitProduct}>
                <div className="form-group">
                  <label>Product *</label>
                  <div className="product-select-wrapper" ref={productDropdownRef}>
                    <div 
                      className={`product-select ${productFormData.productId > 0 ? 'has-selection' : ''}`}
                      onClick={() => setIsProductDropdownOpen(!isProductDropdownOpen)}
                    >
                      {productFormData.productId > 0 ? (
                        <div className="product-select-selected">
                          <img
                            src={products.find(p => p.id === productFormData.productId)?.imageUrl || '/placeholder-product.jpg'}
                            alt="Product"
                            className="product-select-image"
                            onError={(e) => {
                              e.currentTarget.src = '/placeholder-product.jpg'
                            }}
                          />
                          <span>{products.find(p => p.id === productFormData.productId)?.name}</span>
                        </div>
                      ) : (
                        <span className="product-select-placeholder">Select a product</span>
                      )}
                      <span className="product-select-arrow">▼</span>
                    </div>
                    {isProductDropdownOpen && (
                      <div className="product-dropdown">
                        <div className="product-dropdown-search">
                          <input
                            type="text"
                            placeholder="Tìm kiếm sản phẩm..."
                            value={productSearchTerm}
                            onChange={(e) => {
                              const searchValue = e.target.value
                              setProductSearchTerm(searchValue)
                              setProductPage(1)
                              setProductHasMore(true)
                              fetchProducts(1, searchValue, false)
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="product-search-input"
                          />
                        </div>
                        <div 
                          className="product-dropdown-list"
                          ref={productDropdownListRef}
                          onScroll={handleProductDropdownScroll}
                        >
                          {products
                            .filter(p => p.isActive)
                            .map(product => (
                              <div
                                key={product.id}
                                className={`product-dropdown-item ${productFormData.productId === product.id ? 'selected' : ''}`}
                                onClick={() => {
                                  setProductFormData({ ...productFormData, productId: product.id })
                                  setProductError(false)
                                  setIsProductDropdownOpen(false)
                                }}
                              >
                                <img
                                  src={product.imageUrl || '/placeholder-product.jpg'}
                                  alt={product.name}
                                  className="product-dropdown-image"
                                  onError={(e) => {
                                    e.currentTarget.src = '/placeholder-product.jpg'
                                  }}
                                />
                                <span className="product-dropdown-name">{product.name}</span>
                              </div>
                            ))
                          }
                          {productLoading && (
                            <div className="product-dropdown-loading">
                              <span>Đang tải...</span>
                            </div>
                          )}
                          {!productLoading && products.filter(p => p.isActive).length === 0 && (
                            <div className="product-dropdown-empty">
                              <span>Không tìm thấy sản phẩm</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {productError && productFormData.productId === 0 && (
                    <span className="error-message">Please select a product</span>
                  )}
                </div>
                <div className="form-group">
                  <label>Discount Percentage (1-100%) *</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={productFormData.discountPercentage}
                    onChange={(e) => setProductFormData({ ...productFormData, discountPercentage: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    value={productFormData.quantity}
                    onChange={(e) => setProductFormData({ ...productFormData, quantity: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => {
                    setProductFormData({ productId: 0, discountPercentage: 0, quantity: 0 })
                    setIsProductDropdownOpen(false)
                    setProductError(false)
                    setShowAddProductModal(false)
                  }}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Add Product
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}

export default AdminFlashSales

