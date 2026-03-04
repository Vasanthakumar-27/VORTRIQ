# VORTRIQ Frontend

## Setup Instructions

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Configure Environment
Copy `.env.local.example` to `.env.local`:
```bash
copy .env.local.example .env.local
```

### 3. Run Development Server
```bash
npm run dev
```

The frontend will be available at http://localhost:3000

## Project Structure
```
frontend/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── layout.tsx          # Root layout
│   │   ├── page.tsx            # Landing page
│   │   ├── globals.css         # Global styles
│   │   ├── login/
│   │   │   └── page.tsx        # Login page
│   │   ├── register/
│   │   │   └── page.tsx        # Registration page
│   │   └── dashboard/
│   │       └── page.tsx        # User dashboard
│   ├── components/
│   │   ├── index.ts            # Component exports
│   │   └── ProtectedRoute.tsx  # Auth guard component
│   ├── contexts/
│   │   └── AuthContext.tsx     # Authentication context
│   ├── lib/
│   │   └── api.ts              # API client
│   └── types/
│       └── index.ts            # TypeScript types
├── public/                      # Static assets
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.js
├── next.config.js
└── .env.local.example
```

## Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page with features overview |
| `/login` | User login form |
| `/register` | User registration form |
| `/dashboard` | Protected user dashboard |

## Features

- JWT-based authentication
- Form validation with Zod
- Responsive design with Tailwind CSS
- Dark theme optimized UI
- Password strength indicator
- Protected routes
