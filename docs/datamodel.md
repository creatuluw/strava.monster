# Strava Data Model and Relationships

## Index / Tree Overview

```
docs/
└── datamodel.md                    # This document
                                      # Strava API v3 data model & relationships

src/
├── lib/
│   ├── types/
│   │   └── strava.ts              # All TypeScript type definitions
│   ├── client/
│   │   └── strava-client.ts       # Client-side API client (browser)
│   └── server/
│       ├── strava-client.ts       # Server-side API client
│       └── sync-service.ts        # Bulk data synchronization service
└── routes/
    ├── api/
    │   ├── activities/
    │   │   └── +server.ts         # Activities API endpoint
    │   ├── auth/
    │   │   ├── refresh/           # Token refresh
    │   │   ├── status/            # Auth status check
    │   │   └── url/               # OAuth URL generation
    │   └── sync/
    │       ├── progress/          # Sync progress tracking
    │       └── start/             # Sync start trigger
    ├── activities/
    │   └── +page.svelte           # Activities page
    └── data/
        └── +page.svelte           # Data management page
```

### Document Structure

| Section | Description |
|---------|-------------|
| [Core Entity Hierarchy](#core-entity-hierarchy) | Main Strava entities (Athlete, Activity, Club, etc.) |
| [Entity Relationship Diagram](#entity-relationship-diagram) | Visual representation of relationships |
| [Sport and Activity Types](#sport-and-activity-types) | Activity type enumerations |
| [How Data is Loaded](#how-data-is-loaded-and-handled-in-src) | Client/server architecture |
| [API Routes](#api-routes) | Application API endpoints |
| [Summary of Relationships](#summary-of-key-relationships) | Quick reference table |
| [Resource State Levels](#resource-state-levels) | API detail levels (meta/summary/detail) |
| [Type Definitions](#type-definitions) | Reference to TypeScript types |
| [References](#references) | External links and source files |

---

## Overview

This document describes the data model and relationships of the Strava API v3 as implemented in the `strava.monster` project. The data flows from Strava's API through the application's client-side and server-side clients into the local application state.

The Strava API uses a hierarchical resource model where entities have different levels of detail based on `resource_state`:
- **Level 1 (Meta)**: Minimal data, just IDs
- **Level 2 (Summary)**: Summary representation
- **Level 3 (Detail)**: Full detailed representation

---

## Core Entity Hierarchy

### Athlete

The central entity in Strava is the **Athlete** (the user). The API provides three levels of detail:

| Level | Type | Description |
|-------|------|-------------|
| Meta | `MetaAthlete` | Minimal - just `id` and `resource_state` |
| Summary | `SummaryAthlete` | Basic profile - name, location, membership |
| Detailed | `DetailedAthlete` | Full profile with stats, clubs, equipment |

```src/lib/types/strava.ts#L1-31
export interface MetaAthlete {
  id: number;
  resource_state: number;
}

export interface SummaryAthlete extends MetaAthlete {
  firstname: string;
  lastname: string;
  profile_medium: string;
  profile: string;
  city: string;
  state: string;
  country: string;
  sex: "M" | "F";
  premium: boolean;
  summit: boolean;
  created_at: string;
  updated_at: string;
}

export interface DetailedAthlete extends SummaryAthlete {
  follower_count: number;
  friend_count: number;
  measurement_preference: "feet" | "meters";
  ftp?: number;
  weight: number;
  clubs: SummaryClub[];
  bikes: SummaryGear[];
  shoes: SummaryGear[];
}
```

**Athlete Relationships:**
- Has many **Activities** (one-to-many)
- Has many **Clubs** through membership (many-to-many)
- Has many **Gear** items: bikes and shoes (one-to-many)
- Has one **ActivityStats** (aggregated totals)
- Has one **Zones** (heart rate and power zones)

---

### Activity

An **Activity** represents a single workout or training session. Activities can be rides, runs, swims, hikes, etc.

```src/lib/types/strava.ts#L99-151
export interface SummaryActivity {
  id: number;
  resource_state: number;
  athlete: MetaAthlete;
  name: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  total_elevation_gain: number;
  type: ActivityType;
  sport_type: SportType;
  start_date: string;
  start_date_local: string;
  timezone: string;
  start_latlng?: LatLng;
  end_latlng?: LatLng;
  achievement_count: number;
  kudos_count: number;
  comment_count: number;
  athlete_count: number;
  photo_count: number;
  total_photo_count: number;
  map: PolylineMap;
  trainer: boolean;
  commute: boolean;
  manual: boolean;
  private: boolean;
  flagged: boolean;
  workout_type?: number;
  external_id: string;
  upload_id: number;
  // ... additional fields
}
```

**Activity Relationships:**
- Belongs to **Athlete** (via `athlete` field)
- Has many **SegmentEfforts** (through segments traversed)
- Has many **Laps** (auto-generated or manually created)
- Has many **Splits** (for runs)
- Has many **Comments**
- Has many **Photos**
- May have one **Gear** (bike or shoes used)
- Has **Streams** (time-series data)

**DetailedActivity extends SummaryActivity with:**
- `description`: Activity description
- `photos`: Photo summary
- `gear`: Gear used
- `calories`: Calories burned
- `segment_efforts`: Detailed segment efforts
- `splits_metric`: Splits in metric units
- `splits_standard`: Splits in imperial units
- `laps`: Activity laps
- `best_efforts`: Personal best efforts

---

### Club

A **Club** is a group of athletes who share a common interest or organization.

```src/lib/types/strava.ts#L60-78
export interface SummaryClub extends MetaClub {
  profile_medium: string;
  cover_photo: string;
  cover_photo_small: string;
  sport_type: "cycling" | "running" | "triathlon" | "other";
  activity_types: ActivityType[];
  city: string;
  state: string;
  country: string;
  private: boolean;
  member_count: number;
  featured: boolean;
  verified: boolean;
  url: string;
}
```

**Club Relationships:**
- Has many **Athletes** (members)
- Has many **Activities** (through members' activities)

---

### Gear

**Gear** represents equipment used by an athlete - typically bikes or shoes.

```src/lib/types/strava.ts#L92-98
export interface SummaryGear {
  id: string;
  resource_state: number;
  primary: boolean;
  name: string;
  distance: number;
}
```

**DetailedGear extends SummaryGear with:**
- `brand_name`: Equipment brand
- `model_name`: Equipment model
- `frame_type`: Frame type (bikes only)
- `description`: User description

**Gear Relationships:**
- Belongs to **Athlete**
- Can be associated with many **Activities** (through `gear_id`)

---

### Segment

A **Segment** is a notable section of a route (e.g., a hill climb, sprint, or benchmark climb).

```src/lib/types/strava.ts#L195-214
export interface SummarySegment {
  id: number;
  name: string;
  activity_type: "Ride" | "Run";
  distance: number;
  average_grade: number;
  maximum_grade: number;
  elevation_high: number;
  elevation_low: number;
  start_latlng: LatLng;
  end_latlng: LatLng;
  climb_category: number;
  city: string;
  state: string;
  country: string;
  private: boolean;
  athlete_pr_effort?: SummaryPRSegmentEffort;
  athlete_segment_stats?: SummarySegmentEffort;
}
```

**DetailedSegment extends SummarySegment with:**
- `created_at`: Creation timestamp
- `updated_at`: Last update timestamp
- `total_elevation_gain`: Total elevation gain
- `map`: Polyline map
- `effort_count`: Total number of efforts
- `athlete_count`: Unique athletes who completed
- `hazardous`: Whether segment is hazardous
- `star_count`: Number of stars
- `starred`: Whether starred by authenticated athlete

**Segment Relationships:**
- Has many **SegmentEfforts** (attempts by athletes)
- Can belong to many **Routes**

---

### SegmentEffort

A **SegmentEffort** represents a single attempt to complete a segment during an activity.

```src/lib/types/strava.ts#L223-236
export interface DetailedSegmentEffort {
  id: number;
  resource_state: number;
  name: string;
  activity: MetaActivity;
  athlete: MetaAthlete;
  elapsed_time: number;
  moving_time: number;
  start_date: string;
  start_date_local: string;
  distance: number;
  start_index: number;
  end_index: number;
  average_cadence?: number;
  average_watts?: number;
  device_watts?: boolean;
  average_heartrate?: number;
  max_heartrate?: number;
  segment: SummarySegment;
  kom_rank?: number;
  pr_rank?: number;
  achievements: any[];
  hidden: boolean;
}
```

**SegmentEffort Relationships:**
- Belongs to **Activity**
- Belongs to **Segment**
- Belongs to **Athlete**

---

### Lap

A **Lap** is a continuous section of an activity, typically auto-generated by the device or application.

```src/lib/types/strava.ts#L155-173
export interface Lap {
  id: number;
  resource_state: number;
  name: string;
  activity: MetaActivity;
  athlete: MetaAthlete;
  elapsed_time: number;
  moving_time: number;
  start_date: string;
  start_date_local: string;
  distance: number;
  start_index: number;
  end_index: number;
  total_elevation_gain: number;
  average_speed: number;
  max_speed: number;
  average_cadence?: number;
  average_watts?: number;
  device_watts?: boolean;
  lap_index: number;
  split: number;
  pace_zone?: number;
}
```

**Lap Relationships:**
- Belongs to **Activity**
- Belongs to **Athlete**

---

### Split

A **Split** represents a standardized distance split (typically 1 mile or 1 km for running activities).

```src/lib/types/strava.ts#L175-185
export interface Split {
  distance: number;
  elapsed_time: number;
  elevation_difference: number;
  moving_time: number;
  split: number;
  average_speed: number;
  pace_zone: number;
}
```

**Split Relationships:**
- Belongs to **Activity**

---

### Route

A **Route** is a planned path created by an athlete for future activities.

```src/lib/types/strava.ts#L181-198
export interface Route {
  id: number;
  id_str: string;
  name: string;
  description: string;
  athlete: SummaryAthlete;
  distance: number;
  elevation_gain: number;
  map: PolylineMap;
  type: number;
  sub_type: number;
  private: boolean;
  starred: boolean;
  timestamp: number;
  created_at: string;
  updated_at: string;
  estimated_moving_time?: number;
  segments?: SummarySegment[];
  waypoints?: Waypoint[];
}
```

**Route Relationships:**
- Belongs to **Athlete**
- Has many **Segments**

---

### Streams

**Streams** are time-series data from an activity, segment effort, or route. They provide the detailed data points for analysis.

```src/lib/types/strava.ts#L247-266
export interface StreamSet {
  time?: TimeStream;
  distance?: DistanceStream;
  latlng?: LatLngStream;
  altitude?: AltitudeStream;
  velocity_smooth?: SmoothVelocityStream;
  heartrate?: HeartrateStream;
  cadence?: CadenceStream;
  watts?: PowerStream;
  temp?: TemperatureStream;
  moving?: MovingStream;
  grade_smooth?: SmoothGradeStream;
}
```

**Stream Types:**

| Type | Description | Unit |
|------|-------------|------|
| `TimeStream` | Elapsed time | seconds |
| `DistanceStream` | Cumulative distance | meters |
| `LatLngStream` | GPS coordinates | [lat, lng] pairs |
| `AltitudeStream` | Elevation | meters |
| `SmoothVelocityStream` | Smoothed speed | m/s |
| `HeartrateStream` | Heart rate | BPM |
| `CadenceStream` | Cadence | RPM |
| `PowerStream` | Power output | watts |
| `TemperatureStream` | Temperature | Celsius |
| `MovingStream` | Moving indicator | boolean |
| `SmoothGradeStream` | Smoothed grade | percentage |

**BaseStream Properties:**
```src/lib/types/strava.ts#L237-246
export interface BaseStream {
  original_size: number;
  resolution: "low" | "medium" | "high";
  series_type: "distance" | "time";
}
```

**StreamSet Relationships:**
- Belongs to **Activity**, **SegmentEffort**, or **Route**

---

### Zones

**Zones** represent heart rate or power zones for an athlete, defining training intensity levels.

```src/lib/types/strava.ts#L290-299
export interface Zones {
  heart_rate?: HeartRateZoneRanges;
  power?: PowerZoneRanges;
}

export interface ActivityZone {
  score: number;
  distribution_buckets: TimedZoneRange[];
  type: "heartrate" | "power";
  sensor_based: boolean;
  points?: number;
  custom_zones?: boolean;
  max?: number;
}
```

**Zones Relationships:**
- Belongs to **Athlete**

---

### ActivityStats

**ActivityStats** are aggregated statistics for an athlete, organized by time period and activity type.

```src/lib/types/strava.ts#L268-276
export interface ActivityStats {
  biggest_ride_distance: number;
  biggest_climb_elevation_gain: number;
  recent_ride_totals: ActivityTotal;
  recent_run_totals: ActivityTotal;
  recent_swim_totals: ActivityTotal;
  ytd_ride_totals: ActivityTotal;
  ytd_run_totals: ActivityTotal;
  ytd_swim_totals: ActivityTotal;
  all_ride_totals: ActivityTotal;
  all_run_totals: ActivityTotal;
  all_swim_totals: ActivityTotal;
}
```

**ActivityTotal Structure:**
```src/lib/types/strava.ts#L278-286
export interface ActivityTotal {
  count: number;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  elevation_gain: number;
  achievement_count: number;
}
```

**ActivityStats Relationships:**
- Belongs to **Athlete**

---

### Comment

A **Comment** is user-generated text on an activity.

```src/lib/types/strava.ts#L323-330
export interface Comment {
  id: number;
  activity_id: number;
  text: string;
  athlete: {
    firstname: string;
    lastname: string;
  };
  created_at: string;
  cursor?: string;
}
```

**Comment Relationships:**
- Belongs to **Activity**
- Belongs to **Athlete** (author)

---

## Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              ATHLETE                                       │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────┐  ┌────────────────────┐  │
│  │ MetaAthlete │  │SummaryAthlete│  │DetailedAth│  │  ActivityStats      │  │
│  └─────────────┘  └──────────────┘  └───────────┘  └────────────────────┘  │
│                                              │         │                   │
│           │                                 │         │ belongs to        │
│           │ has many                         │         └───────────────────┘
│           ▼                                 │
│  ┌─────────────────────────────────────────┴────────────────────────────┐  │
│  │                        ACTIVITY                                         │  │
│  │  ┌──────────────────┐  ┌─────────────────┐  ┌───────────────────┐    │  │
│  │  │ SummaryActivity   │  │DetailedActivity │  │   SummaryGear     │    │  │
│  │  └──────────────────┘  └─────────────────┘  └───────────────────┘    │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│           │                    │                    │                      │
│           │ has many            │ has many           │ may have            │
│           ▼                    ▼                    ▼                      │
│  ┌──────────────┐    ┌──────────────────┐    ┌──────────────┐            │
│  │   LAP        │    │  SEGMENT_EFFORT  │    │    GEAR      │            │
│  └──────────────┘    └──────────────────┘    └──────────────┘            │
│                              │                                          │
│                              │ belongs to                               │
│                              ▼                                          │
│                      ┌──────────────┐    ┌────────────────────┐         │
│                      │   SEGMENT    │    │    STREAM_SET      │         │
│                      └──────────────┘    └────────────────────┘         │
│                              │                                          │
│                              │ belongs to                               │
└──────────────────────────────┼──────────────────────────────────────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │        CLUB           │
                    └──────────────────────┘
                               │
                               │ has many
                               ▼
                    ┌──────────────────────┐
                    │      ROUTE           │
                    └──────────────────────┘
                               │
                               │ has many
                               ▼
                    ┌──────────────────────┐
                    │     SEGMENT          │
                    └──────────────────────┘
```

---

## Sport and Activity Types

The API distinguishes between deprecated **ActivityType** and current **SportType**. New activities use SportType.

### SportType (Current)

```src/lib/types/strava.ts#L82-86
export type SportType =
  | "AlpineSki"
  | "BackcountrySki"
  | "Badminton"
  | "Canoeing"
  | "Crossfit"
  | "EBikeRide"
  | "Elliptical"
  | "EMountainBikeRide"
  | "Golf"
  | "GravelRide"
  | "Handcycle"
  | "HighIntensityIntervalTraining"
  | "Hike"
  | "IceSkate"
  | "InlineSkate"
  | "Kayaking"
  | "Kitesurf"
  | "MountainBikeRide"
  | "NordicSki"
  | "Pickleball"
  | "Pilates"
  | "Racquetball"
  | "Ride"              // Road Cycling
  | "RockClimbing"
  | "RollerSki"
  | "Rowing"
  | "Run"
  | "Sail"
  | "Skateboard"
  | "Snowboard"
  | "Snowshoe"
  | "Soccer"
  | "Squash"
  | "StairStepper"
  | "StandUpPaddling"
  | "Surfing"
  | "Swim"
  | "TableTennis"
  | "Tennis"
  | "TrailRun"
  | "Velomobile"
  | "VirtualRide"
  | "VirtualRow"
  | "VirtualRun"
  | "Walk"
  | "WeightTraining"
  | "Wheelchair"
  | "Windsurf"
  | "Workout"
  | "Yoga";
```

---

## How Data is Loaded and Handled in `./src`

### Architecture Overview

The application uses a dual-client architecture to handle Strava API data:

```
┌─────────────────────────────────────────────────────────┐
│                    BROWSER (Client)                      │
│  ┌───────────────────────────────────────────────────┐  │
│  │  src/lib/client/strava-client.ts                  │  │
│  │  - OAuth authentication flow                      │  │
│  │  - Token storage in localStorage                  │  │
│  │  - Direct API calls to Strava                      │  │
│  │  - Activity data fetching & normalization         │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                          │
                          │ HTTP
                          ▼
┌─────────────────────────────────────────────────────────┐
│                  SERVER (SvelteKit)                      │
│  ┌───────────────────────────────────────────────────┐  │
│  │  src/lib/server/strava-client.ts                  │  │
│  │  - Server-side token management                    │  │
│  │  - API calls with credentials from env             │  │
│  │  - Sync operations                                │  │
│  └───────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────┐  │
│  │  src/lib/server/sync-service.ts                   │  │
│  │  - Bulk data synchronization                       │  │
│  │  - Progress tracking                               │  │
│  │  - Streams sync                                    │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

### Client-Side Strava Client

**File:** `src/lib/client/strava-client.ts`

The client-side Strava client handles:

1. **OAuth Flow**
   - Generates authorization URL with required scopes
   - Exchanges authorization code for tokens
   - Refreshes access tokens automatically

2. **Token Management**
   - Stores tokens in `localStorage`
   - Checks token expiration before each request
   - Auto-refreshes when token expires

3. **API Methods**

```src/lib/client/strava-client.ts#L380-400
public async getActivities(
  page = 1,
  perPage = 30,
): Promise<StravaActivity[]> {
  const params = new URLSearchParams({
    page: page.toString(),
    per_page: perPage.toString(),
  });
  const activities = await this.request<StravaActivity[]>(
    `/athlete/activities?${params}`,
  );
  // Ensure all required fields are present
  return activities.map((a) => this.normalizeActivity(a));
}

public async getAllActivities(): Promise<StravaActivity[]> {
  const allActivities: StravaActivity[] = [];
  let page = 1;
  const perPage = 200; // Max allowed

  while (true) {
    const activities = await this.getActivities(page, perPage);
    if (activities.length === 0) break;
    allActivities.push(...activities);
    page++;
  }

  return allActivities;
}
```

**Key Client Methods:**

| Method | Description |
|--------|-------------|
| `getAuthorizationUrl()` | Generate OAuth URL |
| `exchangeCodeForToken()` | Exchange code for tokens |
| `refreshAccessToken()` | Refresh expired token |
| `getAthleteProfile()` | Get current athlete |
| `getActivities()` | Get paginated activities |
| `getAllActivities()` | Get all activities (auto-paginated) |
| `getActivity()` | Get single activity details |
| `getActivityStreams()` | Get time-series data |
| `getActivityLaps()` | Get activity laps |
| `getActivityZones()` | Get activity zones |
| `getRoutes()` | Get athlete routes |
| `getStarredSegments()` | Get starred segments |
| `getClubs()` | Get athlete clubs |
| `getGear()` | Get specific gear item |

---

### Server-Side Sync Service

**File:** `src/lib/server/sync-service.ts`

The sync service handles comprehensive data synchronization from Strava to the application:

```src/lib/server/sync-service.ts#L463-606
async syncAll() {
  // Sync athlete profile
  // Sync athlete stats
  // Sync athlete zones
  // Sync clubs
  // Sync activities (with pagination)
  // Sync routes
  // Sync starred segments
  // Sync gear
}
```

**Key Sync Operations:**

| Operation | Description |
|-----------|-------------|
| `getAthlete()` | Fetches athlete profile |
| `getAthleteStats()` | Fetches aggregated stats |
| `getAthleteZones()` | Fetches HR/power zones |
| `getClubs()` | Fetches athlete's clubs |
| `getAllActivities()` | Fetches all activities with pagination |
| `getAllRoutes()` | Fetches all routes |
| `getAllStarredSegments()` | Fetches starred segments |
| `syncActivityStreams()` | Syncs time-series data for activities |

**Pagination Handling:**

```src/lib/server/sync-service.ts#L300-327
async getAllActivities(): Promise<StravaActivity[]> {
  const allActivities: StravaActivity[] = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const activities = await this.getActivities(page);
    allActivities.push(...activities);
    hasMore = activities.length === 200; // Max per page
    page++;
  }

  return allActivities;
}
```

---

### API Routes

The application exposes RESTful API endpoints:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/url` | GET | Get OAuth authorization URL |
| `/api/auth/refresh` | POST | Refresh access token |
| `/api/auth/status` | GET | Check authentication status |
| `/api/activities` | GET | Fetch activities |
| `/api/sync/start` | POST | Start sync process |
| `/api/sync/progress` | GET | Get sync progress |

---

### Data Normalization

The client-side client normalizes activity data to ensure all required fields have default values, handling partial data from API responses:

```src/lib/client/strava-client.ts#L420-466
private normalizeActivity(activity: Partial<StravaActivity>): StravaActivity {
  return {
    id: activity.id || 0,
    name: activity.name || "",
    type: activity.type || "",
    sport_type: activity.sport_type || "",
    distance: activity.distance || 0,
    moving_time: activity.moving_time || 0,
    elapsed_time: activity.elapsed_time || 0,
    total_elevation_gain: activity.total_elevation_gain || 0,
    start_date: activity.start_date || "",
    start_date_local: activity.start_date_local || "",
    timezone: activity.timezone || "",
    average_speed: activity.average_speed || 0,
    max_speed: activity.max_speed || 0,
    has_heartrate: activity.has_heartrate || false,
    average_heartrate: activity.average_heartrate || null,
    max_heartrate: activity.max_heartrate || null,
    kudos_count: activity.kudos_count || 0,
    comment_count: activity.comment_count || 0,
    athlete_count: activity.athlete_count || 0,
    map: { summary_polyline: activity.map?.summary_polyline || null },
    external_id: activity.external_id || null,
    upload_id: activity.upload_id || null,
    trainer: activity.trainer || null,
    commute: activity.commute || null,
    manual: activity.manual || null,
    private: activity.private || null,
    gear_id: activity.gear_id || null,
    device_name: activity.device_name || null,
    description: activity.description || null,
    calories: activity.calories || null,
    average_watts: activity.average_watts || null,
    weighted_average_watts: activity.weighted_average_watts || null,
    max_watts: activity.max_watts || null,
    device_watts: activity.device_watts || null,
    elev_high: activity.elev_high || null,
    elev_low: activity.elev_low || null,
    pr_count: activity.pr_count || null,
    suffer_score: activity.suffer_score || null,
    workout_type: activity.workout_type || null,
    location_city: activity.location_city || null,
    location_state: activity.location_state || null,
    location_country: activity.location_country || null,
  };
}
```

---

## Summary of Key Relationships

| Parent Entity | Child Entity | Relationship Type |
|---------------|--------------|-------------------|
| Athlete | Activity | One-to-Many |
| Athlete | Club | Many-to-Many (membership) |
| Athlete | Gear | One-to-Many |
| Athlete | ActivityStats | One-to-One |
| Athlete | Zones | One-to-One |
| Athlete | Route | One-to-Many |
| Activity | SegmentEffort | One-to-Many |
| Activity | Lap | One-to-Many |
| Activity | Split | One-to-Many |
| Activity | Comment | One-to-Many |
| Activity | StreamSet | One-to-One |
| Activity | Gear | Many-to-One (optional) |
| SegmentEffort | Segment | Many-to-One |
| SegmentEffort | StreamSet | One-to-One |
| Segment | SegmentEffort | One-to-Many |
| Club | Activity | One-to-Many (through members) |
| Route | Segment | One-to-Many |
| Athlete | SegmentEffort | One-to-Many |

---

## Resource State Levels

The Strava API uses `resource_state` to indicate the level of detail returned for an entity:

| Value | Level | Description |
|-------|-------|-------------|
| 1 | Meta | Minimal data (just IDs) |
| 2 | Summary | Summary representation |
| 3 | Detail | Full detailed representation |

This optimization allows the API to return minimal data when full detail isn't needed, reducing payload size and processing time.

---

## Type Definitions

**File:** `src/lib/types/strava.ts`

This file contains all TypeScript type definitions for the Strava API entities:

- Core types: `MetaAthlete`, `SummaryAthlete`, `DetailedAthlete`
- Activity types: `SummaryActivity`, `DetailedActivity`, `Lap`, `Split`
- Club types: `MetaClub`, `SummaryClub`, `DetailedClub`, `ClubAthlete`
- Gear types: `SummaryGear`, `DetailedGear`
- Segment types: `SummarySegment`, `DetailedSegment`, `SummarySegmentEffort`, `DetailedSegmentEffort`
- Route types: `Route`, `Waypoint`
- Stream types: `StreamSet` and all stream variants
- Zone types: `Zones`, `ActivityZone`, `HeartRateZoneRanges`, `PowerZoneRanges`
- Stats types: `ActivityStats`, `ActivityTotal`
- Utility types: `LatLng`, `PolylineMap`, `PhotosSummary`, `Comment`, `Upload`, `ExplorerResponse`

---

## References

- **Strava API Documentation**: https://developers.strava.com/docs/reference/
- **Source Types**: `src/lib/types/strava.ts`
- **Client Client**: `src/lib/client/strava-client.ts`
- **Server Client**: `src/lib/server/strava-client.ts`
- **Sync Service**: `src/lib/server/sync-service.ts`
