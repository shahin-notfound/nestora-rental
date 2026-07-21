# NESTORA - Production-Ready Improvement Plan

A comprehensive architectural improvement plan to transform Nestora from a working prototype into a production-ready platform comparable to Airbnb, Booking.com, and Zillow - tailored for the Bangladesh rental market.

---

## Table of Contents

1. [Project Architecture](#1-project-architecture)
2. [Folder Structure](#2-folder-structure)
3. [Database Schema Improvements](#3-database-schema-improvements)
4. [API Design](#4-api-design)
5. [UI/UX Improvements](#5-uiux-improvements)
6. [User Flow (Renter)](#6-user-flow-renter)
7. [Owner Flow](#7-owner-flow)
8. [Admin Flow](#8-admin-flow)
9. [AI Features](#9-ai-features)
10. [Security Plan](#10-security-plan)
11. [Performance Optimization](#11-performance-optimization)
12. [SEO Strategy](#12-seo-strategy)
13. [Mobile Optimization](#13-mobile-optimization)
14. [Scalability Plan](#14-scalability-plan)
15. [Future Roadmap](#15-future-roadmap)
16. [Development Priority](#16-development-priority)

---

## 1. Project Architecture

### Current State

```
Browser → Next.js Pages → API Routes → Prisma → MySQL
                              ↕
                         JWT Auth (Cookie/Header)
```

Single Next.js 16 app with API Routes as backend, Prisma ORM, Zustand for client state, TanStack React Query for server state, shadcn/ui for components.

### Problems with Current Architecture

1. **No middleware** - Auth/rate-limiting done per-route, no centralized protection
2. **No input validation on API routes** - Only frontend Zod validation, no server-side schema validation
3. **Monolithic API handlers** - Business logic mixed into route handlers
4. **No service layer on backend** - Routes directly call Prisma
5. **No caching strategy** - Every request hits the database
6. **No error boundary** - Uncaught errors crash the page
7. **No WebSocket/SSE** - Notifications use polling (30s interval)
8. **Base64 image storage** - Avatars stored as base64 text in DB, not scalable
9. **No file upload service** - No cloud storage integration
10. **No logging/monitoring** - Only activity logs in DB

### Improved Architecture

```
                    ┌─────────────────────────────────────────────┐
                    │              NEXT.JS 16 APP                 │
                    │                                             │
  Browser ────────► │  middleware.ts (auth, rate-limit, CORS)     │
                    │       │                                     │
                    │  ┌────▼────────────┐  ┌─────────────────┐   │
                    │  │  Server         │  │  Client          │   │
                    │  │  Components     │  │  Components      │   │
                    │  │  (SEO pages)    │  │  (Interactive)   │   │
                    │  └────┬────────────┘  └────┬────────────┘   │
                    │       │                    │                 │
                    │  ┌────▼────────────────────▼────────────┐   │
                    │  │         API Routes Layer              │   │
                    │  │  ┌─────────────────────────────────┐  │   │
                    │  │  │    Validation (Zod schemas)     │  │   │
                    │  │  │    ↓                            │  │   │
                    │  │  │    Service Layer (business)     │  │   │
                    │  │  │    ↓                            │  │   │
                    │  │  │    Repository Layer (Prisma)    │  │   │
                    │  │  └─────────────────────────────────┘  │   │
                    │  └───────────────────────────────────────┘   │
                    │       │              │            │          │
                    │  ┌────▼───┐  ┌──────▼────┐  ┌───▼───────┐  │
                    │  │ MySQL  │  │ Firebase   │  │ External  │  │
                    │  │ (Prisma│  │ Storage    │  │ APIs      │  │
                    │  │  ORM)  │  │ (images)   │  │ (Maps,AI) │  │
                    │  └────────┘  └───────────┘  └───────────┘  │
                    └─────────────────────────────────────────────┘
```

### Key Architectural Changes

#### 1.1 Add Next.js Middleware

**Why:** Centralized auth checking, rate limiting, and route protection instead of per-route checks.

**How it works:**
- Intercepts every request before it reaches the route handler
- Validates JWT token for protected routes
- Applies rate limiting headers
- Redirects unauthenticated users

**Implementation:**
```typescript
// src/middleware.ts
import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const publicPaths = ['/', '/login', '/register', '/api/auth/login', '/api/auth/register'];
const publicApiPaths = ['/api/regions', '/api/properties']; // GET only

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Skip public paths
  if (publicPaths.includes(pathname)) return NextResponse.next();

  // Allow GET on public API routes
  if (publicApiPaths.some(p => pathname.startsWith(p)) && req.method === 'GET') {
    return NextResponse.next();
  }

  // Rate limiting via headers
  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  // Store in edge-compatible KV or use Vercel Edge Config

  // Auth check for dashboard routes
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/api/')) {
    const token = req.cookies.get('token')?.value
      || req.headers.get('authorization')?.replace('Bearer ', '');

    if (!token) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      return NextResponse.redirect(new URL('/login', req.url));
    }

    try {
      const secret = new TextEncoder().encode(process.env.JWT_SECRET);
      await jwtVerify(token, secret);
    } catch {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
      }
      return NextResponse.redirect(new URL('/login', req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public).*)'],
};
```

#### 1.2 Service Layer Pattern

**Why:** Separates business logic from route handlers, making code testable and reusable.

**How it works:**
- Route handlers only handle HTTP concerns (parsing request, sending response)
- Service functions contain business logic
- Repository functions handle database operations

**Implementation:**
```typescript
// src/server/services/booking.service.ts
export async function createBooking(userId: string, data: CreateBookingInput) {
  // 1. Validate property exists and is available
  const property = await propertyRepo.findById(data.propertyId);
  if (!property) throw new ApiError('Property not found', 404);
  if (!property.isAvailable) throw new ApiError('Property not available', 400);

  // 2. Check date conflicts
  const conflict = await bookingRepo.findConflicting(data.propertyId, data.startDate, data.endDate);
  if (conflict) throw new ApiError('Dates already booked', 409);

  // 3. Calculate price
  const nights = differenceInDays(data.endDate, data.startDate);
  const totalPrice = Number(property.price) * nights;

  // 4. Create booking
  const booking = await bookingRepo.create({ ...data, userId, totalPrice });

  // 5. Notify owner
  await notificationService.send(property.ownerId, {
    title: 'New Booking Request',
    message: `New booking for "${property.title}"`,
    type: 'booking',
    link: `/bookings`,
  });

  return booking;
}
```

#### 1.3 Server-Side Validation with Zod

**Why:** Never trust client input. Every API route must validate its input.

**Implementation:**
```typescript
// src/server/validations/booking.schema.ts
import { z } from 'zod/v4';

export const createBookingSchema = z.object({
  propertyId: z.string().uuid(),
  startDate: z.string().date(),
  endDate: z.string().date(),
  note: z.string().max(500).optional(),
});

// In route handler:
const body = await req.json();
const result = createBookingSchema.safeParse(body);
if (!result.success) {
  return error(z.prettifyError(result.error), 400);
}
```

#### 1.4 Image Storage Migration

**Why:** Base64 in MySQL is not scalable. A single avatar can be 500KB+ of text in the database.

**How it works:**
- Upload images to Firebase Storage (already in tech stack)
- Store only the URL in the database
- Use Next.js Image component for optimization

**Database changes:**
- `avatarUrl` stays as string but stores Firebase URL instead of base64
- `PropertyImage.imageUrl` stores Firebase URL

**Implementation:**
```typescript
// src/server/services/upload.service.ts
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export async function uploadImage(buffer: Buffer, path: string): Promise<string> {
  const storage = getStorage();
  const storageRef = ref(storage, `nestora/${path}/${Date.now()}`);
  await uploadBytes(storageRef, buffer);
  return getDownloadURL(storageRef);
}
```

---

## 2. Folder Structure

### Current Structure (Flat)

```
src/
├── app/          # Pages + API routes mixed
├── components/   # All components flat
├── hooks/        # All hooks flat
├── services/     # Client API services flat
├── stores/       # Zustand stores flat
├── lib/          # Utilities flat
└── types/        # Single types file
```

### Improved Structure (Feature-Based + Layer Separation)

```
src/
├── app/                                    # Next.js App Router
│   ├── (marketing)/                        # Public marketing pages
│   │   ├── page.tsx                        # Landing page (Server Component)
│   │   ├── about/page.tsx
│   │   ├── contact/page.tsx
│   │   └── layout.tsx
│   ├── (auth)/                             # Auth pages
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   ├── forgot-password/page.tsx
│   │   ├── reset-password/page.tsx
│   │   ├── verify-email/page.tsx
│   │   └── layout.tsx
│   ├── (dashboard)/                        # Protected dashboard
│   │   ├── dashboard/page.tsx
│   │   ├── properties/
│   │   │   ├── page.tsx                    # List/search
│   │   │   ├── new/page.tsx
│   │   │   ├── [id]/
│   │   │   │   ├── page.tsx               # Detail
│   │   │   │   └── edit/page.tsx
│   │   │   └── compare/page.tsx
│   │   ├── bookings/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── wishlist/page.tsx
│   │   ├── messages/
│   │   │   ├── page.tsx
│   │   │   └── [conversationId]/page.tsx
│   │   ├── profile/
│   │   │   ├── page.tsx
│   │   │   ├── verification/page.tsx
│   │   │   └── settings/page.tsx
│   │   ├── owner/                          # Owner-specific
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── analytics/page.tsx
│   │   │   ├── availability/page.tsx
│   │   │   └── visits/page.tsx
│   │   ├── admin/                          # Admin-specific
│   │   │   ├── page.tsx
│   │   │   ├── users/page.tsx
│   │   │   ├── properties/page.tsx
│   │   │   ├── verifications/page.tsx
│   │   │   ├── reports/page.tsx
│   │   │   └── settings/page.tsx
│   │   └── layout.tsx
│   ├── api/                                # API Routes
│   │   ├── auth/
│   │   │   ├── register/route.ts
│   │   │   ├── login/route.ts
│   │   │   ├── logout/route.ts
│   │   │   ├── me/route.ts
│   │   │   ├── profile/route.ts
│   │   │   ├── password/route.ts
│   │   │   ├── avatar/route.ts
│   │   │   ├── forgot-password/route.ts
│   │   │   ├── reset-password/route.ts
│   │   │   ├── verify-email/route.ts
│   │   │   └── verify-phone/route.ts
│   │   ├── properties/
│   │   │   ├── route.ts
│   │   │   ├── search/route.ts
│   │   │   ├── featured/route.ts
│   │   │   ├── nearby/route.ts
│   │   │   ├── compare/route.ts
│   │   │   └── [id]/
│   │   │       ├── route.ts
│   │   │       ├── images/route.ts
│   │   │       ├── reviews/route.ts
│   │   │       ├── visits/route.ts
│   │   │       └── availability/route.ts
│   │   ├── bookings/
│   │   │   ├── route.ts
│   │   │   └── [id]/
│   │   │       ├── route.ts
│   │   │       └── payment/route.ts
│   │   ├── visits/
│   │   │   ├── route.ts
│   │   │   └── [id]/route.ts
│   │   ├── wishlist/route.ts
│   │   ├── messages/
│   │   │   ├── route.ts
│   │   │   └── [conversationId]/route.ts
│   │   ├── notifications/
│   │   │   ├── route.ts
│   │   │   └── [id]/route.ts
│   │   ├── locations/
│   │   │   ├── divisions/route.ts
│   │   │   ├── districts/route.ts
│   │   │   ├── upazilas/route.ts
│   │   │   └── areas/route.ts
│   │   ├── reviews/
│   │   │   ├── route.ts
│   │   │   └── [id]/
│   │   │       ├── route.ts
│   │   │       └── response/route.ts
│   │   ├── admin/
│   │   │   ├── users/route.ts
│   │   │   ├── stats/route.ts
│   │   │   ├── verifications/route.ts
│   │   │   └── reports/route.ts
│   │   ├── payments/
│   │   │   ├── route.ts
│   │   │   ├── callback/route.ts
│   │   │   └── refund/route.ts
│   │   ├── ai/
│   │   │   ├── recommend/route.ts
│   │   │   ├── search/route.ts
│   │   │   ├── price-predict/route.ts
│   │   │   └── describe/route.ts
│   │   └── upload/route.ts
│   ├── layout.tsx
│   ├── not-found.tsx
│   ├── error.tsx
│   ├── loading.tsx
│   └── sitemap.ts
│
├── components/
│   ├── ui/                                  # shadcn/ui primitives (untouched)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── input.tsx
│   │   └── ...
│   ├── layout/                              # App shell
│   │   ├── sidebar.tsx
│   │   ├── header.tsx
│   │   ├── mobile-dock.tsx
│   │   ├── theme-toggle.tsx
│   │   ├── search-bar.tsx
│   │   └── notification-bell.tsx
│   ├── properties/                          # Property-specific
│   │   ├── property-card.tsx
│   │   ├── property-grid.tsx
│   │   ├── property-filters.tsx
│   │   ├── property-gallery.tsx
│   │   ├── property-map.tsx
│   │   ├── property-compare.tsx
│   │   ├── amenity-icons.tsx
│   │   └── price-range-slider.tsx
│   ├── bookings/                            # Booking-specific
│   │   ├── booking-card.tsx
│   │   ├── booking-dialog.tsx
│   │   ├── booking-calendar.tsx
│   │   └── booking-status-badge.tsx
│   ├── reviews/                             # Review-specific
│   │   ├── review-card.tsx
│   │   ├── review-form.tsx
│   │   ├── rating-stars.tsx
│   │   └── review-gallery.tsx
│   ├── messages/                            # Chat
│   │   ├── chat-window.tsx
│   │   ├── message-bubble.tsx
│   │   └── conversation-list.tsx
│   ├── dashboard/                           # Dashboard widgets
│   │   ├── stat-card.tsx
│   │   ├── revenue-chart.tsx
│   │   ├── occupancy-chart.tsx
│   │   └── recent-activity.tsx
│   ├── shared/                              # Reusable across features
│   │   ├── loading-spinner.tsx
│   │   ├── empty-state.tsx
│   │   ├── error-boundary.tsx
│   │   ├── infinite-scroll.tsx
│   │   ├── skeleton-loader.tsx
│   │   ├── image-upload.tsx
│   │   ├── location-picker.tsx
│   │   ├── date-range-picker.tsx
│   │   ├── avatar-cropper.tsx
│   │   ├── verified-badge.tsx
│   │   ├── pagination.tsx
│   │   └── confirm-dialog.tsx
│   └── providers.tsx
│
├── hooks/                                    # Client-side hooks
│   ├── use-auth.ts
│   ├── use-properties.ts
│   ├── use-bookings.ts
│   ├── use-notifications.ts
│   ├── use-regions.ts
│   ├── use-locations.ts
│   ├── use-wishlist.ts
│   ├── use-reviews.ts
│   ├── use-messages.ts
│   ├── use-visits.ts
│   ├── use-payments.ts
│   ├── use-mobile.ts
│   ├── use-debounce.ts
│   ├── use-infinite-scroll.ts
│   ├── use-geolocation.ts
│   └── use-local-storage.ts
│
├── services/                                 # Client-side API layer
│   ├── api.ts                               # Axios instance
│   ├── auth.service.ts
│   ├── property.service.ts
│   ├── booking.service.ts
│   ├── notification.service.ts
│   ├── region.service.ts
│   ├── location.service.ts
│   ├── wishlist.service.ts
│   ├── review.service.ts
│   ├── message.service.ts
│   ├── visit.service.ts
│   ├── payment.service.ts
│   ├── upload.service.ts
│   └── ai.service.ts
│
├── server/                                   # Server-side code
│   ├── services/                            # Business logic
│   │   ├── auth.service.ts
│   │   ├── property.service.ts
│   │   ├── booking.service.ts
│   │   ├── notification.service.ts
│   │   ├── review.service.ts
│   │   ├── visit.service.ts
│   │   ├── payment.service.ts
│   │   ├── upload.service.ts
│   │   ├── email.service.ts
│   │   ├── sms.service.ts
│   │   └── ai.service.ts
│   ├── validations/                         # Zod schemas for API
│   │   ├── auth.schema.ts
│   │   ├── property.schema.ts
│   │   ├── booking.schema.ts
│   │   ├── review.schema.ts
│   │   └── common.schema.ts
│   └── repositories/                        # Data access
│       ├── user.repo.ts
│       ├── property.repo.ts
│       ├── booking.repo.ts
│       └── notification.repo.ts
│
├── stores/                                   # Zustand stores
│   ├── auth.store.ts
│   ├── theme.store.ts
│   ├── search.store.ts
│   ├── compare.store.ts
│   └── chat.store.ts
│
├── lib/                                      # Shared utilities
│   ├── db.ts                                # Prisma client
│   ├── api-utils.ts                         # API response helpers
│   ├── utils.ts                             # General utilities
│   ├── constants.ts                         # App constants
│   ├── validations.ts                       # Shared Zod schemas
│   └── config.ts                            # App configuration
│
├── types/                                    # TypeScript types
│   ├── index.ts                             # Shared types
│   ├── api.ts                               # API response types
│   ├── property.ts                          # Property types
│   ├── booking.ts                           # Booking types
│   └── user.ts                              # User types
│
├── i18n/                                     # Internationalization
│   ├── en.json
│   ├── bn.json
│   └── index.ts
│
├── middleware.ts                              # Next.js middleware
│
└── generated/prisma/                         # Prisma generated types
```

### Why This Structure

- **Feature-based components** (`components/properties/`, `components/bookings/`) - Easy to find related code
- **Server-side separation** (`server/services/`, `server/validations/`) - Business logic isolated from HTTP layer
- **Clear client/server boundary** - `services/` is client-side API calls, `server/services/` is backend logic
- **Scalable** - New features get their own directory without touching existing code
- **Testable** - Each layer can be unit tested independently

---

## 3. Database Schema Improvements

### Current Schema Problems

1. **No location hierarchy** - Only a flat `Region` model, no division/district/upazila support
2. **No amenities/facilities** - Can't filter by furnished, parking, lift, etc.
3. **No wishlist** - No favorites or saved searches
4. **No visit scheduling** - Booking jumps directly from request to confirmed
5. **No chat/messaging** - No owner-renter communication
6. **No payment tracking** - No payment records or invoices
7. **No verification system** - No owner/property verification
8. **No comparison support** - No structured amenities data for comparison
9. **Reviews lack media** - No image/video support in reviews
10. **No nearby places** - No geolocation data

### Improved Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider      = "prisma-client-js"
  output        = "../src/generated/prisma"
  previewFeatures = ["fullTextSearch", "fullTextIndex"]
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

// ============================================================
// USER & AUTHENTICATION
// ============================================================

model User {
  id              String    @id @default(uuid())
  name            String
  email           String    @unique
  phone           String?   @unique
  password        String
  avatarUrl       String?   @map("avatar_url") @db.Text
  role            String    @default("renter")        // renter, owner, admin
  isActive        Boolean   @default(true) @map("is_active")
  isEmailVerified Boolean   @default(false) @map("is_email_verified")
  isPhoneVerified Boolean   @default(false) @map("is_phone_verified")
  isIdVerified    Boolean   @default(false) @map("is_id_verified")
  idDocumentUrl   String?   @map("id_document_url") @db.Text
  bio             String?   @db.Text
  language        String    @default("en")            // en, bn
  twoFactorSecret String?   @map("two_factor_secret")
  twoFactorEnabled Boolean  @default(false) @map("two_factor_enabled")
  lastLoginAt     DateTime? @map("last_login_at")
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")

  // Relations
  properties      Property[]
  bookings        Booking[]
  reviews         Review[]
  activityLogs    ActivityLog[]
  notifications   Notification[]
  wishlistItems   WishlistItem[]
  savedSearches   SavedSearch[]
  sentMessages    Message[]        @relation("SentMessages")
  conversations1  Conversation[]   @relation("Participant1")
  conversations2  Conversation[]   @relation("Participant2")
  reviewResponses ReviewResponse[]
  sessions        UserSession[]
  visits          Visit[]          @relation("VisitRenter")
  ownerVisits     Visit[]          @relation("VisitOwner")
  payments        Payment[]
  invoices        Invoice[]
  recentlyViewed  RecentlyViewed[]
  subscriptions   Subscription[]

  @@index([email])
  @@index([role])
  @@map("users")
}

model UserSession {
  id          String   @id @default(uuid())
  userId      String   @map("user_id")
  token       String   @unique @db.VarChar(500)
  deviceInfo  String?  @map("device_info") @db.Text
  ipAddress   String?  @map("ip_address")
  lastActive  DateTime @default(now()) @map("last_active")
  expiresAt   DateTime @map("expires_at")
  createdAt   DateTime @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([token])
  @@map("user_sessions")
}

// ============================================================
// LOCATION HIERARCHY (Bangladesh-Specific)
// ============================================================

model Division {
  id        String   @id @default(uuid())
  name      String   @unique
  nameBn    String?  @map("name_bn")
  slug      String   @unique
  createdAt DateTime @default(now()) @map("created_at")

  districts District[]

  @@map("divisions")
}

model District {
  id         String   @id @default(uuid())
  name       String
  nameBn     String?  @map("name_bn")
  slug       String   @unique
  divisionId String   @map("division_id")
  createdAt  DateTime @default(now()) @map("created_at")

  division  Division   @relation(fields: [divisionId], references: [id])
  upazilas  Upazila[]

  @@index([divisionId])
  @@map("districts")
}

model Upazila {
  id         String   @id @default(uuid())
  name       String
  nameBn     String?  @map("name_bn")
  slug       String   @unique
  districtId String   @map("district_id")
  createdAt  DateTime @default(now()) @map("created_at")

  district District @relation(fields: [districtId], references: [id])
  areas    Area[]

  @@index([districtId])
  @@map("upazilas")
}

model Area {
  id         String   @id @default(uuid())
  name       String
  nameBn     String?  @map("name_bn")
  slug       String   @unique
  upazilaId  String   @map("upazila_id")
  latitude   Decimal? @db.Decimal(10, 8)
  longitude  Decimal? @db.Decimal(11, 8)
  createdAt  DateTime @default(now()) @map("created_at")

  upazila    Upazila    @relation(fields: [upazilaId], references: [id])
  properties Property[]

  @@index([upazilaId])
  @@map("areas")
}

// ============================================================
// PROPERTY
// ============================================================

model Property {
  id              String   @id @default(uuid())
  title           String
  description     String   @db.Text
  slug            String   @unique
  price           Decimal  @db.Decimal(12, 2)        // Monthly rent in BDT
  advanceAmount   Decimal? @map("advance_amount") @db.Decimal(12, 2)
  address         String
  latitude        Decimal? @db.Decimal(10, 8)
  longitude       Decimal? @db.Decimal(11, 8)
  type            String   @default("apartment")
  bedrooms        Int      @default(0)
  bathrooms       Int      @default(0)
  area            Decimal? @db.Decimal(10, 2)         // sqft
  floor           Int?
  totalFloors     Int?     @map("total_floors")
  yearBuilt       Int?     @map("year_built")
  isAvailable     Boolean  @default(true) @map("is_available")
  isVerified      Boolean  @default(false) @map("is_verified")
  verifiedAt      DateTime? @map("verified_at")
  isFeatured      Boolean  @default(false) @map("is_featured")
  isPremium       Boolean  @default(false) @map("is_premium")
  viewCount       Int      @default(0) @map("view_count")
  availableFrom   DateTime? @map("available_from")

  // Preferences
  isFurnished     Boolean  @default(false) @map("is_furnished")
  familyFriendly  Boolean  @default(true) @map("family_friendly")
  bachelorFriendly Boolean @default(false) @map("bachelor_friendly")
  femaleFriendly  Boolean  @default(false) @map("female_friendly")
  petFriendly     Boolean  @default(false) @map("pet_friendly")

  // Amenities
  hasParking      Boolean  @default(false) @map("has_parking")
  hasLift         Boolean  @default(false) @map("has_lift")
  hasBalcony      Boolean  @default(false) @map("has_balcony")
  hasGenerator    Boolean  @default(false) @map("has_generator")
  hasInternet     Boolean  @default(false) @map("has_internet")
  hasGas          Boolean  @default(false) @map("has_gas")
  hasSecurity     Boolean  @default(false) @map("has_security")
  hasRooftop      Boolean  @default(false) @map("has_rooftop")
  hasCCTV         Boolean  @default(false) @map("has_cctv")
  hasAC           Boolean  @default(false) @map("has_ac")
  hasGeyser       Boolean  @default(false) @map("has_geyser")

  // Foreign Keys
  ownerId         String   @map("owner_id")
  areaId          String?  @map("area_id")

  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  // Relations
  owner           User           @relation(fields: [ownerId], references: [id])
  area            Area?          @relation(fields: [areaId], references: [id])
  images          PropertyImage[]
  bookings        Booking[]
  reviews         Review[]
  nearbyPlaces    NearbyPlace[]
  wishlistItems   WishlistItem[]
  visits          Visit[]
  recentlyViewed  RecentlyViewed[]

  @@index([ownerId])
  @@index([areaId])
  @@index([type])
  @@index([price])
  @@index([isAvailable, isVerified])
  @@fulltext([title, description, address])
  @@map("properties")
}

model PropertyImage {
  id          String   @id @default(uuid())
  propertyId  String   @map("property_id")
  imageUrl    String   @map("image_url") @db.Text
  isPrimary   Boolean  @default(false) @map("is_primary")
  imageType   String   @default("photo") @map("image_type")  // photo, 360, video_thumb
  sortOrder   Int      @default(0) @map("sort_order")
  createdAt   DateTime @default(now()) @map("created_at")

  property Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  @@index([propertyId])
  @@map("property_images")
}

model NearbyPlace {
  id          String   @id @default(uuid())
  propertyId  String   @map("property_id")
  name        String
  type        String                                          // hospital, school, university, market, bus_stand, railway, mosque
  distance    Decimal  @db.Decimal(5, 2)                      // in km
  latitude    Decimal? @db.Decimal(10, 8)
  longitude   Decimal? @db.Decimal(11, 8)
  createdAt   DateTime @default(now()) @map("created_at")

  property Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  @@index([propertyId])
  @@map("nearby_places")
}

// ============================================================
// VISIT SCHEDULING
// ============================================================

model Visit {
  id           String   @id @default(uuid())
  propertyId   String   @map("property_id")
  renterId     String   @map("renter_id")
  ownerId      String   @map("owner_id")
  scheduledAt  DateTime @map("scheduled_at")
  endAt        DateTime? @map("end_at")
  status       String   @default("requested")               // requested, accepted, rescheduled, completed, cancelled
  note         String?  @db.Text
  cancelReason String?  @map("cancel_reason") @db.Text
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  property Property @relation(fields: [propertyId], references: [id])
  renter   User     @relation("VisitRenter", fields: [renterId], references: [id])
  owner    User     @relation("VisitOwner", fields: [ownerId], references: [id])

  @@index([propertyId])
  @@index([renterId])
  @@index([ownerId])
  @@map("visits")
}

model OwnerAvailability {
  id        String   @id @default(uuid())
  ownerId   String   @map("owner_id")
  dayOfWeek Int      @map("day_of_week")                     // 0=Sunday, 6=Saturday
  startTime String   @map("start_time")                      // "09:00"
  endTime   String   @map("end_time")                        // "17:00"
  isActive  Boolean  @default(true) @map("is_active")

  @@unique([ownerId, dayOfWeek])
  @@map("owner_availability")
}

// ============================================================
// BOOKING & PAYMENT
// ============================================================

model Booking {
  id           String   @id @default(uuid())
  propertyId   String   @map("property_id")
  userId       String   @map("user_id")
  startDate    DateTime @map("start_date")
  endDate      DateTime @map("end_date")
  status       String   @default("pending")                  // pending, confirmed, cancelled, completed, expired
  totalPrice   Decimal  @db.Decimal(12, 2) @map("total_price")
  advancePaid  Decimal? @db.Decimal(12, 2) @map("advance_paid")
  note         String?  @db.Text
  cancelReason String?  @map("cancel_reason") @db.Text
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  property Property  @relation(fields: [propertyId], references: [id])
  user     User      @relation(fields: [userId], references: [id])
  payments Payment[]
  invoices Invoice[]

  @@index([propertyId])
  @@index([userId])
  @@index([status])
  @@map("bookings")
}

model Payment {
  id             String   @id @default(uuid())
  bookingId      String   @map("booking_id")
  userId         String   @map("user_id")
  amount         Decimal  @db.Decimal(12, 2)
  method         String                                       // bkash, nagad, rocket, sslcommerz, cash
  transactionId  String?  @unique @map("transaction_id")
  status         String   @default("pending")                 // pending, completed, failed, refunded
  type           String   @default("rent")                    // booking_fee, advance, rent, refund
  paidAt         DateTime? @map("paid_at")
  metadata       Json?
  createdAt      DateTime @default(now()) @map("created_at")

  booking Booking @relation(fields: [bookingId], references: [id])
  user    User    @relation(fields: [userId], references: [id])

  @@index([bookingId])
  @@index([userId])
  @@index([transactionId])
  @@map("payments")
}

model Invoice {
  id          String   @id @default(uuid())
  bookingId   String   @map("booking_id")
  userId      String   @map("user_id")
  invoiceNo   String   @unique @map("invoice_no")
  amount      Decimal  @db.Decimal(12, 2)
  dueDate     DateTime @map("due_date")
  paidDate    DateTime? @map("paid_date")
  status      String   @default("unpaid")                     // unpaid, paid, overdue, cancelled
  createdAt   DateTime @default(now()) @map("created_at")

  booking Booking @relation(fields: [bookingId], references: [id])
  user    User    @relation(fields: [userId], references: [id])

  @@index([bookingId])
  @@index([userId])
  @@map("invoices")
}

// ============================================================
// REVIEWS
// ============================================================

model Review {
  id          String   @id @default(uuid())
  propertyId  String   @map("property_id")
  userId      String   @map("user_id")
  rating      Int                                              // 1-5
  comment     String?  @db.Text
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  property     Property        @relation(fields: [propertyId], references: [id])
  user         User            @relation(fields: [userId], references: [id])
  images       ReviewImage[]
  response     ReviewResponse?

  @@unique([propertyId, userId])
  @@index([propertyId])
  @@index([userId])
  @@map("reviews")
}

model ReviewImage {
  id        String   @id @default(uuid())
  reviewId  String   @map("review_id")
  imageUrl  String   @map("image_url") @db.Text
  createdAt DateTime @default(now()) @map("created_at")

  review Review @relation(fields: [reviewId], references: [id], onDelete: Cascade)

  @@index([reviewId])
  @@map("review_images")
}

model ReviewResponse {
  id        String   @id @default(uuid())
  reviewId  String   @unique @map("review_id")
  ownerId   String   @map("owner_id")
  comment   String   @db.Text
  createdAt DateTime @default(now()) @map("created_at")

  review Review @relation(fields: [reviewId], references: [id], onDelete: Cascade)
  owner  User   @relation(fields: [ownerId], references: [id])

  @@map("review_responses")
}

// ============================================================
// WISHLIST & RECENTLY VIEWED
// ============================================================

model WishlistItem {
  id          String   @id @default(uuid())
  userId      String   @map("user_id")
  propertyId  String   @map("property_id")
  createdAt   DateTime @default(now()) @map("created_at")

  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  property Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  @@unique([userId, propertyId])
  @@index([userId])
  @@map("wishlist_items")
}

model SavedSearch {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  name      String
  filters   Json                                               // Stored search filters
  createdAt DateTime @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("saved_searches")
}

model RecentlyViewed {
  id          String   @id @default(uuid())
  userId      String   @map("user_id")
  propertyId  String   @map("property_id")
  viewedAt    DateTime @default(now()) @map("viewed_at")

  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  property Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  @@unique([userId, propertyId])
  @@index([userId])
  @@map("recently_viewed")
}

// ============================================================
// MESSAGING
// ============================================================

model Conversation {
  id             String   @id @default(uuid())
  participant1Id String   @map("participant1_id")
  participant2Id String   @map("participant2_id")
  propertyId     String?  @map("property_id")                 // Optional context
  lastMessageAt  DateTime? @map("last_message_at")
  createdAt      DateTime @default(now()) @map("created_at")

  participant1 User      @relation("Participant1", fields: [participant1Id], references: [id])
  participant2 User      @relation("Participant2", fields: [participant2Id], references: [id])
  messages     Message[]

  @@unique([participant1Id, participant2Id, propertyId])
  @@index([participant1Id])
  @@index([participant2Id])
  @@map("conversations")
}

model Message {
  id             String   @id @default(uuid())
  conversationId String   @map("conversation_id")
  senderId       String   @map("sender_id")
  content        String   @db.Text
  isRead         Boolean  @default(false) @map("is_read")
  createdAt      DateTime @default(now()) @map("created_at")

  conversation Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  sender       User         @relation("SentMessages", fields: [senderId], references: [id])

  @@index([conversationId])
  @@index([senderId])
  @@map("messages")
}

// ============================================================
// NOTIFICATIONS
// ============================================================

model Notification {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  title     String
  message   String   @db.Text
  type      String   @default("booking")                      // booking, payment, chat, admin, review, visit, system
  isRead    Boolean  @default(false) @map("is_read")
  link      String?
  metadata  Json?
  createdAt DateTime @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, isRead])
  @@index([userId, createdAt])
  @@map("notifications")
}

// ============================================================
// BUSINESS FEATURES
// ============================================================

model Subscription {
  id        String    @id @default(uuid())
  userId    String    @map("user_id")
  plan      String                                             // free, basic, premium, enterprise
  status    String    @default("active")                       // active, cancelled, expired
  startDate DateTime  @map("start_date")
  endDate   DateTime  @map("end_date")
  amount    Decimal   @db.Decimal(10, 2)
  createdAt DateTime  @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id])

  @@index([userId])
  @@map("subscriptions")
}

model Coupon {
  id             String   @id @default(uuid())
  code           String   @unique
  discountType   String   @map("discount_type")                // percentage, fixed
  discountValue  Decimal  @map("discount_value") @db.Decimal(10, 2)
  maxUses        Int?     @map("max_uses")
  usedCount      Int      @default(0) @map("used_count")
  validFrom      DateTime @map("valid_from")
  validUntil     DateTime @map("valid_until")
  isActive       Boolean  @default(true) @map("is_active")
  createdAt      DateTime @default(now()) @map("created_at")

  @@map("coupons")
}

// ============================================================
// SYSTEM
// ============================================================

model ActivityLog {
  id          String   @id @default(uuid())
  userId      String   @map("user_id")
  action      String                                           // create, update, delete, login, logout, etc.
  entity      String
  entityId    String?  @map("entity_id")
  description String   @db.Text
  metadata    Json?
  ipAddress   String?  @map("ip_address")
  createdAt   DateTime @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id])

  @@index([userId])
  @@index([entity, entityId])
  @@index([createdAt])
  @@map("activity_logs")
}

model SystemSetting {
  id    String @id @default(uuid())
  key   String @unique
  value String @db.Text
  type  String @default("string")                              // string, number, boolean, json

  @@map("system_settings")
}
```

### Key Schema Changes Summary

| Change | Why | Impact |
|--------|-----|--------|
| Location hierarchy (Division→District→Upazila→Area) | Bangladesh-specific geo support | Enables location-based search and filtering |
| Property amenities (15+ boolean fields) | Smart search & comparison | Users can filter by parking, lift, furnished, etc. |
| Visit model | Proper booking workflow | Request visit → Schedule → Visit → Book |
| Payment model | Payment tracking | bKash, Nagad, SSLCommerz integration |
| Conversation/Message models | Owner-renter communication | Real-time chat |
| WishlistItem model | Favorites feature | Users save properties |
| SavedSearch model | Saved filters | Users save and rerun searches |
| RecentlyViewed model | Browse history | Track what users have viewed |
| ReviewImage + ReviewResponse | Rich reviews | Images in reviews, owner can respond |
| NearbyPlace model | Location context | Hospital, school, market distances |
| UserSession model | Device management | Multiple sessions, 2FA |
| Subscription + Coupon | Business model | Premium listings, promotions |
| Property.slug | SEO | Clean URLs: `/properties/beautiful-2bed-gulshan` |
| Property.viewCount | Analytics | Track popularity |
| Property.isFeatured/isPremium | Business | Promoted listings |
| Full-text index on Property | Smart search | Natural language property search |

---

## 4. API Design

### API Conventions

```
Base URL: /api

Response format:
{
  "success": true,
  "data": { ... },
  "meta": { "page": 1, "limit": 20, "total": 150 }  // for paginated
}

Error format:
{
  "success": false,
  "error": "Human readable message",
  "code": "VALIDATION_ERROR",                          // Machine readable
  "details": [...]                                     // Optional field errors
}
```

### Complete API Endpoint Map

#### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login, return JWT | No |
| POST | `/api/auth/logout` | Clear session | Yes |
| GET | `/api/auth/me` | Get current user | Yes |
| PATCH | `/api/auth/profile` | Update profile | Yes |
| PATCH | `/api/auth/password` | Change password | Yes |
| POST | `/api/auth/avatar` | Upload avatar | Yes |
| POST | `/api/auth/forgot-password` | Send reset email | No |
| POST | `/api/auth/reset-password` | Reset with token | No |
| POST | `/api/auth/verify-email` | Verify email OTP | Yes |
| POST | `/api/auth/verify-phone` | Verify phone OTP | Yes |
| POST | `/api/auth/verify-id` | Submit ID document | Yes |
| GET | `/api/auth/sessions` | List active sessions | Yes |
| DELETE | `/api/auth/sessions/:id` | Revoke session | Yes |
| POST | `/api/auth/2fa/enable` | Enable 2FA | Yes |
| POST | `/api/auth/2fa/verify` | Verify 2FA code | Yes |

#### Properties

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/properties` | List with pagination & filters | No |
| GET | `/api/properties/search` | Advanced/AI search | No |
| GET | `/api/properties/featured` | Featured listings | No |
| GET | `/api/properties/nearby` | Nearby properties (geo) | No |
| POST | `/api/properties/compare` | Compare properties | No |
| POST | `/api/properties` | Create property | Owner |
| GET | `/api/properties/:id` | Get property detail | No |
| PATCH | `/api/properties/:id` | Update property | Owner |
| DELETE | `/api/properties/:id` | Delete property | Owner |
| POST | `/api/properties/:id/images` | Upload images | Owner |
| DELETE | `/api/properties/:id/images/:imgId` | Delete image | Owner |
| GET | `/api/properties/:id/availability` | Check date availability | No |
| POST | `/api/properties/:id/verify` | Submit for verification | Owner |
| PATCH | `/api/properties/:id/verify` | Approve/reject verification | Admin |

#### Property Filters (Query Parameters for GET /api/properties)

```
?page=1
&limit=20
&search=gulshan apartment
&division_id=xxx
&district_id=xxx
&upazila_id=xxx
&area_id=xxx
&type=apartment
&min_price=5000
&max_price=25000
&bedrooms=2
&bathrooms=1
&is_furnished=true
&family_friendly=true
&bachelor_friendly=true
&female_friendly=true
&pet_friendly=true
&has_parking=true
&has_lift=true
&has_balcony=true
&has_generator=true
&has_internet=true
&has_gas=true
&sort=price_asc|price_desc|newest|rating|popular
&owner_id=xxx
&lat=23.8103&lng=90.4125&radius=5   // Nearby search
```

#### Locations

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/locations/divisions` | All divisions | No |
| GET | `/api/locations/districts?division_id=x` | Districts in division | No |
| GET | `/api/locations/upazilas?district_id=x` | Upazilas in district | No |
| GET | `/api/locations/areas?upazila_id=x` | Areas in upazila | No |

#### Bookings

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/bookings` | List user bookings | Yes |
| POST | `/api/bookings` | Create booking | Renter |
| GET | `/api/bookings/:id` | Get booking detail | Yes |
| PATCH | `/api/bookings/:id` | Update status | Owner/Admin |
| DELETE | `/api/bookings/:id` | Cancel booking | Renter |
| GET | `/api/bookings/:id/invoice` | Get invoice | Yes |

#### Visits

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/visits` | List visits | Yes |
| POST | `/api/visits` | Request visit | Renter |
| GET | `/api/visits/:id` | Get visit detail | Yes |
| PATCH | `/api/visits/:id` | Accept/reschedule/cancel | Owner |
| GET | `/api/visits/availability/:ownerId` | Owner's available slots | Yes |
| PATCH | `/api/visits/availability` | Set availability | Owner |

#### Reviews

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/reviews?property_id=x` | Property reviews | No |
| POST | `/api/reviews` | Create review (with images) | Renter |
| PATCH | `/api/reviews/:id` | Edit review | Renter |
| DELETE | `/api/reviews/:id` | Delete review | Renter/Admin |
| POST | `/api/reviews/:id/response` | Owner response | Owner |

#### Wishlist

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/wishlist` | Get wishlist | Yes |
| POST | `/api/wishlist` | Add to wishlist | Yes |
| DELETE | `/api/wishlist/:propertyId` | Remove from wishlist | Yes |
| GET | `/api/wishlist/recent` | Recently viewed | Yes |
| GET | `/api/wishlist/searches` | Saved searches | Yes |
| POST | `/api/wishlist/searches` | Save a search | Yes |
| DELETE | `/api/wishlist/searches/:id` | Delete saved search | Yes |

#### Messages

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/messages` | List conversations | Yes |
| POST | `/api/messages` | Start conversation | Yes |
| GET | `/api/messages/:conversationId` | Get messages | Yes |
| POST | `/api/messages/:conversationId` | Send message | Yes |
| PATCH | `/api/messages/:conversationId/read` | Mark as read | Yes |

#### Payments

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/payments` | Initiate payment | Yes |
| GET | `/api/payments` | Payment history | Yes |
| POST | `/api/payments/callback` | Payment gateway callback | No (webhook) |
| POST | `/api/payments/refund` | Request refund | Yes |
| GET | `/api/payments/:id` | Payment detail | Yes |

#### Notifications

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/notifications` | Get notifications (paginated) | Yes |
| PATCH | `/api/notifications` | Mark all read | Yes |
| PATCH | `/api/notifications/:id` | Mark one read | Yes |
| DELETE | `/api/notifications/:id` | Delete notification | Yes |

#### Admin

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/admin/stats` | Dashboard statistics | Admin |
| GET | `/api/admin/users` | List/search users | Admin |
| PATCH | `/api/admin/users/:id` | Update user (ban, role) | Admin |
| GET | `/api/admin/properties` | All properties with filters | Admin |
| GET | `/api/admin/verifications` | Pending verifications | Admin |
| PATCH | `/api/admin/verifications/:id` | Approve/reject | Admin |
| GET | `/api/admin/reports` | Analytics reports | Admin |
| GET | `/api/admin/revenue` | Revenue reports | Admin |
| GET | `/api/admin/activity-logs` | System activity logs | Admin |

#### AI

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/ai/recommend` | Get recommendations | Yes |
| POST | `/api/ai/search` | Natural language search | No |
| POST | `/api/ai/price-predict` | Predict fair price | Yes |
| POST | `/api/ai/describe` | Generate description | Owner |

#### Upload

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/upload` | Upload file to Firebase | Yes |
| DELETE | `/api/upload` | Delete file from Firebase | Yes |

---

## 5. UI/UX Improvements

### 5.1 Design System Overhaul

**Why:** Current UI is functional but generic. Production apps need visual hierarchy, micro-interactions, and polish.

**Implementation:**

```
Color Palette (Bangladesh-appropriate):
- Primary: #2563EB (Blue - trust, reliability)
- Secondary: #059669 (Green - growth, prosperity - Bangladesh flag)
- Accent: #F59E0B (Amber - warmth, home)
- Destructive: #DC2626
- Background: #FAFAFA / #0A0A0A (dark)

Typography:
- Headings: Inter (or Hind Siliguri for Bangla)
- Body: Inter
- Monospace: JetBrains Mono (for prices)

Spacing: 4px grid system (Tailwind default)
Border Radius: 12px for cards, 8px for inputs, 6px for badges
Shadows: Subtle, layered (sm for cards, md on hover, lg for modals)
```

### 5.2 Landing Page Redesign

**Current:** Basic hero + features section
**Improved:**

```
┌─────────────────────────────────────────────────┐
│  NAVBAR: Logo | Search | List Property | Login   │
├─────────────────────────────────────────────────┤
│                                                  │
│  HERO: "Find Your Perfect Home in Bangladesh"    │
│                                                  │
│  ┌──────────────────────────────────────────┐    │
│  │  Smart Search Bar                         │    │
│  │  [Location ▾] [Type ▾] [Budget ▾] [🔍]   │    │
│  └──────────────────────────────────────────┘    │
│                                                  │
├─────────────────────────────────────────────────┤
│  FEATURED PROPERTIES (Horizontal scroll)         │
│  [Card] [Card] [Card] [Card] →                   │
├─────────────────────────────────────────────────┤
│  POPULAR AREAS                                   │
│  [Gulshan] [Dhanmondi] [Banani] [Uttara] ...     │
├─────────────────────────────────────────────────┤
│  HOW IT WORKS                                    │
│  Search → Visit → Book → Move In                 │
├─────────────────────────────────────────────────┤
│  STATS: 500+ Properties | 200+ Owners | 1000+   │
├─────────────────────────────────────────────────┤
│  TESTIMONIALS (Carousel)                         │
├─────────────────────────────────────────────────┤
│  FOOTER: Links | Social | Contact               │
└─────────────────────────────────────────────────┘
```

### 5.3 Property Card Redesign

**Current:** Basic card with image, title, price, bed/bath count
**Improved:**

```
┌────────────────────────────┐
│  [Property Image]          │
│  ♡ (wishlist)    Verified ✓│
│  ← · · · →  (image dots)  │
├────────────────────────────┤
│  ★ 4.5 (12 reviews)       │
│  Modern 2BHK in Gulshan   │
│  Gulshan-2, Dhaka          │
│  🛏 2  🚿 2  📐 1200sqft   │
│                            │
│  ৳15,000/month             │
│  [🏷 Furnished] [🅿 Parking]│
│  [Visit] [Compare]         │
└────────────────────────────┘
```

### 5.4 Property Detail Page

**Current:** Basic info + booking dialog
**Improved:**

```
┌──────────────────────────────────────────────────┐
│  GALLERY (Full-width, 5-image grid like Airbnb)  │
│  ┌────────────────┬──────┬──────┐                │
│  │                │      │      │                │
│  │   Main Image   │ Img2 │ Img3 │                │
│  │                │      │      │                │
│  │                ├──────┼──────┤                │
│  │                │ Img4 │ Img5 │                │
│  └────────────────┴──────┴──────┘                │
│  [Show all photos]  [360° Tour]  [Video Tour]    │
├──────────────────────────────────────────────────┤
│  LEFT COLUMN (60%)        │ RIGHT COLUMN (40%)   │
│                            │                      │
│  Modern 2BHK Apartment    │ ┌──────────────────┐ │
│  Gulshan-2, Dhaka          │ │ ৳15,000/month    │ │
│  ★ 4.5 (12 reviews)       │ │                  │ │
│  Verified ✓                │ │ [Select Dates]   │ │
│                            │ │ Check-in:  ___   │ │
│  ─── About ───             │ │ Check-out: ___   │ │
│  Description text...       │ │                  │ │
│                            │ │ Total: ৳45,000   │ │
│  ─── Amenities ───         │ │ Advance: ৳10,000 │ │
│  [✓ Furnished] [✓ Parking] │ │                  │ │
│  [✓ Lift] [✓ Generator]   │ │ [Request Visit]  │ │
│  [✓ Internet] [✓ Gas]     │ │ [Book Now]       │ │
│                            │ │                  │ │
│  ─── Preferences ───       │ │ ─── Owner ───    │ │
│  ✓ Family  ✗ Bachelor     │ │ [Avatar] Name    │ │
│  ✗ Female  ✓ Pet          │ │ Verified ✓       │ │
│                            │ │ [Message] [Call] │ │
│  ─── Location ───          │ └──────────────────┘ │
│  [Google Map embed]        │                      │
│  Nearby: Hospital 0.5km   │                      │
│          School 1.2km     │                      │
│          Market 0.3km     │                      │
│                            │                      │
│  ─── Reviews ───           │                      │
│  [Review cards with imgs]  │                      │
│  [Load more]               │                      │
│                            │                      │
│  ─── Similar Properties ── │                      │
│  [Card] [Card] [Card]     │                      │
└──────────────────────────────────────────────────┘
```

### 5.5 Search & Filter UX

**Implementation:**

```
┌──────────────────────────────────────────┐
│  [🔍 Search: "2 bed apartment Gulshan"]  │  ← AI-powered
├──────────────────────────────────────────┤
│  FILTERS BAR (horizontal scroll mobile)  │
│  [Budget ▾] [Beds ▾] [Type ▾] [More ▾]  │
│                                          │
│  ACTIVE FILTERS:                         │
│  [× ৳10k-20k] [× 2 Beds] [× Furnished] │
├──────────────────────────────────────────┤
│  Found 45 properties  |  Sort: [▾]      │
│  [Grid View] [List View] [Map View]      │
├──────────────────────────────────────────┤
│  Property Grid / List / Map              │
│  ...                                     │
│  [Load More / Infinite Scroll]           │
└──────────────────────────────────────────┘
```

**Budget Slider Component:**
```typescript
// components/properties/price-range-slider.tsx
// Dual-handle range slider for min/max price
// Shows histogram of property count per price range
// Snap to common values: 5000, 10000, 15000, 20000, 30000, 50000+
```

### 5.6 Compare Properties UI

```
┌──────────────────────────────────────────────────┐
│  Compare Properties (2-4 selected)               │
├──────────────┬──────────────┬──────────────┬─────┤
│  [Image]     │  [Image]     │  [Image]     │ [+] │
│  Property 1  │  Property 2  │  Property 3  │ Add │
│  [× Remove]  │  [× Remove]  │  [× Remove]  │     │
├──────────────┼──────────────┼──────────────┼─────┤
│ Price        │ ৳15,000      │ ৳18,000      │ ... │
│ Bedrooms     │ 2            │ 3            │     │
│ Bathrooms    │ 2            │ 2            │     │
│ Area         │ 1200 sqft    │ 1500 sqft    │     │
│ Rating       │ ★ 4.5        │ ★ 4.2        │     │
│ Furnished    │ ✓            │ ✗            │     │
│ Parking      │ ✓            │ ✓            │     │
│ Lift         │ ✓            │ ✗            │     │
│ Generator    │ ✓            │ ✓            │     │
│ Location     │ Gulshan      │ Banani       │     │
├──────────────┼──────────────┼──────────────┼─────┤
│ AI Match     │ 92%          │ 85%          │     │
│ [View]       │ [View]       │ [View]       │     │
│ [Book]       │ [Book]       │ [Book]       │     │
└──────────────┴──────────────┴──────────────┴─────┘
```

### 5.7 Empty States & Loading States

**Why:** Professional apps never show blank pages.

```typescript
// components/shared/empty-state.tsx
interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; href: string };
}

// Usage examples:
// No properties: "No properties found" + "Try adjusting your filters"
// Empty wishlist: "Your wishlist is empty" + "Browse properties"
// No bookings: "No bookings yet" + "Find your next home"
// No messages: "No conversations" + "Start chatting with an owner"

// components/shared/skeleton-loader.tsx
// Property card skeleton, booking card skeleton, etc.
// Use Tailwind animate-pulse with proper dimensions
```

### 5.8 Toast & Feedback Patterns

```typescript
// Standardized toast messages:
toast.success('Booking request sent');
toast.error('Failed to send request');
toast.info('Property added to wishlist');
toast.warning('This property is no longer available');

// Confirmation dialogs for destructive actions:
// - Cancel booking
// - Delete property
// - Remove from wishlist
```

---

## 6. User Flow (Renter)

### 6.1 Discovery Flow

```
Landing Page
  ├── Search bar (type/location/budget)
  ├── Featured properties
  ├── Popular areas
  └── Browse all
        │
        ▼
Search Results Page
  ├── Advanced filters (amenities, preferences)
  ├── Sort (price, rating, newest)
  ├── View modes (grid/list/map)
  ├── Save search
  └── Click property
        │
        ▼
Property Detail Page
  ├── View gallery (fullscreen, zoom, swipe)
  ├── Read description & amenities
  ├── Check nearby places on map
  ├── Read reviews
  ├── Add to wishlist ♡
  ├── Add to compare
  ├── Contact owner (chat/call/WhatsApp)
  └── Request Visit / Book Now
```

### 6.2 Booking Flow (Improved)

```
Step 1: REQUEST VISIT
  Renter selects available date/time from owner's calendar
  → Notification sent to owner
  → Status: "Visit Requested"

Step 2: OWNER ACCEPTS/RESCHEDULES
  Owner accepts the time slot OR proposes alternative
  → Notification sent to renter
  → Status: "Visit Scheduled"

Step 3: VISIT
  Renter visits the property
  → Both parties mark visit as completed
  → Status: "Visit Completed"

Step 4: BOOKING
  Renter books the property (selects move-in date)
  → Owner receives booking request
  → Owner confirms
  → Status: "Booking Confirmed"

Step 5: PAYMENT
  Renter pays advance/booking fee via bKash/Nagad/SSLCommerz
  → Payment verified
  → Invoice generated
  → Status: "Payment Received"

Step 6: MOVE IN
  On move-in date, status changes to "Active"
  → Monthly rent tracking begins
  → Status: "Active Tenancy"
```

### 6.3 Review Flow

```
After booking is completed (moved out):
  Renter can leave review
    ├── Rating (1-5 stars)
    ├── Written comment
    ├── Upload photos
    └── Submit
          │
          ▼
  Owner receives notification
    └── Owner can respond to review
```

### 6.4 Wishlist & Comparison

```
Any property card or detail page:
  ├── ♡ Toggle wishlist
  ├── [Compare] Add to comparison (max 4)
  └── Recently Viewed (auto-tracked)

Wishlist Page:
  ├── Favorited properties grid
  ├── Recently viewed list
  └── Saved searches (re-run with one click)

Compare Page:
  ├── Side-by-side comparison table
  ├── AI match score per property
  └── Quick actions (visit/book)
```

---

## 7. Owner Flow

### 7.1 Property Management

```
Owner Dashboard
  ├── Revenue overview (chart)
  ├── Occupancy rate
  ├── Active listings count
  ├── Pending requests count
  └── Recent activity

My Properties
  ├── List of all properties
  │   ├── Status badges (Available, Occupied, Pending Verification)
  │   ├── View count, favorite count
  │   ├── Quick actions (edit, toggle availability, boost)
  │   └── Revenue per property
  ├── Add New Property
  │   ├── Basic info (title, description, type)
  │   ├── Location (division → district → upazila → area)
  │   ├── Pricing (monthly rent, advance amount)
  │   ├── Amenities checkboxes
  │   ├── Preferences (family/bachelor/female/pet)
  │   ├── Image upload (drag & drop, reorder, set primary)
  │   ├── Nearby places (manual or auto via Maps API)
  │   ├── Video tour URL (YouTube embed)
  │   └── AI description generator
  └── Edit Property
```

### 7.2 Visit Management

```
Visit Requests
  ├── Incoming requests (pending)
  │   ├── Accept (confirms time)
  │   ├── Reschedule (propose new time)
  │   └── Decline (with reason)
  ├── Upcoming visits (calendar view)
  └── Completed visits

Availability Settings
  ├── Set weekly schedule (Mon-Sun, time ranges)
  ├── Block specific dates
  └── Default visit duration
```

### 7.3 Booking Management

```
Booking Requests
  ├── New requests → Confirm / Decline
  ├── Active bookings → Track payments
  ├── Payment history per booking
  └── Generate invoice

Revenue Analytics
  ├── Monthly income chart
  ├── Revenue by property
  ├── Occupancy rate trend
  ├── Average rating trend
  └── Export reports
```

### 7.4 Communication

```
Messages
  ├── Conversation list (by property context)
  ├── Chat with renters
  └── Notification preferences

Owner Profile
  ├── Verification status
  │   ├── Email ✓
  │   ├── Phone ✓
  │   └── ID Document (pending/verified)
  ├── Response rate & time
  └── Total reviews/rating
```

---

## 8. Admin Flow

### 8.1 Admin Dashboard

```
Admin Dashboard
  ├── Key Metrics
  │   ├── Total Users (renters/owners/admins breakdown)
  │   ├── Total Properties (available/occupied/pending)
  │   ├── Total Bookings (active/completed/cancelled)
  │   ├── Total Revenue (platform commission)
  │   ├── New users this month
  │   └── Growth rate
  ├── Charts
  │   ├── User growth over time
  │   ├── Revenue over time
  │   ├── Properties by type (pie chart)
  │   ├── Properties by location (heatmap)
  │   ├── Booking status distribution
  │   └── Popular areas bar chart
  └── Recent Activity Feed
```

### 8.2 User Management

```
Users Page
  ├── Search/filter users
  ├── Filter by role, status, verification
  ├── User detail modal
  │   ├── Profile info
  │   ├── Activity history
  │   ├── Properties (if owner)
  │   ├── Bookings
  │   └── Actions
  │       ├── Change role
  │       ├── Ban/unban
  │       ├── Verify ID
  │       └── Send notification
  └── Export user data
```

### 8.3 Property Management

```
All Properties Page
  ├── Search/filter all properties
  ├── Verification queue
  │   ├── Pending verification list
  │   ├── Review property details
  │   ├── Approve with badge
  │   └── Reject with reason
  ├── Featured properties management
  │   ├── Mark as featured
  │   └── Set feature duration
  └── Reported properties
```

### 8.4 Verification System

```
Verification Queue
  ├── Owner Verification
  │   ├── View submitted ID document
  │   ├── Cross-reference with profile
  │   ├── Approve → Verified badge
  │   └── Reject → Notify with reason
  ├── Property Verification
  │   ├── Review property images
  │   ├── Check location accuracy
  │   ├── Verify amenity claims
  │   ├── Approve → Verified property badge
  │   └── Reject → Notify owner
  └── Verification statistics
```

### 8.5 Reports & Analytics

```
Reports Page
  ├── Revenue reports
  │   ├── Total revenue
  │   ├── Revenue by area/division
  │   ├── Revenue by property type
  │   └── Monthly/quarterly/yearly
  ├── User reports
  │   ├── Registration trends
  │   ├── Active vs inactive
  │   └── Role distribution
  ├── Property reports
  │   ├── Listing trends
  │   ├── Occupancy rates
  │   ├── Price distribution
  │   └── Most popular areas
  ├── Booking reports
  │   ├── Booking trends
  │   ├── Cancellation rate
  │   └── Average booking duration
  └── Export all reports (CSV/PDF)
```

### 8.6 System Settings

```
Settings Page
  ├── Platform settings
  │   ├── Commission rate
  │   ├── Booking fee
  │   ├── Max images per property
  │   └── Default currency
  ├── Email templates
  ├── Notification templates
  ├── Feature flags
  └── Maintenance mode
```

---

## 9. AI Features

### 9.1 AI Property Recommendation

**Why:** Users get overwhelmed with listings. Personalized recommendations increase engagement and conversion.

**How it works:**
1. Track user behavior (views, wishlist, searches, bookings)
2. Build user preference profile
3. Score properties against preferences
4. Return ranked recommendations

**Database changes:**
- `RecentlyViewed` model (already added above)
- `SavedSearch` model with filters JSON

**Backend implementation:**
```typescript
// src/server/services/ai.service.ts
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic();

export async function getRecommendations(userId: string) {
  // 1. Get user's viewing history, wishlist, past bookings
  const history = await getUserBehavior(userId);

  // 2. Get candidate properties
  const candidates = await getAvailableProperties();

  // 3. Use Claude to rank and explain
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: `You are a property recommendation engine for Bangladesh rental market.
             Analyze user preferences and rank properties by match score.
             Return JSON array of { propertyId, matchScore (0-100), reason }.`,
    messages: [{
      role: 'user',
      content: `User preferences: ${JSON.stringify(history)}
                Available properties: ${JSON.stringify(candidates)}
                Return top 10 recommendations.`
    }]
  });

  return JSON.parse(response.content[0].text);
}
```

**API endpoint:** `POST /api/ai/recommend`

**Frontend:**
```typescript
// components/properties/ai-recommendations.tsx
// Shows "Recommended for You" section with match percentage
// Each card shows "92% match" badge with hover tooltip explaining why
```

**Security:** Rate limit AI endpoints (10 req/min per user), sanitize all user data before sending to AI.

**Performance:** Cache recommendations for 1 hour per user. Invalidate on new wishlist/booking activity.

### 9.2 AI Match Score

**Why:** Helps users quickly evaluate if a property suits their needs.

**How it works:**
- When user views a property detail page, calculate match score based on their saved preferences
- Show as a percentage badge with breakdown

**Implementation:**
```typescript
export function calculateMatchScore(userPrefs: UserPreferences, property: Property): number {
  let score = 0;
  let factors = 0;

  // Budget match (0-25 points)
  if (userPrefs.maxBudget) {
    factors += 25;
    if (Number(property.price) <= userPrefs.maxBudget) score += 25;
    else score += Math.max(0, 25 - ((Number(property.price) - userPrefs.maxBudget) / userPrefs.maxBudget) * 25);
  }

  // Location match (0-25 points)
  if (userPrefs.preferredAreas?.includes(property.areaId)) {
    score += 25; factors += 25;
  }

  // Amenity matches (0-30 points, distributed across preferences)
  const amenityChecks = [
    { pref: userPrefs.needsParking, prop: property.hasParking },
    { pref: userPrefs.needsLift, prop: property.hasLift },
    { pref: userPrefs.needsFurnished, prop: property.isFurnished },
    // ... more
  ];
  // Score each amenity match

  // Bedroom/bathroom match (0-20 points)
  // ...

  return Math.round((score / factors) * 100);
}
```

### 9.3 AI Natural Language Search

**Why:** Users can search like "2 bedroom apartment in Gulshan under 20k with parking" instead of using dropdowns.

**How it works:**
1. User types natural language query
2. Claude extracts structured filters
3. Filters applied to property search
4. Results returned

**Backend:**
```typescript
export async function parseSearchQuery(query: string) {
  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',  // Fast model for parsing
    max_tokens: 256,
    system: `Extract search filters from natural language property search queries.
             Return JSON with: type, minBedrooms, maxBedrooms, minPrice, maxPrice,
             location, amenities[], preferences[]. Only include mentioned fields.
             Prices are in BDT. Location names are Bangladesh areas.`,
    messages: [{ role: 'user', content: query }]
  });

  return JSON.parse(response.content[0].text);
}
```

**API:** `POST /api/ai/search` → returns parsed filters + properties

**Frontend:** Search bar with auto-detect ("Try: 2 bed flat in Dhanmondi with lift under 15k")

### 9.4 AI Price Prediction

**Why:** Helps owners price competitively, helps renters know if price is fair.

**How it works:**
1. Analyze similar properties in the same area
2. Factor in amenities, size, floor, age
3. Predict fair market rent

**Implementation:**
```typescript
export async function predictPrice(propertyData: Partial<Property>) {
  // 1. Get comparable properties
  const comparables = await prisma.property.findMany({
    where: {
      areaId: propertyData.areaId,
      type: propertyData.type,
      bedrooms: { gte: (propertyData.bedrooms ?? 1) - 1, lte: (propertyData.bedrooms ?? 1) + 1 },
    },
    select: { price: true, bedrooms: true, bathrooms: true, area: true, isFurnished: true },
    take: 20,
  });

  // 2. Use Claude to analyze and predict
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 256,
    system: `You are a Bangladesh rental market analyst. Given comparable properties
             and a target property, predict fair monthly rent in BDT.
             Return JSON: { predictedPrice, confidence, range: { min, max }, reasoning }`,
    messages: [{
      role: 'user',
      content: `Target: ${JSON.stringify(propertyData)}\nComparables: ${JSON.stringify(comparables)}`
    }]
  });

  return JSON.parse(response.content[0].text);
}
```

### 9.5 AI Property Description Generator

**Why:** Owners often struggle to write compelling descriptions.

**Implementation:**
```typescript
export async function generateDescription(property: Partial<Property>) {
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 512,
    system: `Write a compelling property listing description for the Bangladesh rental market.
             Include key features, nearby amenities, and selling points.
             Write in a warm, professional tone. 150-250 words.
             Support both English and Bangla if requested.`,
    messages: [{
      role: 'user',
      content: `Generate description for: ${JSON.stringify(property)}`
    }]
  });

  return response.content[0].text;
}
```

**UI:** "Generate with AI" button on property creation form → fills description textarea

---

## 10. Security Plan

### 10.1 Authentication Hardening

| Feature | Current | Improved |
|---------|---------|----------|
| Password storage | bcrypt | bcrypt with salt rounds 12 |
| JWT expiry | 7 days | 24 hours + refresh token (7 days) |
| Token storage | Cookie + localStorage | httpOnly cookie only (remove localStorage) |
| Session management | None | UserSession model with device tracking |
| 2FA | None | TOTP via authenticator app |
| Password reset | None | Email-based token with 1-hour expiry |
| Login attempts | None | Rate limit: 5 attempts per 15 min |
| Email verification | None | OTP sent on registration |

**Implementation - Refresh Token Flow:**
```typescript
// Login returns:
// - Access token (short-lived, 15 min) in response body
// - Refresh token (long-lived, 7 days) in httpOnly cookie

