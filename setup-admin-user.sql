-- ============================================
-- SETUP ADMIN USER - Quick Setup Script
-- ============================================
-- 
-- INSTRUCTIONS:
-- 1. Replace 'your-email@example.com' below with YOUR ACTUAL EMAIL ADDRESS
-- 2. Run this script in Supabase SQL Editor
-- 3. Refresh the Users page in your app
--
-- ============================================

-- Option 1: If you know your email address (RECOMMENDED)
-- Replace 'your-email@example.com' with your actual email
INSERT INTO users (id, full_name, email, role, status)
SELECT 
  au.id,
  COALESCE(au.raw_user_meta_data->>'full_name', split_part(au.email, '@', 1), 'Admin User'),
  au.email,
  'admin',
  'active'
FROM auth.users au
WHERE au.email = 'your-email@example.com'  -- ⚠️ CHANGE THIS TO YOUR EMAIL
ON CONFLICT (id) DO UPDATE
SET 
  role = 'admin', 
  status = 'active',
  full_name = COALESCE(EXCLUDED.full_name, users.full_name);

-- Verify the user was created
SELECT 
  id,
  full_name,
  email,
  role,
  status,
  created_at
FROM users 
WHERE email = 'your-email@example.com';  -- ⚠️ CHANGE THIS TO YOUR EMAIL

-- ============================================
-- Alternative: Create admin for ALL existing auth users
-- (Use this if you're not sure which email to use)
-- ============================================

-- Uncomment the lines below if you want to create profiles for all auth users:
/*
INSERT INTO users (id, full_name, email, role, status)
SELECT 
  au.id,
  COALESCE(au.raw_user_meta_data->>'full_name', split_part(au.email, '@', 1), 'User'),
  au.email,
  'admin',  -- Set all to admin (you can change this later)
  'active'
FROM auth.users au
WHERE NOT EXISTS (
  SELECT 1 FROM users u WHERE u.id = au.id
)
ON CONFLICT (id) DO NOTHING;

-- View all created users
SELECT * FROM users;
*/

