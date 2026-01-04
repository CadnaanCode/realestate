import { useState, useEffect } from 'react'
import { getHouses, createHouse, updateHouse, deleteHouse } from '../services/houses'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Modal from '../components/ui/Modal'
import Table from '../components/ui/Table'
import { formatDate, formatCurrency } from '../utils/helpers'

function Houses() {
  const [houses, setHouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingHouse, setEditingHouse] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    amount: '',
    description: '',
  })
  const [error, setError] = useState('')

  useEffect(() => {
    loadHouses()
  }, [])

  const loadHouses = async () => {
    try {
      setLoading(true)
      const data = await getHouses()
      setHouses(data)
    } catch (error) {
      setError('Failed to load houses')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = (house = null) => {
    if (house) {
      setEditingHouse(house)
      setFormData({
        name: house.name || '',
        address: house.address || '',
        amount: house.amount || '',
        description: house.description || '',
      })
    } else {
      setEditingHouse(null)
      setFormData({
        name: '',
        address: '',
        amount: '',
        description: '',
      })
    }
    setIsModalOpen(true)
    setError('')
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingHouse(null)
    setFormData({
      name: '',
      address: '',
      amount: '',
      description: '',
    })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      const data = {
        ...formData,
        amount: parseFloat(formData.amount) || 0,
      }

      if (editingHouse) {
        await updateHouse(editingHouse.id, data)
      } else {
        await createHouse(data)
      }
      handleCloseModal()
      loadHouses()
    } catch (error) {
      setError(error.message || 'Failed to save house')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this house?')) return

    try {
      await deleteHouse(id)
      loadHouses()
    } catch (error) {
      setError('Failed to delete house')
      console.error(error)
    }
  }

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'address', label: 'Address' },
    { key: 'amount', label: 'Amount', render: (value) => formatCurrency(value) },
    { key: 'description', label: 'Description', render: (value) => value || '-' },
    { key: 'created_at', label: 'Created', render: (value) => formatDate(value) },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Houses</h1>
        <Button onClick={() => handleOpenModal()}>Add House</Button>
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
          data={houses}
          actions={(row) => (
            <>
              <Button variant="secondary" onClick={() => handleOpenModal(row)}>
                Edit
              </Button>
              <Button variant="danger" onClick={() => handleDelete(row.id)}>
                Delete
              </Button>
            </>
          )}
        />
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingHouse ? 'Edit House' : 'Add House'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <Input
            label="Name *"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />

          <Input
            label="Address *"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            required
          />

          <Input
            label="Amount *"
            type="number"
            step="0.01"
            value={formData.amount}
            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
            required
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              className="input-field"
              rows="4"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="secondary" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button type="submit">{editingHouse ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default Houses

