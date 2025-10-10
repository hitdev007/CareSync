# CareSync™ Design Guidelines

## Design Approach: Healthcare-Optimized Material Design

**Rationale:** Enterprise healthcare platform requiring information density, regulatory compliance, and multi-role workflows. Material Design provides the professional foundation, data visualization strength, and accessibility needed for medical applications where clarity and trust are paramount.

---

## Core Design Principles

1. **Clinical Clarity** - Information hierarchy that supports rapid decision-making
2. **Trust Through Transparency** - Clear status indicators, plain language, predictable patterns
3. **Efficient Workflows** - Minimize clicks, surface critical data, streamlined navigation
4. **Universal Accessibility** - WCAG 2.1 AA compliance, healthcare-grade readability

---

## Color Palette

### Primary Colors (Medical Professional Trust)
- **Primary Brand**: 210 85% 45% (Deep Blue - authority, trust)
- **Primary Light**: 210 75% 65% (for backgrounds, hover states)
- **Primary Dark**: 210 90% 30% (for emphasis, active states)

### Semantic Status Colors
- **Success/Approved**: 142 76% 36% (Medical green)
- **Warning/Pending**: 38 92% 50% (Amber - not gold)
- **Error/Denied**: 0 84% 60% (Clinical red)
- **Info/In Progress**: 199 89% 48% (Cyan)

### Neutral Foundation
- **Background**: 210 20% 98% (Light mode base)
- **Surface**: 0 0% 100% (Cards, panels)
- **Border**: 214 32% 91% (Subtle dividers)
- **Text Primary**: 222 47% 11% (Near-black for readability)
- **Text Secondary**: 215 16% 47% (Metadata, labels)

### Dark Mode
- **Background**: 222 47% 11%
- **Surface**: 217 33% 17%
- **Border**: 217 19% 27%
- **Text Primary**: 210 20% 98%

---

## Typography

### Font Stack
- **Primary**: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif
- **Monospace**: 'IBM Plex Mono', 'Consolas', monospace (for codes, IDs)

### Type Scale
- **Display**: 2.5rem / 600 (Dashboard headers)
- **H1**: 2rem / 600 (Page titles)
- **H2**: 1.5rem / 600 (Section headers)
- **H3**: 1.25rem / 600 (Subsections)
- **Body**: 1rem / 400 (Default text)
- **Body Emphasis**: 1rem / 500 (Important content)
- **Small**: 0.875rem / 400 (Metadata, captions)
- **Label**: 0.75rem / 500 (Form labels, uppercase tracking-wide)

---

## Layout System

### Spacing Scale (Tailwind Units)
- **Micro spacing**: 1, 2 (tight elements)
- **Standard spacing**: 4, 6, 8 (component internal padding)
- **Section spacing**: 12, 16, 20 (between major elements)
- **Page spacing**: 24, 32 (top-level sections)

### Container Strategy
- **Dashboard/Admin**: max-w-7xl (wide for data tables)
- **Patient Portal**: max-w-6xl (focused content)
- **Forms/Details**: max-w-4xl (optimal input width)
- **Reading Content**: max-w-prose

### Grid Patterns
- **3-Column Dashboard**: grid-cols-1 md:grid-cols-2 lg:grid-cols-3 (metrics, KPIs)
- **2-Column Forms**: lg:grid-cols-2 gap-6 (paired inputs)
- **Data Tables**: Full-width responsive with horizontal scroll

---

## Component Library

### Navigation
- **Top Navigation**: Fixed header with role-based menu, notification bell, user avatar
- **Sidebar (Admin/Provider)**: Collapsible left sidebar with icon + label navigation
- **Patient Portal Nav**: Top-only navigation, simplified menu structure
- **Breadcrumbs**: For multi-level navigation (Provider → Patient → Authorization)

