## pnpm --filter ./apps/backend run start:dev

## pnpm --filter frontend start

# Full-Stack Auth & User Profile Starter Package (Angular + NestJS + Supabase)

A full-stack authentication and Facebook-style user profile management monorepo built with **Angular**, **NestJS**, **Prisma**, and **Supabase**. Features unified authentication (Email/Password with 6-digit Gmail OTP & Google/Facebook OAuth 2.0), OTP-based password resets, Cloudflare Turnstile anti-bot protection, backend rate-limiting, a live `/auth-settings` control panel, and a complete user profile suite with Supabase Storage media management.

---

## 🚀 Tech Stack

- **Frontend (`apps/frontend`):**
  - Angular (Standalone Components, Signals, Functional Guards & Interceptors)
  - Custom Mantine-inspired & Facebook-style UI styling
  - `@supabase/supabase-js` (OAuth session handling)
  - `js-sha256` (Client-side password pre-hashing)
- **Backend (`apps/backend`):**
  - NestJS 11
  - Prisma ORM (PostgreSQL via `DATABASE_URL` & `DIRECT_URL`)
  - `@nestjs-modules/mailer` + Nodemailer (Gmail SMTP)
  - `@nestjs/throttler` (IP-based rate-limiting & brute-force defense)
  - `@supabase/supabase-js` (OAuth token verification & Supabase Storage bucket management)
  - Multer + Magic-byte image verification (Profile & Cover photo uploads)
  - `bcrypt` & Node `crypto`
- **Package Manager:** pnpm (Monorepo Workspaces)

---

## ✨ Features

- **🔐 Unified Authentication & OAuth 2.0:**
  - Single unified `User` model supporting both **Email/Password** (`EMAIL` provider) and **OAuth 2.0** (`GOOGLE`, `FACEBOOK` providers)
  - Protected routes via Angular `authGuard` and automatic JWT Bearer token attachment/expiration cleanup via `authInterceptor`
- **📧 6-Digit Email OTP Flows (Gmail SMTP):**
  - **Registration Verification:** Sends a cryptographic 6-digit code to verify email ownership before creating the `User` record
  - **Password Reset (Standard Accounts Only):** Sends a 6-digit reset code to `EMAIL` provider accounts (blocks OAuth-only accounts with a clear prompt)
- **👤 Facebook-Style User Profile & Media Management (`/user-dashboard/profile`):**
  - **Profile Customization:** Edit nickname (`@username`), bio (up to 300 characters with live counter), gender, regional preferences (language, currency, timezone), privacy visibility (`PUBLIC`, `FRIENDS_ONLY`, `PRIVATE`), and default shipping/billing address
  - **Profile & Cover Photos:** Upload, preview, view in a full-screen lightbox, and delete both avatar and background cover photos
  - **Cloud & Local Storage:** Uploads directly to a public **Supabase Storage** bucket (`profile-media`) with an automatic local disk fallback (`/uploads`) for offline development and `UserMedia` history tracking
- **🎛️ Dynamic Auth Controls (`/auth-settings`):**
  - Live runtime toggles to enable or disable **Gmail OTP Verification** and **Cloudflare Turnstile CAPTCHA**, persisted in PostgreSQL (`SystemSetting` table)

---

## 🛡️ Security Architecture

- **Strict User Isolation:**
  - Profile and media endpoints (`/users/me`, `/users/me/avatar`, `/users/me/cover`) derive the target `userId` exclusively from the verified JWT payload (`req.user.userId`), preventing IDOR/cross-user access.
- **Image Upload Hardening:**
  - Enforces a 5 MB file size limit, MIME allowlist (`JPEG`, `PNG`, `WebP`, `GIF`), and binary magic-byte header verification to block spoofed files or SVG script payloads.
