import { useState, useEffect } from 'react'
import { getRooms, getRoomsByHouse, createRoom, updateRoom, deleteRoom } from '../services/rooms'
import { getHouses } from '../services/houses'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Modal from '../components/ui/Modal'
import Table from '../components/ui/Table'
import { formatDate, formatCurrency } from '../utils/helpers'

function Rooms() {
  const [rooms, setRooms] = useState([])
  const [houses, setHouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState(null)
  const [selectedHouse, setSelectedHouse] = useState('all')
  const [formData, setFormData] = useState({
    name: '',
    house_id: '',
    monthly_rate: '',
    status: 'available',
  })
  const [error, setError] = useState('')

  useEffect(() => {
    loadHouses()
    loadRooms()
  }, [])

  useEffect(() => {
    if (selectedHouse === 'all') {
      loadRooms()
    } else {
      loadRoomsByHouse()
    }
  }, [selectedHouse])

  const loadHouses = async () => {
    try {
      const data = await getHouses()
      setHouses(data)
    } catch (error) {
      console.error('Failed to load houses:', error)
    }
  }

  const loadRooms = async () => {
    try {
      setLoading(true)
      const data = await getRooms()
      setRooms(data)
    } catch (error) {
      setError('Failed to load rooms')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const loadRoomsByHouse = async () => {
    try {
      setLoading(true)
      const data = await getRoomsByHouse(selectedHouse)
      setRooms(data)
    } catch (error) {
      setError('Failed to load rooms')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = (room = null) => {
    if (room) {
      setEditingRoom(room)
      setFormData({
        name: room.name || '',
        house_id: room.house_id || '',
        monthly_rate: room.monthly_rate || '',
        status: room.status || 'available',
      })
    } else {
      setEditingRoom(null)
      setFormData({
        name: '',
        house_id: selectedHouse !== 'all' ? selectedHouse : '',
        monthly_rate: '',
        status: 'available',
      })
    }
    setIsModalOpen(true)
    setError('')
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingRoom(null)
    setFormData({
      name: '',
      house_id: '',
      monthly_rate: '',
      status: 'available',
    })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      const data = {
        ...formData,
        monthly_rate: parseFloat(formData.monthly_rate) || 0,
      }

      if (editingRoom) {
        await updateRoom(editingRoom.id, data)
      } else {
        await createRoom(data)
      }
      handleCloseModal()
      if (selectedHouse === 'all') {
        loadRooms()
      } else {
        loadRoomsByHouse()
      }
    } catch (error) {
      setError(error.message || 'Failed to save room')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this room?')) return

    try {
      await deleteRoom(id)
      if (selectedHouse === 'all') {
        loadRooms()
      } else {
        loadRoomsByHouse()
      }
    } catch (error) {
      setError('Failed to delete room')
      console.error(error)
    }
  }

  const getStatusBadge = (status) => {
    return status === 'available' ? (
      <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
        Available
      </span>
    ) : (
      <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
        Rented
      </span>
    )
  }

  const columns = [
    { key: 'name', label: 'Room Name' },
    {
      key: 'houses',
      label: 'House',
      render: (value) => (value ? `${value.name} - ${value.address}` : '-'),
    },
    { key: 'monthly_rate', label: 'Monthly Rate', render: (value) => formatCurrency(value) },
    { key: 'status', label: 'Status', render: (value) => getStatusBadge(value) },
    { key: 'created_at', label: 'Created', render: (value) => formatDate(value) },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Rooms</h1>
        <Button onClick={() => handleOpenModal()}>Add Room</Button>
      </div>

      {/* Filter by House */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Filter by House</label>
        <select
          className="input-field"
          value={selectedHouse}
          onChange={(e) => setSelectedHouse(e.target.value)}
        >
          <option value="all">All Houses</option>
          {houses.map((house) => (
            <option key={house.id} value={house.id}>
              {house.name} - {house.address}
            </option>
          ))}
        </select>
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
          data={rooms}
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
        title={editingRoom ? 'Edit Room' : 'Add Room'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <Input
            label="Room Name *"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">House *</label>
            <select
              className="input-field"
              value={formData.house_id}
              onChange={(e) => setFormData({ ...formData, house_id: e.target.value })}
              required
            >
              <option value="">Select a house</option>
              {houses.map((house) => (
                <option key={house.id} value={house.id}>
                  {house.name} - {house.address}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Monthly Rate *"
            type="number"
            step="0.01"
            value={formData.monthly_rate}
            onChange={(e) => setFormData({ ...formData, monthly_rate: e.target.value })}
            required
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status *</label>
            <select
              className="input-field"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              required
            >
              <option value="available">Available</option>
              <option value="rented">Rented</option>
            </select>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="secondary" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button type="submit">{editingRoom ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default Rooms

