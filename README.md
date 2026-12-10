## pnpm --filter ./apps/backend run start:dev

## pnpm --filter frontend start

# OAuth 2.0 + Email OTP Auth Starter Package (Angular + NestJS + Supabase)

A full-stack authentication monorepo built with **Angular**, **NestJS**, **Prisma**, and **Supabase**. Features email/password authentication with 6-digit Gmail OTP verification, OTP-based password resets, OAuth 2.0 (Google & Facebook), Cloudflare Turnstile anti-bot protection, backend rate-limiting, and a live `/auth-settings` control panel.

---

## 🚀 Tech Stack

- **Frontend (`apps/frontend`):**
  - Angular (Standalone Components, Signals, Functional Guards & Interceptors)
  - Custom Mantine-inspired UI styling
  - `@supabase/supabase-js` (OAuth session handling)
  - `js-sha256` (Client-side password pre-hashing)
- **Backend (`apps/backend`):**
  - NestJS 11
  - Prisma ORM (PostgreSQL)
  - `@nestjs-modules/mailer` + Nodemailer (Gmail SMTP)
  - `@nestjs/throttler` (IP-based rate-limiting & brute-force defense)
  - `@supabase/supabase-js` (OAuth token verification)
  - `bcrypt` & Node `crypto`
- **Package Manager:** pnpm (Monorepo Workspaces)

---

## ✨ Features

- **🔐 Authentication & OAuth 2.0:**
  - Email/password registration and login with JWT Bearer tokens
  - OAuth sign-in with **Google** and **Facebook** via Supabase
  - Protected routes via Angular `authGuard` and automatic token attachment/expiration cleanup via `authInterceptor`
- **📧 6-Digit Email OTP Flows (Gmail SMTP):**
  - **Registration Verification:** Sends a cryptographic 6-digit code to verify email ownership before creating the `User` record
  - **Password Reset (Standard Accounts Only):** Sends a 6-digit reset code to `User` table accounts (blocks OAuth-only accounts with a clear prompt)
- **🎛️ Dynamic Auth Controls (`/auth-settings`):**
  - Live runtime toggles to enable or disable **Gmail OTP Verification** and **Cloudflare Turnstile CAPTCHA**, persisted in PostgreSQL (`SystemSetting` table)

---

## 🛡️ Security Architecture

- **Backend Rate-Limiting (`@nestjs/throttler`):**
  - Global IP-based throttling (`30 requests/minute`) with strict per-route limits (`3–5 attempts/minute`) on `/auth/login`, `/auth/register`, `/auth/forgot-password`, and OTP verification endpoints—returning `429 Too Many Requests` before database or `bcrypt` operations execute, even if an attacker bypasses the frontend.
- **Anti-Bot Verification (Cloudflare Turnstile):**
  - Interactive CAPTCHA challenge on Login, Register, and Forgot Password verified server-side against Cloudflare's `siteverify` API. Tokens automatically reset on failed attempts or mode switches to prevent replay.
- **Layered Password Hashing:**
  - Passwords are pre-hashed client-side with **SHA-256** (`js-sha256`) and salted/hashed server-side with **bcrypt** (10 salt rounds) before storage.
- **OTP Brute-Force & Replay Defense:**
  - 6-digit codes generated with `crypto.randomInt` and stored exclusively as purpose-scoped SHA-256 hashes (`verify:email:code` / `reset:email:code`).
  - Enforces a strict **4-minute expiration**, **maximum 5 verification attempts** per code, and **maximum 3 resends** with cooldown timers.
- **SQL Injection & Input Validation Protection:**
  - All database operations use Prisma's parameterized queries (prepared statements), backed by NestJS `ValidationPipe` and `class-validator` DTO sanitization.
- **Account Isolation & JWT Protection:**
  - Strictly isolates standard email/password accounts (`User`) from OAuth accounts (`OAuthUser`) to prevent account takeover across providers.

---

## 🛠️ Getting Started