// Middleware checks access token
// If expired, client calls /api/auth/refresh with refresh token cookie
// New access token issued
// Refresh token rotated (old one invalidated)
```

### 10.2 Rate Limiting

**Why:** Prevents brute force, DDoS, and API abuse.

**Implementation using middleware:**
```typescript
// src/middleware.ts - Rate limiting with in-memory store
// Production: Use Redis or Upstash Rate Limit

const rateLimits: Record<string, { windowMs: number; max: number }> = {
  '/api/auth/login': { windowMs: 15 * 60 * 1000, max: 5 },
  '/api/auth/register': { windowMs: 60 * 60 * 1000, max: 3 },
  '/api/ai/': { windowMs: 60 * 1000, max: 10 },
  '/api/upload': { windowMs: 60 * 1000, max: 20 },
  '/api/': { windowMs: 60 * 1000, max: 100 }, // General API
};
```

### 10.3 Input Validation & Sanitization

**Current problem:** No server-side validation. SQL injection possible through unvalidated inputs.

**Solution:**
```typescript
// Every API route validates input with Zod
// Prisma parameterized queries prevent SQL injection
// HTML sanitization for user-generated content (descriptions, reviews)

import DOMPurify from 'isomorphic-dompurify';

function sanitize(input: string): string {
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [] }); // Strip all HTML
}
```

### 10.4 File Upload Security

```typescript
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_FILES_PER_PROPERTY = 15;

