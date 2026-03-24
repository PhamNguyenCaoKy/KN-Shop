import React, { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import Portal from '@/components/Portal/Portal'
import './AdminUsers.css'

interface User {
  id: number
  email: string
  username: string
  fullName: string
  phoneNumber?: string
  address?: string
  isActive: boolean
  isAdmin: boolean
  createdAt: string
  updatedAt: string
}

const AdminUsers: React.FC = () => {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [roleFilter, setRoleFilter] = useState<string>('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    fetchUsers()
  }, [currentPage, debouncedSearchTerm, statusFilter, roleFilter])

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm)
    }, 500)
    
    return () => clearTimeout(timer)
  }, [searchTerm])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: '10',
        ...(debouncedSearchTerm && { search: debouncedSearchTerm }),
        ...(statusFilter && { isActive: statusFilter }),
        ...(roleFilter && { role: roleFilter })
      })

      const response = await fetch(`http://localhost:5000/api/admin/users?${params}`, {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch users')
      }
      
      const data = await response.json()
      setUsers(data.users || data)
      setTotalPages(data.totalPages || 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const updateUserStatus = async (userId: number, isActive: boolean) => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/users/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ isActive })
      })
      
      if (!response.ok) {
        throw new Error('Failed to update user status')
      }
      
      fetchUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user status')
    }
  }

  const updateUserRole = async (userId: number, isAdmin: boolean) => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ isAdmin })
      })
      
      if (!response.ok) {
        throw new Error('Failed to update user role')
      }
      
      fetchUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user role')
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
  }

  const statusOptions = [
    { value: '', label: 'Tất cả trạng thái' },
    { value: 'true', label: 'Hoạt động' },
    { value: 'false', label: 'Không hoạt động' }
  ]

  const roleOptions = [
    { value: '', label: 'Tất cả vai trò' },
    { value: 'admin', label: 'Quản trị viên' },
    { value: 'user', label: 'Người dùng' }
  ]

  if (loading) {
    return (
      <AdminLayout>
        <div className="admin-users-loading">
          <div className="loading-spinner"></div>
          <p>Đang tải danh sách người dùng...</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="admin-users">
        <div className="users-header">
          <h2>Quản lý người dùng</h2>
          <div className="users-actions">
            <div className="search-box">
              <input
                type="text"
                placeholder="Tìm kiếm người dùng..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <span className="search-icon">🔍</span>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="status-filter"
            >
              {statusOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="role-filter"
            >
              {roleOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="users-content">
          <div className="users-list">
            <div className="users-table">
               <div className="table-header">
                 <div className="col-id">ID</div>
                 <div className="col-username">Username</div>
                 <div className="col-name">Họ tên</div>
                 <div className="col-status">Trạng thái</div>
                 <div className="col-role">Vai trò</div>
                 <div className="col-actions">Thao tác</div>
               </div>

              <div className="table-body">
                {users.map(user => (
                  <div key={user.id} className="table-row">
                    <div className="col-id">
                      <span className="user-id">#{user.id}</span>
                    </div>
                    <div className="col-username">
                      <span className="user-username">@{user.username}</span>
                    </div>
                    <div className="col-name">
                      <span className="user-name">{user.fullName}</span>
                    </div>
                    <div className="col-status">
                      <span className={`status-badge ${user.isActive ? 'active' : 'inactive'}`}>
                        {user.isActive ? 'Hoạt động' : 'Không hoạt động'}
                      </span>
                    </div>
                    <div className="col-role">
                      <span className={`role-badge ${user.isAdmin ? 'admin' : 'user'}`}>
                        {user.isAdmin ? 'Quản trị viên' : 'Người dùng'}
                      </span>
                    </div>
                    <div className="col-actions">
                      <div className="actions-row">
                        <button
                          className="btn-view"
                          onClick={() => setSelectedUser(user)}
                        >
                          Xem
                        </button>
                        <button
                          className={`btn-toggle-status ${user.isActive ? 'deactivate' : 'activate'}`}
                          onClick={() => updateUserStatus(user.id, !user.isActive)}
                        >
                          {user.isActive ? 'Vô hiệu' : 'Kích hoạt'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="page-btn"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  ←
                </button>
                <span className="page-info">
                  Trang {currentPage} / {totalPages}
                </span>
                <button
                  className="page-btn"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                >
                  →
                </button>
              </div>
            )}
          </div>

          {/* User Detail Modal */}
          {selectedUser && (
            <Portal>
            <div className="user-detail-modal">
              <div className="modal-overlay" onClick={() => setSelectedUser(null)}></div>
              <div className="modal-content">
                <div className="modal-header">
                  <h3>Chi tiết người dùng #{selectedUser.id}</h3>
                  <button
                    className="modal-close"
                    onClick={() => setSelectedUser(null)}
                  >
                    ×
                  </button>
                </div>
                
                <div className="modal-body">
                  <div className="user-info-grid">
                    <div className="info-section">
                      <h4>Thông tin cơ bản</h4>
                      <div className="info-item">
                        <span className="label">ID:</span>
                        <span className="value">#{selectedUser.id}</span>
                      </div>
                      <div className="info-item">
                        <span className="label">Email:</span>
                        <span className="value">{selectedUser.email}</span>
                      </div>
                      <div className="info-item">
                        <span className="label">Username:</span>
                        <span className="value">{selectedUser.username}</span>
                      </div>
                      <div className="info-item">
                        <span className="label">Họ tên:</span>
                        <span className="value">{selectedUser.fullName}</span>
                      </div>
                      <div className="info-item">
                        <span className="label">Số điện thoại:</span>
                        <span className="value">{selectedUser.phoneNumber || 'Chưa có'}</span>
                      </div>
                      <div className="info-item">
                        <span className="label">Địa chỉ:</span>
                        <span className="value">{selectedUser.address || 'Chưa có'}</span>
                      </div>
                    </div>

                    <div className="info-section">
                      <h4>Thông tin tài khoản</h4>
                      <div className="info-item">
                        <span className="label">Trạng thái:</span>
                        <span className={`value status ${selectedUser.isActive ? 'active' : 'inactive'}`}>
                          {selectedUser.isActive ? 'Hoạt động' : 'Không hoạt động'}
                        </span>
                      </div>
                      <div className="info-item">
                        <span className="label">Vai trò:</span>
                        <span className={`value role ${selectedUser.isAdmin ? 'admin' : 'user'}`}>
                          {selectedUser.isAdmin ? 'Quản trị viên' : 'Người dùng'}
                        </span>
                      </div>
                      <div className="info-item">
                        <span className="label">Ngày tạo:</span>
                        <span className="value">{formatDate(selectedUser.createdAt)}</span>
                      </div>
                      <div className="info-item">
                        <span className="label">Cập nhật lần cuối:</span>
                        <span className="value">{formatDate(selectedUser.updatedAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="modal-actions">
                    <button
                      className={`btn-toggle-status ${selectedUser.isActive ? 'deactivate' : 'activate'}`}
                      onClick={() => {
                        updateUserStatus(selectedUser.id, !selectedUser.isActive)
                        setSelectedUser({ ...selectedUser, isActive: !selectedUser.isActive })
                      }}
                    >
                      {selectedUser.isActive ? 'Vô hiệu hóa tài khoản' : 'Kích hoạt tài khoản'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            </Portal>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}

export default AdminUsers
