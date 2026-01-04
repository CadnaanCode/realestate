import { useState, useEffect } from 'react'
import { getRents, createRent, updateRent, deleteRent, endRent } from '../services/rents'
import { getRooms } from '../services/rooms'
import { getCustomers } from '../services/customers'
import { getRentPaymentSummary } from '../services/payments'
import { uploadDocument, getDocumentsByRent, deleteDocument } from '../services/documents'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Modal from '../components/ui/Modal'
import Table from '../components/ui/Table'
import { formatDate, formatCurrency, calculateMonths, validateRentDuration, calculateEndDate, calculateTotalRent } from '../utils/helpers'

function Rents() {
  const [rents, setRents] = useState([])
  const [rooms, setRooms] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDocumentModalOpen, setIsDocumentModalOpen] = useState(false)
  const [editingRent, setEditingRent] = useState(null)
  const [selectedRentForDocs, setSelectedRentForDocs] = useState(null)
  const [documents, setDocuments] = useState([])
  const [formData, setFormData] = useState({
    room_id: '',
    customer_id: '',
    start_date: '',
    end_date: '',
    rent_period_months: '',
    total_rent_amount: '',
    guarantor_name: '',
    guarantor_phone: '',
    reference_name: '',
    reference_phone: '',
  })
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [documentFile, setDocumentFile] = useState(null)
  const [documentType, setDocumentType] = useState('pdf')
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const [error, setError] = useState('')
  const [isEndRentModalOpen, setIsEndRentModalOpen] = useState(false)
  const [rentToEnd, setRentToEnd] = useState(null)
  const [leaveDate, setLeaveDate] = useState('')
  const [unpaidAmount, setUnpaidAmount] = useState(0)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [rentsData, roomsData, customersData] = await Promise.all([
        getRents(),
        getRooms(),
        getCustomers(),
      ])
      setRents(rentsData)
      // Show all rooms, but filter available ones for new rent creation
      setRooms(roomsData)
      setCustomers(customersData)
    } catch (error) {
      setError('Failed to load data')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = (rent = null) => {
    if (rent) {
      setEditingRent(rent)
      const room = rooms.find((r) => r.id === rent.room_id)
      setSelectedRoom(room)
      setFormData({
        room_id: rent.room_id || '',
        customer_id: rent.customer_id || '',
        start_date: rent.start_date ? rent.start_date.split('T')[0] : '',
        end_date: rent.end_date ? rent.end_date.split('T')[0] : '',
        rent_period_months: rent.rent_period_months || '',
        total_rent_amount: rent.total_rent_amount || '',
        guarantor_name: rent.guarantor_name || '',
        guarantor_phone: rent.guarantor_phone || '',
        reference_name: rent.reference_name || '',
        reference_phone: rent.reference_phone || '',
      })
    } else {
      setEditingRent(null)
      setSelectedRoom(null)
      setFormData({
        room_id: '',
        customer_id: '',
        start_date: '',
        end_date: '',
        rent_period_months: '',
        total_rent_amount: '',
        guarantor_name: '',
        guarantor_phone: '',
        reference_name: '',
        reference_phone: '',
      })
    }
    setIsModalOpen(true)
    setError('')
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingRent(null)
    setSelectedRoom(null)
    setFormData({
      room_id: '',
      customer_id: '',
      start_date: '',
      end_date: '',
      rent_period_months: '',
      total_rent_amount: '',
      guarantor_name: '',
      guarantor_phone: '',
      reference_name: '',
      reference_phone: '',
    })
    setError('')
  }

  // Handle room selection change
  const handleRoomChange = (roomId) => {
    const room = rooms.find((r) => r.id === roomId)
    setSelectedRoom(room)
    setFormData({ ...formData, room_id: roomId })
    
    // Recalculate total rent if period is set
    if (formData.rent_period_months && room) {
      const total = calculateTotalRent(room.monthly_rate, formData.rent_period_months)
      setFormData({ ...formData, room_id: roomId, total_rent_amount: total.toFixed(2) })
    }
  }

  // Handle start date change - auto calculate end date
  const handleStartDateChange = (date) => {
    setFormData({ ...formData, start_date: date })
    if (formData.rent_period_months && date) {
      const endDate = calculateEndDate(date, parseInt(formData.rent_period_months))
      if (endDate) {
        setFormData({ ...formData, start_date: date, end_date: endDate })
      }
    }
  }

  // Handle rent period change - auto calculate end date and total rent
  const handleRentPeriodChange = (months) => {
    setFormData({ ...formData, rent_period_months: months })
    
    // Calculate end date
    if (formData.start_date && months) {
      const endDate = calculateEndDate(formData.start_date, parseInt(months))
      if (endDate) {
        setFormData({ ...formData, rent_period_months: months, end_date: endDate })
      }
    }
    
    // Calculate total rent
    if (selectedRoom && months) {
      const total = calculateTotalRent(selectedRoom.monthly_rate, parseInt(months))
      setFormData({ ...formData, rent_period_months: months, total_rent_amount: total.toFixed(2) })
    }
  }

  const handleOpenDocumentModal = async (rent) => {
    setSelectedRentForDocs(rent)
    try {
      const docs = await getDocumentsByRent(rent.id)
      setDocuments(docs)
    } catch (error) {
      console.error('Failed to load documents:', error)
    }
    setIsDocumentModalOpen(true)
  }

  const handleCloseDocumentModal = () => {
    setIsDocumentModalOpen(false)
    setSelectedRentForDocs(null)
    setDocuments([])
    setDocumentFile(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Validate required fields
    if (!formData.rent_period_months || parseInt(formData.rent_period_months) < 1) {
      setError('Please select a valid rent duration (minimum 1 month)')
      return
    }

    if (!formData.start_date) {
      setError('Please select a start date')
      return
    }

    // Validate rent duration
    if (!validateRentDuration(formData.start_date, formData.end_date)) {
      setError('Rent duration must be at least one month')
      return
    }

    try {
      const data = {
        ...formData,
        rent_period_months: parseInt(formData.rent_period_months),
        total_rent_amount: formData.total_rent_amount ? parseFloat(formData.total_rent_amount) : null,
      }

      if (editingRent) {
        await updateRent(editingRent.id, data)
      } else {
        // Check if room is available
        if (!selectedRoom || selectedRoom.status !== 'available') {
          setError('Selected room is not available')
          return
        }

        const newRent = await createRent(data)
        // Room status is automatically updated by database trigger
      }
      handleCloseModal()
      loadData()
    } catch (error) {
      setError(error.message || 'Failed to save rent')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this rent?')) return

    try {
      await deleteRent(id)
      // Room status is automatically updated by database trigger
      loadData()
    } catch (error) {
      setError('Failed to delete rent')
      console.error(error)
    }
  }

  const handleOpenEndRentModal = async (rent) => {
    if (rent.status !== 'active') {
      setError('Only active rents can be ended')
      return
    }

    setRentToEnd(rent)
    setLeaveDate(new Date().toISOString().split('T')[0])

    // Calculate unpaid amount
    try {
      const summary = await getRentPaymentSummary(rent.id)
      setUnpaidAmount(summary.unpaid || 0)
    } catch (error) {
      console.error('Failed to get payment summary:', error)
      setUnpaidAmount(0)
    }

    setIsEndRentModalOpen(true)
  }

  const handleCloseEndRentModal = () => {
    setIsEndRentModalOpen(false)
    setRentToEnd(null)
    setLeaveDate('')
    setUnpaidAmount(0)
    setError('')
  }

  const handleEndRent = async () => {
    if (!rentToEnd) return

    // Validate leave date
    if (!leaveDate) {
      setError('Please select a leave date')
      return
    }

    if (rentToEnd.start_date && leaveDate < rentToEnd.start_date.split('T')[0]) {
      setError('Leave date cannot be before start date')
      return
    }

    // Warn if there's unpaid amount
    if (unpaidAmount > 0) {
      const proceed = window.confirm(
        `Warning: There is an unpaid amount of ${formatCurrency(unpaidAmount)}. ` +
        `Are you sure you want to end this rent?`
      )
      if (!proceed) return
    }

    try {
      await endRent(rentToEnd.id, leaveDate)
      handleCloseEndRentModal()
      loadData()
    } catch (error) {
      setError(error.message || 'Failed to end rent')
      console.error(error)
    }
  }

  const handleUploadDocument = async () => {
    if (!documentFile || !selectedRentForDocs) return

    setUploading(true)
    setUploadStatus('')
    setError('')

    try {
      await uploadDocument(documentFile, selectedRentForDocs.id, documentType)
      const docs = await getDocumentsByRent(selectedRentForDocs.id)
      setDocuments(docs)
      setDocumentFile(null)
      setUploadStatus('success')
      setTimeout(() => setUploadStatus(''), 3000)
    } catch (error) {
      setError('Failed to upload document: ' + (error.message || 'Unknown error'))
      setUploadStatus('error')
      console.error('Upload error:', error)
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteDocument = async (docId, filePath) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return

    try {
      await deleteDocument(docId, filePath)
      const docs = await getDocumentsByRent(selectedRentForDocs.id)
      setDocuments(docs)
    } catch (error) {
      setError('Failed to delete document')
      console.error(error)
    }
  }

  const months = formData.rent_period_months || (formData.start_date && formData.end_date
    ? calculateMonths(formData.start_date, formData.end_date)
    : 0)

  const columns = [
    {
      key: 'rooms',
      label: 'Room',
      render: (value) => (value ? `${value.name} (${value.houses?.name})` : '-'),
    },
    {
      key: 'customers',
      label: 'Customer',
      render: (value) => (value ? `${value.name} (${value.phone})` : '-'),
    },
    { key: 'start_date', label: 'Start Date', render: (value) => formatDate(value) },
    { key: 'end_date', label: 'End Date', render: (value) => formatDate(value) },
    {
      key: 'status',
      label: 'Status',
      render: (value) => {
        if (value === 'active') {
          return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Active</span>
        } else if (value === 'completed') {
          return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">Completed</span>
        } else if (value === 'cancelled') {
          return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">Cancelled</span>
        }
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">{value || 'Unknown'}</span>
      },
    },
    {
      key: 'total_rent_amount',
      label: 'Total Rent',
      render: (value) => formatCurrency(value || 0),
    },
    { key: 'created_at', label: 'Created', render: (value) => formatDate(value) },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Rents</h1>
        <Button onClick={() => handleOpenModal()}>Add Rent</Button>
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
          data={rents}
          actions={(row) => (
            <>
              {row.status === 'active' && (
                <Button variant="secondary" onClick={() => handleOpenEndRentModal(row)}>
                  End Rent
                </Button>
              )}
              <Button variant="secondary" onClick={() => handleOpenModal(row)}>
                Edit
              </Button>
              <Button variant="secondary" onClick={() => handleOpenDocumentModal(row)}>
                Documents
              </Button>
              <Button variant="danger" onClick={() => handleDelete(row.id)}>
                Delete
              </Button>
            </>
          )}
        />
      )}

      {/* Rent Modal */}
      <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={editingRent ? 'Edit Rent' : 'Add Rent'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Room *</label>
              <select
                className="input-field"
                value={formData.room_id}
                onChange={(e) => handleRoomChange(e.target.value)}
                required
                disabled={!!editingRent}
              >
                <option value="">Select a room</option>
                {rooms
                  .filter((room) => !editingRent && room.status === 'available')
                  .map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name} - {room.houses?.name} ({formatCurrency(room.monthly_rate)}/month)
                      {room.status !== 'available' && ' [Not Available]'}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Customer *</label>
              <select
                className="input-field"
                value={formData.customer_id}
                onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
                required
              >
                <option value="">Select a customer</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name} - {customer.phone}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Start Date *"
              type="date"
              value={formData.start_date}
              onChange={(e) => handleStartDateChange(e.target.value)}
              required
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rent Duration (Months) *
              </label>
              <select
                className="input-field"
                value={formData.rent_period_months}
                onChange={(e) => handleRentPeriodChange(e.target.value)}
                required
              >
                <option value="">Select duration</option>
                <option value="1">1 Month</option>
                <option value="3">3 Months</option>
                <option value="4">4 Months</option>
                <option value="5">5 Months</option>
                <option value="6">6 Months</option>
                <option value="12">12 Months (1 Year)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="End Date *"
              type="date"
              value={formData.end_date}
              onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
              required
              readOnly={!!formData.rent_period_months && !!formData.start_date}
              className={formData.rent_period_months && formData.start_date ? 'bg-gray-100' : ''}
            />

            <Input
              label="Total Rent Amount"
              type="number"
              step="0.01"
              value={formData.total_rent_amount}
              readOnly
              className="bg-gray-100"
            />
          </div>

          {months > 0 && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-700">
                <strong>Duration:</strong> {months} month{months !== 1 ? 's' : ''}
                {selectedRoom && (
                  <>
                    {' '}• <strong>Monthly Rate:</strong> {formatCurrency(selectedRoom.monthly_rate)}
                    {formData.total_rent_amount && (
                      <> • <strong>Total:</strong> {formatCurrency(formData.total_rent_amount)}</>
                    )}
                  </>
                )}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Guarantor Name *"
              value={formData.guarantor_name}
              onChange={(e) => setFormData({ ...formData, guarantor_name: e.target.value })}
              required
            />

            <Input
              label="Guarantor Phone *"
              type="tel"
              value={formData.guarantor_phone}
              onChange={(e) => setFormData({ ...formData, guarantor_phone: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Reference Name *"
              value={formData.reference_name}
              onChange={(e) => setFormData({ ...formData, reference_name: e.target.value })}
              required
            />

            <Input
              label="Reference Phone *"
              type="tel"
              value={formData.reference_phone}
              onChange={(e) => setFormData({ ...formData, reference_phone: e.target.value })}
              required
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="secondary" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button type="submit">{editingRent ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>

      {/* Documents Modal */}
      <Modal
        isOpen={isDocumentModalOpen}
        onClose={handleCloseDocumentModal}
        title="Rent Documents"
        size="lg"
      >
        <div className="space-y-4">
          {/* Upload Section */}
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Document Type *
                </label>
                <select
                  className="input-field"
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  required
                >
                  <option value="pdf">PDF</option>
                  <option value="image">Image (JPG/PNG)</option>
                  <option value="doc">DOC/DOCX</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select File *
                </label>
                <input
                  type="file"
                  className="input-field"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => setDocumentFile(e.target.files[0])}
                  required
                />
                <p className="mt-1 text-xs text-gray-500">
                  Supported: PDF, JPG, PNG, DOC, DOCX
                </p>
              </div>

              {uploadStatus === 'success' && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                  Document uploaded successfully!
                </div>
              )}

              {uploadStatus === 'error' && error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  {error}
                </div>
              )}

              <Button onClick={handleUploadDocument} disabled={!documentFile || uploading}>
                {uploading ? 'Uploading...' : 'Upload Document'}
              </Button>
            </div>
          </div>

          {/* Documents List */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Uploaded Documents</h3>
            {documents.length === 0 ? (
              <p className="text-gray-500">No documents uploaded</p>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{doc.file_name}</p>
                      <p className="text-sm text-gray-500">{doc.file_type?.toUpperCase() || 'UNKNOWN'}</p>
                    </div>
                    <div className="flex space-x-2">
                      <a
                        href={doc.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary text-sm"
                      >
                        View
                      </a>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDeleteDocument(doc.id, doc.file_url)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-4">
            <Button variant="secondary" onClick={handleCloseDocumentModal}>
              Close
            </Button>
          </div>
        </div>
      </Modal>

      {/* End Rent Modal */}
      <Modal
        isOpen={isEndRentModalOpen}
        onClose={handleCloseEndRentModal}
        title="End Rent / Customer Leave"
        size="md"
      >
        {rentToEnd && (
          <div className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            <div className="p-4 bg-gray-50 rounded-lg">
              <h3 className="font-semibold mb-2">Rent Information</h3>
              <div className="space-y-1 text-sm">
                <p>
                  <strong>Room:</strong> {rentToEnd.rooms?.name} ({rentToEnd.rooms?.houses?.name})
                </p>
                <p>
                  <strong>Customer:</strong> {rentToEnd.customers?.name} ({rentToEnd.customers?.phone})
                </p>
                <p>
                  <strong>Start Date:</strong> {formatDate(rentToEnd.start_date)}
                </p>
                <p>
                  <strong>Original End Date:</strong> {formatDate(rentToEnd.end_date)}
                </p>
                <p>
                  <strong>Total Rent:</strong> {formatCurrency(rentToEnd.total_rent_amount || 0)}
                </p>
                {unpaidAmount > 0 && (
                  <p className="text-red-600 font-semibold">
                    <strong>Unpaid Amount:</strong> {formatCurrency(unpaidAmount)}
                  </p>
                )}
              </div>
            </div>

            <Input
              label="Leave Date *"
              type="date"
              value={leaveDate}
              onChange={(e) => setLeaveDate(e.target.value)}
              required
              min={rentToEnd.start_date ? rentToEnd.start_date.split('T')[0] : undefined}
            />

            {unpaidAmount > 0 && (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>Warning:</strong> There is an unpaid amount of {formatCurrency(unpaidAmount)}.
                  The rent will be marked as completed, but the payment balance will remain.
                </p>
              </div>
            )}

            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong> Ending this rent will:
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>Mark the rent as "Completed"</li>
                  <li>Update the room status to "Available"</li>
                  <li>Set the end date to the selected leave date</li>
                  <li>Allow the room to be rented to another customer</li>
                </ul>
              </p>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <Button type="button" variant="secondary" onClick={handleCloseEndRentModal}>
                Cancel
              </Button>
              <Button type="button" variant="danger" onClick={handleEndRent}>
                End Rent
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default Rents

