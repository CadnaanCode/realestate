-- ============================================
-- SYNC ADMIN ROLE TO JWT METADATA
-- ============================================
-- 
-- This script syncs the role from users table to auth.users.user_metadata
-- This ensures JWT tokens include the role for RLS policy checks
--
-- Run this AFTER creating your admin user profile
-- ============================================

-- Function to sync role from users table to auth.users.user_metadata
CREATE OR REPLACE FUNCTION sync_user_role_to_jwt()
RETURNS TRIGGER AS $$
BEGIN
  -- Update auth.users.user_metadata with role from users table
  -- This ensures JWT tokens include the role
  UPDATE auth.users
  SET raw_user_meta_data = jsonb_set(
    COALESCE(raw_user_meta_data, '{}'::jsonb),
    '{role}',
    to_jsonb(NEW.role)
  )
  WHERE id = NEW.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to sync role when users table is updated
DROP TRIGGER IF EXISTS sync_role_to_jwt_on_update ON users;
CREATE TRIGGER sync_role_to_jwt_on_update
  AFTER INSERT OR UPDATE OF role ON users
  FOR EACH ROW
  EXECUTE FUNCTION sync_user_role_to_jwt();

-- Manually sync existing admin users
-- This updates auth.users.user_metadata for users who already exist
DO $$
DECLARE
  user_record RECORD;
BEGIN
  FOR user_record IN 
    SELECT id, role FROM users WHERE role = 'admin'
  LOOP
    UPDATE auth.users
    SET raw_user_meta_data = jsonb_set(
      COALESCE(raw_user_meta_data, '{}'::jsonb),
      '{role}',
      to_jsonb(user_record.role)
    )
    WHERE id = user_record.id;
  END LOOP;
END $$;

-- Verify sync worked
SELECT 
  u.id,
  u.email,
  u.role as users_table_role,
  au.raw_user_meta_data->>'role' as jwt_metadata_role
FROM users u
JOIN auth.users au ON u.id = au.id
WHERE u.role = 'admin';

