// Browser-based sync service using IndexedDB
// No file system dependencies needed

import { indexedDBService } from "../db.js";

export interface StravaConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: number;
}

export interface SyncProgress {
  current: string;
  total: string;
  completed: number;
  totalCount: number;
  status: "idle" | "running" | "completed" | "error";
  error?: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  expires_in: number;
  athlete: StravaAthlete;
}

export interface StravaAthlete {
  id: number;
  username: string;
  resource_state: number;
  firstname: string;
  lastname: string;
  city: string;
  state: string;
  country: string;
  sex: string;
  premium: boolean;
  summit: boolean;
  created_at: string;
  updated_at: string;
  badge_type_id: number;
  profile_medium: string;
  profile: string;
  friend: null | unknown;
  follower: null | unknown;
  follower_count: number;
  friend_count: number;
  mutual_friend_count: number;
  athlete_type: number;
  date_preference: string;
  measurement_preference: string;
  clubs: unknown[];
  ftp: number | null;
  weight: number;
  bikes: StravaGear[];
  shoes: StravaGear[];
}

export interface StravaGear {
  id: string;
  primary: boolean;
  name: string;
  resource_state: number;
  distance: number;
}

export interface StravaActivity {
  id: number;
  resource_state: number;
  external_id: string;
  upload_id: number;
  athlete: { id: number; resource_state: number };
  name: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  total_elevation_gain: number;
  type: string;
  sport_type: string;
  start_date: string;
  start_date_local: string;
  timezone: string;
  utc_offset: number;
  start_latlng: [number, number] | null;
  end_latlng: [number, number] | null;
  location_city: string | null;
  location_state: string | null;
  location_country: string;
  achievement_count: number;
  kudos_count: number;
  comment_count: number;
  athlete_count: number;
  photo_count: number;
  map: { id: string; summary_polyline: string | null; resource_state: number };
  trainer: boolean;
  commute: boolean;
  manual: boolean;
  private: boolean;
  flagged: boolean;
  gear_id: string;
  from_accepted_tag: boolean;
  average_speed: number;
  max_speed: number;
  average_cadence: number | null;
  average_watts: number | null;
  weighted_average_watts: number | null;
  kilojoules: number | null;
  device_watts: boolean;
  has_heartrate: boolean;
  average_heartrate: number | null;
  max_heartrate: number | null;
  max_watts: number | null;
  elev_high: number | null;
  elev_low: number | null;
  pr_count: number;
  total_photo_count: number;
  has_kudoed: boolean;
  workout_type: number | null;
  suffer_score: number | null;
  description: string | null;
  calories: number | null;
  device_name: string | null;
}

export interface StravaClub {
  id: number;
  resource_state: number;
  name: string;
  profile_medium: string;
  profile: string;
  cover_photo: string;
  cover_photo_small: string;
  sport_type: string;
  activity_types: string[];
  city: string;
  state: string;
  country: string;
  private: boolean;
  member_count: number;
  featured: boolean;
  verified: boolean;
  url: string;
  membership: string;
  admin: boolean;
  owner: boolean;
  description: string;
  club_type: string;
}

export interface StravaRoute {
  id: number;
  id_str: string;
  name: string;
  description: string;
  athlete: { id: number; resource_state: number };
  distance: number;
  elevation_gain: number;
  map: { id: string; polyline: string; summary_polyline: string };
  type: number;
  sub_type: number;
  private: boolean;
  starred: boolean;
  timestamp: number;
  segments: unknown[];
  estimated_moving_time: number;
  created_at: string;
  updated_at: string;
  waypoints: unknown[];
}

export interface StravaSegment {
  id: number;
  name: string;
  activity_type: string;
  distance: number;
  average_grade: number;
  maximum_grade: number;
  elevation_high: number;
  elevation_low: number;
  start_latlng: [number, number];
  end_latlng: [number, number];
  climb_category: number;
  city: string;
  state: string;
  country: string;
  private: boolean;
  hazardous: boolean;
  starred: boolean;
}

