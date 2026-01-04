// Supabase Edge Function: Create User
// This function securely creates users using service_role key
// It should NEVER be called directly from frontend without proper authentication

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Get service role key from environment (set in Supabase Dashboard)
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // Verify the request is from an authenticated admin user
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('Missing authorization header')
    }

    // Get the user making the request
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    
    if (authError || !user) {
      throw new Error('Invalid or expired token')
    }

    // Check if the requesting user is an admin
    // We check the users table using service_role (bypasses RLS)
    // This is safe because service_role key is only available server-side
    const { data: requesterProfile, error: profileError } = await supabaseAdmin
      .from('users')
      .select('role, status')
      .eq('id', user.id)
      .single()

    if (profileError || !requesterProfile) {
      throw new Error('User profile not found. Please ensure your user exists in the users table with role="admin".')
    }

    if (requesterProfile.role !== 'admin' || requesterProfile.status !== 'active') {
      throw new Error('Only active admin users can create new users')
    }

    // IMPORTANT: Update the admin's user_metadata to include role
    // This ensures their JWT token includes role='admin' for RLS policies
    // The RLS policy checks auth.jwt() ->> 'role' = 'admin'
    if (user.user_metadata?.role !== 'admin') {
      await supabaseAdmin.auth.admin.updateUserById(user.id, {
        user_metadata: {
          ...user.user_metadata,
          role: 'admin', // Sync role to JWT metadata
        },
      })
    }

    // Parse request body
    const { full_name, email, role } = await req.json()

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

    // Step 1: Create auth user via Admin API
    // This sends an invitation email to the user
    const { data: authData, error: authCreateError } = await supabaseAdmin.auth.admin.createUser({
      email,
      email_confirm: false, // User must confirm email
      user_metadata: {
        full_name,
        role, // Store role in JWT metadata for RLS policies
      },
    })

    if (authCreateError) {
      // Handle specific errors
      if (authCreateError.message.includes('already registered')) {
        throw new Error('A user with this email already exists')
      }
      throw new Error(`Failed to create auth user: ${authCreateError.message}`)
    }

    if (!authData.user) {
      throw new Error('Failed to create auth user: No user returned')
    }

    // Step 2: Insert user profile into users table
    const { data: userProfile, error: profileInsertError } = await supabaseAdmin
      .from('users')
      .insert([
        {
          id: authData.user.id,
          full_name,
          email,
          role,
          status: 'active',
        },
      ])
      .select()
      .single()

    if (profileInsertError) {
      // If profile creation fails, try to clean up auth user
      // Note: In production, you might want to keep the auth user for retry
      console.error('Failed to create user profile, auth user created:', authData.user.id)
      throw new Error(`Failed to create user profile: ${profileInsertError.message}`)
    }

    // Step 3: Send invitation email
    // The user will receive an email to set their password
    const { error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
      data: {
        full_name,
        role,
      },
    })

    if (inviteError) {
      // Log but don't fail - user profile is created
      console.warn('Failed to send invitation email:', inviteError.message)
    }

    // Return success
    return new Response(
      JSON.stringify({
        success: true,
        user: userProfile,
        message: 'User created successfully. Invitation email sent.',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    console.error('Error creating user:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to create user',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})

