import { useState, useEffect, useCallback } from 'react'
import { getPayments, createPayment, updatePayment, deletePayment, getRentPaymentSummary } from '../services/payments'
import { getActiveRentsByCustomer } from '../services/rents'
import { getCustomers } from '../services/customers'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Modal from '../components/ui/Modal'
import Table from '../components/ui/Table'
import { formatDate, formatCurrency } from '../utils/helpers'

function Payments() {
  const [payments, setPayments] = useState([])
  const [customers, setCustomers] = useState([])
  const [activeRents, setActiveRents] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState(null)
  const [loadingBalance, setLoadingBalance] = useState(false)
  
  // Separate state for customer and rent to prevent reset
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [selectedRentId, setSelectedRentId] = useState('')
  
  const [formData, setFormData] = useState({
    customer_id: '',
    rent_id: '',
    amount: '',
    payment_date: '',
    method: 'cash',
    note: '',
  })
  const [balanceInfo, setBalanceInfo] = useState({
    totalRent: 0,
    totalPaid: 0,
    unpaidAmount: 0,
    isFullyPaid: false,
  })
  const [error, setError] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [paymentsData, customersData] = await Promise.all([
        getPayments(),
        getCustomers(),
      ])
      setPayments(paymentsData)
      setCustomers(customersData)
    } catch (error) {
      setError('Failed to load data')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  // Fetch active rents when customer changes
  useEffect(() => {
    if (!isModalOpen || !selectedCustomerId) {
      setActiveRents([])
      setSelectedRentId('')
      return
    }

    const fetchActiveRents = async () => {
      try {
        setLoadingBalance(true)
        setError('')
        const rents = await getActiveRentsByCustomer(selectedCustomerId)
        setActiveRents(rents)

        if (rents.length === 0) {
          setError('This customer has no active rent')
          setSelectedRentId('')
          setBalanceInfo({ totalRent: 0, totalPaid: 0, unpaidAmount: 0, isFullyPaid: false })
        } else {
          // Auto-select the first active rent
          setSelectedRentId(rents[0].id)
        }
      } catch (error) {
        setError('Failed to load active rents for this customer')
        console.error('Error fetching active rents:', error)
        setActiveRents([])
        setSelectedRentId('')
      } finally {
        setLoadingBalance(false)
      }
    }

    fetchActiveRents()
  }, [selectedCustomerId, isModalOpen])

  // Fetch balance when rent changes
  useEffect(() => {
    if (!isModalOpen || !selectedRentId) {
      setBalanceInfo({ totalRent: 0, totalPaid: 0, unpaidAmount: 0, isFullyPaid: false })
      return
    }

    const fetchBalance = async () => {
      try {
        setLoadingBalance(true)
        const summary = await getRentPaymentSummary(selectedRentId)
        setBalanceInfo(summary)
      } catch (error) {
        setError('Failed to calculate payment balance')
        console.error('Error fetching balance:', error)
        setBalanceInfo({ totalRent: 0, totalPaid: 0, unpaidAmount: 0, isFullyPaid: false })
      } finally {
        setLoadingBalance(false)
      }
    }

    fetchBalance()
  }, [selectedRentId, isModalOpen])

  // Sync selectedCustomerId and selectedRentId with formData
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      customer_id: selectedCustomerId,
      rent_id: selectedRentId,
    }))
  }, [selectedCustomerId, selectedRentId])

  // Handle customer selection - ONLY update state, no async operations
  const handleCustomerChange = useCallback((customerId) => {
    setSelectedCustomerId(customerId)
    // Reset rent when customer changes
    setSelectedRentId('')
    // Clear error when customer changes
    setError('')
  }, [])

  // Handle rent selection - ONLY update state, no async operations
  const handleRentChange = useCallback((rentId) => {
    setSelectedRentId(rentId)
    // Clear error when rent changes
    setError('')
  }, [])

  // Handle payment amount change - validate
  const handleAmountChange = (amount) => {
    const paymentAmount = parseFloat(amount) || 0
    setFormData(prev => ({ ...prev, amount }))

    if (paymentAmount > balanceInfo.unpaidAmount) {
      setError(`Payment amount cannot exceed unpaid balance of ${formatCurrency(balanceInfo.unpaidAmount)}`)
    } else {
      setError('')
    }
  }

  const handleOpenModal = (payment = null) => {
    if (payment) {
      setEditingPayment(payment)
      const customerId = payment.rents?.customers?.id || payment.customer_id || ''
      const rentId = payment.rent_id || ''
      
      // Set selected customer and rent first
      setSelectedCustomerId(customerId)
      setSelectedRentId(rentId)
      
      // Set form data
      setFormData({
        customer_id: customerId,
        rent_id: rentId,
        amount: payment.amount || '',
        payment_date: payment.payment_date ? payment.payment_date.split('T')[0] : '',
        method: payment.method || 'cash',
        note: payment.note || '',
      })
    } else {
      setEditingPayment(null)
      // Reset all state for new payment
      setSelectedCustomerId('')
      setSelectedRentId('')
      setFormData({
        customer_id: '',
        rent_id: '',
        amount: '',
        payment_date: new Date().toISOString().split('T')[0],
        method: 'cash',
        note: '',
      })
      setActiveRents([])
      setBalanceInfo({ totalRent: 0, totalPaid: 0, unpaidAmount: 0, isFullyPaid: false })
    }
    setIsModalOpen(true)
    setError('')
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingPayment(null)
    // Reset all state
    setSelectedCustomerId('')
    setSelectedRentId('')
    setFormData({
      customer_id: '',
      rent_id: '',
      amount: '',
      payment_date: new Date().toISOString().split('T')[0],
      method: 'cash',
      note: '',
    })
    setActiveRents([])
    setBalanceInfo({ totalRent: 0, totalPaid: 0, unpaidAmount: 0, isFullyPaid: false })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Validation
    if (!selectedCustomerId) {
      setError('Please select a customer')
      return
    }

    if (!selectedRentId) {
      setError('Please select a rent')
      return
    }

    const paymentAmount = parseFloat(formData.amount) || 0

    if (paymentAmount <= 0) {
      setError('Payment amount must be greater than 0')
      return
    }

    if (balanceInfo.isFullyPaid && !editingPayment) {
      setError('This rent is already fully paid')
      return
    }

    if (paymentAmount > balanceInfo.unpaidAmount) {
      setError(`Payment amount cannot exceed unpaid balance of ${formatCurrency(balanceInfo.unpaidAmount)}`)
      return
    }

    try {
      const data = {
        customer_id: selectedCustomerId,
        rent_id: selectedRentId,
        amount: paymentAmount,
        payment_date: formData.payment_date,
        method: formData.method,
        note: formData.note,
      }

      if (editingPayment) {
        await updatePayment(editingPayment.id, data)
      } else {
        await createPayment(data)
      }
      handleCloseModal()
      loadData()
    } catch (error) {
      setError(error.message || 'Failed to save payment')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this payment?')) return

    try {
      await deletePayment(id)
      loadData()
    } catch (error) {
      setError('Failed to delete payment')
      console.error(error)
    }
  }

  const columns = [
    {
      key: 'rents',
      label: 'Rent',
      render: (value) =>
        value
          ? `${value.rooms?.name} - ${value.customers?.name}`
          : '-',
    },
    { key: 'amount', label: 'Amount', render: (value) => formatCurrency(value) },
    { key: 'payment_date', label: 'Payment Date', render: (value) => formatDate(value) },
    { key: 'method', label: 'Method', render: (value) => value?.toUpperCase() || '-' },
    { key: 'note', label: 'Note', render: (value) => value || '-' },
    { key: 'created_at', label: 'Created', render: (value) => formatDate(value) },
  ]

  const canSubmit = !balanceInfo.isFullyPaid && 
                    parseFloat(formData.amount || 0) > 0 && 
                    parseFloat(formData.amount || 0) <= balanceInfo.unpaidAmount &&
                    selectedCustomerId &&
                    selectedRentId

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
        <Button onClick={() => handleOpenModal()}>Add Payment</Button>
      </div>

      {error && !isModalOpen && (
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
          data={payments}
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
        title={editingPayment ? 'Edit Payment' : 'Add Payment'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Customer Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Customer *
            </label>
            <select
              className="input-field"
              value={selectedCustomerId}
              onChange={(e) => handleCustomerChange(e.target.value)}
              required
              disabled={!!editingPayment}
            >
              <option value="">Select a customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} - {customer.phone}
                </option>
              ))}
            </select>
          </div>

          {/* Active Rent Selection */}
          {selectedCustomerId && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Active Rent *
              </label>
              {loadingBalance ? (
                <div className="p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
                  Loading active rents...
                </div>
              ) : activeRents.length === 0 ? (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                  This customer has no active rent
                </div>
              ) : (
                <select
                  className="input-field"
                  value={selectedRentId}
                  onChange={(e) => handleRentChange(e.target.value)}
                  required
                  disabled={!!editingPayment}
                >
                  <option value="">Select a rent</option>
                  {activeRents.map((rent) => (
                    <option key={rent.id} value={rent.id}>
                      {rent.rooms?.name} - {rent.rooms?.houses?.name} ({formatDate(rent.start_date)} to{' '}
                      {formatDate(rent.end_date)})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Balance Information (Read-only) */}
          {selectedRentId && (
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-2">
              <h3 className="font-semibold text-gray-900 mb-3">Payment Summary</h3>
              
              {loadingBalance ? (
                <div className="text-sm text-gray-600">Calculating balance...</div>
              ) : (
                <>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Total Rent Amount:</span>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(balanceInfo.totalRent)}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Total Paid Amount:</span>
                    <span className="font-semibold text-gray-700">
                      {formatCurrency(balanceInfo.totalPaid)}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center pt-2 border-t border-gray-300">
                    <span className="text-sm font-medium text-gray-700">Unpaid / Balance:</span>
                    <span
                      className={`font-bold ${
                        balanceInfo.isFullyPaid
                          ? 'text-green-600'
                          : balanceInfo.unpaidAmount > 0
                          ? 'text-red-600'
                          : 'text-gray-900'
                      }`}
                    >
                      {balanceInfo.isFullyPaid
                        ? 'Fully Paid ✓'
                        : formatCurrency(balanceInfo.unpaidAmount)}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Payment Amount */}
          <Input
            label="Payment Amount *"
            type="number"
            step="0.01"
            min="0"
            max={balanceInfo.unpaidAmount || undefined}
            value={formData.amount}
            onChange={(e) => handleAmountChange(e.target.value)}
            required
            error={
              parseFloat(formData.amount || 0) > balanceInfo.unpaidAmount
                ? `Cannot exceed unpaid balance of ${formatCurrency(balanceInfo.unpaidAmount)}`
                : ''
            }
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Payment Date *"
              type="date"
              value={formData.payment_date}
              onChange={(e) => setFormData(prev => ({ ...prev, payment_date: e.target.value }))}
              required
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Method *
              </label>
              <select
                className="input-field"
                value={formData.method}
                onChange={(e) => setFormData(prev => ({ ...prev, method: e.target.value }))}
                required
              >
                <option value="cash">Cash</option>
                <option value="transfer">Bank Transfer</option>
                <option value="check">Check</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Note</label>
            <textarea
              className="input-field"
              rows="3"
              value={formData.note}
              onChange={(e) => setFormData(prev => ({ ...prev, note: e.target.value }))}
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="secondary" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit || loadingBalance}>
              {editingPayment ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default Payments
