-- Real Estate Management System Database Schema
-- Run this script in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Customers Table
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT NOT NULL,
    national_id TEXT NOT NULL,
    email TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Houses Table
CREATE TABLE IF NOT EXISTS houses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Rooms Table
CREATE TABLE IF NOT EXISTS rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    house_id UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
    monthly_rate NUMERIC(10, 2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'rented')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Rents Table
CREATE TABLE IF NOT EXISTS rents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    rent_period_months INTEGER NOT NULL DEFAULT 1 CHECK (rent_period_months >= 1),
    total_rent_amount NUMERIC(10, 2),
    guarantor_name TEXT NOT NULL,
    guarantor_phone TEXT NOT NULL,
    reference_name TEXT NOT NULL,
    reference_phone TEXT NOT NULL,
    post_monthly_rent NUMERIC(10, 2),
    payment_amount NUMERIC(10, 2),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_rent_duration CHECK (end_date >= start_date)
);

-- Documents Table
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rent_id UUID NOT NULL REFERENCES rents(id) ON DELETE CASCADE,
    file_url TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'image', 'doc')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payments Table
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rent_id UUID NOT NULL REFERENCES rents(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL,
    payment_date DATE NOT NULL,
    method TEXT NOT NULL DEFAULT 'cash' CHECK (method IN ('cash', 'transfer', 'check', 'other')),
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Users Table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_rooms_house_id ON rooms(house_id);
CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status);
CREATE INDEX IF NOT EXISTS idx_rents_room_id ON rents(room_id);
CREATE INDEX IF NOT EXISTS idx_rents_customer_id ON rents(customer_id);
CREATE INDEX IF NOT EXISTS idx_rents_dates ON rents(start_date, end_date);
-- Note: idx_rents_status and idx_rents_room_status are created after migration (see below)
CREATE INDEX IF NOT EXISTS idx_documents_rent_id ON documents(rent_id);
CREATE INDEX IF NOT EXISTS idx_payments_rent_id ON payments(rent_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

-- Row Level Security (RLS) Policies
-- Enable RLS on all tables
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE houses ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE rents ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- For development, allow all operations for authenticated users
-- In production, you should create more restrictive policies

-- Drop existing policies if they exist (for re-running the script)
DROP POLICY IF EXISTS "Allow all for authenticated users" ON customers;
DROP POLICY IF EXISTS "Allow all for authenticated users" ON houses;
DROP POLICY IF EXISTS "Allow all for authenticated users" ON rooms;
DROP POLICY IF EXISTS "Allow all for authenticated users" ON rents;
DROP POLICY IF EXISTS "Allow all for authenticated users" ON documents;
DROP POLICY IF EXISTS "Allow all for authenticated users" ON payments;
DROP POLICY IF EXISTS "Allow all for authenticated users" ON users;
DROP POLICY IF EXISTS "Admins can manage all users" ON users;
DROP POLICY IF EXISTS "Admin can insert users" ON users;
DROP POLICY IF EXISTS "Admin can select all users" ON users;
DROP POLICY IF EXISTS "Admin can update all users" ON users;
DROP POLICY IF EXISTS "Admin can delete all users" ON users;
DROP POLICY IF EXISTS "Users can read own profile" ON users;
DROP POLICY IF EXISTS "Allow authenticated users to read users (temporary)" ON users;
DROP FUNCTION IF EXISTS is_admin_user();

-- Customers policies
CREATE POLICY "Allow all for authenticated users" ON customers
    FOR ALL USING (auth.role() = 'authenticated');

-- Houses policies
CREATE POLICY "Allow all for authenticated users" ON houses
    FOR ALL USING (auth.role() = 'authenticated');

-- Rooms policies
CREATE POLICY "Allow all for authenticated users" ON rooms
    FOR ALL USING (auth.role() = 'authenticated');

-- Rents policies
CREATE POLICY "Allow all for authenticated users" ON rents
    FOR ALL USING (auth.role() = 'authenticated');

-- Documents policies
CREATE POLICY "Allow all for authenticated users" ON documents
    FOR ALL USING (auth.role() = 'authenticated');

-- Payments policies
CREATE POLICY "Allow all for authenticated users" ON payments
    FOR ALL USING (auth.role() = 'authenticated');

-- ============================================
-- USERS TABLE RLS POLICIES (FIXED)
-- ============================================
-- 
-- IMPORTANT: We use JWT metadata to check admin role
-- This prevents infinite recursion that happens when
-- policies query the users table to check permissions.
--
-- Why JWT metadata?
-- - No recursion: JWT is already available, no table query needed
-- - Fast: No database lookup required
-- - Secure: Set by backend/Edge Function, not user-controlled
--
-- How it works:
-- 1. Edge Function creates auth user and sets user_metadata.role = 'admin'
-- 2. JWT token includes this metadata
-- 3. RLS policies check auth.jwt() ->> 'role' instead of querying users table
-- 4. No recursion, no performance issues
--
-- ============================================

-- Users policies
-- Admin can INSERT new users (for Edge Function)
-- Checks JWT metadata role, NOT users table (prevents recursion)
CREATE POLICY "Admin can insert users" ON users
    FOR INSERT 
    WITH CHECK (
        (auth.jwt() ->> 'role') = 'admin'
    );

-- Admin can SELECT all users
-- Checks JWT metadata role
CREATE POLICY "Admin can select all users" ON users
    FOR SELECT 
    USING (
        (auth.jwt() ->> 'role') = 'admin'
    );

-- Admin can UPDATE all users
CREATE POLICY "Admin can update all users" ON users
    FOR UPDATE 
    USING (
        (auth.jwt() ->> 'role') = 'admin'
    );

-- Admin can DELETE all users
CREATE POLICY "Admin can delete all users" ON users
    FOR DELETE 
    USING (
        (auth.jwt() ->> 'role') = 'admin'
    );

-- Users can read their own profile
-- This allows users to see their own data
CREATE POLICY "Users can read own profile" ON users
    FOR SELECT 
    USING (id = auth.uid());

-- Temporary policy: Allow authenticated users to read all users (for initial setup)
-- This helps when the current user doesn't have a profile yet
-- You can remove this after setting up your first admin user
CREATE POLICY "Allow authenticated users to read users (temporary)" ON users
    FOR SELECT 
    USING (auth.role() = 'authenticated');

-- Storage bucket for documents
-- Note: You need to create the bucket manually in Supabase Storage UI
-- Bucket name: 'documents'
-- Make it public or configure appropriate policies

-- Function to automatically update room status when rent is created
-- Note: This function will work with or without status column
CREATE OR REPLACE FUNCTION update_room_status_on_rent()
RETURNS TRIGGER AS $$
BEGIN
    -- Check if status column exists, if so use it, otherwise use date-based logic
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'rents' AND column_name = 'status') THEN
        -- Only update room status if rent is active
        IF NEW.status = 'active' THEN
            UPDATE rooms SET status = 'rented' WHERE id = NEW.room_id;
        END IF;
    ELSE
        -- Fallback: update room status for all new rents (old behavior)
        UPDATE rooms SET status = 'rented' WHERE id = NEW.room_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update room status on rent insert
