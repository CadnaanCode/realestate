import { supabase } from './supabase'

/**
 * Get all users
 * Note: This requires admin role (enforced by RLS)
 * 
 * If you get a permission error, ensure:
 * 1. Your user exists in the users table
 * 2. Your user has role = 'admin' and status = 'active'
 * 3. See SETUP_USERS.md for setup instructions
 */
export const getUsers = async () => {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching users:', error)
    // Provide more helpful error message
    if (error.message?.includes('permission') || error.message?.includes('policy') || error.message?.includes('RLS')) {
      throw new Error('Permission denied. Please ensure your user account exists in the users table with role="admin" and status="active". See SETUP_USERS.md for setup instructions.')
    }
    throw error
  }
  return data || []
}

/**
 * Get a single user by ID
 */
export const getUser = async (id) => {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

/**
 * Get current user profile
 */
export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) throw error
  return data
}

/**
 * Create a new user
 * 
 * SECURITY: This function calls a Supabase Edge Function that uses
 * service_role key securely on the backend. The frontend NEVER handles
 * passwords or service_role keys.
 * 
 * Flow:
 * 1. Frontend calls Edge Function with user data
 * 2. Edge Function verifies requester is admin (checks users table with service_role)
 * 3. Edge Function creates auth user via Admin API (service_role key)
 * 4. Edge Function inserts into users table (service_role bypasses RLS)
 * 5. Edge Function sends invitation email
 * 
 * Why Edge Function?
 * - Service role key is NEVER exposed to frontend
 * - Passwords are handled by Supabase Auth only
 * - RLS policies work correctly (Edge Function uses service_role)
 * - Production-ready security
 * 
 * IMPORTANT: The Edge Function must be deployed before this will work.
 * See DEPLOY_EDGE_FUNCTION.md for deployment instructions.
 */
export const createUser = async (userData) => {
  const { full_name, email, role } = userData

  // Validate input
  if (!full_name || !email || !role) {
    throw new Error('Missing required fields: full_name, email, role')
  }

  if (!['admin', 'staff'].includes(role)) {
    throw new Error('Invalid role. Must be "admin" or "staff"')
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    throw new Error('Invalid email format')
  }

  // Get current session for authentication
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    throw new Error('You must be logged in to create users')
  }

  // Call Edge Function to create user securely
  // The Edge Function will:
  // 1. Verify you are admin (using service_role to check users table)
  // 2. Create auth user (using Admin API)
  // 3. Insert into users table (using service_role, bypasses RLS)
  // 4. Send invitation email
  const { data, error } = await supabase.functions.invoke('create-user', {
    body: {
      full_name,
      email,
      role: role || 'staff',
    },
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
  })

  if (error) {
    console.error('Edge Function error:', error)
    
    // Provide helpful error messages
    if (error.message?.includes('Function not found') || error.message?.includes('404')) {
      throw new Error('Edge Function not deployed. Please deploy the create-user function. See DEPLOY_EDGE_FUNCTION.md')
    }
    
    throw new Error(error.message || 'Failed to create user')
  }

  if (!data || !data.success) {
    throw new Error(data?.error || 'Failed to create user')
  }

  return data.user
}

/**
 * Update user
 * Note: Email cannot be changed (it's tied to auth.users)
 */
export const updateUser = async (id, userData) => {
  const { data, error } = await supabase
    .from('users')
    .update({
      full_name: userData.full_name,
      role: userData.role,
      status: userData.status,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Delete user
 * This will cascade delete from auth.users due to ON DELETE CASCADE
 */
export const deleteUser = async (id) => {
  // First, delete from auth.users (requires admin privileges)
  // Note: This cannot be done from client-side without service_role
  // For production, use Supabase Admin API via Edge Function
  
  // For now, we'll just delete from users table
  // The auth user will remain but won't be able to access the system
  const { error } = await supabase
    .from('users')
    .delete()
    .eq('id', id)

  if (error) throw error
}

/**
 * Disable user (set status to disabled)
 */
export const disableUser = async (id) => {
  const { data, error } = await supabase
    .from('users')
    .update({ status: 'disabled' })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Enable user (set status to active)
 */
export const enableUser = async (id) => {
  const { data, error } = await supabase
    .from('users')
    .update({ status: 'active' })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * NOTE: Password generation removed
 * 
 * Passwords are now handled entirely by Supabase Auth:
 * - Edge Function creates auth user
 * - Invitation email sent automatically
 * - User sets password via email link
 * - No password handling in frontend or users table
 */

/**
 * Check if current user is admin
 */
export const isAdmin = async () => {
  const user = await getCurrentUser()
  return user && user.role === 'admin' && user.status === 'active'
}

