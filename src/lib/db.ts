// IndexedDB utility for browser-based Strava data storage
// Based on https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB

const DB_NAME = "strava-sync-db";
const DB_VERSION = 1;

export interface StravaDatabase {
  activities: StravaActivity[];
  athlete: StravaAthlete | null;
  routes: StravaRoute[];
  segments: StravaSegment[];
  gear: StravaGear[];
  stats: StravaStats | null;
  zones: StravaZones | null;
  clubs: StravaClub[];
  streams: Record<number, StravaStreamData>;
  syncMeta: SyncMeta | null;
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
  bikes?: StravaGear[];
  shoes?: StravaGear[];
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

export interface StravaRoute {
  id: number;
  id_str: string;
  name: string;
  description: string;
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
  segments: unknown[] | null;
  waypoints: unknown[] | null;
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

export interface StravaClub {
  id: number;
  resource_state: number;
  name: string;
  profile_medium: string;
  profile: string;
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
  membership?: string;
  admin?: boolean;
  owner?: boolean;
  description?: string;
  club_type?: string;
}

export interface StravaStats {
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

export interface StravaZones {
  heart_rate?: {
    custom_zones: boolean;
    zones: { min: number; max: number }[];
  };
  power?: {
    zones: { min: number; max: number }[];
  };
}

export interface StravaStreamData {
  time?: number[];
  distance?: number[];
  latlng?: [number, number][];
  altitude?: number[];
  velocity_smooth?: number[];
  heartrate?: number[];
  cadence?: number[];
  watts?: number[];
  temp?: number[];
  moving?: boolean[];
  grade_smooth?: number[];
}

export interface SyncMeta {
  lastSync: string;
  activitiesCount: number;
  routesCount: number;
  segmentsCount: number;
  gearCount: number;
  syncDuration: number;
}

class IndexedDBService {
  private db: IDBDatabase | null = null;
  private openPromise: Promise<IDBDatabase> | null = null;

  async open(): Promise<IDBDatabase> {
    if (this.db) {
      return this.db;
    }

    if (this.openPromise) {
      return this.openPromise;
    }

    this.openPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        this.openPromise = null;
        reject(request.error || new Error("Failed to open IndexedDB"));
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create object stores for each data type
        if (!db.objectStoreNames.contains("activities")) {
          const activityStore = db.createObjectStore("activities", {
            keyPath: "id",
          });
          activityStore.createIndex("start_date", "start_date", {
            unique: false,
          });
          activityStore.createIndex("sport_type", "sport_type", {
            unique: false,
          });
          activityStore.createIndex("type", "type", { unique: false });
        }

        if (!db.objectStoreNames.contains("athlete")) {
          db.createObjectStore("athlete", { keyPath: "id" });
        }

        if (!db.objectStoreNames.contains("routes")) {
          const routeStore = db.createObjectStore("routes", { keyPath: "id" });
          routeStore.createIndex("name", "name", { unique: false });
        }

        if (!db.objectStoreNames.contains("segments")) {
          const segmentStore = db.createObjectStore("segments", {
            keyPath: "id",
          });
          segmentStore.createIndex("name", "name", { unique: false });
        }

        if (!db.objectStoreNames.contains("gear")) {
          db.createObjectStore("gear", { keyPath: "id" });
        }

        if (!db.objectStoreNames.contains("stats")) {
          db.createObjectStore("stats", { keyPath: "id" });
        }

        if (!db.objectStoreNames.contains("zones")) {
          db.createObjectStore("zones", { keyPath: "id" });
        }

        if (!db.objectStoreNames.contains("clubs")) {
          db.createObjectStore("clubs", { keyPath: "id" });
        }

        if (!db.objectStoreNames.contains("streams")) {
          db.createObjectStore("streams", { keyPath: "activityId" });
        }

        if (!db.objectStoreNames.contains("syncMeta")) {
          db.createObjectStore("syncMeta", { keyPath: "id" });
        }

        console.log("IndexedDB schema upgraded to version", DB_VERSION);
      };
    });