DROP TRIGGER IF EXISTS trigger_update_room_status_on_rent ON rents;
CREATE TRIGGER trigger_update_room_status_on_rent
    AFTER INSERT ON rents
    FOR EACH ROW
    EXECUTE FUNCTION update_room_status_on_rent();

-- Function to automatically update room status when rent status changes
-- Note: This function requires status column to exist
CREATE OR REPLACE FUNCTION update_room_status_on_rent_update()
RETURNS TRIGGER AS $$
BEGIN
    -- If rent status changed to completed or cancelled
    IF NEW.status IN ('completed', 'cancelled') AND OLD.status = 'active' THEN
        -- Check if there are any other active rents for this room
        IF NOT EXISTS (
            SELECT 1 FROM rents 
            WHERE room_id = NEW.room_id 
            AND status = 'active'
            AND id != NEW.id
        ) THEN
            UPDATE rooms SET status = 'available' WHERE id = NEW.room_id;
        END IF;
    -- If rent status changed to active
    ELSIF NEW.status = 'active' AND OLD.status != 'active' THEN
        UPDATE rooms SET status = 'rented' WHERE id = NEW.room_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to automatically update room status when rent is deleted
CREATE OR REPLACE FUNCTION update_room_status_on_rent_delete()
RETURNS TRIGGER AS $$
BEGIN
    -- Check if status column exists
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'rents' AND column_name = 'status') THEN
        -- Check if there are any other active rents for this room
        IF NOT EXISTS (
            SELECT 1 FROM rents 
            WHERE room_id = OLD.room_id 
            AND status = 'active'
        ) THEN
            UPDATE rooms SET status = 'available' WHERE id = OLD.room_id;
        END IF;
    ELSE
        -- Fallback: check by date
        IF NOT EXISTS (
            SELECT 1 FROM rents 
            WHERE room_id = OLD.room_id 
            AND end_date >= CURRENT_DATE
        ) THEN
            UPDATE rooms SET status = 'available' WHERE id = OLD.room_id;
        END IF;
    END IF;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update room status on rent deletion
