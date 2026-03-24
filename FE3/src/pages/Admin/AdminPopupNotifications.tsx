import React, { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import ConfirmationModal from '@/components/ConfirmationModal/ConfirmationModal'
import { PopupNotification } from '@/types'
import { useToast } from '@/context/ToastContext'
import './AdminPopupNotifications.css'

const AdminPopupNotifications: React.FC = () => {
  const { showSuccess, showError } = useToast()
  const [popups, setPopups] = useState<PopupNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPopup, setSelectedPopup] = useState<PopupNotification | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    imageUrl: '',
    linkUrl: '',
    isActive: true
  })
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    fetchPopups()
  }, [])

  const fetchPopups = async () => {
    try {
      setLoading(true)
      const response = await fetch('http://localhost:5000/api/admin/popup-notifications', {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch popup notifications')
      }
      
      const data = await response.json()
      setPopups(Array.isArray(data) ? data : [])
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Không thể tải popup notifications')
    } finally {
      setLoading(false)
    }
  }

  const handleAddPopup = () => {
    setSelectedPopup(null)
    setIsEditing(false)
    setFormData({
      imageUrl: '',
      linkUrl: '',
      isActive: true
    })
    setImagePreview(null)
    setSelectedFile(null)
    setShowModal(true)
  }

  const handleEditPopup = (popup: PopupNotification) => {
    setSelectedPopup(popup)
    setIsEditing(true)
    setFormData({
      imageUrl: popup.imageUrl || '',
      linkUrl: popup.linkUrl || '',
      isActive: popup.isActive
    })
    setImagePreview(popup.imageUrl || null)
    setSelectedFile(null)
    setShowModal(true)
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
        setSelectedFile(file)
        
        // Create preview
        const reader = new FileReader()
        reader.onloadend = () => {
          setImagePreview(reader.result as string)
        }
        reader.readAsDataURL(file)

        // Auto upload
        await uploadFile(file)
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
    
    if (!formData.imageUrl) {
      showError('Vui lòng chọn ảnh')
      return
    }
    
    try {
      const url = isEditing 
        ? `http://localhost:5000/api/admin/popup-notifications/${selectedPopup?.id}`
        : 'http://localhost:5000/api/admin/popup-notifications'
      
      const method = isEditing ? 'PUT' : 'POST'
      
      const requestData = {
        imageUrl: formData.imageUrl,
        linkUrl: formData.linkUrl || null,
        isActive: formData.isActive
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
        throw new Error(`Failed to ${isEditing ? 'update' : 'create'} popup notification`)
      }
      
      showSuccess(isEditing ? 'Cập nhật popup notification thành công!' : 'Tạo popup notification thành công!')
      if (!isEditing && formData.isActive) {
        showSuccess('Popup mới đã được kích hoạt. Các popup khác đã tự động tắt.')
      }
      setShowModal(false)
      fetchPopups()
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
    }
  }

  const handleToggleStatus = async (popupId: number) => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/popup-notifications/${popupId}/toggle-status`, {
        method: 'PATCH',
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to toggle popup notification status')
      }
      
      showSuccess('Cập nhật trạng thái popup notification thành công!')
      fetchPopups()
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái')
    }
  }

  const handleDeletePopup = (popupId: number) => {
    setConfirmDelete(popupId)
  }

  const confirmDeletePopup = async () => {
    if (!confirmDelete) return
    
    try {
      const response = await fetch(`http://localhost:5000/api/admin/popup-notifications/${confirmDelete}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to delete popup notification')
      }
      
      showSuccess('Xóa popup notification thành công!')
      setConfirmDelete(null)
      fetchPopups()
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Không thể xóa popup notification')
    }
  }

  return (
    <AdminLayout>
      <div className="admin-popup-notifications">
        <div className="admin-header">
          <h1>Quản lý Popup Thông báo</h1>
          <button className="btn-primary" onClick={handleAddPopup}>
            + Thêm Popup
          </button>
        </div>

        {loading ? (
          <div className="loading">Đang tải...</div>
        ) : popups.length === 0 ? (
          <div className="empty-state">
            <p>Chưa có popup notification nào</p>
          </div>
        ) : (
          <div className="popups-table">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Ảnh</th>
                  <th>Link URL</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {popups.map((popup) => (
                  <tr key={popup.id}>
                    <td>{popup.id}</td>
                    <td>
                      {popup.imageUrl && (
                        <img 
                          src={popup.imageUrl} 
                          alt="Popup" 
                          style={{ width: '80px', height: '50px', objectFit: 'cover', borderRadius: '4px' }}
                        />
                      )}
                    </td>
                    <td>{popup.linkUrl || '-'}</td>
                    <td>
                      <span className={`status ${popup.isActive ? 'active' : 'inactive'}`}>
                        {popup.isActive ? 'Hoạt động' : 'Tắt'}
                      </span>
                    </td>
                    <td>
                      <div className="actions">
                        <button 
                          className="btn-edit" 
                          onClick={() => handleEditPopup(popup)}
                        >
                          Sửa
                        </button>
                        <button 
                          className={`btn-toggle ${popup.isActive ? 'btn-deactivate' : 'btn-activate'}`}
                          onClick={() => handleToggleStatus(popup.id)}
                        >
                          {popup.isActive ? 'Tắt' : 'Bật'}
                        </button>
                        <button 
                          className="btn-delete" 
                          onClick={() => handleDeletePopup(popup.id)}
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
              <h2>{isEditing ? 'Sửa Popup Notification' : 'Thêm Popup Notification'}</h2>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Ảnh Popup *</label>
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
                      <div className="uploading-status">Đang upload ảnh...</div>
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
                  <label>Link URL (khi click vào popup)</label>
                  <input
                    type="url"
                    value={formData.linkUrl}
                    onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                    placeholder="https://example.com"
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
            onConfirm={confirmDeletePopup}
            title="Xác nhận xóa"
            message="Bạn có chắc chắn muốn xóa popup notification này?"
            type="danger"
          />
        )}
      </div>
    </AdminLayout>
  )
}

export default AdminPopupNotifications