    return this.openPromise;
  }

  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.openPromise = null;
    }
  }

  async clearAll(): Promise<void> {
    const db = await this.open();
    const tx = db.transaction(db.objectStoreNames, "readwrite");

    await Promise.all(
      Array.from(db.objectStoreNames).map((storeName) => {
        return new Promise<void>((resolve, reject) => {
          const store = tx.objectStore(storeName);
          const request = store.clear();
          request.onsuccess = () => resolve();
          request.onerror = () => reject(request.error);
        });
      }),
    );

    console.log("IndexedDB: All data cleared");
  }

  // Generic CRUD operations
  async put<T>(storeName: string, data: T): Promise<void> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      const request = store.put(data);

      request.onsuccess = () => {
        console.log(`IndexedDB: Saved to ${storeName}`, data);
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
  }

  async getAll<T>(storeName: string): Promise<T[]> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result as T[]);
      request.onerror = () => reject(request.error);
    });
  }

  async get<T>(
    storeName: string,
    key: string | number,
  ): Promise<T | undefined> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const request = store.get(key);

      request.onsuccess = () => resolve(request.result as T | undefined);
      request.onerror = () => reject(request.error);
    });
  }

  async delete(storeName: string, key: string | number): Promise<void> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      const request = store.delete(key);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Strava-specific methods
  async saveAthlete(athlete: StravaAthlete): Promise<void> {
    await this.put("athlete", athlete);
    console.log("IndexedDB: Athlete profile saved", {
      id: athlete.id,
      name: `${athlete.firstname} ${athlete.lastname}`,
    });
  }

  async getAthlete(): Promise<StravaAthlete | undefined> {
    // Athlete is stored with id as key, we'll use a fixed key 'profile'
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("athlete", "readonly");
      const store = tx.objectStore("athlete");
      const request = store.get("profile");

      request.onsuccess = () =>
        resolve(request.result as StravaAthlete | undefined);
      request.onerror = () => reject(request.error);
    });
  }

  async saveActivities(activities: StravaActivity[]): Promise<void> {
    const db = await this.open();
    const tx = db.transaction("activities", "readwrite");
    const store = tx.objectStore("activities");

    for (const activity of activities) {
      store.put(activity);
    }

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => {
        console.log("IndexedDB: Activities saved", {
          count: activities.length,
          ids:
            activities
              .map((a) => a.id)
              .slice(0, 5)
              .join(", ") + (activities.length > 5 ? "..." : ""),
        });
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    });
  }

  async getActivities(): Promise<StravaActivity[]> {
    return this.getAll<StravaActivity>("activities");
  }

  async getActivityById(id: number): Promise<StravaActivity | undefined> {
    return this.get<StravaActivity>("activities", id);
  }

  async saveRoutes(routes: StravaRoute[]): Promise<void> {
    const db = await this.open();
    const tx = db.transaction("routes", "readwrite");
    const store = tx.objectStore("routes");

    for (const route of routes) {
      store.put(route);
    }

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => {
        console.log("IndexedDB: Routes saved", { count: routes.length });
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    });
  }

  async getRoutes(): Promise<StravaRoute[]> {
    return this.getAll<StravaRoute>("routes");
  }

  async saveSegments(segments: StravaSegment[]): Promise<void> {
    const db = await this.open();
    const tx = db.transaction("segments", "readwrite");
    const store = tx.objectStore("segments");

    for (const segment of segments) {
      store.put(segment);
    }

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => {
        console.log("IndexedDB: Segments saved", { count: segments.length });
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    });
  }

  async getSegments(): Promise<StravaSegment[]> {
    return this.getAll<StravaSegment>("segments");
  }

  async saveGear(gear: StravaGear[]): Promise<void> {
    const db = await this.open();
    const tx = db.transaction("gear", "readwrite");
    const store = tx.objectStore("gear");

    for (const item of gear) {
      store.put(item);
    }

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => {
        console.log("IndexedDB: Gear saved", { count: gear.length });
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    });
  }

  async getGear(): Promise<StravaGear[]> {
    return this.getAll<StravaGear>("gear");
  }

  async saveStats(stats: StravaStats): Promise<void> {
    await this.put("stats", { id: "stats", ...stats });
    console.log("IndexedDB: Stats saved");
  }

  async getStats(): Promise<StravaStats | undefined> {
    const result = await this.get<StravaStats & { id: string }>(
      "stats",
      "stats",
    );
    if (!result) return undefined;
    const { id, ...stats } = result;
    return stats;
  }

  async saveZones(zones: StravaZones): Promise<void> {
    await this.put("zones", { id: "zones", ...zones });
    console.log("IndexedDB: Zones saved");
  }

  async getZones(): Promise<StravaZones | undefined> {
    const result = await this.get<StravaZones & { id: string }>(
      "zones",
      "zones",
    );
    const { id, ...zones } = result || {};
    return zones;
  }

  async saveClubs(clubs: StravaClub[]): Promise<void> {
    const db = await this.open();
    const tx = db.transaction("clubs", "readwrite");
    const store = tx.objectStore("clubs");

    for (const club of clubs) {
      store.put(club);
    }

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => {
        console.log("IndexedDB: Clubs saved", { count: clubs.length });
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    });
  }

  async getClubs(): Promise<StravaClub[]> {
    return this.getAll<StravaClub>("clubs");
  }

  async saveActivityStreams(
    activityId: number,
    streams: StravaStreamData,
  ): Promise<void> {
    await this.put("streams", { activityId, ...streams });
    console.log("IndexedDB: Streams saved for activity", activityId);
  }

  async getActivityStreams(
    activityId: number,
  ): Promise<StravaStreamData | undefined> {
    return this.get<StravaStreamData>("streams", activityId);
  }

  async saveSyncMeta(meta: SyncMeta): Promise<void> {
    await this.put("syncMeta", { id: "meta", ...meta });
    console.log("IndexedDB: Sync metadata saved", meta);
  }

  async getSyncMeta(): Promise<SyncMeta | undefined> {
    const result = await this.get<SyncMeta & { id: string }>(
      "syncMeta",
      "meta",
    );
    if (!result) return undefined;
    const { id, ...meta } = result;
    return meta;
  }

  async getDatabaseSummary(): Promise<{
    activitiesCount: number;
    routesCount: number;
    segmentsCount: number;
    gearCount: number;
    clubsCount: number;
    hasAthlete: boolean;
    hasStats: boolean;
    hasZones: boolean;
    lastSync?: string;
  }> {
    const [activities, routes, segments, gear, clubs, athlete, stats, meta] =
      await Promise.all([
        this.getActivities(),
        this.getRoutes(),
        this.getSegments(),
        this.getGear(),
        this.getClubs(),
        this.getAthlete(),
        this.getStats(),
        this.getSyncMeta(),
      ]);

    return {
      activitiesCount: activities.length,
      routesCount: routes.length,
      segmentsCount: segments.length,
      gearCount: gear.length,
      clubsCount: clubs.length,
      hasAthlete: !!athlete,
      hasStats: !!stats,
      hasZones: !!(await this.getZones()),
      lastSync: meta?.lastSync,
    };
  }
}

// Export singleton instance
export const indexedDBService = new IndexedDBService();