### 1. Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- [pnpm](https://pnpm.io/)
- [Supabase account](https://supabase.com/) (PostgreSQL database + OAuth providers)
- Gmail account with 2-Step Verification enabled (for SMTP App Password)

### 2. Clone & Install Dependencies

```bash
git clone [https://github.com/AmrDroid-git/Auth_Supabase.git](https://github.com/AmrDroid-git/Auth_Supabase.git)
cd Auth_Supabase
pnpm install
```

---

## ⚙️ Configuration

### 1. Backend Environment (`apps/backend/.env`)

Create `apps/backend/.env` with your database, JWT, Supabase, Gmail SMTP, and Cloudflare Turnstile keys:

```env
# PostgreSQL connection string for Prisma
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE"

# JWT secret for signing access tokens
JWT_SECRET="your_jwt_secret"

# Supabase credentials for verifying OAuth tokens
SUPABASE_URL="[https://your-supabase-project.supabase.co](https://your-supabase-project.supabase.co)"
SUPABASE_ANON_KEY="your-supabase-anon-key"

# Gmail SMTP Configuration (OTP Verification & Password Reset)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-16-char-google-app-password"

# Cloudflare Turnstile CAPTCHA (defaults to Cloudflare interactive localhost test keys)
TURNSTILE_SITE_KEY="3x00000000000000000000FF"
TURNSTILE_SECRET_KEY="1x0000000000000000000000000000000AA"
```

> **Note:** Never commit `.env` files to version control.

### 2. Frontend Environment (`apps/frontend/src/environments/environment.ts`)

Configure your backend API URL and public Supabase credentials:

```typescript
export const environment = {
  production: false,
  apiUrl: "http://localhost:4000",
  supabaseUrl:
    "[https://your-supabase-project.supabase.co](https://your-supabase-project.supabase.co)",
  supabaseAnonKey: "your-supabase-anon-key",
};
```

### 3. Gmail App Password Setup

1. Enable **2-Step Verification** in your [Google Account Security Settings](https://myaccount.google.com/security).
2. Open [Google App Passwords](https://myaccount.google.com/apppasswords), generate a password for Mail, and paste the 16 characters (without spaces) into `SMTP_PASS`.

### 4. Cloudflare Turnstile Setup (Free)

- For local development, the default keys in `apps/backend/.env` render an interactive test checkbox without requiring an account.
- For production, create a free widget at [Cloudflare Turnstile](https://dash.cloudflare.com/) (no payment card required), add your domain/localhost, and replace `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in `apps/backend/.env`.

### 5. Supabase OAuth Setup

1. Create a project at [Supabase](https://app.supabase.com/).
2. Copy `SUPABASE_URL` and `SUPABASE_ANON_KEY` from **Project Settings > API**.
3. Go to **Authentication > Providers** to enable **Google** and/or **Facebook** with your OAuth Client ID and Secret.
4. Under **Authentication > URL Configuration**, add `http://localhost:4200/o-auth` to your allowed Redirect URLs.

---

## 🗄️ Prisma & Database Setup

Sync the Prisma schema with your PostgreSQL database and generate the Prisma client from the root folder:

```bash
pnpm --filter ./apps/backend exec prisma db push
pnpm --filter ./apps/backend exec prisma generate
```

### Database Models

- **`User`** — Standard email/password users (`EMAIL` provider)
- **`OAuthUser`** — Social login users (`GOOGLE`, `FACEBOOK`)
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

| Route             | Description                                                         |
| :---------------- | :------------------------------------------------------------------ |
| `/`               | Login, Register, Turnstile CAPTCHA, OAuth, and Forgot Password      |
| `/verify-email`   | 6-digit registration OTP verification with 4-minute timer & resend  |
| `/reset-password` | 6-digit password reset OTP verification & new password form         |
| `/auth-settings`  | Live ON/OFF toggles for Gmail OTP verification & Cloudflare CAPTCHA |
| `/o-auth`         | Supabase OAuth callback handler                                     |
| `/user-dashboard` | Protected user dashboard (`authGuard`)                              |

### Backend Auth Endpoints (`http://localhost:4000/auth`)

| Method  | Endpoint                     | Purpose                                                                      |
| :------ | :--------------------------- | :--------------------------------------------------------------------------- |
| `GET`   | `/auth/verification-setting` | Fetch current OTP & CAPTCHA toggle states and Turnstile site key             |
| `PATCH` | `/auth/verification-setting` | Toggle `emailVerificationEnabled` or `captchaEnabled`                        |
| `POST`  | `/auth/register`             | Register user (sends 6-digit OTP if enabled, or creates account immediately) |
| `POST`  | `/auth/verify-email`         | Verify 6-digit registration code and issue JWT                               |
| `POST`  | `/auth/resend-verification`  | Resend registration OTP (up to 3 times)                                      |
| `POST`  | `/auth/login`                | Authenticate email/password user and issue JWT (rate-limited)                |
| `POST`  | `/auth/oauth-login`          | Verify Supabase OAuth session and issue JWT                                  |
| `POST`  | `/auth/forgot-password`      | Send 6-digit password reset code to standard `User` email                    |
| `POST`  | `/auth/resend-reset-code`    | Resend password reset OTP (up to 3 times)                                    |
| `POST`  | `/auth/reset-password`       | Verify 6-digit reset code and update user password                           |

---

## 📁 Folder Structure

```
Auth_Supabase/
  apps/
    backend/                        # NestJS API + Prisma + Mailer + Throttler
      prisma/
        schema.prisma               # Database models & enums
      src/
        auth/
          auth.controller.ts        # Rate-limited auth & settings REST endpoints
          auth.dto.ts               # Validated request/response DTOs
          auth.module.ts            # JWT & MailerModule SMTP config
          auth.service.ts           # OTP, CAPTCHA, OAuth & auth business logic
          jwt.strategy.ts           # Passport JWT strategy
        prisma/                     # Prisma service & module
        users/                      # Protected user endpoints
        app.module.ts               # Global ThrottlerModule & root module wiring
    frontend/                       # Standalone Angular application
      src/
        app/
          core/
            guards/                 # authGuard
            helpers/                # Form validation & SHA-256 password hashing
            interceptors/           # authInterceptor (Bearer token & 401 handling)
            services/               # AuthService & Supabase client
          pages/
            auth/                   # Login, Register, Turnstile & Forgot Password
            auth-settings/          # Runtime toggles for OTP & CAPTCHA
            dashboard/              # Protected user dashboard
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
