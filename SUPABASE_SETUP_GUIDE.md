# Supabase Setup Guide - Isbeddelada Gelinta

## Sida aad Isbeddelada u Geli Karto Supabase

### Tillaabo 1: Supabase Dashboard u Gala

1. Browser-kaaga ku fur: https://supabase.com
2. Login garee project-kaaga
3. Project-kaaga dooro

### Tillaabo 2: SQL Editor u Gala

1. Sidebar-ka ka dooro **SQL Editor**
2. Halkaas ka guji **New Query** ama **+ New Query**

### Tillaabo 3: SQL Script-ka Copy Garee

1. Project-kaaga ka fur file-ka `supabase-schema.sql`
2. Dhammaan SQL code-ka copy garee (Ctrl+A, Ctrl+C)
3. Supabase SQL Editor-ka ku paste garee (Ctrl+V)

### Tillaabo 4: SQL Script-ka Run Garee

1. SQL Editor-ka ka eeg code-ka
2. **RUN** button-ka guji (ama F5 press garee)
3. Sug in query-ga dhamaado
4. Success message-ka ka eeg

### Tillaabo 5: Verify Garee (Hubinta)

1. Sidebar-ka ka dooro **Table Editor**
2. Table-yada ka eeg:
   - ✅ `customers`
   - ✅ `houses`
   - ✅ `rooms`
   - ✅ `rents` (with new columns: `rent_period_months`, `total_rent_amount`)
   - ✅ `documents` (with `file_url`, `file_name`, `file_type`)
   - ✅ `payments`

### Tillaabo 6: Storage Bucket Hubi

1. Sidebar-ka ka dooro **Storage**
2. Bucket-ka `documents` ma jiraa?
   - Haddii aan jirin: **New bucket** guji, magaca `documents` geli
   - **Public** dooro
3. Storage Policies hubi:
   - **Storage** → **Policies** ka eeg
   - Policies-ka waa inay jiraan

---

## English Version

### Step 1: Open Supabase Dashboard

1. Go to https://supabase.com in your browser
2. Log in to your account
3. Select your project

### Step 2: Open SQL Editor

1. Click on **SQL Editor** in the sidebar
2. Click **New Query** or **+ New Query**

### Step 3: Copy the SQL Script

1. Open the `supabase-schema.sql` file from your project
2. Copy all the SQL code (Ctrl+A, then Ctrl+C)
3. Paste it into the Supabase SQL Editor (Ctrl+V)

### Step 4: Run the SQL Script

1. Review the code in the SQL Editor
2. Click the **RUN** button (or press F5)
3. Wait for the query to complete
4. Check for success message

### Step 5: Verify Changes

1. Click on **Table Editor** in the sidebar
2. Check these tables exist:
   - ✅ `customers`
   - ✅ `houses`
   - ✅ `rooms`
   - ✅ `rents` (should have new columns: `rent_period_months`, `total_rent_amount`)
   - ✅ `documents` (should have `file_url`, `file_name`, `file_type`)
   - ✅ `payments`

### Step 6: Verify Storage Bucket

1. Click on **Storage** in the sidebar
2. Check if bucket `documents` exists:
   - If not: Click **New bucket**, name it `documents`
   - Make it **Public**
3. Verify Storage Policies:
   - Go to **Storage** → **Policies**
   - Policies should be created automatically

---

## Important Notes / Xusuusin Muhiim ah

### If Tables Already Exist (Haddii Table-yada Horay u Jiraan)

The SQL script includes migration code that will:
- Add new columns to existing `rents` table
- Rename columns in `documents` table if needed
- Create storage policies

SQL script-ka wuxuu ku jiraa migration code-ka:
- Columns cusub ku darayaa `rents` table-ka
- Columns-ka magacyada bedelayaa `documents` table-ka haddii loo baahdo
- Storage policies-ka abuuraa

### Common Errors / Qaladaha Caadiga ah

1. **"relation already exists"**
   - This is OK - the script uses `IF NOT EXISTS`
   - Tani waa OK - script-ka wuxuu isticmaalaa `IF NOT EXISTS`

2. **"permission denied"**
   - Make sure you're logged in as project owner
   - Hubi inaad project owner ahaatid

3. **"bucket does not exist"**
   - Create the `documents` bucket manually in Storage
   - `documents` bucket-ka Storage-ka ka abuur

---

## Quick Checklist / Liiska Hubinta

- [ ] SQL Editor opened
- [ ] SQL script copied and pasted
- [ ] Script run successfully
- [ ] All tables verified
- [ ] `documents` bucket exists
- [ ] Storage policies created
- [ ] New columns visible in `rents` table
- [ ] New columns visible in `documents` table

---

## Need Help? / Caawimo U Baahantahay?

If you encounter any errors:
1. Check the error message in SQL Editor
2. Make sure you're using the latest `supabase-schema.sql`
3. Verify your Supabase project is active

Haddii qalad kugu dhaco:
1. Error message-ka SQL Editor-ka ka eeg
2. Hubi inaad `supabase-schema.sql` ugu dambeeyaan isticmaashay
3. Hubi in project-kaagu Supabase-ka firfircoon yahay

