# Strava Sync

A **client-side only** web application that lets users sync their Strava data directly to their browser's IndexedDB. The app is hosted with a single Strava API application, and each user authenticates with their own Strava account to sync their personal data.

## How It Works

```
┌─────────────────────────────────────────────────────────┐
│  User's Browser                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ localStorage                                    │   │
│  │ - OAuth tokens (per user)                       │   │
│  │ - Athlete profile                               │   │
│  └─────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────┐   │
│  │ IndexedDB                                       │   │
│  │ - Activities, Routes, Segments, Gear, Stats    │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
           ↕ (direct API calls with user's token)
┌─────────────────────────────────────────────────────────┐
│  Strava API (using app's Client ID/Secret for OAuth)   │
└─────────────────────────────────────────────────────────┘
```

## Key Features

- **🔐 Simple Authentication**: Users just click "Connect with Strava" - no configuration needed
- **💾 Local Storage**: All user data stored in their browser - nothing on your servers
- **🚀 Easy Deployment**: Deploy once, anyone can use it with their Strava account
- **👥 Multi-User Ready**: Each user's data is isolated in their own browser
- **📦 Export/Import**: Users can backup and restore their data
- **🔄 Auto Token Refresh**: Tokens automatically refresh when expired

## Architecture

| Component | Location | Purpose |
|-----------|----------|---------|
| API Credentials | Server (.env) | Your Strava API app (Client ID/Secret) |
| OAuth Tokens | User's localStorage | Per-user access/refresh tokens |
| User Data | User's IndexedDB | Activities, routes, stats, etc. |
| Token Refresh | Server endpoint | Refresh tokens using your Client Secret |

## Setup Instructions

### 1. Create Your Strava API Application

1. Go to https://www.strava.com/settings/api
2. Click **"Create Your API Application"**
3. Fill in the required fields:
   - **Application Name**: Your app name (e.g., "Strava Sync")
   - **Category**: Choose appropriate category
   - **Website**: Your production URL (e.g., `https://strava.monster`)
   - **Authorization Callback Domain**: Your domain (e.g., `strava.monster`)
4. Note your **Client ID** and **Client Secret**

### 2. Configure Environment Variables

Create a `.env` file in the project root:

```env
# Strava API Configuration (YOUR credentials)
STRAVA_CLIENT_ID=your_client_id_here
STRAVA_CLIENT_SECRET=your_client_secret_here
STRAVA_REDIRECT_URI=https://your-domain.com/auth/callback

# Data Storage (optional)
DATA_DIR=./src/data
```

### 3. Install Dependencies

```bash
cd strava.monster
npm install
```

### 4. Run Development Server

```bash
npm run dev
```

For development, update your `.env`:
```env
STRAVA_REDIRECT_URI=http://localhost:5173/auth/callback
```

And set **Authorization Callback Domain** to `localhost` in your Strava API settings.

### 5. Deploy to Railway

1. Push your code to GitHub
2. Connect your repo to Railway
3. Add environment variables in Railway dashboard:
   - `STRAVA_CLIENT_ID`
   - `STRAVA_CLIENT_SECRET`
   - `STRAVA_REDIRECT_URI`
4. Deploy!

## User Flow

1. **Visit the app** - User goes to your hosted URL
2. **Click "Connect with Strava"** - Redirected to Strava OAuth
3. **Authorize** - User grants permission to your app
4. **Redirected back** - Tokens stored in their browser
5. **Click "Start Sync"** - All their Strava data downloaded to their IndexedDB
6. **Browse data** - View activities, export backups, etc.

## Pages

| Page | Description |
|------|-------------|
| `/` | Home - Connect to Strava and sync data |
| `/activities` | Browse all synced activities with filters |
| `/data` | Export/Import backup data, clear all data |
| `/settings` | Information about the app (read-only) |

## Data Types Synced

| Data Type | IndexedDB Store | Scope Required |
|-----------|-----------------|----------------|
| Activities | `activities` | `activity:read_all` |
| Routes | `routes` | `read` |
| Segments | `segments` | `read` |
| Athlete Profile | `athlete` | `profile:read_all` |
| Athlete Stats | `stats` | `read` |
| Athlete Zones | `zones` | `profile:read_all` |
| Gear | `gear` | `read` |
| Clubs | `clubs` | `read` |

## API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/auth/url` | GET | Get Strava OAuth authorization URL |
| `/api/auth/refresh` | POST | Refresh user's access token |
| `/auth/callback` | GET | OAuth callback handler (server-side token exchange) |
| `/auth/callback/handle` | GET | Client-side token storage |

## Security & Privacy

### What's Protected
- **Client Secret** - Stored server-side in environment variables, never exposed to users
- **User Tokens** - Stored in user's localStorage, only accessible by their browser
- **User Data** - Stored in user's IndexedDB, never sent to your server

### Important Notes
- Users can only access their own Strava data (via their OAuth tokens)
- Each browser has separate data - no cross-device sync
- Clearing browser data deletes everything (users should export backups)
- Use HTTPS in production for secure OAuth flow

## Rate Limits

Strava API limits apply per API application:
- **100 requests** per 15 minutes
- **1,000 requests** per day

Since all users share your API application, monitor usage if you have many users.

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run check` | Run TypeScript type checking |

## Export/Import Format

Users can backup their data as JSON:

```json
{
  "version": "1.0",
  "exportedAt": "2024-01-15T10:30:00.000Z",
  "athlete": {...},
  "stats": {...},
  "activities": [...],
  "routes": [...],
  "segments": [...],
  "gear": [...],
  "clubs": [...],
  "meta": {...}
}
```

## Troubleshooting

### "Strava credentials not configured"
- Check `.env` file has valid `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET`
- Restart server after changing `.env`

### "Token exchange failed"
- Verify Callback Domain matches your domain in Strava API settings
- Check `STRAVA_REDIRECT_URI` matches exactly

### "Rate limit exceeded"
- Wait 15 minutes and try again
- Consider implementing request queuing for high-traffic apps

### User data lost after browser clear
- Advise users to export backups regularly
- Import backup to restore data

## Browser Support

- Chrome/Edge (recommended)
- Firefox
- Safari
- Any modern browser with IndexedDB and localStorage support

## License

MIT License - feel free to use this project for personal or commercial purposes.

## Acknowledgments

- Built with [SvelteKit](https://kit.svelte.dev/)
- Styled with [Tailwind CSS](https://tailwindcss.com/)
- Powered by [Strava API](https://developers.strava.com/)
- Data stored in [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB)