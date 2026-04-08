import { json } from "@sveltejs/kit";
import { SyncService } from "$lib/server/sync-service";
import { env } from "$env/dynamic/private";

// In-memory store for sync progress (in production, use a database or Redis)
let syncInProgress = false;
export let syncProgress = {
  status: "idle" as "idle" | "syncing" | "completed" | "error",
  message: "",
  current: "",
  total: "",
  completed: 0,
  totalCount: 10,
  error: "",
  lastSync: "",
  activitiesSynced: 0,
};

export async function POST() {
  try {
    // Check if sync is already in progress
    if (syncInProgress) {
      return json({ error: "Sync already in progress" }, { status: 409 });
    }

    // Validate Strava configuration
    const clientId = env.STRAVA_CLIENT_ID;
    const clientSecret = env.STRAVA_CLIENT_SECRET;
    const accessToken = env.STRAVA_ACCESS_TOKEN;
    const refreshToken = env.STRAVA_REFRESH_TOKEN;
    const tokenExpiresAt = env.STRAVA_TOKEN_EXPIRES_AT;

    if (!clientId || !clientSecret) {
      return json(
        { error: "Strava client credentials not configured" },
        { status: 400 },
      );
    }

    if (!accessToken || !refreshToken || !tokenExpiresAt) {
      return json(
        { error: "Strava tokens not configured. Please authenticate first." },
        { status: 401 },
      );
    }

    // Get data directory
    const dataDir = env.DATA_DIR || "./src/data";

    // Create sync service
    const syncService = new SyncService({
      clientId,
      clientSecret,
      redirectUri: env.STRAVA_REDIRECT_URI || "",
      accessToken,
      refreshToken,
      tokenExpiresAt: parseInt(tokenExpiresAt, 10),
      dataDir,
    });

    // Start sync process
    syncInProgress = true;
    syncProgress = {
      status: "syncing",
      message: "Starting sync...",
      current: "Initializing",
      total: "Full data sync",
      completed: 0,
      totalCount: 10,
      error: "",
      lastSync: syncProgress.lastSync,
      activitiesSynced: 0,
    };

    // Run sync in background
    syncService
      .syncAll((progress) => {
        syncProgress = {
          ...syncProgress,
          status: progress.status,
          message: progress.current,
          current: progress.current,
          total: progress.total,
          completed: progress.completed,
          totalCount: progress.totalCount,
          error: progress.error || "",
          activitiesSynced:
            progress.status === "completed" ? progress.completed : 0,
        };

        if (progress.status === "completed" || progress.status === "error") {
          syncInProgress = false;
          if (progress.status === "completed") {
            syncProgress.lastSync = new Date().toISOString();
          }
        }
      })
      .catch((error) => {
        syncInProgress = false;
        syncProgress = {
          ...syncProgress,
          status: "error",
          error: error instanceof Error ? error.message : "Unknown error",
          message: "Sync failed",
        };
        console.error("Sync failed:", error);
      });

    return json({ success: true, message: "Sync started" });
  } catch (error) {
    syncInProgress = false;
    console.error("Failed to start sync:", error);
    return json(
      {
        error: error instanceof Error ? error.message : "Failed to start sync",
      },
      { status: 500 },
    );
  }
}

export async function GET() {
  return json({
    syncInProgress,
    progress: syncProgress,
  });
}
