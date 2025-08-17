<<<<<<< HEAD
# mm-cancel-flow-task-Krishna
=======
<!-- # Migrate Mate - Subscription Cancellation Flow Challenge

## Overview

Convert an existing Figma design into a fully-functional subscription-cancellation flow for Migrate Mate. This challenge tests your ability to implement pixel-perfect UI, handle complex business logic, and maintain security best practices.

## Objective

Implement the Figma-designed cancellation journey exactly on mobile + desktop, persist outcomes securely, and instrument the A/B downsell logic.

## What's Provided

This repository contains:
- ✅ Next.js + TypeScript + Tailwind scaffold
- ✅ `seed.sql` with users table (25/29 USD plans) and empty cancellations table
- ✅ Local Supabase configuration for development
- ✅ Basic Supabase client setup in `src/lib/supabase.ts`

## Tech Stack (Preferred)

- **Next.js** with App Router
- **React** with TypeScript
- **Tailwind CSS** for styling
- **Supabase** (Postgres + Row-Level Security)

> **Alternative stacks allowed** if your solution:
> 1. Runs with `npm install && npm run dev`
> 2. Persists to a Postgres-compatible database
> 3. Enforces table-level security

## Must-Have Features

### 1. Progressive Flow (Figma Design)
- Implement the exact cancellation journey from provided Figma
- Ensure pixel-perfect fidelity on both mobile and desktop
- Handle all user interactions and state transitions

### 2. Deterministic A/B Testing (50/50 Split)
- **On first entry**: Assign variant via cryptographically secure RNG
- **Persist** variant to `cancellations.downsell_variant` field
- **Reuse** variant on repeat visits (never re-randomize)

**Variant A**: No downsell screen
**Variant B**: Show "$10 off" offer
- Price $25 → $15, Price $29 → $19
- **Accept** → Log action, take user back to profile page (NO ACTUAL PAYMENT PROCESSING REQUIRED)
- **Decline** → Continue to reason selection in flow

### 3. Data Persistence
- Mark subscription as `pending_cancellation` in database
- Create cancellation record with:
  - `user_id`
  - `downsell_variant` (A or B)
  - `reason` (from user selection)
  - `accepted_downsell` (boolean)
  - `created_at` (timestamp)

### 4. Security Requirements
- **Row-Level Security (RLS)** policies
- **Input validation** on all user inputs
- **CSRF/XSS protection**
- Secure handling of sensitive data

### 5. Reproducible Setup
- `npm run db:setup` creates schema and seed data (local development)
- Clear documentation for environment setup

## Out of Scope

- **Payment processing** - Stub with comments only
- **User authentication** - Use mock user data
- **Email notifications** - Not required
- **Analytics tracking** - Focus on core functionality

## Getting Started

1. **Clone this repository** `git clone [repo]`
2. **Install dependencies**: `npm install`
3. **Set up local database**: `npm run db:setup`
4. **Start development**: `npm run dev`

## Database Schema

