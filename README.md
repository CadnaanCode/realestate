# Real Estate Management System

A complete, production-ready real estate management system built with React.js and Supabase. This system allows property managers to efficiently manage customers, houses, rooms, rents, payments, and generate comprehensive reports.

## 🚀 Features
### Core Modules

- **Customer Management**: Full CRUD operations for customer data with search functionality
- **House Management**: Manage property listings with details and pricing
- **Room Management**: Track individual rooms within houses with availability status
- **Rent Management**: Complete rent lifecycle management with document uploads
- **Payment Tracking**: Record and track all rental payments
- **Users Management**: Complete user management system with roles and permissions
- **Reports**: Generate filtered reports with PDF and Excel export capabilities

### Key Features

- ✅ **Admin Authentication**: Secure login using Supabase Auth
- ✅ **Protected Routes**: Admin-only access to the dashboard
- ✅ **Document Upload**: Upload and manage rent documents (PDF, Images, DOC/DOCX)
- ✅ **Real-time Status Updates**: Automatic room status updates when rented
- ✅ **Rent Duration Management**: Select rent period (1, 3, 4, 5, 6, 12 months) with auto-calculation
- ✅ **Auto Date Calculation**: Automatically calculate end date and total rent amount
- ✅ **Payment Tracking**: Track partial and full payments with remaining balance
- ✅ **Advanced Filtering**: Filter reports by date range, house, room, customer, rent duration, and payment status
- ✅ **Export Functionality**: Export reports to PDF and Excel formats
- ✅ **Document Upload**: Secure document upload with proper error handling and status feedback
- ✅ **Users Management**: Create, update, disable/enable users with role-based access control
- ✅ **Role-Based Access**: Admin and Staff roles with appropriate permissions
- ✅ **Responsive Design**: Modern, mobile-friendly admin panel
- ✅ **Clean UI**: Professional Tailwind CSS styling

## 🛠️ Tech Stack

### Frontend
- **React.js 18** - Modern React with functional components and hooks
- **React Router 6** - Client-side routing
- **Tailwind CSS 3** - Utility-first CSS framework
- **Vite** - Fast build tool and dev server

### Backend
- **Supabase** - Backend-as-a-Service
  - PostgreSQL Database
  - Authentication
  - Storage (for document uploads)

### Additional Libraries
- **date-fns** - Date manipulation and formatting
- **jspdf** - PDF generation
- **jspdf-autotable** - PDF table generation
- **xlsx** - Excel file generation

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v16 or higher)
- **npm** or **yarn**
- **Supabase Account** (free tier works)

## 🔧 Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd realestate
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **Settings** → **API** to get your project URL and anon key
3. Create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Set Up Database

Run the SQL script provided in `supabase-schema.sql` in your Supabase SQL Editor:

1. Go to **SQL Editor** in your Supabase dashboard
2. Copy and paste the contents of `supabase-schema.sql`
3. Execute the script

### 5. Set Up Storage Bucket

1. Go to **Storage** in your Supabase dashboard
2. Create a new bucket named `documents` (exact name required)
3. Set it to **Public** (or configure RLS policies as needed)
4. **Important**: The storage policies are included in `supabase-schema.sql` and will be created automatically when you run the SQL script

### 6. Set Up Authentication

1. Go to **Authentication** → **Providers** in Supabase
2. Enable **Email** provider
3. Create an admin user:
   - Go to **Authentication** → **Users**
   - Click **Add User**
   - Enter email and password
   - Save the credentials for login

### 7. Run the Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

## 📁 Project Structure

