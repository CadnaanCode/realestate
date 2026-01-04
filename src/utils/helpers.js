import { differenceInMonths, parseISO, format, addMonths } from 'date-fns'

/**
 * Calculate months between two dates
 */
export const calculateMonths = (startDate, endDate) => {
  try {
    const start = typeof startDate === 'string' ? parseISO(startDate) : startDate
    const end = typeof endDate === 'string' ? parseISO(endDate) : endDate
    return Math.max(1, differenceInMonths(end, start) + 1)
  } catch (error) {
    return 1
  }
}

/**
 * Format date for display
 */
export const formatDate = (date) => {
  if (!date) return '-'
  try {
    return format(typeof date === 'string' ? parseISO(date) : date, 'MMM dd, yyyy')
  } catch (error) {
    return date
  }
}

/**
 * Format currency
 */
export const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return '-'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount)
}

/**
 * Validate rent duration (must be at least one month)
 */
export const validateRentDuration = (startDate, endDate) => {
  if (!startDate || !endDate) return false
  const months = calculateMonths(startDate, endDate)
  return months >= 1
}

/**
 * Calculate end date from start date and number of months
 */
export const calculateEndDate = (startDate, months) => {
  if (!startDate || !months || months < 1) return null
  try {
    const start = typeof startDate === 'string' ? parseISO(startDate) : startDate
    // Subtract 1 day because we want the last day of the period
    const end = addMonths(start, months)
    return format(end, 'yyyy-MM-dd')
  } catch (error) {
    return null
  }
}

/**
 * Calculate total rent amount (monthly rate * period in months)
 */
export const calculateTotalRent = (monthlyRate, months) => {
  if (!monthlyRate || !months || months < 1) return 0
  return parseFloat(monthlyRate) * parseInt(months)
}

