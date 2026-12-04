# Chillar: personal finance & expense manager

A MERN-stack web app (React, Node/Express, MongoDB) for tracking income and spending, setting monthly budgets, saving toward goals and seeing where your money goes. Built for the Full Stack Capstone, **theme 5: Personal Finance & Expense Management System**.

## Features

**Required by the brief**
- Register, log in, log out (JWT, passwords hashed with bcrypt)
- Add, edit and delete transactions
- Income and expense categories (defaults on signup, plus your own with emoji and color)
- Budget planner: total cap, per-category limits (type or slide), a spending-pace chart, a split bar, per-category envelope cards with rings and sliders, quick presets, auto-split from last month's spending, and an unsaved-changes bar
- Analytics: category donut, day-by-day spend, 6-month income vs spend, savings rate
- Transaction history with search, filters (type, category, month, method), sorting, pagination
- Reports: monthly report table, CSV export, print view

**Extra features (beyond the minimum)**
1. **Savings goals**: target, deadline, add or take out money, progress bar
2. **Repeating transactions**: daily/weekly/monthly (rent, Spotify, pocket money). Due ones are logged automatically; a past start date backfills missed ones
3. **Daily allowance**: budget remaining divided by days left in the month
4. **Vibe check**: plain-language insights (budget pace, biggest category, change vs last month, no-spend days)
5. **Admin panel** (role-based access): user list, platform stats, delete a user and their data
6. A Gen Z sticker-style UI (thick outlines, hard shadows, candy colors) with a dark "Midnight" theme, "Chilly" the coin mascot whose mood follows your budget, confetti on income and goals, a login page where Chilly follows your cursor and covers his eyes at the password field, currency choice (INR, USD, EUR, GBP), mobile bottom-bar layout

## Tech stack
| Layer | Tech |
| --- | --- |
| Frontend | React 18, Vite, React Router, Axios, Recharts, plain CSS |
| Backend | Node.js, Express, express-validator, JWT, helmet, CORS, rate limiting |
| Database | MongoDB with Mongoose |

## Run it locally
Requirements: Node 18+, and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
# 1. API
cd server
cp .env.example .env        # set MONGO_URI and a long random JWT_SECRET
npm install
npm run seed                # optional: demo data
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :5000)
```

Seeded logins: `demo@chillar.app` / `Demo@123` (user) and `admin@chillar.app` / `Admin@123` (admin).
Any account registered with the email in `ADMIN_EMAIL` becomes an admin.

## Environment variables
**server/.env**: `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (comma-separated allowed origins), `ADMIN_EMAIL`
**client/.env**: `VITE_API_URL` (only for production, e.g. `https://your-api.onrender.com/api`)

## Deployment (free tier)
1. **Database**: create a MongoDB Atlas cluster, add a database user, allow network access (0.0.0.0/0 for a demo), copy the connection string.
2. **Backend on Render**: New Web Service from your GitHub repo, root directory `server`, build `npm install`, start `npm start`. Set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your frontend URL), `ADMIN_EMAIL`, `NODE_ENV=production`.
3. **Frontend on Vercel or Netlify**: root directory `client`, build `npm run build`, output `dist`. Set `VITE_API_URL` to `https://<your-render-service>.onrender.com/api`. SPA rewrites are already included (`vercel.json`, `public/_redirects`).
4. Put the two live links in your submission. Run `npm run seed` once against Atlas if you want demo data.

## Project structure
```
server/src
  models/       User, Category, Transaction, Budget, Goal, Recurring
  routes/       auth, categories, transactions, budgets, goals, recurring, analytics, admin
  middleware/   auth (JWT + role check), validate, error handler
  utils/        helpers, recurring-payment processor
  app.js index.js seed.js
client/src
  pages/        Auth, Dashboard, Transactions, Budget, Stats, Goals, Repeats, Settings, Admin
  components/   Layout, TxModal, TxRow, Modal, ui, Icon
  context/      AuthContext (session), AppContext (categories, toasts, modal)
```

## Database schema (MongoDB)
- **User**: name, email (unique), password (hashed, never returned), role (`user`|`admin`), currency
- **Category**: user, name, type (`income`|`expense`), emoji, color; unique per user+type+name
- **Transaction**: user, type, amount, category (ref), title, date, method (`upi|card|cash|bank`), recurring (ref); indexed on user+date
- **Budget**: user, month (`YYYY-MM`), overall, categories[{category, limit}]; unique per user+month
- **Goal**: user, name, emoji, target, saved, deadline
- **Recurring**: user, type, amount, category, title, method, frequency, nextDate, active

Every document is scoped to its owner; every query filters by `req.user._id`.

## REST API
All routes except register/login need `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register`, `/login`, `/logout` | Sign up, log in, log out |
| GET/PUT | `/api/auth/me` | Read or update profile |
| PUT | `/api/auth/password` | Change password |
| GET/POST | `/api/categories` | List, create |
| PUT/DELETE | `/api/categories/:id` | Update, delete (blocked while in use) |
| GET | `/api/transactions?type&category&q&month&from&to&method&min&max&sort&page&limit` | Filtered history with totals |
| POST | `/api/transactions` | Create |
| PUT/DELETE | `/api/transactions/:id` | Update, delete |
| GET | `/api/transactions/export` | CSV download (same filters) |
| GET/PUT/DELETE | `/api/budgets/:month` | Read (with spend), save, clear |
| GET/POST | `/api/goals` | List, create |
| PUT/DELETE | `/api/goals/:id` | Update, delete |
| POST | `/api/goals/:id/contribute` | Add or take out money |
| GET/POST/PUT/DELETE | `/api/recurring[/:id]` | Repeating transactions |
| GET | `/api/analytics/summary?month` | Totals, categories, daily series, budget status |
| GET | `/api/analytics/trends?months=6` | Monthly income vs expense |
| GET | `/api/analytics/insights?month` | Plain-language insights |
| GET | `/api/admin/stats`, `/users` | Admin only |
| DELETE | `/api/admin/users/:id` | Admin only |

## Auth flow (for the viva)
1. Register or log in; the server verifies input, hashes or compares the password with bcrypt and returns a JWT (7 days) plus the user.
2. The client stores the token in `localStorage`; an Axios interceptor adds it to every request.
3. `protect` middleware verifies the token, loads the user and attaches it to `req.user`. `adminOnly` checks `role`.
4. A 401 from any call clears the token and sends the user to the login page. Logout discards the token.

## Validation and errors
- **Frontend**: each form checks required fields, amount range, lengths and email format before sending, and shows the message under the field.
- **Backend**: express-validator rules on every write route (422 with a clear message), Mongoose schema validation as a second layer, ownership checks on category ids, and one central error handler for cast errors, duplicates and bad JSON.

## Design decisions worth knowing
- Dates are stored as UTC midnight and months are `YYYY-MM` strings, so month boundaries are the same everywhere.
- Repeating transactions are generated lazily when you log in or load your data, so no cron job is needed on free hosting.
- A month with no budget shows the most recent earlier one as a starting point, marked "copied", until you save.
