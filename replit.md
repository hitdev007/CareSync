# CareSync™ - AI-Enabled Patient Journey Orchestration Platform

## Overview
CareSync™ is an AI-powered healthcare platform designed for federal (DHA, VA, CMS) and commercial healthcare organizations. The platform provides multi-role portals with AI-driven prior authorization, cost transparency, and care coordination workflows.

## Current Status
**MVP Development In Progress**

### Completed Features
✅ **Database Schema & Infrastructure** (Task 1)
- Comprehensive PostgreSQL schema for healthcare authorization workflow
- Tables: users, patients, providers, procedures, authorizations, alternatives, activities
- Foreign key relationships and indexes on frequently queried fields
- Session management table for Replit Auth
- Seeded with 10 common medical procedures (CPT/HCPCS codes)

✅ **Authentication System** (Task 2)  
- Replit Auth integration with OpenID Connect
- Role-based access control (Patient, Provider, Admin)
- User role selection workflow with auto-profile creation
- Protected API routes with session management
- Secure session storage in PostgreSQL
- User profile menu with logout functionality
- Protected route redirects (unauthenticated users → landing page)

✅ **Provider Workflow** (Task 3)
- Prior authorization request submission
- Procedure selection and clinical justification
- Patient information management
- Auto-creation of provider/patient profiles on role selection

### Planned Features
- AI-powered authorization analysis (OpenAI integration)
- Admin review workflow
- Patient portal with cost transparency
- Real-time status updates
- Care coordination workflows

## Technical Stack
- **Frontend**: React, TypeScript, Wouter, TanStack Query, Shadcn UI
- **Backend**: Express.js, Node.js
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: Replit Auth (OpenID Connect)
- **AI**: OpenAI API (configured, not yet implemented)
- **Design**: Healthcare-Optimized Material Design with deep blue theme

## Database Schema

### Core Tables
- **users**: Authentication and profile data
- **patients**: Patient demographics and insurance information
- **providers**: Healthcare provider credentials and organization
- **procedures**: Medical procedures with CPT/HCPCS codes
- **authorizations**: Prior authorization requests and AI analysis
- **alternatives**: Cost-effective procedure alternatives
- **activities**: Audit trail for authorization workflow

### Key Relationships
- Users can be patients, providers, or admins (role-based)
- Authorizations link patients, providers, and procedures
- Alternatives suggest cost-effective options for authorizations
- Activities track all workflow changes

## Architecture Notes
- All sensitive data stored in PostgreSQL (no in-memory storage)
- AI analysis results stored as JSONB for flexibility
- Indexes on foreign keys for query performance
- Session-based authentication with secure cookie handling

## Compliance Considerations
- CMS-0057-F timeline compliance (planned)
- TEFCA exchange integration (planned)
- FHIR/HL7/X12 integration (planned)
- FedRAMP environment support (planned)
- HIPAA compliance measures implemented

## Recent Changes

### Oct 15, 2025 - Authentication & Navigation Bug Fixes
**Critical Bug Fixes:**
- ✅ Fixed provider authorization 403 error: Auto-create provider/patient profiles when users select roles
- ✅ Fixed protected route 404 issue: Unauthenticated users now redirect to landing page instead of seeing 404
- ✅ Improved role selection UX: Uses Wouter Redirect component for smooth navigation

**Technical Changes:**
- Modified `/api/user/role` endpoint to auto-provision provider/patient database records
- Added catch-all redirect routes for unauthenticated and no-role user states
- Replaced `window.location.href` with Wouter `Redirect` for better SPA navigation

### Oct 14, 2025
- Fixed session cookie configuration for development environment
- Added database indexes for authorization queries
- Implemented role selection workflow
- Updated landing page with proper login flow
- Added user profile menu in dashboard headers
