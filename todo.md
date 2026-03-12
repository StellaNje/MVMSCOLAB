# Military Visitor Management System - TODO

## Database & Schema
- [x] Extend users table with rank, service_number, unit, role (admin/officer/gate_personnel)
- [x] Create visitors table with all required fields
- [x] Create visits table with check-in/out, status, pre-registration
- [x] Create pre_registrations table
- [x] Create notifications table
- [x] Run db:push to apply migrations

## Backend (tRPC Routers)
- [x] Visitor CRUD router (create, list, search, get by ID)
- [x] Visit router (check-in, check-out, history, status)
- [x] Pre-registration router (create, list, approve, notify gate)
- [x] Officer router (list officers for host selection)
- [x] Notification router (create, list, mark read)
- [x] Reports router (daily logs, trends, analytics, audit trail)
- [x] OCR router (scan ID card image, extract fields via LLM vision)
- [x] Admin router (user management, system settings)

## Frontend - Global
- [x] Design system: military navy/gold color palette, elegant typography
- [x] MvmsLayout with MVMS branding sidebar
- [x] Sidebar navigation with role-based menu items
- [x] Global header with notifications bell and user profile

## Frontend - Pages
- [x] Dashboard / Home (stats overview, recent activity, charts)
- [x] Pre-Registration page (officer form to register expected visitors)
- [x] Gate Control page (check-in/check-out, manual entry)
- [x] Visitor Management page (full visitor list, search, history)
- [x] Visitor Detail page (full profile, visit history)
- [x] New Visitor / Gate Pass creation form
- [x] Notifications page (gate alerts, officer notifications)
- [x] Reports & Analytics page (charts, logs, export CSV)
- [x] User Management page (admin only)
- [x] Profile / Settings page

## OCR & Scanning
- [x] ID card image capture (file upload)
- [x] OCR extraction using LLM vision API (extract name, ID number from image)
- [x] Auto-populate visitor form from OCR results

## Notifications
- [x] Real-time polling for gate personnel notifications (30s interval)
- [x] Officer desk notification when visitor arrives
- [x] Pre-registration approval notification to gate

## Reporting
- [x] Daily visitor log table with export CSV
- [x] Check-in/out trend chart (area chart)
- [x] Visitor type breakdown (pie + bar chart)
- [x] Audit trail log (admin only)
- [ ] Printable gate pass / visitor badge (future enhancement)

## Security & Compliance
- [x] Role-based access control (admin, officer, gate_personnel)
- [x] Protected routes per role
- [x] Audit logging for all actions

## Testing
- [x] Auth logout tests
- [x] RBAC tests (admin/officer/gate role enforcement)
- [x] Report access control tests
- [x] Officer list tests

## Gate Pass PDF Feature
- [x] Add visitor photo capture (webcam/upload) to gate control check-in form
- [x] Store visitor photo URL in visitors table (add photoUrl column)
- [x] Install pdfkit / jsPDF server-side PDF generation library
- [x] Build tRPC procedure to generate PDF gate pass with visitor details, photo, QR code
- [x] Add QR code generation (encodes gate pass code + visit ID)
- [x] Professional military-style PDF layout (header, seal, fields, QR code)
- [x] Add "Download Gate Pass" button on GateControl active visits table
- [x] Add "Download Gate Pass" button on VisitorDetail visit history
- [x] Add "Download Gate Pass" button on Reports visit log
- [x] Write tests for gate pass generation procedure

## Blacklist / Watchlist Alert Feature
- [x] Add dedicated blacklist table to schema (separate from visitor flagging)
- [x] Add backend procedures: flag visitor, unflag visitor, check flag by ID number, list all flagged
- [x] Real-time ID lookup alert in Gate Control: red banner when flagged visitor detected
- [x] Block gate pass creation for flagged visitors (require admin override with reason)
- [x] Admin override flow: admin can approve entry with mandatory justification note
- [x] Blacklist Management page (admin only): add to blacklist, remove, view history
- [x] Audit log entries for all blacklist actions
- [x] Flagged visitor badge on Visitor Management and Visitor Detail pages
- [x] Write tests for blacklist procedures