```
realestate/
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   └── AdminLayout.jsx      # Main admin layout with sidebar
│   │   └── ui/
│   │       ├── Button.jsx           # Reusable button component
│   │       ├── Input.jsx            # Reusable input component
│   │       ├── Modal.jsx            # Reusable modal component
│   │       └── Table.jsx            # Reusable table component
│   ├── pages/
│   │   ├── Login.jsx                # Login page
│   │   ├── Dashboard.jsx           # Dashboard with statistics
│   │   ├── Customers.jsx            # Customer CRUD
│   │   ├── Houses.jsx               # House CRUD
│   │   ├── Rooms.jsx                # Room CRUD
│   │   ├── Rents.jsx                # Rent management
│   │   ├── Payments.jsx             # Payment tracking
│   │   └── Reports.jsx              # Reports with filters
│   ├── services/
│   │   ├── supabase.js              # Supabase client configuration
│   │   ├── customers.js             # Customer service functions
│   │   ├── houses.js                 # House service functions
│   │   ├── rooms.js                  # Room service functions
│   │   ├── rents.js                  # Rent service functions
│   │   ├── payments.js               # Payment service functions
│   │   └── documents.js              # Document upload service
│   ├── utils/
│   │   └── helpers.js                # Utility functions
│   ├── App.jsx                       # Main app component with routing
│   ├── main.jsx                      # React entry point
│   └── index.css                    # Global styles with Tailwind
├── .env.example                     # Environment variables template
├── package.json                     # Dependencies and scripts
├── vite.config.js                   # Vite configuration
├── tailwind.config.js               # Tailwind CSS configuration
├── postcss.config.js                # PostCSS configuration
├── supabase-schema.sql              # Database schema
└── README.md                        # This file
```

## 🗄️ Database Schema

### Tables

1. **customers**
   - `id` (uuid, primary key)
   - `name` (text)
   - `phone` (text)
   - `address` (text)
   - `national_id` (text)
   - `email` (text, nullable)
   - `created_at` (timestamp)

2. **houses**
   - `id` (uuid, primary key)
   - `name` (text)
   - `address` (text)
   - `amount` (numeric)
   - `description` (text, nullable)
   - `created_at` (timestamp)

3. **rooms**
   - `id` (uuid, primary key)
   - `name` (text)
   - `house_id` (uuid, foreign key → houses.id)
   - `monthly_rate` (numeric)
   - `status` (text: 'available' | 'rented')
   - `created_at` (timestamp)

4. **rents**
   - `id` (uuid, primary key)
   - `room_id` (uuid, foreign key → rooms.id)
   - `customer_id` (uuid, foreign key → customers.id)
   - `start_date` (date)
   - `end_date` (date)
   - `rent_period_months` (integer) - Rent duration in months (1, 3, 4, 5, 6, 12)
   - `total_rent_amount` (numeric) - Total rent (monthly_rate × rent_period_months)
   - `guarantor_name` (text)
   - `guarantor_phone` (text)
   - `reference_name` (text)
   - `reference_phone` (text)
   - `post_monthly_rent` (numeric, nullable)
   - `payment_amount` (numeric, nullable)
   - `status` (text) - Rent status: 'active', 'completed', or 'cancelled'
   - `created_at` (timestamp)

5. **documents**
   - `id` (uuid, primary key)
   - `rent_id` (uuid, foreign key → rents.id)
   - `file_url` (text) - Public URL to the document
   - `file_name` (text) - Original file name
   - `file_type` (text: 'pdf' | 'image' | 'doc')
   - `created_at` (timestamp)

6. **payments**
   - `id` (uuid, primary key)
   - `rent_id` (uuid, foreign key → rents.id)
   - `customer_id` (uuid, foreign key → customers.id) - Added for quick customer lookup
   - `amount` (numeric)
   - `payment_date` (date)
   - `method` (text: 'cash' | 'transfer' | 'check' | 'other')
   - `note` (text, nullable)
   - `created_at` (timestamp)

7. **users**
   - `id` (uuid, primary key, references auth.users.id)
   - `full_name` (text)
   - `email` (text, unique)
   - `role` (text: 'admin' | 'staff')
   - `status` (text: 'active' | 'disabled')
   - `created_at` (timestamp)

## 🎯 Usage Guide

### Login

1. Navigate to the login page
2. Enter your admin credentials
3. You'll be redirected to the dashboard

### Managing Customers

1. Go to **Customers** from the sidebar
2. Click **Add Customer** to create a new customer
3. Fill in the required fields (name, phone, address, national_id)
4. Use the search bar to find customers by name or phone
5. Click **Edit** to update customer information
6. Click **Delete** to remove a customer

### Managing Houses

1. Go to **Houses** from the sidebar
2. Click **Add House** to create a new property
3. Enter house details including name, address, and amount
4. Optionally add a description
5. Edit or delete houses as needed

### Managing Rooms

