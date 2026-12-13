# FreshFades

A booking and management app for a barbershop with several branches in Malawi. Customers book online. The owner and branch managers run the shop from one dashboard.

**Live site:** https://freshfades.pages.dev

## What it does

**For customers**
- Book a cut at any branch, pick a service and a time
- See services, prices, the gallery and branch locations
- Buy grooming products from the shop page

**For the owner and managers**
- Today's queue and bookings for each branch
- Payments, expenses and in-shop product sales
- Stock levels with restock reminders
- Barber commission, worked out per week and marked as paid
- Sales reports, exports and an activity log
- A sales forecast for each branch, so the owner can plan staff and stock

Managers see their own branch. The owner sees every branch.

## How it is built

| Part | Folder | Tools |
|---|---|---|
| Website and dashboard | `apps/web` | React, Vite, TypeScript |
| Server | `apps/api` | Express, TypeScript, PostgreSQL |
| Sales forecast | `apps/forecast` | Python, Flask, XGBoost |

## Run it on your computer

You need Node 20 or newer, PostgreSQL 16 and Python 3.12.

```bash
# Server
cd apps/api
cp .env.example .env        # fill in DATABASE_URL and a long random JWT_SECRET
npm install
npm run migrate
npm run seed:demo           # optional: 60 days of demo sales
npm run dev

# Website (new terminal)
cd apps/web
cp .env.example .env
npm install
npm run dev

# Forecast (new terminal)
cd apps/forecast
python3.12 -m venv venv && venv/bin/pip install -r requirements.txt
venv/bin/python -m app.main   # runs on http://127.0.0.1:5001
```

Tests: `npm test` in `apps/api` (uses a separate `freshfades_test` database).

Docker setup and hosting notes are in `deploy/README.md`.

## Hosting

Website on Cloudflare Pages, server and forecast on Render, database on Neon. All on free plans.