### Data Display
- **Status Badges**: Pill-shaped, color-coded (approved/pending/denied), with icon prefixes
- **Timeline**: Vertical timeline for care journey, connected nodes, date markers
- **Data Cards**: Elevated (shadow-sm) cards with header, metric, trend indicator
- **Tables**: Striped rows, sticky headers, sort indicators, row actions dropdown
- **Progress Indicators**: Linear progress for approval likelihood (0-100% with color gradient)

### Forms & Inputs
- **Input Fields**: Outlined style, floating labels, helper text below, error state with red border
- **Dropdowns**: Native-styled selects with custom arrow icon
- **Date Pickers**: Calendar popup, range selection for date ranges
- **File Upload**: Drag-drop zone with file preview and upload progress

### AI-Specific Components
- **AI Prediction Card**: Confidence score (0-100%), reasoning text, alternative suggestions list
- **Cost Comparison Table**: Side-by-side procedure costs with OOP calculation breakdown
- **Authorization Requirement Badge**: Auto-detected procedures needing prior auth, highlighted in procedure lists

### Overlays
- **Modals**: Centered, max-w-2xl, backdrop blur, smooth slide-in animation
- **Slide-over Panels**: Right-side detail panels for patient/authorization details
- **Toasts**: Top-right notifications with auto-dismiss, icon + message

---

## Role-Specific Design Patterns

### Patient Portal
- **Hero Dashboard**: Large metric cards (upcoming appointments, pending auths, OOP savings)
- **Care Journey Timeline**: Visual progress through treatment phases
- **Cost Transparency Widget**: Clear breakdown of insurance coverage vs. OOP

### Provider Dashboard
- **Patient Queue**: Table view with search, filters, status columns
- **Authorization Submit Form**: Multi-step wizard with AI assistance
- **Clinical Decision Support**: AI suggestions highlighted in yellow info boxes

### Admin Interface
- **Analytics Overview**: Multi-metric dashboard with charts (Chart.js recommended)
- **Workflow Management**: Kanban board or list view for authorization queues
- **Bulk Actions**: Checkbox selection, batch approve/reassign actions

---

## Images & Media

### Hero Images
- **Patient Portal Hero**: Warm, diverse patient-provider interaction photo (70vh height, gradient overlay)
- **Provider Dashboard**: No hero - immediately show actionable data
- **Admin Interface**: No hero - dashboard-first approach
- **Landing/Marketing**: Full-width hero with medical professional using tablet (100vh)

### Supporting Imagery
- **Empty States**: Custom illustrations (healthcare theme) for "No pending authorizations"
- **Feature Icons**: Heroicons for navigation, actions (via CDN)
- **Data Visualizations**: Chart.js for approval trends, cost savings graphs

---

## Accessibility & Compliance

- **Contrast Ratios**: Minimum 4.5:1 for normal text, 3:1 for large text
- **Focus Indicators**: 2px blue ring (ring-2 ring-primary) on all interactive elements
- **Keyboard Navigation**: Full support, skip-to-main-content link
- **Screen Reader Labels**: aria-labels on all icon buttons, status indicators
- **HIPAA-Compliant Masking**: Blur sensitive PHI until user interaction (hover/click to reveal)

---

## Animation Guidelines

**Use Sparingly:**
- **Micro-interactions Only**: Button press feedback, checkbox checks, dropdown expansions
- **Transitions**: 150ms ease-in-out for state changes
- **Loading States**: Skeleton screens (pulse animation) for data fetching
- **Avoid**: Scroll animations, parallax, decorative motion

---

## Key Differentiators

1. **Status-First Design**: Authorization status visible at-a-glance in all views
2. **AI Transparency**: Always show confidence scores and reasoning
3. **Cost Clarity**: OOP estimates prominently displayed before any procedure selection
4. **Compliance Indicators**: CMS timeline countdown, TEFCA exchange status badges
5. **Multi-Role Consistency**: Shared design language across patient/provider/admin with role-appropriate complexity