1. Go to **Rooms** from the sidebar
2. Filter rooms by house using the dropdown
3. Click **Add Room** to create a new room
4. Select the house, enter room name and monthly rate
5. Set the status (available/rented)
6. Rooms automatically update status when rented

### Managing Rents

1. Go to **Rents** from the sidebar
2. Click **Add Rent** to create a new rental agreement
3. Select a room (only available rooms are shown)
4. Select a customer
5. **Select Start Date**: Choose when the rent period begins
6. **Select Rent Duration**: Choose from 1, 3, 4, 5, 6, or 12 months
   - The end date will be automatically calculated
   - The total rent amount will be automatically calculated (monthly rate × duration)
7. Fill in guarantor and reference information
8. Click **Documents** to upload rent-related documents
9. The room status automatically changes to "rented"
10. **End Rent / Customer Leave**: 
    - Click **End Rent** button on an active rent
    - Select leave date (defaults to today)
    - System will:
      - Mark rent as "Completed"
      - Update room status to "Available"
      - Allow room to be rented to another customer
    - **Warning**: If there's an unpaid balance, you'll be notified before ending the rent

**Note**: The Rents page focuses solely on rent lifecycle management (creation, editing, ending). Payment tracking and monthly posting are handled separately in the **Payments** module. This separation ensures:
- **Rents Page**: Manages rental agreements, room assignments, and rent status
- **Payments Page**: Handles all payment transactions and payment tracking
- Clear separation of concerns for better data management

#### Rent Duration Logic

- **Duration Options**: 1, 3, 4, 5, 6, or 12 months
- **Auto Calculation**: 
  - End date = Start date + Duration (months)
  - Total rent = Monthly rate × Duration
- **Validation**: Minimum rent duration is 1 month
- **Payment Tracking**: 
  - Full payment: Payment amount ≥ Total rent
  - Partial payment: Payment amount < Total rent
  - Unpaid: No payment recorded

#### Rent Lifecycle & Status Management

The system manages rent status automatically to track the complete lifecycle of a rental agreement:

**Rent Status Values:**
- **Active**: Rent is currently ongoing, customer is occupying the room
- **Completed**: Rent has ended, customer has left the room
- **Cancelled**: Rent was cancelled before completion

**Rent Lifecycle Flow:**

1. **Creating a Rent**:
   - When a new rent is created, status is automatically set to `active`
   - Room status automatically changes from `available` to `rented`
   - System prevents creating a rent for a room that is already rented

2. **Active Rent**:
   - Room remains `rented` while rent is `active`
   - Only one active rent per room is allowed
   - Customer can make payments during active period

3. **Ending a Rent (Customer Leave)**:
   - Admin clicks **End Rent** button on an active rent
   - System validates:
     - Rent must be `active` (cannot end already completed/cancelled rent)
     - Leave date must be >= start date
   - If unpaid balance exists, admin is warned but can proceed
   - System automatically:
     - Updates rent status to `completed`
     - Sets end_date to selected leave date (or today)
     - Updates room status to `available` (if no other active rents for that room)
   - Room becomes available for new customers

4. **Room Status Behavior**:
   - **Room Available**: No active rents for this room
   - **Room Rented**: At least one active rent exists for this room
   - Room status is automatically managed by database triggers
   - **Important**: Never manually change room status - it's controlled by rent status

**Preventing Double Renting:**
- Before creating a new rent, system checks room status
- If room status = `rented`, rent creation is blocked
- Error message: "Room is not available. It is currently rented."

**Rent History:**
- All completed and cancelled rents are preserved in the database
- Rent history is never deleted (soft-state management)
- Reports can filter by rent status to show active, completed, or all rents

### Managing Payments

1. Go to **Payments** from the sidebar
2. Click **Add Payment** to record a payment
3. **Select Customer**: Choose a customer from the dropdown
   - System automatically fetches active rents for that customer
   - Active rent = rent where end_date >= current date
4. **Select Active Rent**: System auto-selects the first active rent (if available)
   - If customer has no active rent, a message is displayed
5. **View Payment Summary** (Read-only):
   - **Total Rent Amount**: Calculated from monthly_rate × rent_period_months
   - **Total Paid Amount**: Sum of all payments for this rent
   - **Unpaid / Balance**: Total Rent - Total Paid
   - Shows "Fully Paid ✓" if balance is 0
