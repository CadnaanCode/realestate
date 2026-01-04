import { supabase } from './supabase'

export const getHouses = async () => {
  const { data, error } = await supabase
    .from('houses')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

export const getHouse = async (id) => {
  const { data, error } = await supabase
    .from('houses')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

export const createHouse = async (house) => {
  const { data, error } = await supabase
    .from('houses')
    .insert([house])
    .select()
    .single()

  if (error) throw error
  return data
}

export const updateHouse = async (id, house) => {
  const { data, error } = await supabase
    .from('houses')
    .update(house)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export const deleteHouse = async (id) => {
  const { error } = await supabase
    .from('houses')
    .delete()
    .eq('id', id)

  if (error) throw error
}