function validateFile(file: File): void {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new ApiError('Invalid file type', 400);
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new ApiError('File too large (max 5MB)', 400);
  }
  // Verify magic bytes match declared MIME type
  // Scan for embedded scripts
}
```

### 10.5 CSRF Protection

```typescript
// Next.js API routes with SameSite=Strict cookies are CSRF-protected by default
// Additional: Verify Origin header matches allowed origins
// Double-submit cookie pattern for extra safety

export function verifyCsrf(req: NextRequest): void {
  const origin = req.headers.get('origin');
  const allowed = [process.env.NEXT_PUBLIC_APP_URL];
  if (origin && !allowed.includes(origin)) {
    throw new ApiError('CSRF validation failed', 403);
  }
}
```

### 10.6 XSS Protection

```typescript
// 1. React auto-escapes JSX output (built-in)
// 2. Never use dangerouslySetInnerHTML
// 3. Sanitize all user content before storing
// 4. Content-Security-Policy headers

// next.config.ts
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-XSS-Protection', value: '1; mode=block' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Content-Security-Policy', value: "default-src 'self'; img-src 'self' https://firebasestorage.googleapis.com; script-src 'self' 'unsafe-eval' 'unsafe-inline';" },
];
```

### 10.7 Audit Logging

**Current:** Basic activity log with userId, action, entity, description
**Improved:** Add IP address, user agent, entity ID, before/after data

```typescript
export async function logActivity(
  userId: string,
  action: string,
  entity: string,
  description: string,
  metadata?: {
    entityId?: string;
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
    ipAddress?: string;
  }
) {
  await prisma.activityLog.create({
    data: {
      userId,
      action,
      entity,
      entityId: metadata?.entityId,
      description,
      metadata: metadata ? JSON.stringify(metadata) : undefined,
      ipAddress: metadata?.ipAddress,
    },
  });
}
```

### 10.8 Environment Security

```
# .env (NEVER commit)
DATABASE_URL=...
JWT_SECRET=... (32+ random characters)
JWT_REFRESH_SECRET=... (different from JWT_SECRET)
FIREBASE_CONFIG=...
ANTHROPIC_API_KEY=...
SSLCOMMERZ_STORE_ID=...
SSLCOMMERZ_STORE_PASSWORD=...
BKASH_APP_KEY=...
BKASH_APP_SECRET=...
SMTP_HOST=...
SMTP_USER=...
SMTP_PASS=...
```

---

## 11. Performance Optimization

### 11.1 Image Optimization

**Current problem:** Images stored as base64 in MySQL. No optimization, no lazy loading, no CDN.

**Solution:**

```typescript
// 1. Migrate to Firebase Storage (or Cloudinary)
// 2. Use Next.js <Image> component for automatic optimization
// 3. Generate thumbnails on upload

