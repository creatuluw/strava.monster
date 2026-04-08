// Client-side Strava API client
// API credentials come from server (.env), tokens stored per-user in localStorage
// All API calls happen directly from the browser

const STRAVA_AUTH_URL = "https://www.strava.com/oauth/authorize";
const STRAVA_TOKEN_URL = "https://www.strava.com/oauth/token";
const STRAVA_API_BASE = "https://www.strava.com/api/v3";

const STORAGE_KEYS = {
  ACCESS_TOKEN: "strava_access_token",
  REFRESH_TOKEN: "strava_refresh_token",
  TOKEN_EXPIRES_AT: "strava_token_expires_at",
  ATHLETE: "strava_athlete",
};

export interface StravaTokens {
  access_token: string;
  refresh_token: string;
  expires_at: number;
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
  follower_count: number;
  friend_count: number;
  athlete_type: number;
  date_preference: string;
  measurement_preference: string;
  ftp: number | null;
  weight: number | null;
}

export interface StravaActivity {
  id: number;
  name: string;
  type: string;
  sport_type: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  total_elevation_gain: number;
  start_date: string;
  start_date_local: string;
  timezone: string;
  average_speed: number;
  max_speed: number;
  has_heartrate: boolean;
  average_heartrate: number | null;
  max_heartrate: number | null;
  kudos_count: number;
  comment_count: number;
  athlete_count: number;
  map: {
    summary_polyline: string | null;
  };
  external_id: string | null;
  upload_id: number | null;
  trainer: boolean | null;
  commute: boolean | null;
  manual: boolean | null;
  private: boolean | null;
  gear_id: string | null;
  device_name: string | null;
  description: string | null;
  calories: number | null;
  average_watts: number | null;
  weighted_average_watts: number | null;
  max_watts: number | null;
  device_watts: boolean | null;
  elev_high: number | null;
  elev_low: number | null;
  pr_count: number | null;
  suffer_score: number | null;
  workout_type: number | null;
  location_city: string | null;
  location_state: string | null;
  location_country: string | null;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete: StravaAthlete;
}

export interface ApiError {
  message: string;
  errors: Array<{ code: string; field: string; resource: string }>;
}

class StravaClient {
  // API credentials are provided by the server via the auth URL endpoint
  private clientId: string | null = null;
  private clientSecret: string | null = null;
  private redirectUri: string | null = null;

  constructor() {
    // Credentials will be set when getAuthorizationUrl is called via server endpoint
  }

  // ==================== Configuration ====================

  public setCredentials(
    clientId: string,
    clientSecret: string,
    redirectUri: string,
  ): void {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.redirectUri = redirectUri;
  }

  public hasCredentials(): boolean {
    return !!(this.clientId && this.clientSecret && this.redirectUri);
  }

  // ==================== Authentication ====================

