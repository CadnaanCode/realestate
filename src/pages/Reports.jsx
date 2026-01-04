import { useState, useEffect } from 'react'
import { getRentsByFilter } from '../services/rents'
import { getPaymentsByFilter } from '../services/payments'
import { getHouses } from '../services/houses'
import { getRooms } from '../services/rooms'
import { getCustomers } from '../services/customers'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Table from '../components/ui/Table'
import { formatDate, formatCurrency, calculateMonths } from '../utils/helpers'
import jsPDF from 'jspdf'
import 'jspdf-autotable'
import * as XLSX from 'xlsx'

function Reports() {
  const [reportType, setReportType] = useState('rent')
  const [rents, setRents] = useState([])
  const [payments, setPayments] = useState([])
  const [houses, setHouses] = useState([])
  const [rooms, setRooms] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    houseId: '',
    roomId: '',
    customerId: '',
    rentPeriodMonths: '',
    paymentStatus: '',
    paymentStatusFilter: '', // For payment reports
    rentStatus: '', // For rent status filter
  })

  useEffect(() => {
    loadFilterOptions()
  }, [])

  const loadFilterOptions = async () => {
    try {
      const [housesData, roomsData, customersData] = await Promise.all([
        getHouses(),
        getRooms(),
        getCustomers(),
      ])
      setHouses(housesData)
      setRooms(roomsData)
      setCustomers(customersData)
    } catch (error) {
      console.error('Failed to load filter options:', error)
    }
  }

  const handleFilterChange = (key, value) => {
    setFilters({ ...filters, [key]: value })
    // Reset dependent filters
    if (key === 'houseId') {
      setFilters({ ...filters, houseId: value, roomId: '' })
    }
  }

  const handleGenerateReport = async () => {
    setLoading(true)
    try {
      if (reportType === 'rent') {
        const data = await getRentsByFilter(filters)
        setRents(data)
      } else if (reportType === 'payment') {
        let data = await getPaymentsByFilter(filters)
        
        // Filter by payment status if provided
        if (filters.paymentStatusFilter && data) {
          // For payment reports, we need to calculate total paid per rent
          // This is a simplified version - in production, you might want to aggregate
          const rentTotals = {}
          data.forEach((payment) => {
            const rentId = payment.rent_id
            if (!rentTotals[rentId]) {
              rentTotals[rentId] = {
                totalRent: payment.rents?.total_rent_amount || 0,
                totalPaid: 0,
              }
            }
            rentTotals[rentId].totalPaid += parseFloat(payment.amount || 0)
          })

          data = data.filter((payment) => {
            const rentId = payment.rent_id
            const summary = rentTotals[rentId] || { totalRent: 0, totalPaid: 0 }
            const unpaid = summary.totalRent - summary.totalPaid

            if (filters.paymentStatusFilter === 'paid') {
              return unpaid <= 0 && summary.totalRent > 0
            } else if (filters.paymentStatusFilter === 'partial') {
              return summary.totalPaid > 0 && unpaid > 0
            } else if (filters.paymentStatusFilter === 'unpaid') {
              return summary.totalPaid === 0
            }
            return true
          })
        }
        
        setPayments(data)
      }
    } catch (error) {
      console.error('Failed to generate report:', error)
    } finally {
      setLoading(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const handleExportPDF = () => {
    const doc = new jsPDF()

    if (reportType === 'rent') {
      doc.text('Rent Report', 14, 15)
      const tableData = rents.map((rent) => [
        rent.rooms?.name || '-',
        rent.customers?.name || '-',
        formatDate(rent.start_date),
        formatDate(rent.end_date),
        rent.rent_period_months || calculateMonths(rent.start_date, rent.end_date),
        formatCurrency(rent.total_rent_amount || 0),
        formatCurrency(rent.payment_amount || 0),
      ])

      doc.autoTable({
        head: [['Room', 'Customer', 'Start Date', 'End Date', 'Months', 'Total Rent', 'Paid']],
        body: tableData,
        startY: 20,
      })
    } else if (reportType === 'payment') {
      doc.text('Payment Report', 14, 15)
      const tableData = payments.map((payment) => [
        payment.rents?.rooms?.name || '-',
        payment.rents?.customers?.name || '-',
        formatDate(payment.payment_date),
        formatCurrency(payment.amount),
        formatCurrency(payment.rents?.total_rent_amount || 0),
        payment.method?.toUpperCase() || '-',
        payment.note || '-',
      ])

      doc.autoTable({
        head: [['Room', 'Customer', 'Payment Date', 'Amount', 'Total Rent', 'Method', 'Note']],
        body: tableData,
        startY: 20,
      })
    }

    doc.save(`${reportType}_report_${new Date().toISOString().split('T')[0]}.pdf`)
  }

  const handleExportExcel = () => {
    let data = []
    let headers = []

    if (reportType === 'rent') {
      headers = ['Room', 'Customer', 'Start Date', 'End Date', 'Duration (Months)', 'Total Rent', 'Paid Amount', 'Status']
      data = rents.map((rent) => {
        const total = rent.total_rent_amount || 0
        const paid = rent.payment_amount || 0
        let status = 'Unpaid'
        if (paid >= total && total > 0) status = 'Paid'
        else if (paid > 0 && paid < total) status = 'Partial'
        
        return [
          rent.rooms?.name || '-',
          rent.customers?.name || '-',
          formatDate(rent.start_date),
          formatDate(rent.end_date),
          rent.rent_period_months || calculateMonths(rent.start_date, rent.end_date),
          total,
          paid,
          status,
        ]
      })
    } else if (reportType === 'payment') {
      headers = ['Room', 'Customer', 'Payment Date', 'Payment Amount', 'Total Rent', 'Method', 'Note']
      data = payments.map((payment) => [
        payment.rents?.rooms?.name || '-',
        payment.rents?.customers?.name || '-',
        formatDate(payment.payment_date),
        payment.amount || 0,
        payment.rents?.total_rent_amount || 0,
        payment.method?.toUpperCase() || '-',
        payment.note || '-',
      ])
    }

    const ws = XLSX.utils.aoa_to_sheet([headers, ...data])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Report')
    XLSX.writeFile(wb, `${reportType}_report_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  const rentColumns = [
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
      key: 'rent_period_months',
      label: 'Duration',
      render: (value, row) => `${value || calculateMonths(row.start_date, row.end_date)} months`,
    },
    {
      key: 'status',
      label: 'Rent Status',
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
    {
      key: 'payment_amount',
      label: 'Paid',
      render: (value) => formatCurrency(value || 0),
    },
    {
      key: 'payment_amount',
      label: 'Payment Status',
      render: (value, row) => {
        const total = row.total_rent_amount || 0
        const paid = value || 0
        if (paid >= total && total > 0) {
          return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Paid</span>
        } else if (paid > 0 && paid < total) {
          return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">Partial</span>
        } else {
          return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">Unpaid</span>
        }
      },
    },
  ]

  const paymentColumns = [
    {
      key: 'rents',
      label: 'Room',
      render: (value) => (value ? value.rooms?.name || '-' : '-'),
    },
    {
      key: 'rents',
      label: 'Customer',
      render: (value) => (value ? value.customers?.name || '-' : '-'),
    },
    { key: 'payment_date', label: 'Payment Date', render: (value) => formatDate(value) },
    { key: 'amount', label: 'Payment Amount', render: (value) => formatCurrency(value) },
    {
      key: 'rents',
      label: 'Total Rent',
      render: (value, row) => {
        const total = value?.total_rent_amount || 0
        return formatCurrency(total)
      },
    },
    {
      key: 'rents',
      label: 'Status',
      render: (value, row) => {
        // Calculate status from rent data
        const totalRent = value?.total_rent_amount || 0
        const paid = row.amount || 0
        
        // This is a single payment, so we show partial status
        // For full status, we'd need to sum all payments
        if (totalRent === 0) return '-'
        if (paid >= totalRent) {
          return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Paid</span>
        } else if (paid > 0) {
          return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">Partial</span>
        } else {
          return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">Unpaid</span>
        }
      },
    },
    { key: 'method', label: 'Method', render: (value) => value?.toUpperCase() || '-' },
    { key: 'note', label: 'Note', render: (value) => value || '-' },
  ]

  const filteredRooms = filters.houseId
    ? rooms.filter((r) => r.house_id === filters.houseId)
    : rooms

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
        <div className="flex space-x-2">
          <Button variant="secondary" onClick={handlePrint}>
            Print
          </Button>
          <Button variant="secondary" onClick={handleExportPDF}>
            Export PDF
          </Button>
          <Button variant="secondary" onClick={handleExportExcel}>
            Export Excel
          </Button>
        </div>
      </div>

      {/* Report Type Selection */}
      <div className="card mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Report Type</label>
        <select
          className="input-field"
          value={reportType}
          onChange={(e) => {
            setReportType(e.target.value)
            setRents([])
            setPayments([])
          }}
        >
          <option value="rent">Rent Report</option>
          <option value="payment">Payment Report</option>
        </select>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <h2 className="text-lg font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Input
            label="Start Date"
            type="date"
            value={filters.startDate}
            onChange={(e) => handleFilterChange('startDate', e.target.value)}
          />

          <Input
            label="End Date"
            type="date"
            value={filters.endDate}
            onChange={(e) => handleFilterChange('endDate', e.target.value)}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">House</label>
            <select
              className="input-field"
              value={filters.houseId}
              onChange={(e) => handleFilterChange('houseId', e.target.value)}
            >
              <option value="">All Houses</option>
              {houses.map((house) => (
                <option key={house.id} value={house.id}>
                  {house.name} - {house.address}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Room</label>
            <select
              className="input-field"
              value={filters.roomId}
              onChange={(e) => handleFilterChange('roomId', e.target.value)}
              disabled={!filters.houseId}
            >
              <option value="">All Rooms</option>
              {filteredRooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </select>
          </div>

          {reportType === 'rent' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Customer</label>
                <select
                  className="input-field"
                  value={filters.customerId}
                  onChange={(e) => handleFilterChange('customerId', e.target.value)}
                >
                  <option value="">All Customers</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} - {customer.phone}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Rent Duration</label>
                <select
                  className="input-field"
                  value={filters.rentPeriodMonths}
                  onChange={(e) => handleFilterChange('rentPeriodMonths', e.target.value)}
                >
                  <option value="">All Durations</option>
                  <option value="1">1 Month</option>
                  <option value="3">3 Months</option>
                  <option value="4">4 Months</option>
                  <option value="5">5 Months</option>
                  <option value="6">6 Months</option>
                  <option value="12">12 Months (1 Year)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Status</label>
                <select
                  className="input-field"
                  value={filters.paymentStatus}
                  onChange={(e) => handleFilterChange('paymentStatus', e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="paid">Paid (Fully Paid)</option>
                  <option value="partial">Partial Payment</option>
                  <option value="unpaid">Unpaid</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Rent Status</label>
                <select
                  className="input-field"
                  value={filters.rentStatus}
                  onChange={(e) => handleFilterChange('rentStatus', e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </>
          )}

          {reportType === 'payment' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Customer</label>
                <select
                  className="input-field"
                  value={filters.customerId}
                  onChange={(e) => handleFilterChange('customerId', e.target.value)}
                >
                  <option value="">All Customers</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} - {customer.phone}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Status</label>
                <select
                  className="input-field"
                  value={filters.paymentStatusFilter}
                  onChange={(e) => handleFilterChange('paymentStatusFilter', e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="paid">Paid (Fully Paid)</option>
                  <option value="partial">Partial Payment</option>
                  <option value="unpaid">Unpaid</option>
                </select>
              </div>
            </>
          )}
        </div>

        <div className="mt-4">
          <Button onClick={handleGenerateReport} disabled={loading}>
            {loading ? 'Generating...' : 'Generate Report'}
          </Button>
        </div>
      </div>

      {/* Report Results */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <>
          {reportType === 'rent' && rents.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Rent Report Results ({rents.length} records)</h2>
              <Table columns={rentColumns} data={rents} />
            </div>
          )}

          {reportType === 'payment' && payments.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4">
                Payment Report Results ({payments.length} records)
              </h2>
              <Table columns={paymentColumns} data={payments} />
            </div>
          )}

          {((reportType === 'rent' && rents.length === 0) ||
            (reportType === 'payment' && payments.length === 0)) && (
            <div className="card text-center py-8">
              <p className="text-gray-500">No data available. Generate a report to see results.</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default Reports

