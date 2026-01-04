# Quick Setup Guide

Follow these steps to get your Real Estate Management System up and running quickly.

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Set Up Supabase

1. **Create a Supabase Account**
   - Go to [supabase.com](https://supabase.com)
   - Sign up for a free account
   - Create a new project

2. **Get Your Credentials**
   - Go to **Settings** → **API**
   - Copy your **Project URL** and **anon public key**

3. **Create Environment File**
   - Copy `.env.example` to `.env`
   - Add your Supabase credentials:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

## Step 3: Set Up Database

1. **Run SQL Schema**
   - Go to **SQL Editor** in Supabase dashboard
   - Open `supabase-schema.sql` from this project
   - Copy and paste the entire SQL script
   - Click **Run** to execute

2. **Verify Tables Created**
   - Go to **Table Editor**
   - You should see 6 tables:
     - customers
     - houses
     - rooms
     - rents
     - documents
     - payments

## Step 4: Set Up Storage

1. **Create Storage Bucket**
   - Go to **Storage** in Supabase dashboard
   - Click **New bucket**
   - Name: `documents`
   - Make it **Public** (or configure RLS policies)
   - Click **Create bucket**

2. **Configure Policies** (Optional)
   - Go to **Storage** → **Policies**
   - Add policies for authenticated users to upload/read files

## Step 5: Set Up Authentication

1. **Enable Email Provider**
   - Go to **Authentication** → **Providers**
   - Enable **Email** provider
   - Save settings

2. **Create Admin User**
   - Go to **Authentication** → **Users**
   - Click **Add user** → **Create new user**
   - Enter email and password
   - **Save these credentials** - you'll need them to login

## Step 6: Run the Application

```bash
npm run dev
```

The app will open at `http://localhost:5173`

## Step 7: Login

1. Navigate to the login page
2. Enter the admin credentials you created in Step 5
3. You should be redirected to the dashboard

## Step 8: Test the System

1. **Add a Customer**
   - Go to **Customers**
   - Click **Add Customer**
   - Fill in the form and save

2. **Add a House**
   - Go to **Houses**
   - Click **Add House**
   - Fill in the form and save

3. **Add a Room**
   - Go to **Rooms**
   - Click **Add Room**
   - Select the house you created
   - Fill in room details and save

4. **Create a Rent**
   - Go to **Rents**
   - Click **Add Rent**
   - Select room and customer
   - Fill in rent details
   - Notice the room status changes to "rented"

## Troubleshooting

### "Missing Supabase environment variables"
- Make sure `.env` file exists in the root directory
- Restart the dev server after creating `.env`

### "Failed to load data"
- Check that all tables are created in Supabase
- Verify your Supabase project is active
- Check browser console for detailed errors

### "Document upload fails"
- Ensure `documents` bucket exists in Storage
- Check bucket is set to Public or has proper policies

### "Authentication errors"
- Verify email provider is enabled
- Check user credentials are correct
- Ensure user exists in Supabase Auth

## Next Steps

- Customize the logo and branding
- Add more users if needed
- Configure Row Level Security policies for production
- Set up email notifications (optional)
- Deploy to production

## Production Deployment

Before deploying to production:

1. **Update RLS Policies**
   - Review and tighten Row Level Security policies
   - Test with different user roles

2. **Environment Variables**
   - Set environment variables in your hosting platform
   - Never commit `.env` file

3. **Build for Production**
   ```bash
   npm run build
   ```

4. **Deploy**
   - Deploy the `dist` folder to your hosting service
   - Popular options: Vercel, Netlify, AWS, etc.

---

**Need Help?** Check the main [README.md](./README.md) for detailed documentation.

