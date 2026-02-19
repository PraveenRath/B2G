# B2G — Bridge to Growth 🌱

> **SDG Goal 17 — Partnerships for the Goals**  
> A platform connecting fund-raisers with villages that need support for sustainable growth.

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | React (Vite) + React Router         |
| Backend   | Node.js + Express                   |
| Database  | Supabase (PostgreSQL)               |
| Auth      | Supabase Auth + JWT                 |

## Project Structure

```
B2G/
├── frontend/          # React app (Vite)
│   ├── src/
│   │   ├── lib/       # Supabase client
│   │   ├── pages/     # Page components
│   │   ├── components/# Reusable UI components
│   │   ├── context/   # React context (auth, etc.)
│   │   └── hooks/     # Custom hooks
│   └── .env.example
│
└── backend/           # Node.js + Express API
    ├── config/        # Supabase config
    ├── routes/        # API routes
    ├── controllers/   # Business logic
    ├── middleware/     # Auth, validation
    ├── utils/         # Helper functions
    ├── server.js      # Entry point
    └── .env.example
```

## Getting Started

### 1. Clone & Setup Environment Variables
```bash
# Backend
cp backend/.env.example backend/.env
# Fill in your Supabase credentials

# Frontend
cp frontend/.env.example frontend/.env
# Fill in your Supabase credentials
```

### 2. Run Backend
```bash
cd backend
npm run dev
```

### 3. Run Frontend
```bash
cd frontend
npm run dev
```

## API Health Check
`GET http://localhost:5000/api/health`
