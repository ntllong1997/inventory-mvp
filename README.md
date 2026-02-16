# Inventory Check MVP

A modern web application for restaurant inventory management, built with Next.js and Supabase.

## Features

- **Daily Count Entry**: Employees can record end-of-day inventory counts
- **Under-Par Alerts**: Automatic detection and reporting of items below par level
- **Restock Tracking**: Log restocked quantities with notes
- **Weekly Summary**: Aggregate view with CSV export
- **Ingredient Management**: CRUD operations for ingredients and par levels
- **Audit Log**: Complete change history for accountability
- **Role-Based Access**: Simple PIN authentication for employees and managers

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Deployment**: Vercel (recommended)

## Setup Instructions

### 1. Prerequisites

- Node.js 18+ installed
- A Supabase account (free tier works)

### 2. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to finish setting up
3. Go to Project Settings > API
4. Copy your Project URL and anon/public key

### 3. Set Up Database

1. In your Supabase project, go to SQL Editor
2. Copy the contents of `schema.sql`
3. Paste and run it in the SQL Editor
4. This will create all tables and sample data

### 4. Configure Application

1. Clone this repository
2. Copy `.env.local.example` to `.env.local`
3. Add your Supabase credentials:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-project-url.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 5. Install and Run

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Visit `http://localhost:3000` to see the app.

## Usage

### Login Credentials (Demo PINs)

- **Employee**: PIN `1234`
- **Manager**: PIN `5678`

### Employee Workflow

1. Login as Employee
2. Navigate to "Daily Count"
3. Select date (defaults to today)
4. Enter counts for each ingredient
5. Click "Save Counts"
6. System automatically flags items under par

### Manager Workflow

1. Login as Manager
2. **View Alerts**: See under-par items, copy report to clipboard
3. **Enter Restocks**: Log quantities received/ordered
4. **Weekly Summary**: View aggregated data, export CSV
5. **Manage Ingredients**: Add new items, edit par levels
6. **Audit Log**: Review all changes

## Database Schema

### Tables

- **ingredients**: Item catalog with par levels
- **daily_counts**: Daily inventory counts by employees
- **restocks**: Restock entries by managers
- **audit_log**: Complete change history

### Key Relationships

- All counts and restocks reference ingredients
- Unique constraint on (date, ingredient_id) for daily_counts
- Audit log tracks all creates/updates/deletes

## Customization

### Change PINs

Edit `lib/auth.tsx`:

```typescript
const PINS = {
  employee: '1234',  // Change these
  manager: '5678',
};
```

### Add Categories

Sample categories are included. Add more in the Ingredients page or directly in the database.

### Notifications

The MVP provides a copyable text report. To add email/SMS:

1. Install notification service SDK (SendGrid, Twilio, etc.)
2. Add server action in `app/alerts/page.tsx`
3. Call service when report is generated

## Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Other Platforms

Works with any Node.js hosting:
- Netlify
- Railway
- DigitalOcean App Platform

## Security Notes

For production:
- Replace PIN system with proper authentication (Supabase Auth, NextAuth.js)
- Enable Row Level Security (RLS) in Supabase
- Add HTTPS
- Rotate database credentials
- Add rate limiting

## Support

For issues or questions:
1. Check the Supabase logs
2. Review browser console for errors
3. Verify environment variables are set correctly

## License

MIT