  public getAuthorizationUrl(
    scopes: string[] = ["read", "activity:read_all", "profile:read_all"],
  ): string {
    if (!this.clientId || !this.redirectUri) {
      throw new Error(
        "Strava credentials not configured. Call setCredentials() first or fetch from /api/auth/url",
      );
    }

    const scope = scopes.join(",");
    const state = this.generateState();
    sessionStorage.setItem("strava_oauth_state", state);

    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      response_type: "code",
      scope: scope,
      state: state,
    });

    return `${STRAVA_AUTH_URL}?${params.toString()}`;
  }

  public async exchangeCodeForToken(
    code: string,
    state?: string,
  ): Promise<TokenResponse> {
    if (!this.clientId || !this.clientSecret || !this.redirectUri) {
      throw new Error("Strava credentials not configured");
    }

    // Verify state if provided
    if (state) {
      const storedState = sessionStorage.getItem("strava_oauth_state");
      if (storedState !== state) {
        throw new Error("Invalid state parameter - possible CSRF attack");
      }
      sessionStorage.removeItem("strava_oauth_state");
    }

    const response = await fetch(STRAVA_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        code: code,
        grant_type: "authorization_code",
        redirect_uri: this.redirectUri,
      }),
    });

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ message: "Token exchange failed" }));
      throw new Error(error.message || "Failed to exchange code for token");
    }

    const data = await response.json();
    const tokenData: TokenResponse = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at,
      athlete: data.athlete,
    };
    this.saveTokens(tokenData);
    this.saveAthlete(data.athlete);

    return tokenData;
  }

  public async refreshAccessToken(): Promise<TokenResponse> {
    const tokens = this.getTokens();
    if (!tokens || !tokens.refresh_token) {
      throw new Error("No refresh token available");
    }

    if (!this.clientId || !this.clientSecret) {
      throw new Error("Strava credentials not configured");
    }

    const response = await fetch(STRAVA_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        refresh_token: tokens.refresh_token,
        grant_type: "refresh_token",
      }),
    });

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ message: "Token refresh failed" }));
      throw new Error(error.message || "Failed to refresh token");
    }

    const data: TokenResponse = await response.json();
    this.saveTokens(data);

    return data;
  }

  // ==================== Token Management ====================

  private saveTokens(tokens: {
    access_token: string;
    refresh_token: string;
    expires_at: number;
  }): void {
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.access_token);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, tokens.refresh_token);
    localStorage.setItem(
      STORAGE_KEYS.TOKEN_EXPIRES_AT,
      tokens.expires_at.toString(),
    );
  }

  public getTokens(): StravaTokens | null {
    const accessToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    const expiresAt = localStorage.getItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);

    if (!accessToken || !refreshToken || !expiresAt) {
      return null;
    }

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_at: parseInt(expiresAt, 10),
    };
  }

  public isAuthenticated(): boolean {
    const tokens = this.getTokens();
    if (!tokens) return false;

    // Token expires in 30 seconds or less
    const now = Math.floor(Date.now() / 1000);
    return tokens.expires_at > now + 30;
  }

  public async ensureValidToken(): Promise<string> {
    const tokens = this.getTokens();
    if (!tokens) {
      throw new Error("Not authenticated");
    }

    const now = Math.floor(Date.now() / 1000);
    if (tokens.expires_at < now + 300) {
      // Less than 5 minutes, refresh
      const refreshed = await this.refreshAccessToken();
      return refreshed.access_token;
    }

    return tokens.access_token;
  }

  public logout(): void {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);
    localStorage.removeItem(STORAGE_KEYS.ATHLETE);
  }

  // ==================== Athlete Management ====================

  private saveAthlete(athlete: StravaAthlete): void {
    localStorage.setItem(STORAGE_KEYS.ATHLETE, JSON.stringify(athlete));
  }

  public getAthlete(): StravaAthlete | null {
    const athlete = localStorage.getItem(STORAGE_KEYS.ATHLETE);
    if (!athlete) return null;
    return JSON.parse(athlete);
  }

  // ==================== API Requests ====================

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<T> {
    const accessToken = await this.ensureValidToken();

    const response = await fetch(`${STRAVA_API_BASE}${endpoint}`, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        // Token expired, try to refresh
        await this.refreshAccessToken();
        // Retry with new token
        const newToken = await this.ensureValidToken();
        const retryResponse = await fetch(`${STRAVA_API_BASE}${endpoint}`, {
          ...options,
          headers: {
            ...options.headers,
            Authorization: `Bearer ${newToken}`,
            "Content-Type": "application/json",
          },
        });

        if (!retryResponse.ok) {
          const error = await retryResponse
            .json()
            .catch(() => ({ message: "Request failed" }));
          throw new Error(error.message || "Request failed");
        }

        return retryResponse.json();
      }

      const error = await response
        .json()
        .catch(() => ({ message: "Request failed" }));
      throw new Error(error.message || "Request failed");
    }

    return response.json();
  }

  // ==================== Strava API Methods ====================

  public async getAthleteProfile(): Promise<StravaAthlete> {
    return this.request<StravaAthlete>("/athlete");
  }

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

  public async getActivity(
    id: number,
  ): Promise<StravaActivity & { streams?: unknown; laps?: unknown }> {
    return this.request<StravaActivity>(`/activities/${id}`);
  }

  public async getActivityStreams(
    id: number,
    keys: string[] = ["time", "distance", "latlng", "altitude"],
  ): Promise<unknown> {
    const keysParam = keys.join(",");
    return this.request(`/activities/${id}/streams?keys=${keysParam}`);
  }

  public async getActivityLaps(id: number): Promise<unknown> {
    return this.request(`/activities/${id}/laps`);
  }

  public async getActivityZones(id: number): Promise<unknown> {
    return this.request(`/activities/${id}/zones`);
  }

  public async getActivityComments(id: number): Promise<unknown> {
    return this.request(`/activities/${id}/comments`);
  }

  public async getActivityKudos(id: number): Promise<unknown> {
    return this.request(`/activities/${id}/kudos`);
  }

  public async getRoutes(): Promise<unknown> {
    return this.request("/routes");
  }

  public async getRoute(id: number): Promise<unknown> {
    return this.request(`/routes/${id}`);
  }

  public async getRouteStreams(id: number): Promise<unknown> {
    return this.request(`/routes/${id}/export_geojson`);
  }

  public async getStarredSegments(): Promise<unknown> {
    return this.request("/segments/starred");
  }

  public async getSegment(id: number): Promise<unknown> {
    return this.request(`/segments/${id}`);
  }

  public async getGear(id: string): Promise<unknown> {
    return this.request(`/gear/${id}`);
  }

  public async getClubs(): Promise<unknown> {
    return this.request("/athlete/clubs");
  }

  public async getClubActivities(id: number, page = 1): Promise<unknown> {
    return this.request(`/clubs/${id}/activities?page=${page}`);
  }

  public async getAthleteStats(): Promise<unknown> {
    return this.request("/athlete/stats");
  }

  public async getAthleteZones(): Promise<unknown> {
    return this.request("/athlete/zones");
  }

  // ==================== Utilities ====================

  private generateState(): string {
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    return Array.from(array, (b) => b.toString(16).padStart(2, "0")).join("");
  }
}

// Export singleton instance
export const stravaClient = new StravaClient();