- **Backend Rate-Limiting (`@nestjs/throttler`):**
  - Global IP-based throttling (`30 requests/minute`) with strict per-route limits (`3–5 attempts/minute`) on `/auth/login`, `/auth/register`, `/auth/forgot-password`, and OTP verification endpoints—returning `429 Too Many Requests` before database or `bcrypt` operations execute.
- **Anti-Bot Verification (Cloudflare Turnstile):**
  - Interactive CAPTCHA challenge on Login, Register, and Forgot Password verified server-side against Cloudflare's `siteverify` API. Tokens automatically reset on failed attempts or mode switches to prevent replay.
- **Layered Password Hashing:**
  - Passwords are pre-hashed client-side with **SHA-256** (`js-sha256`) and salted/hashed server-side with **bcrypt** (10 salt rounds) before storage.
- **OTP Brute-Force & Replay Defense:**
  - 6-digit codes generated with `crypto.randomInt` and stored exclusively as purpose-scoped SHA-256 hashes (`verify:email:code` / `reset:email:code`), enforcing a **4-minute expiration**, **maximum 5 verification attempts**, and **maximum 3 resends**.
- **SQL Injection & Input Validation Protection:**
  - Parameterized Prisma queries backed by NestJS `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`) and `class-validator` DTO sanitization.

---

## 🛠️ Getting Started