6. **Enter Payment Details**:
   - Payment Amount (validated: cannot exceed unpaid balance)
   - Payment Date
   - Payment Method (cash, transfer, check, other)
   - Note (optional)
7. Submit button is disabled if:
   - Rent is fully paid
   - Payment amount exceeds unpaid balance
   - Payment amount is 0 or negative
8. View, edit, or delete payment records

### Managing Users

1. Go to **Users** from the sidebar
2. Click **Add User** to create a new system user
3. Enter user details:
   - **Full Name**: User's full name
   - **Email**: User's email address (must be unique)
   - **Role**: Select Admin or Staff
4. Click **Create** - A confirmation email will be sent to the user
5. **Edit User**: Click **Edit** to update user details
   - Full Name can be changed
   - Role can be changed (Admin/Staff)
   - Status can be changed (Active/Disabled)
   - Email cannot be changed (it's tied to authentication)
6. **Disable/Enable User**: Click **Disable** or **Enable** to change user status
   - Disabled users should be blocked from logging in
   - Active users can access the system
7. **Delete User**: Click **Delete** to permanently remove a user
   - This action cannot be undone
   - User will be removed from the system

#### User Roles & Permissions

**Admin Role:**
- Full access to all modules
- Can manage users (create, edit, delete)
- Can access Users page
- Can perform all CRUD operations

**Staff Role:**
- Can access all business modules (Customers, Houses, Rooms, Rents, Payments, Reports)
- Cannot access Users page (enforced by RLS policies)
- Cannot manage other users
- Can view own profile only

#### User Creation Process

**Architecture: Two Separate Systems**

The system uses a secure two-part architecture:

1. **Supabase Auth** (handles authentication):
   - Stores email and password (hashed)
   - Handles login/logout
   - Manages sessions
   - Sends invitation emails

2. **users table** (stores profile data):
   - NO password column (passwords are in auth.users only)
   - Stores: full_name, email, role, status
   - Linked to auth.users via id

**Why This Architecture?**
- ✅ Security: Passwords handled by Supabase Auth (industry-standard hashing)
- ✅ Separation of concerns: Auth vs. profile data
- ✅ RLS works correctly: No recursion issues
- ✅ Production-ready: Follows Supabase best practices

**User Creation Flow:**

1. **Admin clicks "Add User"** in the frontend
2. **Frontend calls Edge Function** (`create-user`) with user data
3. **Edge Function verifies** requester is admin (checks users table)
4. **Edge Function creates auth user** via Admin API (service_role key)
5. **Edge Function inserts profile** into users table
6. **Edge Function sends invitation email** to new user
7. **User receives email**, clicks link, sets password
8. **User can log in** with email and password

**Important Security Rules:**
- 🚫 **NEVER** add password column to users table
- 🚫 **NEVER** store passwords manually
- 🚫 **NEVER** expose service_role key to frontend
- ✅ **ALWAYS** use Edge Function for user creation
- ✅ **ALWAYS** let Supabase Auth handle passwords

**Edge Function Setup:**

The Edge Function (`supabase/functions/create-user/index.ts`) must be deployed:

1. Deploy function: `supabase functions deploy create-user`
2. Set environment variables in Supabase Dashboard:
   - `SUPABASE_URL` (auto-set)
   - `SUPABASE_SERVICE_ROLE_KEY` (auto-set)
3. Function is accessible at: `{SUPABASE_URL}/functions/v1/create-user`

**RLS Policy Explanation:**

The RLS policies use JWT metadata to check admin role:

```sql
-- Checks JWT metadata, NOT users table (prevents recursion)
CREATE POLICY "Admin can insert users" ON users
    FOR INSERT WITH CHECK (
        (auth.jwt() ->> 'role') = 'admin'
    );
```

**Why JWT metadata?**
- No recursion: JWT is already available, no table query needed
- Fast: No database lookup required
- Secure: Set by Edge Function, not user-controlled

**Common Errors & Fixes:**

1. **"new row violates row-level security policy"**
   - Cause: RLS policy blocking INSERT
   - Fix: Ensure Edge Function sets `user_metadata.role = 'admin'` in JWT
   - Fix: Verify RLS policies use JWT metadata, not users table queries

2. **"infinite recursion detected"**
   - Cause: RLS policy queries users table to check permissions
   - Fix: Use JWT metadata instead (already fixed in schema)

3. **"password column does not exist"**
   - Cause: Attempting to insert password into users table
   - Fix: Remove password from insert. Passwords are in auth.users only.

4. **"Edge Function not found"**
   - Cause: Function not deployed
   - Fix: Deploy function: `supabase functions deploy create-user`

#### Security & Access Control

- **Row Level Security (RLS)**: Enforced on users table
- **Admin Access**: Only users with `role = 'admin'` and `status = 'active'` can manage users
- **Self-Read Access**: Users can read their own profile
- **Status Check**: Disabled users should be blocked from system access (implement in login/auth middleware)
- **Email Uniqueness**: Each email can only be associated with one user account

**Production Recommendations:**
- Implement role-based route protection (check user role before rendering Users page)
- Add login middleware to check user status before allowing access
- Use Supabase Edge Functions for secure user creation (avoids exposing service_role key)
- Implement audit logging for user management actions

#### Payment Balance Calculation Logic

The system calculates payment balances using the following formula:

```
Total Rent Amount = monthly_rate × rent_period_months
Total Paid Amount = SUM(all payments for this rent)
Unpaid Amount = Total Rent Amount - Total Paid Amount
```

**Validation Rules:**
- Unpaid amount cannot be negative
- Payment amount cannot exceed unpaid balance
- If unpaid amount = 0, rent is marked as "Fully Paid"
- System prevents payments when rent is fully paid (for new payments)

**Example:**
- Monthly Rate: $500
- Rent Period: 6 months
- Total Rent: $3,000
- Total Paid: $1,500
- Unpaid Balance: $1,500
- Maximum Payment Allowed: $1,500

#### Payment Form State Management

**Bug Fix: Customer Selection Reset Issue**

Previously, the payment form had a critical bug where the selected customer would reset when fetching unpaid balance data. This was caused by:

1. **Stale State Updates**: Using spread operator with async state updates
2. **Race Conditions**: Async functions calling each other with outdated state
3. **Re-render Issues**: State updates triggering unnecessary re-renders

**Solution Implemented:**

1. **Separate State Variables**: 
   - `selectedCustomerId` and `selectedRentId` are now separate state variables
   - These are never reset during data fetching operations

2. **useEffect for Side Effects**:
   - Customer selection triggers `useEffect` to fetch active rents
   - Rent selection triggers `useEffect` to fetch balance
   - No form state is reset during these operations

3. **Functional State Updates**:
   - All state updates use functional form: `setState(prev => ...)`
   - Ensures we always work with the latest state

4. **Controlled Components**:
   - Select inputs are controlled by `selectedCustomerId` and `selectedRentId`
   - These values persist through re-renders and async operations

**Result:**
- Customer selection remains stable during data fetching
- Payment form can be submitted successfully
- No unexpected resets or state loss

### Generating Reports

1. Go to **Reports** from the sidebar
2. Select report type (Rent Report or Payment Report)
3. Apply filters:
   - **Date Range**: Filter by start/end dates
   - **House**: Filter by specific house
   - **Room**: Filter by specific room (requires house selection)
   - **Customer**: Filter by customer (available for both report types)
   - **Rent Duration**: Filter by rent period (1, 3, 4, 5, 6, 12 months) - Rent reports only
   - **Payment Status**: Filter by payment status (Paid, Partial, Unpaid)
   - **Rent Reports**: Shows payment status for each rent
   - **Payment Reports**: Filters individual payments by overall rent status
   - **Rent Status**: Filter by rent status (Active, Completed, Cancelled) - Rent reports only
4. Click **Generate Report**
5. **Report Columns**:
   - **Rent Reports**: Room, Customer, Start Date, End Date, Duration, Rent Status, Total Rent, Paid, Payment Status
   - **Payment Reports**: Room, Customer, Payment Date, Payment Amount, Total Rent, Status, Method, Note
6. Export options:
   - **Print**: Print the report in invoice-style format (only report data, no UI)
   - **Export PDF**: Download as PDF with formatted tables
   - **Export Excel**: Download as Excel file with all data

#### Print Functionality

The print feature uses a dedicated print view that:

1. **Hides All UI Elements**: 
   - Sidebar, navbar, buttons, and filters are automatically hidden
   - Only the report data is printed

2. **Invoice-Style Layout**:
   - Professional header with logo and company name
   - Report title and date
   - Filter summary (if filters are applied)
   - Clean, bordered table with all report data
   - Footer with totals and summary information

3. **Print Behavior**:
   - Click **Print** button to open browser print dialog
   - Print preview shows only report content
   - No UI elements appear in the printed document
   - Professional invoice-style formatting

4. **Supported Reports**:
   - Rent Report (with totals: Total Rent, Total Paid, Outstanding)
   - Payment Report (with total payment amount)

**Note**: The print view is automatically generated from the current report data. Make sure to generate a report before printing.

#### Print Background Color Fix

**Issue**: Previously, printed reports had a grey/dark background overlay that made them look faded and unprofessional.

**Root Cause**: 
- Inherited background colors from admin panel layout (bg-gray-50)
- Tailwind CSS background classes affecting print view
- Browser print color adjustment settings

**Solution Implemented**:

1. **Force White Background**:
   - Added `background: #ffffff !important` to html, body, and print-area
   - Used `-webkit-print-color-adjust: exact` for proper color rendering
   - Set `opacity: 1` to remove any transparency

2. **Override Inherited Styles**:
   - Override all Tailwind `bg-*` classes in print mode
   - Remove backdrop filters and overlays
   - Force white background on all print-area children

3. **Table Styling**:
   - Table rows have white backgrounds
   - Header row uses light grey (#f3f4f6) for contrast
   - All text is black (#000000) for maximum readability

4. **Print Color Adjustment**:
   - Used `print-color-adjust: exact` to ensure colors print correctly
   - Prevents browser from adjusting colors for printing

**Result**:
- Clean white background on printed reports
- Professional invoice-style appearance
- No grey overlay or faded appearance
- Black text on white background for optimal readability

#### Print CSS Best Practices (Important)

**⚠️ CRITICAL: What NOT to Do**

When fixing print styles, avoid these common mistakes that cause blank screens:

1. **DO NOT use global selectors in print CSS**:
   ```css
   /* ❌ BAD - Hides everything on screen */
   @media print {
     * {
       display: none;
     }
   }
   ```

2. **DO NOT hide body or html**:
   ```css
   /* ❌ BAD - Causes blank screen */
   @media print {
     body {
       display: none;
     }
   }
   ```

3. **DO NOT apply print styles outside @media print**:
   ```css
   /* ❌ BAD - Affects screen view */
   .print-area {
     display: none; /* This is OK */
   }
   /* But don't hide screen content here */
   ```

4. **DO NOT use universal selectors without scoping**:
   ```css
   /* ❌ BAD - Too aggressive */
   @media print {
     * {
       background: white;
     }
   }
   ```

**✅ CORRECT Approach**:

1. **Always scope print styles to print area**:
   ```css
   /* ✅ GOOD - Scoped to print area only */
   @media print {
     #print-area * {
       background: white;
     }
   }
   ```

2. **Use explicit screen media queries**:
   ```css
   /* ✅ GOOD - Explicit screen visibility */
   @media screen {
     .reports-screen-view {
       display: block !important;
     }
   }
   ```

3. **Separate screen and print concerns**:
   - Screen: Use Tailwind classes (`bg-white`, `text-black`)
   - Print: Use scoped CSS inside `@media print`

4. **Test screen view FIRST, then print**:
   - Ensure page works on screen
   - Then apply print-only styles
   - Never sacrifice screen functionality for print

**Why Blank Screen Happened**:
- Aggressive CSS selectors (`* { ... }`) inside `@media print` can leak to screen
- Global background overrides can hide content
- Missing explicit screen visibility rules
- Print styles affecting screen view due to specificity issues

**Solution Applied**:
- Added explicit `@media screen` rules for visibility
- Scoped all print CSS to `#print-area` and `.print-area` only
- Removed global selectors from print CSS
- Added Tailwind `bg-white` class to Reports wrapper for screen
- Ensured screen content is always visible with `!important` flags

## 📄 Document Upload Setup

### Storage Configuration

1. **Bucket Name**: Must be exactly `documents` (case-sensitive)
2. **Storage Path**: Files are stored at `documents/rents/{rent_id}/{filename}`
3. **Supported File Types**:
   - PDF (`.pdf`)
   - Images (`.jpg`, `.jpeg`, `.png`)
   - Documents (`.doc`, `.docx`)

### Storage Policies

The SQL schema includes storage policies that allow authenticated users to:
- **INSERT**: Upload documents
- **SELECT**: Read/view documents
- **DELETE**: Remove documents

These policies are automatically created when you run `supabase-schema.sql`.

### Upload Process

1. Select document type (PDF, Image, or DOC/DOCX)
2. Choose file from your device
3. Click **Upload Document**
4. Status indicators:
   - **Uploading...**: File is being uploaded
   - **Success**: Document uploaded successfully
   - **Failed**: Error message displayed

### File Organization

Documents are organized by rent ID:
```
documents/
  └── rents/
      ├── {rent_id_1}/
      │   ├── file1.pdf
      │   └── file2.jpg
      └── {rent_id_2}/
          └── file3.pdf
```

## 🔒 Security

- All routes are protected and require authentication
- Supabase Row Level Security (RLS) configured for all tables
- Storage policies restrict access to authenticated users only
- Environment variables are used for sensitive configuration
- File uploads are validated (type and extension) before upload
- Files are stored securely in Supabase Storage with organized structure

## 🚀 Building for Production

```bash
npm run build
```

The production build will be in the `dist` directory.

## 📝 Environment Variables

Create a `.env` file with:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**Important**: Never commit your `.env` file to version control.

## 🐛 Troubleshooting

### Common Issues

1. **"Missing Supabase environment variables"**
   - Ensure your `.env` file exists and contains the correct values
   - Restart the dev server after creating/updating `.env`

2. **"Failed to load data"**
   - Check your Supabase project is active
   - Verify database tables are created
   - Check browser console for detailed error messages

3. **"Failed to upload document"**
   - **Bucket doesn't exist**: Create a bucket named `documents` in Supabase Storage
   - **Storage policies missing**: Run the storage policies SQL from `supabase-schema.sql`
   - **File type mismatch**: Ensure file extension matches selected document type
   - **File too large**: Check Supabase storage limits (free tier: 1GB)
   - **Authentication error**: Ensure you're logged in and session is valid
   - **Check browser console**: Look for detailed error messages

4. **"Rent duration validation error"**
   - Ensure rent duration is at least 1 month
   - Check that start date is before end date
   - Verify rent period months is a valid option (1, 3, 4, 5, 6, 12)

5. **"Total rent not calculating"**
   - Ensure a room is selected (monthly rate is required)
   - Verify rent duration is selected
   - Check that monthly rate is a valid number

6. **"End date not auto-calculating"**
   - Ensure start date is selected
   - Verify rent duration is selected
   - Check browser console for JavaScript errors

7. **"Authentication errors"**
   - Verify email provider is enabled in Supabase
   - Check user credentials are correct
   - Ensure user exists in Supabase Auth

16. **"new row violates row-level security policy for table users"**
    - **Cause**: RLS policy blocking user creation
    - **Fix**: Ensure Edge Function is deployed: `supabase functions deploy create-user`
    - **Fix**: Verify your user has `role = 'admin'` in users table
    - **Fix**: Check that RLS policies use JWT metadata (see schema comments)
    - **Fix**: Ensure Edge Function sets `user_metadata.role` when creating auth user

17. **"infinite recursion detected in policy for relation users"**
    - **Cause**: RLS policy queries users table to check permissions (circular dependency)
    - **Fix**: Run updated `supabase-schema.sql` which uses JWT metadata instead
    - **Fix**: Policies now check `auth.jwt() ->> 'role'` instead of querying users table
    - **See**: Schema comments explain why JWT metadata is used

18. **"Edge Function create-user not found"**
    - **Cause**: Function not deployed to Supabase
    - **Fix**: Deploy function: `supabase functions deploy create-user`
    - **Fix**: Verify function exists in Supabase Dashboard → Edge Functions
    - **See**: `DEPLOY_EDGE_FUNCTION.md` for complete deployment guide

19. **"Failed to create user: Permission denied"**
    - **Cause**: Requester is not admin, or Edge Function can't verify admin status
    - **Fix**: Ensure your user has `role = 'admin'` and `status = 'active'` in users table
    - **Fix**: Check Edge Function logs in Supabase Dashboard for detailed error
    - **Fix**: Verify you're logged in when calling the function

8. **"Storage policy errors"**
   - Run the storage policies SQL from `supabase-schema.sql`
   - Verify bucket name is exactly `documents`
   - Check that user is authenticated

9. **"Payment amount exceeds unpaid balance"**
   - Check the unpaid balance in the Payment Summary section
   - Ensure payment amount does not exceed the displayed balance
   - For fully paid rents, no new payments can be added

10. **"This customer has no active rent"**
    - Verify the customer has a rent with end_date >= current date
    - Check that the rent exists and is not expired
    - Create a new rent for the customer if needed

11. **"Payment balance not calculating"**
    - Ensure rent has `total_rent_amount` or `monthly_rate` and `rent_period_months`
    - Check that payments table has correct `rent_id` references
    - Verify database connection and query execution

12. **"Customer selection resets in payment form" (FIXED)**
    - This bug has been fixed in the latest version
    - The fix uses separate state variables (`selectedCustomerId`, `selectedRentId`)
    - Data fetching is handled in `useEffect` hooks that don't reset form state
    - Customer selection now remains stable during async operations
    - If you still experience this issue, ensure you're using the latest code version

13. **"Print shows entire UI instead of just report" (FIXED)**
    - This has been fixed with dedicated print styles
    - Print media queries automatically hide sidebar, navbar, buttons, and filters
    - Only the report data in `.print-area` is visible when printing
    - If UI still appears in print:
      - Check browser print preview
      - Ensure CSS print styles are loaded
      - Clear browser cache and try again
    - The print view uses an invoice-style layout with header, table, and footer

14. **"Printed report has grey/dark background" (FIXED)**
    - This has been fixed with explicit white background rules
    - Print styles now force `#ffffff` background on all print elements
    - If you still see grey background:
      - Check browser print settings (ensure "Background graphics" is enabled)
      - Clear browser cache
      - Verify CSS print styles are loaded
      - Some browsers may require `print-color-adjust: exact` (already included)
    - The fix ensures clean white background with black text for professional invoice appearance

15. **"Reports page is blank after fixing print background" (FIXED)**
    - This was caused by aggressive CSS selectors in print styles affecting screen view
    - **Root Cause**: Global selectors like `* { ... }` inside `@media print` can leak to screen
    - **Solution Applied**:
      - Scoped all print CSS to `#print-area` and `.print-area` only
      - Added explicit `@media screen` rules to ensure screen visibility
      - Removed global selectors from print CSS
      - Added Tailwind `bg-white` class to Reports wrapper for screen
    - **Prevention**: Always scope print CSS, never use global selectors, test screen view first
    - If page is still blank:
      - Check browser console for errors
      - Verify CSS is loading correctly
      - Clear browser cache
      - Ensure `@media screen` rules are present

## 📸 Screenshots

*Screenshots of the application will be added here*

## 🤝 Contributing

This is a complete, production-ready system. Feel free to extend it with additional features:

- Multi-role support (landlord, tenant, etc.)
- Email notifications
- Advanced analytics
- Mobile app integration
- Payment gateway integration

## 📄 License

This project is open source and available for use.

## 👨‍💻 Development

### Code Style

- Use functional components with hooks
- Follow React best practices
- Use async/await for async operations
- Keep components focused and reusable
- Add comments for complex logic

### Best Practices

- Always validate user input
- Handle loading and error states
- Use environment variables for configuration
- Keep service functions separate from components
- Use utility functions for common operations

## 🎨 Customization

### Colors

Edit `tailwind.config.js` to customize the color scheme:

```js
colors: {
  primary: { ... },
  secondary: { ... },
}
```

### Logo

Replace the logo in `AdminLayout.jsx` with your own branding.

## 📞 Support

For issues or questions, please check:
- Supabase Documentation: https://supabase.com/docs
- React Documentation: https://react.dev
- Tailwind CSS Documentation: https://tailwindcss.com/docs

---

**Built with ❤️ using React and Supabase**