The `seed.sql` file provides a **starting point** with:
- `users` table with sample users
- `subscriptions` table with $25 and $29 plans
- `cancellations` table (minimal structure - **you'll need to expand this**)
- Basic RLS policies (enhance as needed)

### Important: Schema Design Required

The current `cancellations` table is intentionally minimal. You'll need to:
- **Analyze the cancellation flow requirements** from the Figma design
- **Design appropriate table structure(s)** to capture all necessary data
- **Consider data validation, constraints, and relationships**
- **Ensure the schema supports the A/B testing requirements**

## Evaluation Criteria

- **Functionality (40%)**: Feature completeness and correctness
- **Code Quality (25%)**: Clean, maintainable, well-structured code
- **Pixel/UX Fidelity (15%)**: Accuracy to Figma design
- **Security (10%)**: Proper RLS, validation, and protection
- **Documentation (10%)**: Clear README and code comments

## Deliverables

1. **Working implementation** in this repository
2. **NEW One-page README.md (replace this)** (≤600 words) explaining:
   - Architecture decisions
   - Security implementation
   - A/B testing approach
3. **Clean commit history** with meaningful messages

## Timeline

Submit your solution within **72 hours** of receiving this repository.

## AI Tooling

Using Cursor, ChatGPT, Copilot, etc. is **encouraged**. Use whatever accelerates your development—just ensure you understand the code and it runs correctly.

## Questions?

Review the challenge requirements carefully. If you have questions about specific implementation details, make reasonable assumptions and document them in your README.

---

**Good luck!** We're excited to see your implementation. -->

Migrate Mate — What I Built 

This repo is my implementation of the Cancellation Flow from your Figma. It’s a small Next.js + Tailwind app backed by a local Supabase Postgres. I focused on pixel fidelity, a clean state machine for the flow, and simple, solid persistence + RLS for the assessment.

TL-DR:::::::::

Route: /cancel

Main UI file: src/app/cancel/page.tsx

API routes:

POST /api/cancel/initialize – create cancellation row, return prices + variant

POST /api/cancel/accept-downsell – mark downsell accepted

POST /api/cancel/confirm – save details; set subscription to pending_cancellation

Image: public/images/empire-state.jpg

The Flow (what the user sees)
Gate

A centered card asks: “Have you found a job yet?”
Two choices (styled black text, blue on hover):

Yes, I’ve found a job

Not yet – I’m still looking

YES path

Quick survey (radio “found via MigrateMate?”, usage buckets for roles/emails/interviews).

Free-text feedback (min 25 chars; live counter & validation).

Visa helper (company lawyer Yes/No, then visa type input).

End screen (copy varies depending on whether we’re helping with the visa).

NO path (Offer-first, as requested)

Offer screen (50% off until they land a job).

Get 50% off → a friendly confirmation page (no cancellation happens).

No thanks → continues into the NO flow survey.

Usage survey (same buckets as YES path). Inline offer button shown again.

Reason selection with conditional follow-ups:

Too expensive → ask for “Max you’d pay” with numeric validation.

Platform not helpful → required text.

Other → required text.

End screen confirming cancellation.

All screens match the supplied screenshots (typography, spacing, colors).
I also adjusted text color on buttons/inputs (e.g., prices and placeholders shown in black as you asked).

A/B Logic (deterministic for this build)

On first entry, I create a cancellations row and persist a variant in the DB.
For this assessment, we lock to 'B' to always show the offer first on the NO path (your request).

If you want a real 50/50:

Choose 'A' | 'B' once via secure RNG in initialize,

Persist to cancellations.downsell_variant,

Reuse it on re-entry (no re-randomizing).

Persistence (what’s saved)

subscriptions.status → set to pending_cancellation when the user completes cancellation (YES or NO).

cancellations:

user_id, subscription_id

downsell_variant (A|B)

accepted_downsell (boolean)

The survey bits I collect (reason, max price, free text, usage buckets, visa info)

A mock user is used (seeded in seed.sql) to keep things simple.

Architecture Notes
State machine in one component

Everything lives in src/app/cancel/page.tsx with a typed Step union:

'gate' |
'offer' | 'accepted-downsell' |
'no-usage' | 'no-reason' | 'no-end' |
'yes-survey' | 'yes-freeText' | 'yes-visa' | 'yes-end'


I gate “Continue” buttons with simple, explicit validation checks, so the user can’t proceed without the required answers.

UI building blocks

Small helpers keep the markup tidy:

Card, Divider, BodyTwoCol

Ghost (choice buttons with black text + blue hover)

Primary, Secondary, Danger buttons

Section, Chip, ChipRow

Hero (the Empire State photo, stretched to the end of the grid as per design)

Styling details you asked for

Prices in black (both the offer panel and inline button).

Placeholders in black (e.g., visa type and “max price” inputs).

Centered white card on a light page background.

“Get 50% off” / “Continue” buttons sized consistently as in the screenshots.

Hero image extends to match the column height in desktop.

Security (assessment-appropriate)

RLS enabled with basic per-user select/update policies (from seed.sql).

Service role key is used locally (OK for this take-home; not production).

Inputs have min-length and numeric checks; everything is trimmed.

No dangerouslySetInnerHTML; no untrusted HTML rendered.

Same-site POSTs to our API routes cover CSRF for local dev.

How the server works

POST /api/cancel/initialize

Fetches the user’s active subscription (mock user).

Creates a cancellations row with downsell_variant='B'.

Returns cancellationId, priceCents, and offerPriceCents (= 50%).

POST /api/cancel/accept-downsell

Marks accepted_downsell = true.

POST /api/cancel/confirm

Saves the form details to cancellations.

Updates subscriptions.status = 'pending_cancellation'.

Running it locally
npm install
npm run db:setup   # spins up Supabase + seeds tables
# create .env.local with NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
npm run dev
# open http://localhost:3000/cancel


You can check DB changes with:

PGPASSWORD=postgres psql -h localhost -p 54322 -U postgres -d postgres \
  -c "select id,downsell_variant,accepted_downsell,created_at from cancellations order by created_at desc limit 5;"

PGPASSWORD=postgres psql -h localhost -p 54322 -U postgres -d postgres \
  -c "select id,user_id,monthly_price,status from subscriptions;"
>>>>>>> 38d4d37 (Complete cancellation flow: YES/NO paths, offer-first NO branch, API routes, SQL seed, README)
