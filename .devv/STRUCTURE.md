# This file is only for editing file nodes, do not break the structure
## Project Description
Equine Journal is a comprehensive digital journal system for horse owners and caretakers to track multiple horses' information, health records, vaccinations, and care schedules. The platform enables organized record-keeping with special attention to critical health matters.

## Key Features
- Email OTP authentication system ✓
- Protected dashboard with user session management ✓
- Beautiful organic modernism design with earthy equestrian palette ✓
- Responsive design for all devices ✓
- Horse profile management with CRUD operations ✓
- Horse image upload with file storage to disk and database ✓
- Horse list view with cards ✓
- Horse detail page with comprehensive information ✓
- Journal entry system with categories ✓
- Category management with color coding ✓
- Journal filtering by horse, category, and date ✓
- Cost tracking in journal entries ✓
- Vaccination tracking with smart alerts ✓
- Overdue and upcoming vaccination notifications ✓
- Vaccination certificate image upload ✓
- Dashboard vaccination alert widgets ✓
- Dashboard bale status summary cards ✓
- Dashboard shows only non-reimbursed bad bales ✓
- Deliveries quick action card on dashboard ✓
- User management with role-based access control ✓
- Settings page with profile and notification preferences ✓
- Statistics and analytics dashboard ✓
- Admin-only user management interface ✓
- PDF export for individual horse profiles with full details ✓
- PDF export for all horses (summary registry) ✓
- Email notification system for vaccination reminders ✓
- Individual user notifications for upcoming/overdue vaccinations ✓
- Admin batch notification system for all users ✓
- Hay delivery management system with full CRUD operations ✓
- Price per kg and kg per delivery tracking (replaced cost per bale) ✓
- Automatic total cost calculation (kg × price/kg) ✓
- Edit delivery information with validation ✓
- Delete delivery with confirmation dialog and cascade delete ✓
- Automatic bale creation linked to deliveries ✓
- Bale status tracking (open=blue, closed=green, reimbursed, bad) ✓
- Open/closed date tracking with auto-date setting ✓
- Toggle bale status between open and closed freely ✓
- Date preservation when toggling status (dates never cleared) ✓
- Explicit date preservation in all toggle scenarios ✓
- Conditional date inclusion in updates (only if values exist) ✓
- Duration counter from open to now/closed ✓
- Inline date editing for all bale dates ✓
- Warm date tracking (when bale starts to go bad) ✓
- Red-highlighted warm date field in UI ✓
- Proper table column alignment with all headers matching data cells ✓
- Configurable warning thresholds for winter/summer ✓
- Warning badges for bales open too long ✓
- Settings interface for configuring bale warning thresholds ✓
- Cost prediction modal for next 6 months based on consumption patterns ✓
- Seasonal adjustment for consumption predictions (winter/summer) ✓
- Monthly breakdown of predicted costs and bale usage ✓
- Cost prediction uses new pricing model (kg × price/kg) for accurate forecasts ✓
- Enhanced error handling and debugging for deliveries and bales ✓
- Console logging for troubleshooting data fetching ✓
- Comprehensive debug logging for bale status toggling ✓
- Detailed console output for tracking update flow ✓
- Fixed disabled button restrictions to enable full toggle functionality ✓
- Bale consumption rate tracking and analytics system ✓
- Real-time consumption rate calculation (daily/monthly) ✓
- Seasonal pattern analysis (winter vs summer consumption) ✓
- Monthly consumption trend history ✓
- Average bale lifespan tracking (open to closed duration) ✓
- Inventory depletion predictions based on current rate ✓
- Cost analysis with average per-bale costs ✓
- Dedicated analytics dashboard with detailed insights ✓
- Consumption summary cards on dashboard and deliveries page ✓
- Visual progress bars for monthly trends ✓
- Open bales tracking with duration display ✓
- Recent closed bales summary (last 30 days) ✓
- Supplier management system with contact information ✓
- Add/edit/delete suppliers with full contact details ✓
- Supplier selection in delivery forms with autocomplete ✓
- Quick-add supplier functionality from delivery dialogs ✓
- Suppliers quick action card on dashboard ✓
- Dedicated suppliers management page ✓

## Data Storage
**Database Tables:**
- `horses` (f2aprpw1rncw) - Horse profiles with parentage, breed, and status info
- `categories` (f2aps419kk5c) - Journal entry categories with color coding
- `journal_entries` (f2apsjfkjbb4) - Daily care logs with categories and costs
- `vaccinations` (f2apt9o74yrk) - Vaccination schedules with alerts and certificates
- `user_profiles` (f2auhaazp1q8) - User profiles with role-based access control (admin/user)
- `deliveries` (f2e4qc1hewao) - Hay delivery records with supplier, invoice, and payment status
- `bales` (f2e4qc1hewap) - Individual hay bale tracking with status and date information
- `suppliers` (f2f5guqwepds) - Supplier contact information (name, contact person, email, phone, address, notes)

**Local Storage:**
- Zustand persist for auth state

## Devv SDK Integration
**Built-in Services:**
- `auth` - Email OTP authentication ✓
- `table` - NoSQL database operations ✓
- `file-upload` - Image upload for horses, journal entries, and vaccination certificates ✓

**External Services:**
- `email` (Resend) - Email notification service for vaccination reminders ✓
  * Requires Resend API key configuration in project settings
  * Sends HTML-formatted emails with vaccination details
  * Supports both upcoming (14-day advance) and overdue alerts

