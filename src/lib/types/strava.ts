// Strava API Type Definitions
// Based on https://developers.strava.com/docs/reference/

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

export interface MetaActivity {
  id: number;
  resource_state: number;
}

export interface MetaClub {
  id: number;
  resource_state: number;
  name: string;
}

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

export interface DetailedClub extends SummaryClub {
  membership: "member" | "pending";
  admin: boolean;
  owner: boolean;
  following_count: number;
  description: string;
  club_type: string;
  post_count: number;
  owner_id: number;
}

export interface ClubAthlete {
  resource_state: number;
  firstname: string;
  lastname: string;
  member: string;
  admin: boolean;
  owner: boolean;
}

export interface ClubActivity {
  athlete: MetaAthlete;
  name: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  total_elevation_gain: number;
  type: ActivityType;
  sport_type: SportType;
  workout_type?: number;
}

export type ActivityType =
  | "AlpineSki"
  | "BackcountrySki"
  | "Canoeing"
  | "Crossfit"
  | "EBikeRide"
  | "Elliptical"
  | "Golf"
  | "Handcycle"
  | "Hike"
  | "IceSkate"
  | "InlineSkate"
  | "Kayaking"
  | "Kitesurf"
  | "NordicSki"
  | "Ride"
  | "RockClimbing"
  | "RollerSki"
  | "Rowing"
  | "Run"
  | "Sail"
  | "Skateboard"
  | "Snowboard"
  | "Snowshoe"
  | "Soccer"
  | "StairStepper"
  | "StandUpPaddling"
  | "Surfing"
  | "Swim"
  | "Velomobile"
  | "VirtualRide"
  | "VirtualRun"
  | "Walk"
  | "WeightTraining"
  | "Wheelchair"
  | "Windsurf"
  | "Workout"
  | "Yoga";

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
  | "Ride"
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

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface PolylineMap {
  id: string;
  polyline?: string;
  summary_polyline?: string;
  resource_state?: number;
}

export interface SummaryGear {
  id: string;
  resource_state: number;
  primary: boolean;
  name: string;
  distance: number;
}

export interface DetailedGear extends SummaryGear {
  brand_name: string;
  model_name: string;
  frame_type: number;
  description: string;
}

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
  device_name?: string;
  average_speed: number;
  max_speed: number;
  has_kudoed: boolean;
  hide_from_home: boolean;
  gear_id?: string;
  kilojoules?: number;
  average_watts?: number;
  device_watts?: boolean;
  max_watts?: number;
  weighted_average_watts?: number;
  elev_high?: number;
  elev_low?: number;
  pr_count?: number;
  suffer_score?: number;
}

export interface DetailedActivity extends SummaryActivity {
  description: string;
  photos: PhotosSummary;
  gear: SummaryGear;
  calories: number;
  segment_efforts: DetailedSegmentEffort[];
  splits_metric: Split[];
  splits_standard: Split[];
  laps: Lap[];
  best_efforts: DetailedSegmentEffort[];
  embed_token: string;
  upload_id_str: string;
  location_city?: string;
  location_state?: string;
  location_country: string;
  utc_offset: number;
  from_accepted_tag?: boolean;
  average_cadence?: number;
  average_temp?: number;
  average_heartrate?: number;
  max_heartrate?: number;
}

export interface PhotosSummary {
  primary: PhotosSummaryPrimary | null;
  use_primary_photo: boolean;
  count: number;
}

export interface PhotosSummaryPrimary {
  id: number | null;
  unique_id: string;
  urls: Record<string, string>;
  source: number;
}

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

export interface Split {
  distance: number;
  elapsed_time: number;
  elevation_difference: number;
  moving_time: number;
  split: number;
  average_speed: number;
  pace_zone: number;
}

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

export interface DetailedSegment extends SummarySegment {
  created_at: string;
  updated_at: string;
  total_elevation_gain: number;
  map: PolylineMap;
  effort_count: number;
  athlete_count: number;
  hazardous: boolean;
  star_count: number;
  starred: boolean;
}

export interface SummarySegmentEffort {
  id: number;
  activity_id: number;
  elapsed_time: number;
  start_date: string;
  start_date_local: string;
  distance: number;
  is_kom: boolean;
}

export interface SummaryPRSegmentEffort {
  pr_activity_id: number;
  pr_elapsed_time: number;
  pr_date: string;
  effort_count: number;
}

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
  athlete_segment_stats?: SummarySegmentEffort;
}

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

export interface Waypoint {
  latlng: LatLng;
  target_latlng?: LatLng;
  categories: string[];
  title: string;
  description?: string;
  distance_into_route: number;
}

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

export interface ActivityTotal {
  count: number;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  elevation_gain: number;
  achievement_count: number;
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

export interface TimedZoneRange {
  min: number;
  max: number;
  time: number;
}

export interface Zones {
  heart_rate?: HeartRateZoneRanges;
  power?: PowerZoneRanges;
}

export interface HeartRateZoneRanges {
  custom_zones: boolean;
  zones: ZoneRange[];
}

export interface PowerZoneRanges {
  zones: ZoneRange[];
}

export interface ZoneRange {
  min: number;
  max: number;
}

// Stream Types
export interface BaseStream {
  original_size: number;
  resolution: "low" | "medium" | "high";
  series_type: "distance" | "time";
}

export interface TimeStream extends BaseStream {
  type: "time";
  data: number[];
}

export interface DistanceStream extends BaseStream {
  type: "distance";
  data: number[];
}

export interface LatLngStream extends BaseStream {
  type: "latlng";
  data: [number, number][];
}

export interface AltitudeStream extends BaseStream {
  type: "altitude";
  data: number[];
}

export interface SmoothVelocityStream extends BaseStream {
  type: "velocity_smooth";
  data: number[];
}

export interface HeartrateStream extends BaseStream {
  type: "heartrate";
  data: number[];
}

export interface CadenceStream extends BaseStream {
  type: "cadence";
  data: number[];
}

export interface PowerStream extends BaseStream {
  type: "watts";
  data: number[];
}

export interface TemperatureStream extends BaseStream {
  type: "temp";
  data: number[];
}

export interface MovingStream extends BaseStream {
  type: "moving";
  data: boolean[];
}

export interface SmoothGradeStream extends BaseStream {
  type: "grade_smooth";
  data: number[];
}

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

export interface Upload {
  id: number;
  id_str: string;
  external_id: string;
  error?: string;
  status: string;
  activity_id?: number;
}

export interface ExplorerSegment {
  id: number;
  name: string;
  climb_category: number;
  climb_category_desc: "NC" | "4" | "3" | "2" | "1" | "HC";
  avg_grade: number;
  start_latlng: LatLng;
  end_latlng: LatLng;
  elev_difference: number;
  distance: number;
  points: string;
  starred: boolean;
}

export interface ExplorerResponse {
  segments: ExplorerSegment[];
}

// OAuth Token Response
export interface TokenResponse {
  token_type: string;
  expires_at: number;
  expires_in: number;
  refresh_token: string;
  access_token: string;
  athlete: SummaryAthlete;
}

// Sync Status Types
export interface SyncStatus {
  status: "idle" | "syncing" | "completed" | "error";
  message?: string;
  lastSync?: string;
  activitiesSynced?: number;
  totalActivities?: number;
  error?: string;
}
