import { supabase } from './supabase'

export const getRents = async () => {
  const { data, error } = await supabase
    .from('rents')
    .select(`
      *,
      rooms (
        id,
        name,
        monthly_rate,
        houses (
          id,
          name,
          address
        )
      ),
      customers (
        id,
        name,
        phone,
        email
      )
    `)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

export const getRent = async (id) => {
  const { data, error } = await supabase
    .from('rents')
    .select(`
      *,
      rooms (
        id,
        name,
        monthly_rate,
        status,
        houses (
          id,
          name,
          address
        )
      ),
      customers (
        id,
        name,
        phone,
        email,
        address,
        national_id
      )
    `)
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

export const createRent = async (rent) => {
  // Check if room is available before creating rent
  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .select('id, status')
    .eq('id', rent.room_id)
    .single()

  if (roomError) throw roomError

  if (room.status !== 'available') {
    throw new Error('Room is not available. It is currently rented.')
  }

  // Ensure status is set to 'active' for new rents
  const rentData = {
    ...rent,
    status: 'active',
  }

  const { data, error } = await supabase
    .from('rents')
    .insert([rentData])
    .select(`
      *,
      rooms (
        id,
        name,
        monthly_rate,
        status,
        houses (
          id,
          name,
          address
        )
      ),
      customers (
        id,
        name,
        phone,
        email
      )
    `)
    .single()

  if (error) throw error
  
  // The database trigger will automatically update room status to 'rented'
  
  return data
}

export const updateRent = async (id, rent) => {
  const { data, error } = await supabase
    .from('rents')
    .update(rent)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export const deleteRent = async (id) => {
  const { error } = await supabase
    .from('rents')
    .delete()
    .eq('id', id)

  if (error) throw error
}

export const getRentsByFilter = async (filters) => {
  let query = supabase
    .from('rents')
    .select(`
      *,
      rooms (
        id,
        name,
        monthly_rate,
        house_id,
        houses (
          id,
          name,
          address
        )
      ),
      customers (
        id,
        name,
        phone,
        email
      )
    `)

  if (filters.startDate) {
    query = query.gte('start_date', filters.startDate)
  }

  if (filters.endDate) {
    query = query.lte('end_date', filters.endDate)
  }

  // Note: houseId filtering is handled in the Reports component
  // by first filtering rooms, then filtering rents by room_id
  if (filters.roomId) {
    query = query.eq('room_id', filters.roomId)
  }

  if (filters.customerId) {
    query = query.eq('customer_id', filters.customerId)
  }

  const { data, error } = await query.order('created_at', { ascending: false })

  if (error) throw error
  
  // Filter by houseId in memory if provided
  let filteredData = data
  if (filters.houseId && data) {
    filteredData = data.filter(rent => rent.rooms?.house_id === filters.houseId)
  }

  // Filter by rent period months if provided
  if (filters.rentPeriodMonths && filteredData) {
    filteredData = filteredData.filter(rent => rent.rent_period_months === parseInt(filters.rentPeriodMonths))
  }

  // Filter by payment status if provided
  if (filters.paymentStatus && filteredData) {
    filteredData = filteredData.filter(rent => {
      const total = rent.total_rent_amount || 0
      const paid = rent.payment_amount || 0
      
      if (filters.paymentStatus === 'paid') {
        return paid >= total && total > 0
      } else if (filters.paymentStatus === 'partial') {
        return paid > 0 && paid < total
      } else if (filters.paymentStatus === 'unpaid') {
        return paid === 0 || !paid
      }
      return true
    })
  }

  return filteredData
}

/**
 * Get active rents for a specific customer
 * Active rent = rent where end_date >= current date
 */
export const getActiveRentsByCustomer = async (customerId) => {
  const { data, error } = await supabase
    .from('rents')
    .select(`
      *,
      rooms (
        id,
        name,
        monthly_rate,
        houses (
          id,
          name,
          address
        )
      ),
      customers (
        id,
        name,
        phone,
        email
      )
    `)
    .eq('customer_id', customerId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

/**
 * End/Complete a rent (customer leaves room)
 * Updates rent status to 'completed' and room status to 'available'
 * This is an atomic transaction
 */
export const endRent = async (rentId, leaveDate = null) => {
  // First, get the rent to check its current status
  const { data: rent, error: rentError } = await supabase
    .from('rents')
    .select('*, room_id, status')
    .eq('id', rentId)
    .single()

  if (rentError) throw rentError

  if (rent.status !== 'active') {
    throw new Error('Cannot end a rent that is not active')
  }

  // Use provided leave date or today's date
  const endDate = leaveDate || new Date().toISOString().split('T')[0]

  // Validate leave date
  if (rent.start_date && endDate < rent.start_date) {
    throw new Error('Leave date cannot be before start date')
  }

  // Update rent status to completed and end_date
  const { data: updatedRent, error: updateError } = await supabase
    .from('rents')
    .update({
      status: 'completed',
      end_date: endDate,
    })
    .eq('id', rentId)
    .select(`
      *,
      rooms (
        id,
        name,
        status,
        houses (
          id,
          name,
          address
        )
      ),
      customers (
        id,
        name,
        phone,
        email
      )
    `)
    .single()

  if (updateError) throw updateError

  // The database trigger will automatically update room status to 'available'
  // if there are no other active rents for this room

  return updatedRent
}

/**
 * Get rents by status
 */
export const getRentsByStatus = async (status) => {
  const { data, error } = await supabase
    .from('rents')
    .select(`
      *,
      rooms (
        id,
        name,
        monthly_rate,
        status,
        houses (
          id,
          name,
          address
        )
      ),
      customers (
        id,
        name,
        phone,
        email
      )
    `)
    .eq('status', status)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