### 1. Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- [pnpm](https://pnpm.io/)
- [Supabase account](https://supabase.com/) (PostgreSQL database, OAuth providers & Storage)
- Gmail account with 2-Step Verification enabled (for SMTP App Password)

### 2. Clone & Install Dependencies

```bash
git clone https://github.com/AmrDroid-git/Auth_Supabase.git
cd Auth_Supabase
pnpm install
```

---

## ⚙️ Configuration

### 1. Backend Environment (`apps/backend/.env`)

Create `apps/backend/.env` with your database, JWT, Supabase, Gmail SMTP, and Cloudflare Turnstile keys:

```env
# PostgreSQL connection strings for Prisma (pooled + direct port 5432 for schema push)
DATABASE_URL="postgresql://USER:PASSWORD@HOST:6543/DATABASE?pgbouncer=true"
DIRECT_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"

# JWT secret for signing access tokens
JWT_SECRET="your_jwt_secret"

# Frontend URL for CORS
FRONTEND_URL="http://localhost:4200"

# Supabase credentials (OAuth verification + Storage bucket uploads)
SUPABASE_URL="https://your-supabase-project.supabase.co"
SUPABASE_ANON_KEY="your-supabase-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-secret-or-service-role-key"

# Gmail SMTP Configuration (OTP Verification & Password Reset)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-16-char-google-app-password"

# Cloudflare Turnstile CAPTCHA (defaults to Cloudflare interactive localhost test keys)
TURNSTILE_SITE_KEY="3x00000000000000000000FF"
TURNSTILE_SECRET_KEY="1x0000000000000000000000000000000AA"
```

> **Note:** Never commit `.env` files or expose `SUPABASE_SERVICE_ROLE_KEY` on the frontend. If `SUPABASE_SERVICE_ROLE_KEY` is omitted, photo uploads automatically fall back to local disk storage under `apps/backend/uploads/media`.

### 2. Frontend Environment (`apps/frontend/src/environments/environment.ts`)

Configure your backend API URL and public Supabase credentials:

```typescript
export const environment = {
  production: false,
  apiUrl: "http://localhost:4000",
  supabaseUrl: "https://your-supabase-project.supabase.co",
  supabaseAnonKey: "your-supabase-anon-key",
  turnstileSiteKey: "3x00000000000000000000FF",
};
```

### 3. Gmail App Password Setup

1. Enable **2-Step Verification** in your [Google Account Security Settings](https://myaccount.google.com/security).
2. Open [Google App Passwords](https://myaccount.google.com/apppasswords), generate a password for Mail, and paste the 16 characters (without spaces) into `SMTP_PASS`.

### 4. Supabase OAuth & Storage Setup

1. Create a project at [Supabase](https://app.supabase.com/).
2. Copy `SUPABASE_URL`, `SUPABASE_ANON_KEY` (Publishable key), and `SUPABASE_SERVICE_ROLE_KEY` (Secret key) from **Project Settings > API Keys**.
3. Go to **Authentication > Providers** to enable **Google** and/or **Facebook** with your OAuth Client ID and Secret.
4. Under **Authentication > URL Configuration**, add `http://localhost:4200/o-auth` to your allowed Redirect URLs.
5. The `profile-media` public Storage bucket is created automatically on your first profile or cover photo upload.

---

## 🗄️ Prisma & Database Setup

Sync the Prisma schema with your PostgreSQL database and generate the Prisma client from the root folder:

```bash
pnpm --filter ./apps/backend exec prisma db push
pnpm --filter ./apps/backend exec prisma generate
```

### Database Models

- **`User`** — Unified user accounts (`EMAIL`, `GOOGLE`, `FACEBOOK` providers) storing identity, bio, nickname, avatar/cover URLs, and regional settings
- **`UserMedia`** — Media upload history (`AVATAR`, `COVER`) with storage keys, MIME metadata, and `isCurrent` tracking
- **`UserAddress`** — Default and saved shipping/billing addresses per user
- **`UserPreference`** — Privacy (`profileVisibility`, `showOnlineStatus`), notification, and theme preferences
- **`Role` & `UserRole`** — Role-based access control assignments
- **`UserNameHistory`** — Audit trail for first/last name updates
- **`PendingVerification`** — Temporary signup records holding SHA-256 hashed 6-digit registration OTPs, 4-minute expiration, resend counts, and attempt counters
- **`PasswordResetToken`** — Temporary password reset records holding SHA-256 hashed 6-digit reset OTPs, 4-minute expiration, resend counts, and attempt counters
- **`SystemSetting`** — Runtime configuration flags (`EMAIL_VERIFICATION_ENABLED`, `CAPTCHA_ENABLED`)

---

## 📦 Running the Application

Run the backend and frontend in two separate terminals from the project root:

### Terminal 1 — Start NestJS Backend (`http://localhost:4000`)

```bash
pnpm --filter ./apps/backend run start:dev
```

### Terminal 2 — Start Angular Frontend (`http://localhost:4200`)

```bash
pnpm --filter frontend start
```

---

## 🔗 Application Routes & API Endpoints

### Frontend Routes (`http://localhost:4200`)

| Route                     | Description                                                                                  |
| :------------------------ | :------------------------------------------------------------------------------------------- |
| `/`                       | Login, Register, Turnstile CAPTCHA, OAuth, and Forgot Password                               |
| `/verify-email`           | 6-digit registration OTP verification with 4-minute timer & resend                           |
| `/reset-password`         | 6-digit password reset OTP verification & new password form                                  |
| `/auth-settings`          | Live ON/OFF toggles for Gmail OTP verification & Cloudflare CAPTCHA                          |
| `/o-auth`                 | Supabase OAuth callback handler                                                              |
| `/user-dashboard`         | Protected user dashboard shell (`authGuard`)                                                 |
| `/user-dashboard/profile` | Facebook-style user profile with bio/address editor and avatar/cover photo viewer & uploader |

### Backend Auth Endpoints (`http://localhost:4000/auth`)

| Method  | Endpoint                     | Purpose                                                                      |
| :------ | :--------------------------- | :--------------------------------------------------------------------------- |
| `GET`   | `/auth/verification-setting` | Fetch current OTP & CAPTCHA toggle states and Turnstile site key             |
| `PATCH` | `/auth/verification-setting` | Toggle `emailVerificationEnabled` or `captchaEnabled`                        |
| `POST`  | `/auth/register`             | Register user (sends 6-digit OTP if enabled, or creates account immediately) |
| `POST`  | `/auth/verify-email`         | Verify 6-digit registration code and issue JWT                               |
| `POST`  | `/auth/resend-verification`  | Resend registration OTP (up to 3 times)                                      |
| `POST`  | `/auth/login`                | Authenticate email/password user and issue JWT (rate-limited)                |
| `POST`  | `/auth/oauth-login`          | Verify Supabase OAuth session, upsert unified `User`, and issue JWT          |
| `POST`  | `/auth/forgot-password`      | Send 6-digit password reset code to standard `EMAIL` user                    |
| `POST`  | `/auth/resend-reset-code`    | Resend password reset OTP (up to 3 times)                                    |
| `POST`  | `/auth/reset-password`       | Verify 6-digit reset code and update user password                           |

### Backend Profile & Media Endpoints (`http://localhost:4000/users`)

| Method   | Endpoint           | Purpose                                                                                   |
| :------- | :----------------- | :---------------------------------------------------------------------------------------- |
| `GET`    | `/users/me`        | Fetch the authenticated user's full profile, roles, preferences, and default address      |
| `PATCH`  | `/users/me`        | Update nickname, bio, gender, regional settings, privacy preferences, and default address |
| `POST`   | `/users/me/avatar` | Upload and set a new profile photo (multipart `file`, max 5 MB)                           |
| `DELETE` | `/users/me/avatar` | Remove the current profile photo from storage and profile                                 |
| `POST`   | `/users/me/cover`  | Upload and set a new background cover photo (multipart `file`, max 5 MB)                  |
| `DELETE` | `/users/me/cover`  | Remove the current background cover photo from storage and profile                        |

---

## 📁 Folder Structure

```
Auth_Supabase/
  apps/
    backend/                        # NestJS API + Prisma + Mailer + Throttler
      prisma/
        schema.prisma               # Unified User, Media, Address, Preference & Auth models
      src/
        auth/
          auth.controller.ts        # Rate-limited auth & settings REST endpoints
          auth.dto.ts               # Validated request/response DTOs
          auth.module.ts            # JWT & MailerModule SMTP config
          auth.service.ts           # OTP, CAPTCHA, unified OAuth & auth business logic
          jwt-auth.guard.ts         # Passport JWT route guard
          jwt.strategy.ts           # Passport JWT payload extraction
        lib/                        # Custom error filter & helper utilities
        prisma/                     # Prisma service & module
        users/
          users.controller.ts       # JWT-protected /users/me profile & photo endpoints
          users.dto.ts              # Length & format validation DTOs for profile/address
          users.module.ts           # Users module wiring
          users.service.ts          # Profile updates, Supabase Storage & local media fallback
        app.module.ts               # Global ThrottlerModule & root module wiring
        main.ts                     # Express static uploads, CORS & global ValidationPipe
    frontend/                       # Standalone Angular application
      src/
        app/
          components/
            navbar/                 # Sticky left icon navigation sidebar
          core/
            guards/                 # authGuard
            helpers/                # Form validation & SHA-256 password hashing
            interceptors/           # authInterceptor (Bearer token & 401 handling)
            services/               # AuthService & ProfileService (Signals + HTTP)
          pages/
            auth/                   # Login, Register, Turnstile & Forgot Password
            auth-settings/          # Runtime toggles for OTP & CAPTCHA
            dashboard/
              dashboard.ts          # Protected dashboard layout shell
              profile/
                edit-profile-modal/ # Bio, nickname, regional, privacy & address modal
                photo-upload-modal/ # Drag-and-drop avatar/cover uploader with preview
                photo-viewer-modal/ # Full-screen photo lightbox viewer
                user-profile.*      # Facebook-style profile page & photo action menus
            oauth-callback/         # OAuth redirect processor
            reset-password/         # 6-digit reset OTP & password update
            verify-email/           # 6-digit signup OTP verification
        environments/               # Frontend environment config
  package.json
  pnpm-workspace.yaml
  README.md
```

---

## 🪪 License

Amr Slama