DROP TRIGGER IF EXISTS trigger_update_room_status_on_rent_delete ON rents;
CREATE TRIGGER trigger_update_room_status_on_rent_delete
    AFTER DELETE ON rents
    FOR EACH ROW
    EXECUTE FUNCTION update_room_status_on_rent_delete();

-- Storage Policies for documents bucket
-- These policies allow authenticated users to upload and read documents
-- Drop existing policies if they exist (for re-running the script)
DROP POLICY IF EXISTS "Allow authenticated users to upload documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to read documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete documents" ON storage.objects;

CREATE POLICY "Allow authenticated users to upload documents" ON storage.objects
    FOR INSERT
    WITH CHECK (
        bucket_id = 'documents' 
        AND auth.role() = 'authenticated'
    );

CREATE POLICY "Allow authenticated users to read documents" ON storage.objects
    FOR SELECT
    USING (
        bucket_id = 'documents' 
        AND auth.role() = 'authenticated'
    );

CREATE POLICY "Allow authenticated users to delete documents" ON storage.objects
    FOR DELETE
    USING (
        bucket_id = 'documents' 
        AND auth.role() = 'authenticated'
    );

-- Add column to existing rents table if it doesn't exist (for migrations)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'rents' AND column_name = 'rent_period_months') THEN
        ALTER TABLE rents ADD COLUMN rent_period_months INTEGER DEFAULT 1 CHECK (rent_period_months >= 1);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'rents' AND column_name = 'total_rent_amount') THEN
        ALTER TABLE rents ADD COLUMN total_rent_amount NUMERIC(10, 2);
    END IF;
    
    -- Add status column to rents table if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'rents' AND column_name = 'status') THEN
        ALTER TABLE rents ADD COLUMN status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled'));
        
        -- Set status based on end_date for existing rents
        UPDATE rents 
        SET status = CASE 
            WHEN end_date < CURRENT_DATE THEN 'completed'
            ELSE 'active'
        END;
        
        -- Create indexes for status column after it's added
        CREATE INDEX IF NOT EXISTS idx_rents_status ON rents(status);
        CREATE INDEX IF NOT EXISTS idx_rents_room_status ON rents(room_id, status);
    ELSE
        -- Indexes might not exist even if column exists, so create them
        CREATE INDEX IF NOT EXISTS idx_rents_status ON rents(status);
        CREATE INDEX IF NOT EXISTS idx_rents_room_status ON rents(room_id, status);
    END IF;
    
    -- Add customer_id to payments table if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'payments' AND column_name = 'customer_id') THEN
        ALTER TABLE payments ADD COLUMN customer_id UUID REFERENCES customers(id) ON DELETE CASCADE;
        
        -- Populate customer_id from rents for existing payments
        UPDATE payments p
        SET customer_id = r.customer_id
        FROM rents r
        WHERE p.rent_id = r.id AND p.customer_id IS NULL;
    END IF;
    
    -- Create trigger for rent status updates (only if status column exists)
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'rents' AND column_name = 'status') THEN
        -- Drop trigger if it exists
        DROP TRIGGER IF EXISTS trigger_update_room_status_on_rent_update ON rents;
        
        -- Create trigger to update room status on rent update
        CREATE TRIGGER trigger_update_room_status_on_rent_update
            AFTER UPDATE ON rents
            FOR EACH ROW
            WHEN (OLD.status IS DISTINCT FROM NEW.status)
            EXECUTE FUNCTION update_room_status_on_rent_update();
    END IF;
END $$;

-- Update documents table if needed (for migrations)
DO $$ 
BEGIN
    -- Rename document_url to file_url if it exists
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'documents' AND column_name = 'document_url') THEN
        ALTER TABLE documents RENAME COLUMN document_url TO file_url;
    END IF;
    
    -- Rename document_type to file_type if it exists
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'documents' AND column_name = 'document_type') THEN
        ALTER TABLE documents RENAME COLUMN document_type TO file_type;
    END IF;
END $$;

-- Function to automatically create user profile when auth user is created
-- This trigger ensures users table is populated when auth.users record is created
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, full_name, email, role, status)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'staff'),
    'active'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create user profile on auth user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Comments for documentation
COMMENT ON TABLE customers IS 'Stores customer information';
COMMENT ON TABLE houses IS 'Stores property/house information';
COMMENT ON TABLE rooms IS 'Stores room information within houses';
COMMENT ON TABLE rents IS 'Stores rental agreements with period and total amount';
COMMENT ON TABLE documents IS 'Stores uploaded documents for rents';
COMMENT ON TABLE payments IS 'Stores payment records';
COMMENT ON TABLE users IS 'Stores system users (extends auth.users)';

