import React, { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import ConfirmationModal from '@/components/ConfirmationModal/ConfirmationModal'
import { Banner, Category } from '@/types'
import { useToast } from '@/context/ToastContext'
import './AdminBanners.css'

const AdminBanners: React.FC = () => {
  const { showSuccess, showError } = useToast()
  const [banners, setBanners] = useState<Banner[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedBanner, setSelectedBanner] = useState<Banner | null>(null)
  const [typeFilter, setTypeFilter] = useState<string>('')
  const [showModal, setShowModal] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    imageUrl: '',
    bannerType: 'Home',
    categoryId: null as number | null,
    linkUrl: '',
    isActive: true,
    sortOrder: 0
  })
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    fetchBanners()
    fetchCategories()
  }, [typeFilter])

  const fetchBanners = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (typeFilter) {
        params.append('bannerType', typeFilter)
      }

      const response = await fetch(`http://localhost:5000/api/admin/banners?${params}`, {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch banners')
      }
      
      const data = await response.json()
      setBanners(Array.isArray(data) ? data : [])
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Không thể tải banners')
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/product/categories/tree')
      if (response.ok) {
        const data = await response.json()
        const categoriesData = Array.isArray(data) ? data : (data.categories || [])
        setCategories(categoriesData)
      }
    } catch (err) {
      console.error('Error fetching categories:', err)
    }
  }

  const handleAddBanner = () => {
    setSelectedBanner(null)
    setIsEditing(false)
    setFormData({
      imageUrl: '',
      bannerType: 'Home',
      categoryId: null,
      linkUrl: '',
      isActive: true,
      sortOrder: 0
    })
    setImagePreview(null)
    setSelectedFile(null)
    setShowModal(true)
  }

  const handleEditBanner = (banner: Banner) => {
    setSelectedBanner(banner)
    setIsEditing(true)
    setFormData({
      imageUrl: banner.imageUrl || '',
      bannerType: banner.bannerType,
      categoryId: banner.categoryId || null,
      linkUrl: banner.linkUrl || '',
      isActive: banner.isActive,
      sortOrder: banner.sortOrder
    })
    setImagePreview(banner.imageUrl || null)
    setSelectedFile(null)
    setShowModal(true)
  }

  // Resize image to banner dimensions (1920x600px)
  const resizeImage = (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          const ctx = canvas.getContext('2d')
          
          if (!ctx) {
            reject(new Error('Không thể tạo canvas'))
            return
          }

          // Target dimensions: 1920x600px (banner standard size)
          const targetWidth = 1920
          const targetHeight = 600
          const targetAspectRatio = targetWidth / targetHeight

          // Calculate dimensions to cover the entire canvas (like object-fit: cover)
          let sourceWidth = img.width
          let sourceHeight = img.height
          let sourceX = 0
          let sourceY = 0
          const sourceAspectRatio = sourceWidth / sourceHeight

          // If source is wider than target aspect ratio, crop width
          if (sourceAspectRatio > targetAspectRatio) {
            sourceWidth = sourceHeight * targetAspectRatio
            sourceX = (img.width - sourceWidth) / 2
          } else {
            // If source is taller, crop height
            sourceHeight = sourceWidth / targetAspectRatio
            sourceY = (img.height - sourceHeight) / 2
          }

          // Set canvas size
          canvas.width = targetWidth
          canvas.height = targetHeight

          // Draw and resize image
          ctx.drawImage(
            img,
            sourceX, sourceY, sourceWidth, sourceHeight,
            0, 0, targetWidth, targetHeight
          )

          // Convert to blob then to file
          // For PNG, use PNG format; for others, use JPEG
          const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
          const quality = outputType === 'image/png' ? undefined : 0.92
          
          canvas.toBlob((blob) => {
            if (!blob) {
              reject(new Error('Không thể resize ảnh'))
              return
            }

            // Create new file with same name but resized
            const resizedFile = new File([blob], file.name, {
              type: outputType,
              lastModified: Date.now()
            })
            
            resolve(resizedFile)
          }, outputType, quality)
        }
        img.onerror = () => reject(new Error('Không thể load ảnh'))
        img.src = e.target?.result as string
      }
      reader.onerror = () => reject(new Error('Không thể đọc file'))
      reader.readAsDataURL(file)
    })
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
      if (!validTypes.includes(file.type)) {
        showError('Chỉ chấp nhận file ảnh: JPG, PNG, GIF, WEBP')
        return
      }

      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        showError('File quá lớn. Kích thước tối đa là 5MB')
        return
      }

      try {
        // Resize image to 1920x600px before upload
        const resizedFile = await resizeImage(file)
        setSelectedFile(resizedFile)
        
        // Create preview from resized file
        const reader = new FileReader()
        reader.onloadend = () => {
          setImagePreview(reader.result as string)
        }
        reader.readAsDataURL(resizedFile)

        // Auto upload resized image (uploadFile will handle uploading state)
        await uploadFile(resizedFile)
      } catch (err) {
        showError(err instanceof Error ? err.message : 'Không thể xử lý ảnh')
        setSelectedFile(null)
        setImagePreview(null)
      }
    }
  }

  const uploadFile = async (file: File) => {
    try {
      setUploading(true)
      const formDataToUpload = new FormData()
      formDataToUpload.append('file', file)

      const response = await fetch('http://localhost:5000/api/upload/image', {
        method: 'POST',
        credentials: 'include',
        body: formDataToUpload
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Upload ảnh thất bại')
      }

      const data = await response.json()
      const imageUrl = data.url
      
      setFormData(prev => ({ ...prev, imageUrl }))
      setSelectedFile(null)
      showSuccess('Upload ảnh thành công!')
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Không thể upload ảnh')
      setSelectedFile(null)
      setImagePreview(null)
    } finally {
      setUploading(false)
    }
  }


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const url = isEditing 
        ? `http://localhost:5000/api/admin/banners/${selectedBanner?.id}`
        : 'http://localhost:5000/api/admin/banners'
      
      const method = isEditing ? 'PUT' : 'POST'
      
      const requestData = {
        imageUrl: formData.imageUrl,
        bannerType: formData.bannerType,
        categoryId: formData.bannerType === 'Category' ? formData.categoryId : null,
        linkUrl: formData.linkUrl,
        isActive: formData.isActive,
        sortOrder: formData.sortOrder
      }
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(requestData)
      })
      
      if (!response.ok) {
        throw new Error(`Failed to ${isEditing ? 'update' : 'create'} banner`)
      }
      
      showSuccess(isEditing ? 'Cập nhật banner thành công!' : 'Tạo banner thành công!')
      setShowModal(false)
      fetchBanners()
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
    }
  }

  const handleToggleStatus = async (bannerId: number) => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/banners/${bannerId}/toggle-status`, {
        method: 'PATCH',
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to toggle banner status')
      }
      
      showSuccess('Cập nhật trạng thái banner thành công!')
      fetchBanners()
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái')
    }
  }

  const handleDeleteBanner = (bannerId: number) => {
    setConfirmDelete(bannerId)
  }

  const confirmDeleteBanner = async () => {
    if (!confirmDelete) return
    
    try {
      const response = await fetch(`http://localhost:5000/api/admin/banners/${confirmDelete}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to delete banner')
      }
      
      showSuccess('Xóa banner thành công!')
      setConfirmDelete(null)
      fetchBanners()
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Không thể xóa banner')
    }
  }

  const getAllCategoriesFlat = (categories: Category[]): Category[] => {
    let result: Category[] = []
    categories.forEach(cat => {
      result.push(cat)
      if (cat.children && cat.children.length > 0) {
        result = result.concat(getAllCategoriesFlat(cat.children))
      }
    })
    return result
  }

  return (
    <AdminLayout>
      <div className="admin-banners">
        <div className="admin-header">
          <h1>Quản lý Banner</h1>
          <button className="btn-primary" onClick={handleAddBanner}>
            + Thêm Banner
          </button>
        </div>

        <div className="filters">
          <select 
            value={typeFilter} 
            onChange={(e) => setTypeFilter(e.target.value)}
            className="filter-select"
          >
            <option value="">Tất cả</option>
            <option value="Home">Home</option>
            <option value="Category">Category</option>
          </select>
        </div>

        {loading ? (
          <div className="loading">Đang tải...</div>
        ) : banners.length === 0 ? (
          <div className="empty-state">
            <p>Chưa có banner nào</p>
          </div>
        ) : (
          <div className="banners-table">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Ảnh</th>
                  <th>Loại</th>
                  <th>Category</th>
                  <th>Thứ tự</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {banners.map((banner) => (
                  <tr key={banner.id}>
                    <td>{banner.id}</td>
                    <td>
                      {banner.imageUrl && (
                        <img 
                          src={banner.imageUrl} 
                          alt="Banner" 
                          style={{ width: '80px', height: '50px', objectFit: 'cover', borderRadius: '4px' }}
                        />
                      )}
                    </td>
                    <td>
                      <span className={`badge ${banner.bannerType === 'Home' ? 'badge-primary' : 'badge-success'}`}>
                        {banner.bannerType}
                      </span>
                    </td>
                    <td>{banner.categoryName || '-'}</td>
                    <td>{banner.sortOrder}</td>
                    <td>
                      <span className={`status ${banner.isActive ? 'active' : 'inactive'}`}>
                        {banner.isActive ? 'Hoạt động' : 'Tắt'}
                      </span>
                    </td>
                    <td>
                      <div className="actions">
                        <button 
                          className="btn-edit" 
                          onClick={() => handleEditBanner(banner)}
                        >
                          Sửa
                        </button>
                        <button 
                          className={`btn-toggle ${banner.isActive ? 'btn-deactivate' : 'btn-activate'}`}
                          onClick={() => handleToggleStatus(banner.id)}
                        >
                          {banner.isActive ? 'Tắt' : 'Bật'}
                        </button>
                        <button 
                          className="btn-delete" 
                          onClick={() => handleDeleteBanner(banner.id)}
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>{isEditing ? 'Sửa Banner' : 'Thêm Banner'}</h2>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Ảnh Banner *</label>
                  <div className="image-size-note">
                    <strong>📐 Kích thước banner:</strong>
                    <ul>
                      <li><strong>Kích thước chuẩn:</strong> 1920 x 600 pixels (tỷ lệ 3.2:1)</li>
                      <li><strong>Hiển thị:</strong> Desktop 350px, Tablet 300px, Mobile 250px</li>
                    </ul>
                    <p className="note-text">✅ <strong>Ảnh sẽ tự động được resize về 1920x600px</strong> khi upload. Bạn có thể upload ảnh bất kỳ kích thước nào, hệ thống sẽ tự động crop và resize để vừa khít banner.</p>
                  </div>
                  {!formData.imageUrl && (
                    <p className="form-hint">Chọn ảnh để tự động upload</p>
                  )}
                  <div className="image-upload-section">
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                      onChange={handleFileChange}
                      className="file-input"
                      disabled={uploading}
                    />
                    {uploading && (
                      <div className="uploading-status">Đang xử lý và upload ảnh...</div>
                    )}
                    {imagePreview && (
                      <div className="image-preview">
                        <img src={imagePreview} alt="Preview" />
                        <button
                          type="button"
                          onClick={() => {
                            setImagePreview(null)
                            setSelectedFile(null)
                            setFormData(prev => ({ ...prev, imageUrl: '' }))
                          }}
                          className="btn-remove-image"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                    {formData.imageUrl && !imagePreview && (
                      <div className="image-preview">
                        <img src={formData.imageUrl} alt="Current" />
                        <button
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({ ...prev, imageUrl: '' }))
                          }}
                          className="btn-remove-image"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="form-group">
                  <label>Loại Banner *</label>
                  <select
                    value={formData.bannerType}
                    onChange={(e) => setFormData({ ...formData, bannerType: e.target.value, categoryId: null })}
                    required
                  >
                    <option value="Home">Home</option>
                    <option value="Category">Category</option>
                  </select>
                </div>

                {formData.bannerType === 'Category' && (
                  <div className="form-group">
                    <label>Category *</label>
                    <select
                      value={formData.categoryId || ''}
                      onChange={(e) => setFormData({ ...formData, categoryId: e.target.value ? parseInt(e.target.value) : null })}
                      required
                    >
                      <option value="">Chọn category</option>
                      {getAllCategoriesFlat(categories).map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="form-group">
                  <label>Link URL (khi click vào banner)</label>
                  <input
                    type="url"
                    value={formData.linkUrl}
                    onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Thứ tự hiển thị</label>
                    <input
                      type="number"
                      value={formData.sortOrder}
                      onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
                      min="0"
                    />
                  </div>

                  <div className="form-group">
                    <label>
                      <input
                        type="checkbox"
                        checked={formData.isActive}
                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      />
                      Hoạt động
                    </label>
                  </div>
                </div>

                <div className="modal-actions">
                  <button type="button" className="btn-cancel" onClick={() => setShowModal(false)}>
                    Hủy
                  </button>
                  <button type="submit" className="btn-primary">
                    {isEditing ? 'Cập nhật' : 'Tạo'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {confirmDelete && (
          <ConfirmationModal
            isOpen={!!confirmDelete}
            onClose={() => setConfirmDelete(null)}
            onConfirm={confirmDeleteBanner}
            title="Xác nhận xóa"
            message="Bạn có chắc chắn muốn xóa banner này?"
          />
        )}
      </div>
    </AdminLayout>
  )
}

export default AdminBanners