export interface StravaStream {
  type: string;
  data: unknown[];
  series_type?: string;
  original_size: number;
  resolution: string;
}

export class SyncService {
  private config: StravaConfig;
  private baseUrl = "https://www.strava.com/api/v3";

  constructor(config: StravaConfig) {
    this.config = config;
  }

  // No directory management needed for IndexedDB

  private async refreshToken(): Promise<void> {
    const response = await fetch("https://www.strava.com/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        grant_type: "refresh_token",
        refresh_token: this.config.refreshToken,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to refresh token: ${response.statusText}`);
    }

    const data: TokenResponse = await response.json();
    this.config.accessToken = data.access_token;
    this.config.refreshToken = data.refresh_token;
    this.config.tokenExpiresAt = data.expires_at;

    // Tokens are managed by the server in production
    console.log("Tokens refreshed successfully");
  }

  private async getAuthHeaders(): Promise<HeadersInit> {
    // Check if token needs refresh (with 5 minute buffer)
    if (Date.now() >= (this.config.tokenExpiresAt - 300) * 1000) {
      await this.refreshToken();
    }

    return {
      Authorization: `Bearer ${this.config.accessToken}`,
    };
  }

  private async fetchWithRetry<T>(url: string, retries = 3): Promise<T> {
    for (let i = 0; i < retries; i++) {
      try {
        const headers = await this.getAuthHeaders();
        const response = await fetch(url, { headers });

        if (response.status === 429) {
          // Rate limited - wait and retry
          const retryAfter = response.headers.get("Retry-After") || "60";
          console.log(`Rate limited. Waiting ${retryAfter} seconds...`);
          await new Promise((resolve) =>
            setTimeout(resolve, parseInt(retryAfter) * 1000),
          );
          continue;
        }

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.json();
      } catch (error) {
        if (i === retries - 1) throw error;
        console.log(`Request failed, retrying... (${i + 1}/${retries})`);
        await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
      }
    }

    throw new Error("Max retries exceeded");
  }

  async getAthlete(): Promise<StravaAthlete> {
    return this.fetchWithRetry<StravaAthlete>(`${this.baseUrl}/athlete`);
  }

  async getAthleteStats(athleteId: number): Promise<unknown> {
    return this.fetchWithRetry(`${this.baseUrl}/athletes/${athleteId}/stats`);
  }

  async getAthleteZones(): Promise<unknown> {
    return this.fetchWithRetry(`${this.baseUrl}/athlete/zones`);
  }

  async getActivities(page = 1, perPage = 200): Promise<StravaActivity[]> {
    const url = `${this.baseUrl}/athlete/activities?page=${page}&per_page=${perPage}`;
    return this.fetchWithRetry<StravaActivity[]>(url);
  }

  async getAllActivities(
    onProgress?: (progress: SyncProgress) => void,
  ): Promise<StravaActivity[]> {
    const allActivities: StravaActivity[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const activities = await this.getActivities(page);

      if (activities.length === 0) {
        hasMore = false;
      } else {
        allActivities.push(...activities);
        page++;

        onProgress?.({
          current: `Fetching activities page ${page - 1}`,
          total: "Fetching all activities",
          completed: allActivities.length,
          totalCount: 0,
          status: "running",
        });
      }
    }

    return allActivities;
  }

  async getActivityById(activityId: number): Promise<StravaActivity> {
    return this.fetchWithRetry<StravaActivity>(
      `${this.baseUrl}/activities/${activityId}`,
    );
  }

  async getActivityStreams(
    activityId: number,
    keys: string[] = [
      "time",
      "distance",
      "latlng",
      "altitude",
      "velocity_smooth",
      "heartrate",
      "cadence",
      "watts",
      "temp",
      "moving",
      "grade_smooth",
    ],
  ): Promise<Record<string, StravaStream>> {
    const keysParam = keys.join(",");
    const url = `${this.baseUrl}/activities/${activityId}/streams?keys=${keysParam}&key_by_type=true`;
    return this.fetchWithRetry<Record<string, StravaStream>>(url);
  }

  async getActivityLaps(activityId: number): Promise<unknown[]> {
    return this.fetchWithRetry<unknown[]>(
      `${this.baseUrl}/activities/${activityId}/laps`,
    );
  }

  async getActivityZones(activityId: number): Promise<unknown[]> {
    return this.fetchWithRetry<unknown[]>(
      `${this.baseUrl}/activities/${activityId}/zones`,
    );
  }

  async getClubs(): Promise<StravaClub[]> {
    return this.fetchWithRetry<StravaClub[]>(`${this.baseUrl}/athlete/clubs`);
  }

  async getRoutes(
    athleteId: number,
    page = 1,
    perPage = 200,
  ): Promise<StravaRoute[]> {
    const url = `${this.baseUrl}/athletes/${athleteId}/routes?page=${page}&per_page=${perPage}`;
    return this.fetchWithRetry<StravaRoute[]>(url);
  }

  async getAllRoutes(
    athleteId: number,
    onProgress?: (progress: SyncProgress) => void,
  ): Promise<StravaRoute[]> {
    const allRoutes: StravaRoute[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const routes = await this.getRoutes(athleteId, page);

      if (routes.length === 0) {
        hasMore = false;
      } else {
        allRoutes.push(...routes);
        page++;

        onProgress?.({
          current: `Fetching routes page ${page - 1}`,
          total: "Fetching all routes",
          completed: allRoutes.length,
          totalCount: 0,
          status: "running",
        });
      }
    }

    return allRoutes;
  }

  async getRouteById(routeId: number): Promise<StravaRoute> {
    return this.fetchWithRetry<StravaRoute>(
      `${this.baseUrl}/routes/${routeId}`,
    );
  }

  async getRouteStreams(
    routeId: number,
  ): Promise<Record<string, StravaStream>> {
    return this.fetchWithRetry<Record<string, StravaStream>>(
      `${this.baseUrl}/routes/${routeId}/streams`,
    );
  }

  async getStarredSegments(page = 1, perPage = 200): Promise<StravaSegment[]> {
    const url = `${this.baseUrl}/segments/starred?page=${page}&per_page=${perPage}`;
    return this.fetchWithRetry<StravaSegment[]>(url);
  }

  async getAllStarredSegments(
    onProgress?: (progress: SyncProgress) => void,
  ): Promise<StravaSegment[]> {
    const allSegments: StravaSegment[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const segments = await this.getStarredSegments(page);

      if (segments.length === 0) {
        hasMore = false;
      } else {
        allSegments.push(...segments);
        page++;

        onProgress?.({
          current: `Fetching starred segments page ${page - 1}`,
          total: "Fetching all starred segments",
          completed: allSegments.length,
          totalCount: 0,
          status: "running",
        });
      }
    }

    return allSegments;
  }

  async getGearById(gearId: string): Promise<StravaGear> {
    return this.fetchWithRetry<StravaGear>(`${this.baseUrl}/gear/${gearId}`);
  }

  async syncAll(onProgress?: (progress: SyncProgress) => void): Promise<void> {
    try {
      const startTime = Date.now();

      onProgress?.({
        current: "Initializing sync",
        total: "Full data sync",
        completed: 0,
        totalCount: 10,
        status: "running",
      });

      // Get athlete info
      onProgress?.({
        current: "Fetching athlete profile",
        total: "Full data sync",
        completed: 1,
        totalCount: 10,
        status: "running",
      });
      const athlete = await this.getAthlete();
      await indexedDBService.saveAthlete(athlete);
      console.log("📦 Athlete Profile saved to IndexedDB:", athlete);

      // Get athlete stats
      onProgress?.({
        current: "Fetching athlete stats",
        total: "Full data sync",
        completed: 2,
        totalCount: 10,
        status: "running",
      });
      const stats = await this.getAthleteStats(athlete.id);
      await indexedDBService.saveStats(stats as any);
      console.log("📊 Athlete Stats saved to IndexedDB:", stats);

      // Get athlete zones
      onProgress?.({
        current: "Fetching athlete zones",
        total: "Full data sync",
        completed: 3,
        totalCount: 10,
        status: "running",
      });
      const zones = await this.getAthleteZones();
      await indexedDBService.saveZones(zones as any);
      console.log("🎯 Athlete Zones saved to IndexedDB:", zones);

      // Get clubs
      onProgress?.({
        current: "Fetching clubs",
        total: "Full data sync",
        completed: 4,
        totalCount: 10,
        status: "running",
      });
      const clubs = await this.getClubs();
      await indexedDBService.saveClubs(clubs);
      console.log("🏆 Clubs saved to IndexedDB:", clubs);

      // Get activities
      onProgress?.({
        current: "Fetching activities",
        total: "Full data sync",
        completed: 5,
        totalCount: 10,
        status: "running",
      });
      const activities = await this.getAllActivities(onProgress);
      await indexedDBService.saveActivities(activities);
      console.log("🏃 Activities saved to IndexedDB:", activities);

      // Get routes
      onProgress?.({
        current: "Fetching routes",
        total: "Full data sync",
        completed: 6,
        totalCount: 10,
        status: "running",
      });
      const routes = await this.getAllRoutes(athlete.id, onProgress);
      await indexedDBService.saveRoutes(routes);
      console.log("🗺️ Routes saved to IndexedDB:", routes);

      // Get starred segments
      onProgress?.({
        current: "Fetching starred segments",
        total: "Full data sync",
        completed: 7,
        totalCount: 10,
        status: "running",
      });
      const segments = await this.getAllStarredSegments(onProgress);
      await indexedDBService.saveSegments(segments);
      console.log("⭐ Starred Segments saved to IndexedDB:", segments);

      // Get gear info
      onProgress?.({
        current: "Fetching gear information",
        total: "Full data sync",
        completed: 8,
        totalCount: 10,
        status: "running",
      });
      const allGear = [...(athlete.bikes || []), ...(athlete.shoes || [])];
      await indexedDBService.saveGear(allGear);
      console.log("🚴 Gear saved to IndexedDB:", allGear);

      // Save sync metadata
      const syncDuration = Date.now() - startTime;
      await indexedDBService.saveSyncMeta({
        lastSync: new Date().toISOString(),
        activitiesCount: activities.length,
        routesCount: routes.length,
        segmentsCount: segments.length,
        gearCount: allGear.length,
        syncDuration,
      });

      // Get database summary and log it
      const summary = await indexedDBService.getDatabaseSummary();
      console.log("✅ Sync Complete! Database Summary:", summary);

      onProgress?.({
        current: "Sync completed",
        total: "Full data sync",
        completed: 10,
        totalCount: 10,
        status: "completed",
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      onProgress?.({
        current: "Sync failed",
        total: "Full data sync",
        completed: 0,
        totalCount: 10,
        status: "error",
        error: errorMessage,
      });
      throw error;
    }
  }

  async syncActivityStreams(
    activityIds: number[],
    onProgress?: (progress: SyncProgress) => void,
  ): Promise<void> {
    let completed = 0;

    for (const activityId of activityIds) {
      try {
        onProgress?.({
          current: `Fetching streams for activity ${activityId}`,
          total: `Fetching streams for ${activityIds.length} activities`,
          completed: completed,
          totalCount: activityIds.length,
          status: "running",
        });

        const streams = await this.getActivityStreams(activityId);
        await indexedDBService.saveActivityStreams(activityId, streams as any);
        console.log(`📈 Streams saved for activity ${activityId}:`, streams);

        completed++;
      } catch (error) {
        console.error(
          `Failed to fetch streams for activity ${activityId}:`,
          error,
        );
      }
    }

    onProgress?.({
      current: "Stream sync completed",
      total: `Fetching streams for ${activityIds.length} activities`,
      completed: completed,
      totalCount: activityIds.length,
      status: "completed",
    });
  }
}
