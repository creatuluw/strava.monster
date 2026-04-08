import { env } from '$env/dynamic/private';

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
	friend: string | null;
	follower: string | null;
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
	brand_name?: string;
	model_name?: string;
	description?: string;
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
	average_temp: number | null;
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

export interface StravaDetailedActivity extends StravaActivity {
	segment_efforts: StravaSegmentEffort[];
	splits_metric: StravaSplit[];
	splits_standard: StravaSplit[];
	laps: StravaLap[];
	photos: { primary: StravaPhoto; use_primary_photo: boolean; count: number };
	gear: StravaGear;
	best_efforts: StravaSegmentEffort[];
}

export interface StravaSegmentEffort {
	id: number;
	resource_state: number;
	name: string;
	activity: { id: number; resource_state: number };
	athlete: { id: number; resource_state: number };
	elapsed_time: number;
	moving_time: number;
	start_date: string;
	start_date_local: string;
	distance: number;
	start_index: number;
	end_index: number;
	average_cadence: number | null;
	device_watts: boolean;
	average_watts: number | null;
	segment: StravaSegment;
	kom_rank: number | null;
	pr_rank: number | null;
	achievements: unknown[];
	hidden: boolean;
}

export interface StravaSegment {
	id: number;
	resource_state: number;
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

export interface StravaSplit {
	distance: number;
	elapsed_time: number;
	elevation_difference: number;
	moving_time: number;
	split: number;
	average_speed: number;
	pace_zone: number;
}

export interface StravaLap {
	id: number;
	resource_state: number;
	name: string;
	activity: { id: number; resource_state: number };
	athlete: { id: number; resource_state: number };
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
	average_cadence: number | null;
	device_watts: boolean;
	average_watts: number | null;
	lap_index: number;
	split: number;
}

export interface StravaPhoto {
	id: number | null;
	unique_id: string;
	urls: { [key: string]: string };
	source: number;
}

export interface StravaRoute {
	id: number;
	id_str: string;
	name: string;
	description: string | null;
	athlete: { id: number; resource_state: number };
	distance: number;
	elevation_gain: number;
	map: { id: string; polyline: string | null; summary_polyline: string | null };
	type: number;
	sub_type: number;
	private: boolean;
	starred: boolean;
	timestamp: number;
	created_at: string;
	updated_at: string;
	estimated_moving_time: number | null;
	segments: StravaSegment[];
	waypoints: unknown[];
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
	description: string | null;
	club_type: string;
	post_count: number;
	owner_id: number;
	following_count: number;
}

export interface StravaStream {
	type: string;
	data: unknown[];
	series_type?: string;
	original_size?: number;
	resolution?: string;
}

export interface StravaActivityZone {
	score: number;
	sensor_based: boolean;
	custom_zones: boolean;
	max: number;
	distribution_buckets: { max: number; min: number; time: number }[];
	type: string;
	points: number;
}

export interface StravaAthleteStats {
	biggest_ride_distance: number;
	biggest_climb_elevation_gain: number;
	recent_ride_totals: ActivityTotals;
	recent_run_totals: ActivityTotals;
	recent_swim_totals: ActivityTotals;
	ytd_ride_totals: ActivityTotals;
	ytd_run_totals: ActivityTotals;
	ytd_swim_totals: ActivityTotals;
	all_ride_totals: ActivityTotals;
	all_run_totals: ActivityTotals;
	all_swim_totals: ActivityTotals;
}

export interface ActivityTotals {
	count: number;
	distance: number;
	moving_time: number;
	elapsed_time: number;
	elevation_gain: number;
	achievement_count: number;
}

export interface StravaComment {
	id: number;
	activity_id: number;
	post_id: number | null;
	resource_state: number;
	text: string;
	mentions_metadata: unknown[] | null;
	created_at: string;
	athlete: { firstname: string; lastname: string };
	cursor: string;
}

export interface StravaKudoer {
	resource_state: number;
	firstname: string;
	lastname: string;
}

export class StravaClient {
	private baseUrl = 'https://www.strava.com/api/v3';
	private tokens: StravaTokens | null = null;

	constructor() {
		this.loadTokens();
	}

	private loadTokens(): void {
		const accessToken = env.STRAVA_ACCESS_TOKEN;
		const refreshToken = env.STRAVA_REFRESH_TOKEN;
		const expiresAt = env.STRAVA_TOKEN_EXPIRES_AT;

		if (accessToken && refreshToken && expiresAt) {
			this.tokens = {
				access_token: accessToken,
				refresh_token: refreshToken,
				expires_at: parseInt(expiresAt, 10)
			};
		}
	}

	private saveTokens(tokens: StravaTokens): void {
		this.tokens = tokens;
		// In a real app, you'd save these to a database or secure storage
		console.log('Tokens updated - implement secure storage');
	}

	async getAuthorizationUrl(): Promise<string> {
		const clientId = env.STRAVA_CLIENT_ID;
		const redirectUri = env.STRAVA_REDIRECT_URI;

		if (!clientId || !redirectUri) {
			throw new Error('Strava client ID and redirect URI must be configured');
		}

		const scope = 'read,activity:read_all,profile:read_all';
		return `https://www.strava.com/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}`;
	}

	async exchangeCodeForToken(code: string): Promise<StravaTokens> {
		const clientId = env.STRAVA_CLIENT_ID;
		const clientSecret = env.STRAVA_CLIENT_SECRET;

		if (!clientId || !clientSecret) {
			throw new Error('Strava client ID and secret must be configured');
		}

		const response = await fetch('https://www.strava.com/oauth/token', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				client_id: clientId,
				client_secret: clientSecret,
				code: code,
				grant_type: 'authorization_code'
			})
		});

		if (!response.ok) {
			const error = await response.text();
			throw new Error(`Failed to exchange code for token: ${error}`);
		}

		const data = await response.json();
		const tokens: StravaTokens = {
			access_token: data.access_token,
			refresh_token: data.refresh_token,
			expires_at: data.expires_at
		};

		this.saveTokens(tokens);
		return tokens;
	}

	async refreshAccessToken(): Promise<StravaTokens> {
		const clientId = env.STRAVA_CLIENT_ID;
		const clientSecret = env.STRAVA_CLIENT_SECRET;

		if (!this.tokens?.refresh_token) {
			throw new Error('No refresh token available');
		}

		if (!clientId || !clientSecret) {
			throw new Error('Strava client ID and secret must be configured');
		}

		const response = await fetch('https://www.strava.com/oauth/token', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				client_id: clientId,
				client_secret: clientSecret,
				refresh_token: this.tokens.refresh_token,
				grant_type: 'refresh_token'
			})
		});

		if (!response.ok) {
			const error = await response.text();
			throw new Error(`Failed to refresh token: ${error}`);
		}

		const data = await response.json();
		const tokens: StravaTokens = {
			access_token: data.access_token,
			refresh_token: data.refresh_token,
			expires_at: data.expires_at
		};

		this.saveTokens(tokens);
		return tokens;
	}

	private async getAccessToken(): Promise<string> {
		if (!this.tokens) {
			throw new Error('No tokens available. Please authenticate first.');
		}

		// Refresh token if it's expired or about to expire (within 5 minutes)
		if (this.tokens.expires_at < Date.now() / 1000 + 300) {
			await this.refreshAccessToken();
		}

		return this.tokens.access_token;
	}

	private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
		const accessToken = await this.getAccessToken();

		const response = await fetch(`${this.baseUrl}${endpoint}`, {
			...options,
			headers: {
				...options.headers,
				Authorization: `Bearer ${accessToken}`,
				'Content-Type': 'application/json'
			}
		});

		if (!response.ok) {
			const error = await response.text();
			throw new Error(`Strava API error (${response.status}): ${error}`);
		}

		return response.json();
	}

	// Athlete endpoints
	async getAthlete(): Promise<StravaAthlete> {
		return this.request<StravaAthlete>('/athlete');
	}

	async getAthleteStats(athleteId: number): Promise<StravaAthleteStats> {
		return this.request<StravaAthleteStats>(`/athletes/${athleteId}/stats`);
	}

	async getAthleteZones(): Promise<{ heart_rate?: unknown; power?: unknown }[]> {
		return this.request(`/athlete/zones`);
	}

	// Activity endpoints
	async getActivities(options: {
		page?: number;
		perPage?: number;
		before?: number;
		after?: number;
	}): Promise<StravaActivity[]> {
		const params = new URLSearchParams();
		if (options.page) params.append('page', options.page.toString());
		if (options.perPage) params.append('per_page', options.perPage.toString());
		if (options.before) params.append('before', options.before.toString());
		if (options.after) params.append('after', options.after.toString());

		const queryString = params.toString();
		return this.request<StravaActivity[]>(`/athlete/activities${queryString ? `?${queryString}` : ''}`);
	}

	async getActivity(activityId: number, includeAllEfforts = true): Promise<StravaDetailedActivity> {
		return this.request<StravaDetailedActivity>(`/activities/${activityId}?include_all_efforts=${includeAllEfforts}`);
	}

	async getActivityComments(activityId: number, pageSize = 30): Promise<StravaComment[]> {
		return this.request<StravaComment[]>(`/activities/${activityId}/comments?page_size=${pageSize}`);
	}

	async getActivityKudos(activityId: number, perPage = 30): Promise<StravaKudoer[]> {
		return this.request<StravaKudoer[]>(`/activities/${activityId}/kudos?per_page=${perPage}`);
	}

	async getActivityLaps(activityId: number): Promise<StravaLap[]> {
		return this.request<StravaLap[]>(`/activities/${activityId}/laps`);
	}

	async getActivityZones(activityId: number): Promise<StravaActivityZone[]> {
		return this.request<StravaActivityZone[]>(`/activities/${activityId}/zones`);
	}

	async getActivityStreams(
		activityId: number,
		keys: string[] = ['time', 'distance', 'latlng', 'altitude', 'velocity_smooth', 'heartrate', 'cadence', 'watts', 'temp', 'moving', 'grade_smooth']
	): Promise<Record<string, StravaStream>> {
		const keysParam = keys.join(',');
		const streams = await this.request<StravaStream[]>(`/activities/${activityId}/streams?keys=${keysParam}&key_by_type=true`);

		// Convert array to record keyed by type
		const result: Record<string, StravaStream> = {};
		streams.forEach((stream) => {
			result[stream.type] = stream;
		});
		return result;
	}

	// Route endpoints
	async getRoutes(athleteId: number, page = 1, perPage = 30): Promise<StravaRoute[]> {
		return this.request<StravaRoute[]>(`/athletes/${athleteId}/routes?page=${page}&per_page=${perPage}`);
	}

	async getRoute(routeId: number): Promise<StravaRoute> {
		return this.request<StravaRoute>(`/routes/${routeId}`);
	}

	async getRouteStreams(routeId: number): Promise<Record<string, StravaStream>> {
		const streams = await this.request<StravaStream[]>(`/routes/${routeId}/streams`);
		const result: Record<string, StravaStream> = {};
		streams.forEach((stream) => {
			result[stream.type] = stream;
		});
		return result;
	}

	// Segment endpoints
	async getStarredSegments(page = 1, perPage = 30): Promise<StravaSegment[]> {
		return this.request<StravaSegment[]>(`/segments/starred?page=${page}&per_page=${perPage}`);
	}

	async getSegment(segmentId: number): Promise<StravaSegment> {
		return this.request<StravaSegment>(`/segments/${segmentId}`);
	}

	async getSegmentStreams(
		segmentId: number,
		keys: string[] = ['distance', 'latlng', 'altitude']
	): Promise<Record<string, StravaStream>> {
		const keysParam = keys.join(',');
		const streams = await this.request<StravaStream[]>(`/segments/${segmentId}/streams?keys=${keysParam}&key_by_type=true`);
		const result: Record<string, StravaStream> = {};
		streams.forEach((stream) => {
			result[stream.type] = stream;
		});
		return result;
	}

	// Club endpoints
	async getClubs(): Promise<StravaClub[]> {
		return this.request<StravaClub[]>('/athlete/clubs');
	}

	async getClub(clubId: number): Promise<StravaClub> {
		return this.request<StravaClub>(`/clubs/${clubId}`);
	}

	async getClubActivities(clubId: number, page = 1, perPage = 30): Promise<StravaActivity[]> {
		return this.request<StravaActivity[]>(`/clubs/${clubId}/activities?page=${page}&per_page=${perPage}`);
	}

	async getClubMembers(clubId: number, page = 1, perPage = 30): Promise<unknown[]> {
		return this.request(`/clubs/${clubId}/members?page=${page}&per_page=${perPage}`);
	}

	async getClubAdmins(clubId: number, page = 1, perPage = 30): Promise<unknown[]> {
		return this.request(`/clubs/${clubId}/admins?page=${page}&per_page=${perPage}`);
	}

	// Gear endpoints
	async getGear(gearId: string): Promise<StravaGear> {
		return this.request<StravaGear>(`/gear/${gearId}`);
	}

	// Helper method to fetch all activities with pagination
	async getAllActivities(maxPages?: number): Promise<StravaActivity[]> {
		const allActivities: StravaActivity[] = [];
		let page = 1;
		const perPage = 200; // Max allowed by Strava API

		while (true) {
			console.log(`Fetching activities page ${page}...`);
			const activities = await this.getActivities({ page, perPage });

			if (activities.length === 0) {
				break;
			}

			allActivities.push(...activities);

			if (activities.length < perPage || (maxPages && page >= maxPages)) {
				break;
			}

			page++;
		}

		return allActivities;
	}
}

export const stravaClient = new StravaClient();