## Special Requirements
- Original PRD mentioned MySQL but using Devv NoSQL tables instead
- Design style: Organic modernism with natural earthy colors (forest greens, warm browns, neutral backgrounds)
- Vaccination alert system with overdue/upcoming notifications (14-day advance warning) ✓
- Role-based access: Admin users can manage other users and access admin features ✓
- **Restricted Access Control**: Only users created by admins in user_profiles table can log in ✓
  * Unregistered emails are rejected BEFORE OTP is sent (early validation) ✓
  * Pre-login email verification prevents unauthorized OTP requests ✓
  * Admin creates users via AddUserDialog with temporary UID
  * On first login, temporary UID is migrated to real auth UID
  * First user to register automatically becomes admin (legacy behavior removed)
  * Enhanced error handling with proper logout and form reset on access denial ✓
- **Language: Swedish** - User interface fully translated to Swedish ✓ COMPLETE
  * All pages translated to Swedish ✓
  * All dialog components translated ✓
  * All toast notifications translated ✓
  * Email notification templates translated (notification-service.ts) ✓
  * Store error messages translated (horses-store.ts, vaccinations-store.ts) ✓
  * AdminSettingsPage.tsx - ✓ Complete with Swedish translations
  * Date formatting using Swedish locale (sv-SE) ✓

## File Structure

/src
├── assets/          # Static resources directory
│
├── components/      # Components directory
│   ├── ui/         # Pre-installed shadcn/ui components
│   ├── ProtectedRoute.tsx  # Auth route guard component
│   ├── AddHorseDialog.tsx  # Horse creation modal with form
│   ├── EditHorseDialog.tsx # Horse editing modal with form
│   ├── AddJournalDialog.tsx # Journal entry creation modal
│   ├── AddCategoryDialog.tsx # Category creation modal
│   ├── AddVaccinationDialog.tsx # Vaccination record creation modal
│   ├── AddUserDialog.tsx # User creation modal (admin only)
│   ├── AddDeliveryDialog.tsx # Hay delivery creation modal with supplier selection and automatic bale generation
│   ├── EditDeliveryDialog.tsx # Delivery editing modal with supplier selection and validation
│   ├── AddSupplierDialog.tsx # Supplier creation modal with contact information
│   ├── EditSupplierDialog.tsx # Supplier editing modal with contact information
│   ├── CostPredictionDialog.tsx # Cost prediction modal with 6-month forecast, seasonal analysis, and historical patterns
│   # Note: Delete delivery uses AlertDialog from shadcn/ui inline in DeliveriesPage
│   └── HorseCard.tsx       # Horse profile card component
│
├── hooks/          # Custom Hooks directory
│   ├── use-mobile.tsx # Mobile detection Hook
│   └── use-toast.ts  # Toast notification system Hook
│
├── lib/            # Utility library directory
│   ├── utils.ts    # Utility functions, including cn function for merging Tailwind classes
│   ├── pdf-export.ts  # PDF generation utilities using jsPDF and html2canvas
│   └── notification-service.ts  # Email notification service for vaccination reminders
│
├── pages/          # Page components directory (React Router structure)
│   ├── HomePage.tsx      # Entry redirect page (redirects to login or dashboard)
│   ├── LoginPage.tsx     # Email OTP authentication page
│   ├── DashboardPage.tsx # Main dashboard with stats, alerts, consumption insights, bale status summary, quick navigation (horses, journal, vaccinations, deliveries, suppliers, warnings), and admin section
│   ├── HorsesPage.tsx    # Horse list view with add functionality
│   ├── HorseDetailPage.tsx # Individual horse profile with journal entries and vaccinations
│   ├── JournalPage.tsx   # Journal entries list with filters
│   ├── CategoriesPage.tsx # Category management (create/edit categories)
│   ├── VaccinationsPage.tsx # Vaccination management with alert filters
│   ├── SettingsPage.tsx  # User settings with profile, notification preferences, and bale warning thresholds
│   ├── UsersPage.tsx     # User management page (admin only)
│   ├── StatisticsPage.tsx # Analytics dashboard with cost tracking, category breakdown, monthly trends
│   ├── DeliveriesPage.tsx # Hay delivery management with list view, consumption summary, and statistics
│   ├── BalesPage.tsx     # Individual bale management for a delivery with status tracking and warnings
│   ├── SuppliersPage.tsx # Supplier management with contact information (name, email, phone, address, notes)
│   ├── HayAnalyticsPage.tsx # Comprehensive hay consumption analytics with seasonal patterns, trends, predictions, cost analysis
│   └── NotFoundPage.tsx  # 404 error page
│
├── store/          # State management directory (Zustand)
│   ├── auth-store.ts   # Authentication state with persist
│   ├── horses-store.ts # Horse data management with CRUD operations
│   ├── journal-store.ts # Journal entries and categories store
│   ├── vaccinations-store.ts # Vaccination records with alert helpers
│   ├── users-store.ts  # User profiles with role-based access control
│   ├── admin-settings-store.ts  # Admin settings (SMTP configuration, bale warning thresholds)
│   ├── deliveries-store.ts # Hay delivery management with CRUD operations and cascade delete
│   ├── bales-store.ts  # Individual bale tracking with status management, warning helpers, and batch delete by delivery
│   ├── suppliers-store.ts # Supplier contact management with CRUD operations
│   └── analytics-store.ts # Consumption analytics with rate calculation, seasonal patterns, predictions, and trends
│
├── App.tsx         # Root component with React Router configuration
│                   # Routes: /, /login, /dashboard, /horses, /horses/:id, /journal, 
│                   #         /categories, /vaccinations, /settings, /admin/settings, /users, /statistics,
│                   #         /deliveries, /deliveries/:deliveryId, /suppliers, /hay-analytics
│
├── main.tsx        # Entry file, renders root component and mounts to DOM
│
├── index.css       # Global styles - Organic Modernism design system
│                   # Forest green primary, warm saddle brown secondary, sage green accent
│
└── vite-env.d.ts
