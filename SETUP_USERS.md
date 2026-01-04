# Users Table Setup Guide

If you're getting "Failed to load users" error, follow these steps:

## Problem

The RLS (Row Level Security) policy requires that:
1. You have a record in the `users` table
2. Your record has `role = 'admin'` and `status = 'active'`

If your user doesn't exist in the `users` table, you won't be able to access it.

## Solution

### ⚡ Quick Fix: Use the Setup Script

I've created a ready-to-use SQL script: `setup-admin-user.sql`

1. Open `setup-admin-user.sql` in your project
2. Replace `'your-email@example.com'` with your actual email address (the one you use to log in)
3. Copy and paste the SQL into Supabase SQL Editor
4. Run it
5. Refresh the Users page

### Option 1: Automatic Setup (Easiest - Recommended)

**Step 1: Find your email address**
- This is the email you used to log in to the system

**Step 2: Run this SQL query** (replace `your-email@example.com` with your actual email):
```sql
-- This automatically finds your auth user and creates your profile
INSERT INTO users (id, full_name, email, role, status)
SELECT 
  au.id,
  COALESCE(au.raw_user_meta_data->>'full_name', split_part(au.email, '@', 1), 'Admin User'),
  au.email,
  'admin',
  'active'
FROM auth.users au
WHERE au.email = 'your-email@example.com'  -- ⚠️ REPLACE THIS WITH YOUR EMAIL
ON CONFLICT (id) DO UPDATE
SET 
  role = 'admin', 
  status = 'active',
  full_name = COALESCE(EXCLUDED.full_name, users.full_name);
```

**Step 3: Verify it worked**:
```sql
SELECT * FROM users WHERE email = 'your-email@example.com';  -- Replace with your email
```

You should see your user with `role = 'admin'` and `status = 'active'`.

### Option 2: Manual Setup (If Option 1 doesn't work)

1. **Run the SQL schema** in Supabase SQL Editor:
   - Open `supabase-schema.sql`
   - Copy and paste the entire file
   - Run it

2. **Find your auth user ID**:
   - Go to Supabase Dashboard
   - Navigate to Authentication > Users
   - Find your user and copy the UUID (it looks like: `123e4567-e89b-12d3-a456-426614174000`)
   - Copy the entire UUID

3. **Create your user profile** (replace the UUID and email):
   ```sql
   INSERT INTO users (id, full_name, email, role, status)
   VALUES (
     '123e4567-e89b-12d3-a456-426614174000',  -- ⚠️ REPLACE with your actual UUID from step 2
     'Your Full Name',                          -- ⚠️ REPLACE with your name
     'your-email@example.com',                  -- ⚠️ REPLACE with your email
     'admin',
     'active'
   );
   ```

### Option 2: Use the Database Trigger

The schema includes a trigger that automatically creates a user profile when an auth user is created. However, if you created your auth user before running the schema, you need to:

1. **Check if trigger exists**:
   ```sql
   SELECT * FROM pg_trigger WHERE tgname = 'on_auth_user_created';
   ```

2. **If trigger doesn't exist, it will be created when you run the schema**

3. **For existing users, manually create the profile** (see Option 1)

### Option 3: Temporary Permissive Policy (Quick Fix)

The schema now includes a temporary policy that allows all authenticated users to read the users table. This helps during initial setup.

After you've created your admin user, you can remove this temporary policy:

```sql
DROP POLICY IF EXISTS "Allow authenticated users to read users (temporary)" ON users;
```

## Verify Setup

After creating your user profile, verify it exists:

```sql
SELECT * FROM users WHERE email = 'your-email@example.com';
```

You should see:
- `role = 'admin'`
- `status = 'active'`
- `id` matches your auth.users.id

## Next Steps

1. Refresh the Users page in your app
2. You should now be able to see and manage users
3. Create additional users through the UI
4. Remove the temporary read policy if you added it

## Troubleshooting

**Error: "permission denied for table users"**
- Your user doesn't exist in the users table
- Follow Option 1 to create your profile

**Error: "new row violates row-level security policy"**
- The RLS policy is blocking access
- Ensure your user has `role = 'admin'` and `status = 'active'`

**Users table doesn't exist**
- Run the `supabase-schema.sql` file completely
- Check that the users table was created

**Trigger not working**
- The trigger only works for NEW auth users
- For existing users, manually create the profile

