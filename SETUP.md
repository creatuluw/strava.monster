# Strava Sync - Setup & Quick Start Guide

## Overview

Strava Sync is a web application that fetches all your data from Strava and organizes it into a structured folder hierarchy. Built with SvelteKit, TypeScript, and Tailwind CSS.

## Quick Start (5 minutes)

### 1. Prerequisites

Ensure you have:
- Node.js 18+ installed
- npm or pnpm package manager
- A Strava account

### 2. Install Dependencies

```bash
cd strava.monster
npm install
```

### 3. Create Strava API Application

1. Go to https://www.strava.com/settings/api
2. Click "Create Your API Application"
3. Fill in:
   - **Application Name**: Strava Sync (or your choice)
   - **Category**: Choose appropriate category
   - **Website**: `http://localhost:5173`
   - **Authorization Callback Domain**: `localhost`
4. Copy your **Client ID** and **Client Secret**

### 4. Configure Environment

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
STRAVA_CLIENT_ID=your_client_id_here
STRAVA_CLIENT_SECRET=your_client_secret_here
STRAVA_REDIRECT_URI=http://localhost:5173/auth/callback
STRAVA_ACCESS_TOKEN=
STRAVA_REFRESH_TOKEN=
STRAVA_TOKEN_EXPIRES_AT=
DATA_DIR=./src/data
```

### 5. Start Development Server

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

### 6. Authenticate & Sync

1. Click "Connect with Strava"
2. Authorize the application
3. Click "Start Sync" to download all your data

## Project Structure

```
strava.monster/
├── src/
│   ├── app.css                 # Global styles (Tailwind)
│   ├── app.html                # HTML template
│   ├── lib/
│   │   ├── server/
│   │   │   ├── strava-client.ts    # Strava API client
│   │   │   └── sync-service.ts     # Data synchronization
│   │   └── types/
│   │       └── strava.ts           # TypeScript definitions
│   └── routes/
│       ├── +layout.svelte          # Main layout
│       ├── +page.svelte            # Dashboard
│       ├── activities/             # Activities page
│       ├── settings/               # Settings page
│       └── api/                    # API endpoints
├── static/                         # Static assets
├── src/data/                       # Synced data (created on first sync)
├── .env                            # Environment variables
├── package.json
├── svelte.config.js
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

## Data Organization

After syncing, your data will be organized as:

```
data/
├── athlete/
│   ├── athlete.json       # Profile information
│   └── zones.json         # Heart rate & power zones
├── activities/
│   ├── activities.json    # All activities summary
│   ├── 2024-01-15/        # Activities by date
│   │   └── 1234567890.json
│   └── streams/
│       └── 1234567890/
│           └── streams.json
├── routes/
│   └── routes.json
├── segments/
│   └── segments.json
├── gear/
│   ├── gear.json
│   └── b12345.json
└── stats/
    └── stats.json
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server (http://localhost:5173) |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run check` | TypeScript type checking |

## API Endpoints

### Authentication
- `GET /api/auth/url` - Get Strava OAuth URL
- `GET /api/auth/status` - Check auth status
- `GET /auth/callback` - OAuth callback handler

### Sync
- `POST /api/sync/start` - Start data sync
- `GET /api/sync/progress` - Get sync progress

### Data
- `GET /api/activities` - Get synced activities

## Scopes Required

The app requests these Strava API scopes:
- `read` - Basic profile and activity data
- `activity:read_all` - All activities including private ones
- `profile:read_all` - Detailed athlete profile and zones

## Rate Limits

Strava API enforces:
- 100 requests per 15 minutes
- 1000 requests per day

The sync service automatically handles rate limiting with retries.

## Troubleshooting

### "Client credentials not configured"
- Check `.env` file exists with valid `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET`

### "Tokens not configured"
- Complete OAuth flow by clicking "Connect with Strava"
- Tokens are saved after successful authentication

### Rate limit errors
- Wait 15 minutes for limits to reset
- App automatically retries after delays

### Sync fails mid-way
- Check internet connection
- Verify tokens haven't expired
- Check Strava API status at https://developers.strava.com/

## Security Notes

⚠️ **Important:**
- Never commit `.env` to version control (it's in `.gitignore`)
- Store tokens securely in production (use database)
- Use HTTPS in production
- Keep Client Secret confidential

## Production Deployment

1. Build the application:
   ```bash
   npm run build
   ```

2. Set environment variables on your hosting platform

3. Update redirect URI to match production domain

4. Start the server:
   ```bash
   npm run preview
   ```

## Next Steps

After setup, you can:
1. **Sync your data** - Click "Start Sync" on the dashboard
2. **View activities** - Browse the Activities page
3. **Explore data** - Check the `src/data` folder for JSON files
4. **Customize** - Modify the code to add features you need

## Support

- Strava API Docs: https://developers.strava.com/docs/
- SvelteKit Docs: https://kit.svelte.dev/docs
- Tailwind CSS: https://tailwindcss.com/docs

---

Built with ❤️ using SvelteKit, TypeScript, and Tailwind CSS