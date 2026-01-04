# Deploy Edge Function: create-user

This guide explains how to deploy the `create-user` Edge Function to Supabase.

## Why Edge Function?

- ✅ **Security**: Service role key stays on backend, never exposed to frontend
- ✅ **No RLS Issues**: Edge Function uses service_role, bypasses RLS
- ✅ **Proper Auth Flow**: Uses Supabase Admin API correctly
- ✅ **Production Ready**: Follows Supabase best practices

## Prerequisites

1. Supabase CLI installed: `npm install -g supabase`
2. Logged in to Supabase: `supabase login`
3. Project linked: `supabase link --project-ref your-project-ref`

## Deployment Steps

### Option 1: Using Supabase CLI (Recommended)

1. **Install Supabase CLI** (if not installed):
   ```bash
   npm install -g supabase
   ```

2. **Login to Supabase**:
   ```bash
   supabase login
   ```

3. **Link your project**:
   ```bash
   supabase link --project-ref your-project-ref
   ```
   (Find your project ref in Supabase Dashboard → Settings → General)

4. **Deploy the function**:
   ```bash
   supabase functions deploy create-user
   ```

5. **Verify deployment**:
   - Go to Supabase Dashboard → Edge Functions
   - You should see `create-user` function listed
   - Status should be "Active"

### Option 2: Using Supabase Dashboard

1. Go to **Edge Functions** in Supabase Dashboard
2. Click **Create a new function**
3. Name: `create-user`
4. Copy the code from `supabase/functions/create-user/index.ts`
5. Paste into the editor
6. Click **Deploy**

## Environment Variables

The Edge Function automatically has access to:
- `SUPABASE_URL` (auto-set)
- `SUPABASE_SERVICE_ROLE_KEY` (auto-set)

No manual configuration needed!

## Testing the Function

After deployment, test it:

1. **Get your access token** (from browser console when logged in):
   ```javascript
   const { data: { session } } = await supabase.auth.getSession()
   console.log(session.access_token)
   ```

2. **Test with curl**:
   ```bash
   curl -X POST \
     'https://your-project.supabase.co/functions/v1/create-user' \
     -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
     -H 'Content-Type: application/json' \
     -d '{
       "full_name": "Test User",
       "email": "test@example.com",
       "role": "staff"
     }'
   ```

3. **Or test from frontend**:
   - The frontend already calls this function
   - Just try creating a user from the Users page

## Troubleshooting

**"Function not found"**
- Ensure function is deployed: `supabase functions deploy create-user`
- Check function name matches exactly: `create-user`

**"Permission denied"**
- Ensure you're logged in as admin
- Check your user has `role = 'admin'` in users table

**"Invalid token"**
- Token might be expired, refresh and try again
- Ensure you're passing the access token correctly

**"Service role key not found"**
- This should be auto-set by Supabase
- If missing, check Supabase Dashboard → Settings → API

## Security Notes

- ✅ Service role key is NEVER exposed to frontend
- ✅ Function verifies requester is admin before creating users
- ✅ Passwords handled entirely by Supabase Auth
- ✅ No password storage in users table

