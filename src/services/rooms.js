import { supabase } from './supabase'

export const getRooms = async () => {
  const { data, error } = await supabase
    .from('rooms')
    .select(`
      *,
      houses (
        id,
        name,
        address
      )
    `)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

export const getRoomsByHouse = async (houseId) => {
  const { data, error } = await supabase
    .from('rooms')
    .select(`
      *,
      houses (
        id,
        name,
        address
      )
    `)
    .eq('house_id', houseId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

export const getRoom = async (id) => {
  const { data, error } = await supabase
    .from('rooms')
    .select(`
      *,
      houses (
        id,
        name,
        address
      )
    `)
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

export const createRoom = async (room) => {
  const { data, error } = await supabase
    .from('rooms')
    .insert([room])
    .select()
    .single()

  if (error) throw error
  return data
}

export const updateRoom = async (id, room) => {
  const { data, error } = await supabase
    .from('rooms')
    .update(room)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export const deleteRoom = async (id) => {
  const { error } = await supabase
    .from('rooms')
    .delete()
    .eq('id', id)

  if (error) throw error
}

export const updateRoomStatus = async (id, status) => {
  const { data, error } = await supabase
    .from('rooms')
    .update({ status })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