## Contractor Recurring Access Module
- [x] Add contractors table (profile: name, ID, company, mobile, email, photo, clearance level)
- [x] Add contracts table (contractId, contractorId, startDate, endDate, accessZones, status, approvedBy)
- [x] Add contractor_visits table (for tracking recurring visits separately from regular visitors)
- [x] Add clearance levels enum: UNCLASSIFIED, CONFIDENTIAL, SECRET, TOP_SECRET
- [x] Add access zones enum: MAIN_GATE, ADMIN_BLOCK, TECHNICAL_AREA, RESTRICTED_ZONE, CLASSIFIED_AREA
- [x] Add contract status enum: ACTIVE, EXPIRED, SUSPENDED, PENDING_APPROVAL
- [x] Run db:push to apply contractor schema migrations
- [x] Add contractor tRPC router: create, list, getById, update, suspend, reinstate
- [x] Add contract tRPC router: create, list, getById, renew, expire, getExpiringSoon
- [x] Add contractor visit procedure: checkIn, checkOut, getHistory
- [x] Add db query helpers for all contractor/contract operations
- [x] Auto-clearance check: gate looks up contractor by ID, validates active contract + clearance
- [x] Contractor Management page (admin/officer): list all contractors with status badges
- [x] Contractor Detail page: profile, active contract, visit history, clearance info
- [x] Create/Edit Contractor form: full profile + contract details in one flow
- [x] Contract renewal dialog: extend end date with new approver sign-off
- [x] Suspend/Reinstate contractor dialog with reason
- [x] Expiry alerts: notify admins 7 days and 1 day before contract expires
- [x] Add contractor quick-lookup to Gate Control (separate tab from regular visitors)
- [x] Show contractor clearance badge and access zones on gate check-in
- [x] Add Contractors nav item to sidebar
- [x] Add /contractors and /contractors/:id routes to App.tsx
- [x] Write vitest tests for contractor and contract procedures

## KDF Theme & Dashboard Enhancement
- [x] Upload KDF logo to CDN via manus-upload-file --webdev
- [x] Replace sidebar shield icon with KDF logo image
- [x] Apply KDF colour palette: navy blue (#1a2744), crimson red (#c0392b), gold (#d4a017) as CSS variables
- [x] Update index.css with KDF-themed primary, accent, and destructive colours
- [x] Update MvmsLayout branding with KDF logo and "KENYA DEFENCE FORCES" subtitle
- [x] Add real-time contractor stats KPI card to dashboard (contractors on-site)
- [x] Add combined on-site count (visitors + contractors) to dashboard header
- [x] Add contractor trend line to the 14-day area chart
- [x] Add contractor check-in/check-out to recent activity feed
- [x] Auto-refresh dashboard stats every 30 seconds
- [x] Update dashboard greeting to show KDF branding

## QR Code Pre-Registration Feature
- [x] Add public tRPC procedure for QR-based pre-registration (no auth required)
- [x] Add public procedure to fetch officers list for the QR form dropdown
- [x] Build mobile-friendly public pre-registration page (/qr-register)
- [x] KDF-branded form with logo, flag colours, all required visitor fields
- [x] Officer lookup dropdown (service number, rank, name) on QR form
- [x] Form validation and success confirmation screen
- [x] Auto-notify gate personnel on QR pre-registration submission
- [x] Generate branded KDF QR code PNG linking to /qr-register
- [x] Build QR Code Management page (admin) showing QR, download button, stats
- [x] Add QR Management nav item to sidebar (admin only)
- [x] Write tests for public pre-registration procedure

## Mobile Navigation Fix
- [x] Diagnose why Pre-Registration and other nav items are hidden on mobile
- [x] Fix mobile sidebar/drawer to show all navigation items with scroll
- [x] Ensure hamburger menu opens full nav drawer on mobile
- [x] Make nav items touch-friendly with adequate tap target sizes
- [x] Test all nav items visible and accessible on small screens

## Progressive Web App (PWA) Feature
- [x] Install vite-plugin-pwa and web-push packages
- [x] Generate VAPID key pair for Web Push
- [x] Create web app manifest (manifest.webmanifest) with KDF branding
- [x] Generate PWA icons (192x192, 512x512) from KDF logo
- [x] Register service worker in main.tsx for offline caching
- [x] Add push_subscriptions table to database schema
- [x] Add backend: save/delete push subscription procedure
- [x] Add backend: sendPushToUser and sendPushToRole helpers using web-push
- [x] Add backend: trigger push on visitor check-in (host officer + gate personnel notified)
- [x] Add backend: trigger push on pre-registration creation (gate personnel notified)
- [x] Add backend: trigger push on blacklist entry added (gate personnel alerted)
- [x] Add frontend: usePushNotifications hook with subscribe/unsubscribe/test
- [x] Add frontend: PushNotificationBanner component with enable/disable/test buttons
- [x] Add PushNotificationBanner to Notifications page
- [x] Write tests for push subscription procedures (6 tests)
