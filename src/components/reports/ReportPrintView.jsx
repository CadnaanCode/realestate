import { formatDate, formatCurrency, calculateMonths } from '../../utils/helpers'

/**
 * Print-friendly report view component
 * This component is only visible when printing
 */
function ReportPrintView({ reportType, data, filters }) {
  const currentDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  // Calculate totals for rent report
  const rentTotals = reportType === 'rent' && data.length > 0
    ? {
        totalRent: data.reduce((sum, rent) => sum + (parseFloat(rent.total_rent_amount) || 0), 0),
        totalPaid: data.reduce((sum, rent) => sum + (parseFloat(rent.payment_amount) || 0), 0),
      }
    : null

  // Calculate totals for payment report
  const paymentTotals = reportType === 'payment' && data.length > 0
    ? {
        totalAmount: data.reduce((sum, payment) => sum + (parseFloat(payment.amount) || 0), 0),
      }
    : null

  const getStatusText = (rent) => {
    const total = rent.total_rent_amount || 0
    const paid = rent.payment_amount || 0
    if (paid >= total && total > 0) return 'Paid'
    if (paid > 0 && paid < total) return 'Partial'
    return 'Unpaid'
  }

  return (
    <div className="print-report" style={{ backgroundColor: '#ffffff', background: '#ffffff' }}>
      {/* Header */}
      <div className="print-header">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-primary-600 rounded-lg flex items-center justify-center">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Real Estate Pro</h1>
              <p className="text-sm text-gray-600">Property Management System</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-600">Printed: {currentDate}</p>
          </div>
        </div>

        {/* Report Title */}
        <div className="border-t border-b border-gray-300 py-3">
          <h2 className="text-xl font-semibold text-gray-900">
            {reportType === 'rent' ? 'Rent Report' : 'Payment Report'}
          </h2>
          {data.length > 0 && (
            <p className="text-sm text-gray-600 mt-1">
              Total Records: {data.length}
            </p>
          )}
        </div>

        {/* Filter Summary */}
        {(filters.startDate || filters.endDate || filters.houseId || filters.customerId) && (
          <div className="mt-3 text-sm text-gray-600">
            <p className="font-medium mb-1">Filters Applied:</p>
            <div className="flex flex-wrap gap-2">
              {filters.startDate && <span>From: {formatDate(filters.startDate)}</span>}
              {filters.endDate && <span>To: {formatDate(filters.endDate)}</span>}
              {filters.houseId && (
                <span>House: {filters.houseName || 'Selected'}</span>
              )}
              {filters.customerId && (
                <span>Customer: {filters.customerName || 'Selected'}</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Report Table */}
      <div className="print-body">
        {reportType === 'rent' && data.length > 0 && (
          <table className="print-table">
            <thead>
              <tr>
                <th>Room</th>
                <th>Customer</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Duration</th>
                <th>Total Rent</th>
                <th>Paid</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.map((rent) => (
                <tr key={rent.id}>
                  <td>{rent.rooms?.name || '-'} {rent.rooms?.houses?.name ? `(${rent.rooms.houses.name})` : ''}</td>
                  <td>{rent.customers?.name || '-'} {rent.customers?.phone ? `(${rent.customers.phone})` : ''}</td>
                  <td>{formatDate(rent.start_date)}</td>
                  <td>{formatDate(rent.end_date)}</td>
                  <td>{rent.rent_period_months || calculateMonths(rent.start_date, rent.end_date)} months</td>
                  <td>{formatCurrency(rent.total_rent_amount || 0)}</td>
                  <td>{formatCurrency(rent.payment_amount || 0)}</td>
                  <td>{getStatusText(rent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {reportType === 'payment' && data.length > 0 && (
          <table className="print-table">
            <thead>
              <tr>
                <th>Room</th>
                <th>Customer</th>
                <th>Payment Date</th>
                <th>Amount</th>
                <th>Total Rent</th>
                <th>Method</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {data.map((payment) => (
                <tr key={payment.id}>
                  <td>{payment.rents?.rooms?.name || '-'}</td>
                  <td>{payment.rents?.customers?.name || '-'}</td>
                  <td>{formatDate(payment.payment_date)}</td>
                  <td>{formatCurrency(payment.amount)}</td>
                  <td>{formatCurrency(payment.rents?.total_rent_amount || 0)}</td>
                  <td>{(payment.method || '').toUpperCase()}</td>
                  <td>{payment.note || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {data.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <p>No data available for this report.</p>
          </div>
        )}
      </div>

      {/* Footer with Totals */}
      <div className="print-footer">
        {rentTotals && (
          <div className="flex justify-between items-center pt-4 border-t-2 border-gray-400">
            <div>
              <p className="text-sm text-gray-600">Summary</p>
            </div>
            <div className="text-right space-y-1">
              <p className="text-sm">
                <span className="font-medium">Total Rent:</span>{' '}
                <span className="font-semibold">{formatCurrency(rentTotals.totalRent)}</span>
              </p>
              <p className="text-sm">
                <span className="font-medium">Total Paid:</span>{' '}
                <span className="font-semibold">{formatCurrency(rentTotals.totalPaid)}</span>
              </p>
              <p className="text-sm">
                <span className="font-medium">Outstanding:</span>{' '}
                <span className="font-semibold text-red-600">
                  {formatCurrency(rentTotals.totalRent - rentTotals.totalPaid)}
                </span>
              </p>
            </div>
          </div>
        )}

        {paymentTotals && (
          <div className="flex justify-end items-center pt-4 border-t-2 border-gray-400">
            <div className="text-right">
              <p className="text-sm">
                <span className="font-medium">Total Payment Amount:</span>{' '}
                <span className="font-semibold text-lg">{formatCurrency(paymentTotals.totalAmount)}</span>
              </p>
            </div>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-gray-300 text-xs text-gray-500 text-center">
          <p>This is a computer-generated report from Real Estate Pro Management System</p>
          <p className="mt-1">Generated on {currentDate}</p>
        </div>
      </div>
    </div>
  )
}

export default ReportPrintView