// next.config.ts
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'firebasestorage.googleapis.com' },
    ],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200],
  },
};

// Usage in components:
import Image from 'next/image';
<Image
  src={property.images[0].imageUrl}
  alt={property.title}
  width={400}
  height={300}
  placeholder="blur"
  blurDataURL={property.images[0].blurHash}
  loading="lazy"
/>
```

### 11.2 Database Query Optimization

```typescript
// 1. Add proper indexes (already in schema above)
// 2. Select only needed fields
// 3. Paginate all list queries
// 4. Use Prisma's findMany with cursor pagination for infinite scroll

// Cursor-based pagination (more efficient than offset):
const properties = await prisma.property.findMany({
  take: 20,
  skip: cursor ? 1 : 0,
  cursor: cursor ? { id: cursor } : undefined,
  where: { isAvailable: true },
  select: {
    id: true, title: true, slug: true, price: true,
    bedrooms: true, bathrooms: true, type: true,
    images: { where: { isPrimary: true }, select: { imageUrl: true } },
    area: { select: { name: true, upazila: { select: { district: { select: { name: true } } } } } },
    _count: { select: { reviews: true } },
  },
  orderBy: { createdAt: 'desc' },
});
```

### 11.3 React Query Caching Strategy

```typescript
// Cache durations by data volatility:
const CACHE_CONFIG = {
  // Rarely changes - cache aggressively
  locations: { staleTime: 24 * 60 * 60 * 1000 }, // 24 hours
  regions: { staleTime: 24 * 60 * 60 * 1000 },

  // Changes occasionally
  properties: { staleTime: 5 * 60 * 1000 }, // 5 minutes
  reviews: { staleTime: 10 * 60 * 1000 }, // 10 minutes

  // Changes frequently
  bookings: { staleTime: 30 * 1000 }, // 30 seconds
  notifications: { staleTime: 15 * 1000 }, // 15 seconds (reduce from 30s poll)
  messages: { staleTime: 5 * 1000 }, // 5 seconds
};

