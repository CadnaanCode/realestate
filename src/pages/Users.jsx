import { useState, useEffect } from 'react'
import { getUsers, createUser, updateUser, deleteUser, disableUser, enableUser } from '../services/users'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Modal from '../components/ui/Modal'
import Table from '../components/ui/Table'
import { formatDate } from '../utils/helpers'

function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    role: 'staff',
    status: 'active',
  })

  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getUsers()
      setUsers(data || [])
    } catch (error) {
      const errorMessage = error.message || 'Failed to load users'
      setError(errorMessage)
      console.error('Error loading users:', error)
      
      // If it's a permission error, provide helpful message
      if (errorMessage.includes('permission') || errorMessage.includes('policy') || errorMessage.includes('RLS')) {
        setError('Access denied. You need admin role to view users. Please ensure your user account exists in the users table with role="admin" and status="active".')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = (user = null) => {
    if (user) {
      setEditingUser(user)
      setFormData({
        full_name: user.full_name || '',
        email: user.email || '',
        role: user.role || 'staff',
        status: user.status || 'active',
      })
    } else {
      setEditingUser(null)
      setFormData({
        full_name: '',
        email: '',
        role: 'staff',
        status: 'active',
      })
    }
    setIsModalOpen(true)
    setError('')
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingUser(null)
    setFormData({
      full_name: '',
      email: '',
      role: 'staff',
      status: 'active',
    })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Validate
    if (!formData.full_name.trim()) {
      setError('Full name is required')
      return
    }

    if (editingUser) {
      // Update existing user
      if (!formData.email.trim()) {
        setError('Email is required')
        return
      }

      try {
        await updateUser(editingUser.id, formData)
        handleCloseModal()
        loadUsers()
      } catch (error) {
        setError(error.message || 'Failed to update user')
        console.error(error)
      }
    } else {
      // Create new user
      if (!formData.email.trim()) {
        setError('Email is required')
        return
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(formData.email)) {
        setError('Please enter a valid email address')
        return
      }

      try {
        await createUser(formData)
        handleCloseModal()
        loadUsers()
        alert('User created successfully! An invitation email has been sent.')
      } catch (error) {
        setError(error.message || 'Failed to create user')
        console.error(error)
      }
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) return

    try {
      await deleteUser(id)
      loadUsers()
    } catch (error) {
      setError('Failed to delete user')
      console.error(error)
    }
  }

  const handleToggleStatus = async (user) => {
    try {
      if (user.status === 'active') {
        await disableUser(user.id)
      } else {
        await enableUser(user.id)
      }
      loadUsers()
    } catch (error) {
      setError('Failed to update user status')
      console.error(error)
    }
  }

  const columns = [
    {
      key: 'full_name',
      label: 'Full Name',
      render: (value) => value || '-',
    },
    {
      key: 'email',
      label: 'Email',
      render: (value) => value || '-',
    },
    {
      key: 'role',
      label: 'Role',
      render: (value) => {
        if (value === 'admin') {
          return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">Admin</span>
        }
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">Staff</span>
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => {
        if (value === 'active') {
          return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Active</span>
        }
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">Disabled</span>
      },
    },
    {
      key: 'created_at',
      label: 'Created',
      render: (value) => formatDate(value),
    },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Users</h1>
        <Button onClick={() => handleOpenModal()}>Add User</Button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <Table
          columns={columns}
          data={users}
          actions={(row) => (
            <>
              <Button variant="secondary" onClick={() => handleOpenModal(row)}>
                Edit
              </Button>
              <Button
                variant="secondary"
                onClick={() => handleToggleStatus(row)}
              >
                {row.status === 'active' ? 'Disable' : 'Enable'}
              </Button>
              <Button variant="danger" onClick={() => handleDelete(row.id)}>
                Delete
              </Button>
            </>
          )}
        />
      )}

      {/* User Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingUser ? 'Edit User' : 'Add User'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <Input
            label="Full Name *"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            required
          />

          <Input
            label="Email *"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
            disabled={!!editingUser}
            className={editingUser ? 'bg-gray-100' : ''}
          />

          {editingUser && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm">
              <p>Email cannot be changed. It is tied to the authentication system.</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Role *</label>
            <select
              className="input-field"
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              required
            >
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {editingUser && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status *</label>
              <select
                className="input-field"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                required
              >
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>
          )}

          {!editingUser && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm">
              <p className="font-semibold mb-1">Note:</p>
              <p>
                A new user account will be created and an invitation email will be sent.
                The user will need to set their password via the email link.
              </p>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="secondary" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button type="submit">{editingUser ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default Users

