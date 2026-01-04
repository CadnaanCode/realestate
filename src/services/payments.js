import { supabase } from './supabase'

export const getPayments = async () => {
  const { data, error } = await supabase
    .from('payments')
    .select(`
      *,
      rents (
        id,
        rooms (
          id,
          name,
          houses (
            id,
            name
          )
        ),
        customers (
          id,
          name
        )
      )
    `)
    .order('payment_date', { ascending: false })

  if (error) throw error
  return data
}

export const getPaymentsByRent = async (rentId) => {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('rent_id', rentId)
    .order('payment_date', { ascending: false })

  if (error) throw error
  return data
}

export const createPayment = async (payment) => {
  // Ensure customer_id is included if rent_id is provided
  if (payment.rent_id && !payment.customer_id) {
    const { data: rent } = await supabase
      .from('rents')
      .select('customer_id')
      .eq('id', payment.rent_id)
      .single()
    
    if (rent) {
      payment.customer_id = rent.customer_id
    }
  }

  const { data, error } = await supabase
    .from('payments')
    .insert([payment])
    .select()
    .single()

  if (error) throw error
  return data
}

export const updatePayment = async (id, payment) => {
  const { data, error } = await supabase
    .from('payments')
    .update(payment)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export const deletePayment = async (id) => {
  const { error } = await supabase.from('payments').delete().eq('id', id)

  if (error) throw error
}

/**
 * Calculate total paid amount for a specific rent
 */
export const getTotalPaidByRent = async (rentId) => {
  const { data, error } = await supabase
    .from('payments')
    .select('amount')
    .eq('rent_id', rentId)

  if (error) throw error
  
  const total = data.reduce((sum, payment) => sum + (parseFloat(payment.amount) || 0), 0)
  return total
}

/**
 * Get payment summary for a rent (total paid, unpaid balance)
 */
export const getRentPaymentSummary = async (rentId) => {
  const totalPaid = await getTotalPaidByRent(rentId)
  
  // Get rent details to calculate total rent amount
  const { data: rent, error: rentError } = await supabase
    .from('rents')
    .select('total_rent_amount, rooms(monthly_rate), rent_period_months')
    .eq('id', rentId)
    .single()

  if (rentError) throw rentError

  // Calculate total rent amount
  let totalRent = rent.total_rent_amount || 0
  if (!totalRent && rent.rooms && rent.rent_period_months) {
    totalRent = (rent.rooms.monthly_rate || 0) * (rent.rent_period_months || 1)
  }

  const unpaidAmount = Math.max(0, totalRent - totalPaid)

  return {
    totalRent,
    totalPaid,
    unpaidAmount,
    isFullyPaid: unpaidAmount === 0 && totalRent > 0,
  }
}

export const getPaymentsByFilter = async (filters) => {
  let query = supabase
    .from('payments')
    .select(`
      *,
      rents (
        id,
        total_rent_amount,
        rent_period_months,
        rooms (
          id,
          name,
          monthly_rate,
          houses (
            id,
            name
          )
        ),
        customers (
          id,
          name
        )
      )
    `)

  if (filters.startDate) {
    query = query.gte('payment_date', filters.startDate)
  }

  if (filters.endDate) {
    query = query.lte('payment_date', filters.endDate)
  }

  if (filters.rentId) {
    query = query.eq('rent_id', filters.rentId)
  }

  if (filters.customerId) {
    query = query.eq('customer_id', filters.customerId)
  }

  const { data, error } = await query.order('payment_date', { ascending: false })

  if (error) throw error
  return data
}