// Prefetch on hover for instant navigation
const prefetchProperty = (id: string) => {
  queryClient.prefetchQuery({
    queryKey: ['property', id],
    queryFn: () => propertyService.getById(id),
    staleTime: 5 * 60 * 1000,
  });
};
```

### 11.4 Infinite Scroll

```typescript
// hooks/use-infinite-properties.ts
import { useInfiniteQuery } from '@tanstack/react-query';

export function useInfiniteProperties(filters: PropertyFilters) {
  return useInfiniteQuery({
    queryKey: ['properties', 'infinite', filters],
    queryFn: ({ pageParam }) => propertyService.getAll({ ...filters, cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined as string | undefined,
    staleTime: 5 * 60 * 1000,
  });
}

// components/shared/infinite-scroll.tsx
// Intersection Observer to trigger loadMore when sentinel is visible
```

### 11.5 Server Components for SEO Pages

**Convert these to Server Components (no 'use client'):**
- Landing page (`/page.tsx`)
- Property detail page (static content)
- About, Contact pages

**Keep as Client Components:**
- Search/filter UI
- Dashboard pages (interactive)
- Forms
- Chat

```typescript
// app/(marketing)/page.tsx - Server Component
// No 'use client' directive
export default async function LandingPage() {
  const featured = await prisma.property.findMany({
    where: { isFeatured: true, isAvailable: true },
    take: 8,
    include: { images: { where: { isPrimary: true } } },
  });

  return (
    <>
      <Hero />
      <FeaturedProperties properties={featured} />
      <PopularAreas />
      <HowItWorks />
    </>
  );
}
```

### 11.6 Code Splitting & Bundle Optimization

```typescript
// Dynamic imports for heavy components
const PropertyMap = dynamic(() => import('@/components/properties/property-map'), {
  loading: () => <Skeleton className="h-[400px]" />,
  ssr: false, // Maps don't need SSR
});

const PropertyGallery = dynamic(() => import('@/components/properties/property-gallery'));
const CompareTable = dynamic(() => import('@/components/properties/property-compare'));
const ChatWindow = dynamic(() => import('@/components/messages/chat-window'));
const RichTextEditor = dynamic(() => import('@/components/shared/rich-text-editor'));
```

### 11.7 API Response Optimization

```typescript
// 1. Compress responses (Next.js does this automatically)
// 2. Return only needed fields (select in Prisma)
// 3. Pagination metadata
// 4. ETags for cache validation

return success({
  data: properties,
  meta: {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    hasMore: page * limit < total,
    nextCursor: properties[properties.length - 1]?.id,
  },
});
```

---

## 12. SEO Strategy

### 12.1 Metadata

```typescript
// app/layout.tsx
export const metadata: Metadata = {
  title: {
    default: 'Nestora - Find Your Perfect Rental Home in Bangladesh',
    template: '%s | Nestora',
  },
  description: 'Browse apartments, houses, and commercial spaces for rent across Bangladesh. Verified properties, trusted owners, and seamless booking.',
  keywords: ['rent apartment Bangladesh', 'rental property Dhaka', 'house rent Gulshan', 'flat rent Bangladesh'],
  authors: [{ name: 'Nestora' }],
  creator: 'Nestora',
  openGraph: {
    type: 'website',
    locale: 'en_BD',
    url: 'https://nestora.com',
    siteName: 'Nestora',
    title: 'Nestora - Find Your Perfect Rental Home',
    description: 'Browse apartments, houses, and commercial spaces for rent across Bangladesh.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Nestora' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Nestora - Rental Properties in Bangladesh',
    description: 'Find verified rental properties across Bangladesh',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};
```

### 12.2 Dynamic Metadata for Property Pages

```typescript
// app/(dashboard)/properties/[id]/page.tsx
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const property = await prisma.property.findUnique({
    where: { id },
    include: { images: { where: { isPrimary: true } }, area: true },
  });

  if (!property) return { title: 'Property Not Found' };

  return {
    title: property.title,
    description: property.description.slice(0, 160),
    openGraph: {
      title: property.title,
      description: property.description.slice(0, 160),
      images: property.images[0] ? [{ url: property.images[0].imageUrl }] : [],
      type: 'article',
    },
  };
}
```

### 12.3 Structured Data (JSON-LD)

```typescript
// For property pages - RealEstateListing schema
export function PropertyJsonLd({ property }: { property: Property }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.title,
    description: property.description,
    url: `https://nestora.com/properties/${property.slug}`,
    image: property.images.map(i => i.imageUrl),
    address: {
      '@type': 'PostalAddress',
      streetAddress: property.address,
      addressLocality: property.area?.name,
      addressCountry: 'BD',
    },
    offers: {
      '@type': 'Offer',
      price: property.price,
      priceCurrency: 'BDT',
      availability: property.isAvailable
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
    numberOfRooms: property.bedrooms,
    numberOfBathroomsTotal: property.bathrooms,
    floorSize: { '@type': 'QuantitativeValue', value: property.area, unitCode: 'FTK' },
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />;
}
```

### 12.4 Sitemap

```typescript
// app/sitemap.ts
import { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const properties = await prisma.property.findMany({
    where: { isAvailable: true },
    select: { slug: true, updatedAt: true },
  });

  const propertyUrls = properties.map((p) => ({
    url: `https://nestora.com/properties/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  return [
    { url: 'https://nestora.com', lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
    { url: 'https://nestora.com/properties', lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    ...propertyUrls,
  ];
}
```

### 12.5 Robots.txt

```typescript
// app/robots.ts
import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/dashboard/', '/admin/', '/profile/', '/bookings/', '/messages/'],
      },
    ],
    sitemap: 'https://nestora.com/sitemap.xml',
  };
}
```

### 12.6 Canonical URLs

```typescript
// In layout or page metadata:
export const metadata = {
  alternates: {
    canonical: 'https://nestora.com/properties',
    languages: {
      'en-BD': 'https://nestora.com/en/properties',
      'bn-BD': 'https://nestora.com/bn/properties',
    },
  },
};
```

---

## 13. Mobile Optimization

### 13.1 Bottom Navigation (Improved)

```typescript
// components/layout/mobile-dock.tsx
const DOCK_ITEMS = [
  { icon: Home, label: 'Home', href: '/dashboard' },
  { icon: Search, label: 'Search', href: '/properties' },
  { icon: Heart, label: 'Wishlist', href: '/wishlist' },
  { icon: MessageCircle, label: 'Messages', href: '/messages', badge: unreadCount },
  { icon: User, label: 'Profile', href: '/profile' },
];

// Hide on scroll down, show on scroll up
// Use framer-motion for smooth animation
// Badge for unread messages
```

### 13.2 Sticky Search on Scroll

```typescript
// When user scrolls down on property list:
// Full search bar collapses to a compact sticky bar at top
// Tap to expand back to full search

// components/layout/sticky-search.tsx
export function StickySearch() {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    let lastScroll = 0;
    const handleScroll = () => {
      setCollapsed(window.scrollY > 200);
      lastScroll = window.scrollY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return collapsed ? <CompactSearchBar /> : <FullSearchBar />;
}
```

### 13.3 Swipe Gestures

```typescript
// Property images: Swipe left/right to navigate gallery
// Property cards: Swipe right to wishlist, swipe left to dismiss
// Booking cards: Swipe to reveal actions

// Use framer-motion's drag gesture:
<motion.div
  drag="x"
  dragConstraints={{ left: -200, right: 200 }}
  onDragEnd={(_, info) => {
    if (info.offset.x > 100) addToWishlist();
    if (info.offset.x < -100) dismiss();
  }}
>
  <PropertyCard />
</motion.div>
```

### 13.4 Pull to Refresh

```typescript
// components/shared/pull-to-refresh.tsx
// Overscroll detection at top of page
// Show refresh indicator
// Trigger React Query invalidation

export function PullToRefresh({ onRefresh }: { onRefresh: () => void }) {
  // Track touch start/move/end
  // When pulled > 80px and released, trigger refresh
  // Show spinning indicator
}
```

### 13.5 Floating Filter Button

```typescript
// On mobile property list:
// Floating action button "Filters (3)" at bottom
// Opens bottom sheet with all filter options
// Shows count of active filters

<Sheet>
  <SheetTrigger render={
    <button className="fixed bottom-20 right-4 z-30 rounded-full bg-primary px-4 py-2.5 text-white shadow-lg">
      <SlidersHorizontal className="mr-2 h-4 w-4 inline" />
      Filters {activeCount > 0 && `(${activeCount})`}
    </button>
  }>
  <SheetContent side="bottom" className="h-[80vh] rounded-t-2xl">
    <FilterPanel />
  </SheetContent>
</Sheet>
```

### 13.6 Skeleton Loading

```typescript
// components/shared/skeleton-loader.tsx
export function PropertyCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <Skeleton className="aspect-video w-full" />
      <CardContent className="p-4 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <div className="flex justify-between">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-4 w-16" />
        </div>
      </CardContent>
    </Card>
  );
}

export function PropertyGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <PropertyCardSkeleton key={i} />
      ))}
    </div>
  );
}
```

### 13.7 Touch-Optimized UI

```
- Minimum touch target: 44x44px (Apple HIG)
- Spacing between interactive elements: 8px minimum
- Bottom sheet for modals on mobile (instead of centered dialog)
- Full-screen gallery on mobile (instead of modal)
- Native date picker on mobile (instead of calendar component)
- Haptic feedback (navigator.vibrate) on key actions
```

---

## 14. Scalability Plan

### 14.1 Database Scaling

| Phase | Strategy |
|-------|----------|
| Current (0-1K users) | Single MySQL instance, Prisma ORM |
| Growth (1K-10K users) | Add read replicas, connection pooling (PgBouncer equivalent for MySQL) |
| Scale (10K-100K users) | Sharding by region (Dhaka, Chittagong, etc.) |
| Enterprise (100K+) | Consider PlanetScale (MySQL-compatible, auto-scaling) |

**Connection Pooling:**
```typescript
// Use Prisma Accelerate or external connection pooler
// Current: Direct connection
// Improved: Connection pool with max 20 connections
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
  // Add connection pool URL for production
}
```

### 14.2 Caching Strategy

```
Layer 1: React Query (client-side, in-memory)
  - Prevents redundant API calls
  - Stale-while-revalidate pattern

Layer 2: API Route Cache (server-side)
  - next/cache for Server Components
  - Revalidate on mutation

Layer 3: CDN Cache (production)
  - Static assets cached at edge
  - Image optimization cached
  - API responses cached with appropriate Cache-Control
```

### 14.3 File Storage Scaling

```
Current: Base64 in MySQL (NOT scalable)
Phase 1: Firebase Storage (free tier: 5GB)
Phase 2: Firebase Storage Blaze plan (pay-as-you-go)
Alternative: Cloudinary (auto-optimization, transformations)
Alternative: AWS S3 + CloudFront CDN
```

### 14.4 API Scaling

```
Current: Single Next.js server
Phase 1: Vercel deployment (auto-scaling serverless)
Phase 2: Edge functions for latency-critical routes
Phase 3: Separate compute for AI features (avoid blocking main API)
```

### 14.5 Real-Time Communication Scaling

```
Current: Polling every 30 seconds
Phase 1: Server-Sent Events (SSE) for notifications
Phase 2: WebSocket for chat (Pusher or Ably)
Phase 3: Dedicated real-time service

// SSE for notifications (simpler than WebSocket):
// app/api/notifications/stream/route.ts
export async function GET(req: NextRequest) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // Poll DB every 5 seconds, push new notifications
      const interval = setInterval(async () => {
        const newNotifs = await getNewNotifications(userId, lastCheck);
        if (newNotifs.length) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(newNotifs)}\n\n`));
        }
      }, 5000);

      req.signal.addEventListener('abort', () => clearInterval(interval));
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
```

### 14.6 Monitoring & Observability

```
Phase 1: Console logging + ActivityLog table
Phase 2: Structured logging (pino/winston)
Phase 3: Error tracking (Sentry)
Phase 4: APM (Application Performance Monitoring)
Phase 5: Uptime monitoring
```

---

## 15. Future Roadmap

### Near Future (3-6 months after launch)

1. **Mobile App** (React Native / Expo)
   - Share 80% of business logic with web
   - Native push notifications
   - Camera integration for property photos
   - GPS for nearby search

2. **Advanced Analytics**
   - Heat maps of popular areas
   - Price trend analysis
   - Seasonal demand patterns
   - Owner performance scoring

3. **Smart Contracts**
   - Digital rental agreements
   - E-signature integration
   - Automated rent reminders

### Medium Future (6-12 months)

4. **Community Features**
   - Neighborhood reviews
   - Area guides
   - Safety ratings
   - Community forums

5. **Property Management Tools**
   - Maintenance request system
   - Utility bill tracking
   - Lease management
   - Document storage

6. **Insurance Integration**
   - Renter's insurance
   - Property insurance
   - Deposit protection

### Long-term Vision (12+ months)

7. **Commercial Expansion**
   - Office space rentals
   - Co-working spaces
   - Warehouse rentals
   - Event venue rentals

8. **AI Evolution**
   - Virtual property tours (AI-generated)
   - Automated property valuation
   - Fraud detection
   - Smart pricing optimization

9. **International Expansion**
   - Multi-country support
   - Multi-currency
   - Localized regulations
   - Regional partnerships

---

## 16. Development Priority

### Phase 1: Foundation (Weeks 1-3)
**Goal:** Stable, secure, well-structured codebase

| Priority | Task | Impact |
|----------|------|--------|
| P0 | Add Next.js middleware (auth, rate limiting) | Security |
| P0 | Server-side input validation (Zod on all routes) | Security |
| P0 | Migrate images from base64 to Firebase Storage | Performance |
| P0 | Add error boundaries and proper error pages | UX |
| P1 | Restructure folders (feature-based) | DX |
| P1 | Add service layer for backend business logic | DX |
| P1 | Security headers in next.config.ts | Security |
| P1 | Pagination on all list endpoints | Performance |
| P2 | Skeleton loaders and empty states | UX |
| P2 | Loading states for all mutations | UX |

### Phase 2: Location & Search (Weeks 4-6)
**Goal:** Bangladesh-specific location system and advanced search

| Priority | Task | Impact |
|----------|------|--------|
| P0 | Location hierarchy schema (Division→District→Upazila→Area) | Feature |
| P0 | Seed Bangladesh location data | Feature |
| P0 | Advanced property search with all filters | Feature |
| P0 | Property amenities (15+ boolean fields) | Feature |
| P1 | Budget range slider | UX |
| P1 | Sort options (price, rating, newest, popular) | UX |
| P1 | Infinite scroll on property list | Performance |
| P2 | Map view with Google Maps | Feature |
| P2 | Nearby places for properties | Feature |

### Phase 3: Enhanced Property Experience (Weeks 7-9)
**Goal:** Rich property detail page and comparison

| Priority | Task | Impact |
|----------|------|--------|
| P0 | Property gallery redesign (Airbnb-style grid) | UX |
| P0 | Fullscreen image viewer with zoom/swipe | UX |
| P0 | Wishlist (favorite properties) | Feature |
| P0 | Recently viewed tracking | Feature |
| P1 | Property comparison (side-by-side) | Feature |
| P1 | Property slug for SEO URLs | SEO |
| P1 | Video tour embed support | Feature |
| P2 | 360-degree image viewer | Feature |
| P2 | Saved searches | Feature |

### Phase 4: Booking Workflow & Visits (Weeks 10-12)
**Goal:** Complete booking lifecycle with visit scheduling

| Priority | Task | Impact |
|----------|------|--------|
| P0 | Visit request system | Feature |
| P0 | Owner availability calendar | Feature |
| P0 | Visit accept/reschedule/cancel | Feature |
| P0 | Improved booking flow (visit → book → pay) | Feature |
| P1 | Booking calendar (date range picker) | UX |
| P1 | Booking status timeline | UX |
| P2 | Visit reminders (notification) | Feature |
| P2 | Booking cancellation with reason | Feature |

### Phase 5: Communication & Reviews (Weeks 13-15)
**Goal:** Owner-renter messaging and rich review system

| Priority | Task | Impact |
|----------|------|--------|
| P0 | Chat system (Conversation + Message models) | Feature |
| P0 | Real-time message notifications | Feature |
| P0 | Review images upload | Feature |
| P0 | Owner review responses | Feature |
| P1 | WhatsApp link integration | Feature |
| P1 | Call button (tel: link) | Feature |
| P1 | Unread message badge | UX |
| P2 | Message search | Feature |

### Phase 6: Verification & Trust (Weeks 16-18)
**Goal:** Build trust with verification badges

| Priority | Task | Impact |
|----------|------|--------|
| P0 | Email verification (OTP) | Security |
| P0 | Phone verification (OTP via SMS) | Security |
| P0 | Owner ID verification workflow | Trust |
| P0 | Property verification by admin | Trust |
| P0 | Verified badges on profiles and properties | UX |
| P1 | Admin verification queue | Admin |
| P2 | Verification statistics | Admin |

### Phase 7: Payment Integration (Weeks 19-21)
**Goal:** Accept payments via Bangladesh payment methods

| Priority | Task | Impact |
|----------|------|--------|
| P0 | SSLCommerz integration | Feature |
| P0 | bKash payment gateway | Feature |
| P0 | Payment tracking (Payment model) | Feature |
| P0 | Invoice generation | Feature |
| P1 | Nagad integration | Feature |
| P1 | Refund system | Feature |
| P2 | Rocket integration | Feature |
| P2 | Payment receipt download | Feature |

### Phase 8: Owner & Admin Dashboards (Weeks 22-24)
**Goal:** Analytics and management tools

| Priority | Task | Impact |
|----------|------|--------|
| P0 | Owner revenue dashboard with charts | Feature |
| P0 | Owner analytics (occupancy, views, ratings) | Feature |
| P0 | Admin dashboard overhaul (stats, charts) | Admin |
| P0 | Admin user management | Admin |
| P1 | Admin property management | Admin |
| P1 | Admin reports & export | Admin |
| P1 | Activity log viewer | Admin |
| P2 | System settings page | Admin |

### Phase 9: AI Features (Weeks 25-27)
**Goal:** AI-powered recommendations and search

| Priority | Task | Impact |
|----------|------|--------|
| P0 | AI property recommendations | Feature |
| P0 | Natural language search | Feature |
| P1 | AI match score on property cards | Feature |
| P1 | AI price prediction | Feature |
| P1 | AI description generator | Feature |
| P2 | Smart search suggestions | UX |

### Phase 10: SEO, i18n & Polish (Weeks 28-30)
**Goal:** Production-ready polish

| Priority | Task | Impact |
|----------|------|--------|
| P0 | SEO metadata on all pages | SEO |
| P0 | Structured data (JSON-LD) | SEO |
| P0 | Sitemap & robots.txt | SEO |
| P0 | Bangla language support | i18n |
| P1 | Open Graph images | SEO |
| P1 | Accessibility audit (ARIA, keyboard nav) | A11y |
| P1 | Performance audit (Lighthouse 90+) | Performance |
| P2 | Google Analytics / Clarity integration | Analytics |
| P2 | Error tracking (Sentry) | Monitoring |

### Phase 11: Business Features (Weeks 31-33)
**Goal:** Monetization and growth

| Priority | Task | Impact |
|----------|------|--------|
| P1 | Featured/premium listings | Revenue |
| P1 | Subscription plans for owners | Revenue |
| P2 | Coupon/promotion system | Growth |
| P2 | Referral system | Growth |
| P2 | Advertisement slots | Revenue |

### Phase 12: Testing & Launch (Weeks 34-36)
**Goal:** Quality assurance and production deployment

| Priority | Task | Impact |
|----------|------|--------|
| P0 | Unit tests for server services | Quality |
| P0 | Integration tests for API routes | Quality |
| P0 | E2E tests for critical flows (Playwright) | Quality |
| P0 | Production deployment (Vercel) | Launch |
| P0 | Domain setup, SSL, DNS | Launch |
| P1 | Load testing | Performance |
| P1 | Security audit | Security |
| P2 | Documentation | DX |

---

## Summary

This plan transforms Nestora from a working prototype into a production-ready rental platform through 12 phases over ~36 weeks. Each phase is self-contained and delivers user-facing value.

**Key principles:**
1. **Security first** — Fix vulnerabilities before adding features
2. **Performance always** — Every new feature must be optimized
3. **Mobile-first** — Design for mobile, enhance for desktop
4. **Bangladesh-specific** — Location hierarchy, payment methods, language
5. **AI-enhanced** — Smart features that differentiate from competitors
6. **Incremental delivery** — Each phase ships something usable

The existing tech stack (Next.js, Prisma, shadcn/ui, React Query, Zustand) is solid and requires no replacement — only the architecture around it needs improvement.
