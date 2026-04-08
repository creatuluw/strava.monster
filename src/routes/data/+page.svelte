<script lang="ts">
    import { onMount } from "svelte";
    import { browser } from "$app/environment";
    import { indexedDBService } from "$lib/db";

    interface DatabaseSummary {
        activitiesCount: number;
        routesCount: number;
        segmentsCount: number;
        gearCount: number;
        clubsCount: number;
        hasAthlete: boolean;
        hasStats: boolean;
        hasZones: boolean;
        lastSync?: string;
    }

    interface SyncStatus {
        status: "idle" | "syncing" | "completed" | "error";
        message: string;
        progress: number;
        total: number;
        currentTask: string;
        error?: string;
        lastSync?: string;
        activitiesCount?: number;
    }

    let summary: DatabaseSummary = {
        activitiesCount: 0,
        routesCount: 0,
        segmentsCount: 0,
        gearCount: 0,
        clubsCount: 0,
        hasAthlete: false,
        hasStats: false,
        hasZones: false,
        lastSync: undefined,
    };

    let syncStatus: SyncStatus = {
        status: "idle",
        message: "Ready to sync",
        progress: 0,
        total: 10,
        currentTask: "Waiting to start...",
    };

    let isAuthenticated = false;
    let hasExistingData = false;
    let athlete: {
        id: number;
        firstname: string;
        lastname: string;
        profile: string;
    } | null = null;

    let isExporting = false;
    let exportMessage = "";
    let isClearing = false;

    onMount(async () => {
        if (!browser) return;
        await loadSummary();
        await checkAuthStatus();
    });

    async function loadSummary() {
        try {
            summary = await indexedDBService.getDatabaseSummary();
            if (summary.activitiesCount > 0) {
                hasExistingData = true;
                syncStatus.activitiesCount = summary.activitiesCount;
            }
        } catch (error) {
            console.error("Failed to load database summary:", error);
        }
    }

    async function checkAuthStatus() {
        if (!browser) return;
        try {
            const accessToken = localStorage.getItem("strava_access_token");
            const refreshToken = localStorage.getItem("strava_refresh_token");
            const expiresAt = localStorage.getItem("strava_token_expires_at");
            const athleteData = localStorage.getItem("strava_athlete");

            if (accessToken && refreshToken && expiresAt) {
                const now = Math.floor(Date.now() / 1000);
                if (parseInt(expiresAt, 10) > now + 30) {
                    isAuthenticated = true;
                    if (athleteData) {
                        athlete = JSON.parse(athleteData);
                    }
                }
            }

            // Load last sync time
            const meta = await indexedDBService.getSyncMeta();
            if (meta) {
                syncStatus.lastSync = meta.lastSync;
            }
        } catch (error) {
            console.error("Failed to check auth status:", error);
        }
    }

    async function startSync() {
        if (!browser) return;

        syncStatus = {
            status: "syncing",
            message: "Starting sync...",
            progress: 0,
            total: 10,
            currentTask: "Initializing...",
        };

        try {
            const accessToken = localStorage.getItem("strava_access_token");
            const refreshToken = localStorage.getItem("strava_refresh_token");
            const expiresAt = localStorage.getItem("strava_token_expires_at");

            if (!accessToken || !refreshToken || !expiresAt) {
                throw new Error(
                    "Not authenticated. Please connect to Strava first.",
                );
            }

            const now = Math.floor(Date.now() / 1000);
            let token = accessToken;
            if (parseInt(expiresAt, 10) < now + 300) {
                syncStatus.currentTask = "Refreshing token...";
                const refreshResponse = await fetch("/api/auth/refresh", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ refreshToken }),
                });
                if (!refreshResponse.ok) {
                    throw new Error("Token refresh failed");
                }
                const refreshData = await refreshResponse.json();
                token = refreshData.access_token;
                localStorage.setItem(
                    "strava_access_token",
                    refreshData.access_token,
                );
                localStorage.setItem(
                    "strava_refresh_token",
                    refreshData.refresh_token,
                );
                localStorage.setItem(
                    "strava_token_expires_at",
                    refreshData.expires_at.toString(),
                );
            }

            // Sync activities
            syncStatus.currentTask = "Fetching activities...";
            const activities = await fetchAllActivities(token);
            syncStatus.progress = 2;
            syncStatus.total = Math.max(10, activities.length);

            if (activities.length > 0) {
                await indexedDBService.saveActivities(activities);
                syncStatus.activitiesCount = activities.length;
            }

            // Sync athlete profile
            syncStatus.currentTask = "Fetching athlete profile...";
            const athleteProfile = await fetchAthleteProfile(token);
            await indexedDBService.saveAthlete(athleteProfile);
            athlete = athleteProfile;
            localStorage.setItem(
                "strava_athlete",
                JSON.stringify(athleteProfile),
            );
            syncStatus.progress = 4;

            // Sync routes
            syncStatus.currentTask = "Fetching routes...";
            try {
                const routes = await fetchFromStrava(token, "/routes");
                if (Array.isArray(routes)) {
                    await indexedDBService.saveRoutes(routes);
                }
            } catch (e) {
                console.warn("Failed to sync routes:", e);
            }
            syncStatus.progress = 6;

            // Sync clubs
            syncStatus.currentTask = "Fetching clubs...";
            try {
                const clubs = await fetchFromStrava(token, "/athlete/clubs");
                if (Array.isArray(clubs)) {
                    await indexedDBService.saveClubs(clubs);
                }
            } catch (e) {
                console.warn("Failed to sync clubs:", e);
            }
            syncStatus.progress = 7;

            // Sync starred segments
            syncStatus.currentTask = "Fetching starred segments...";
            try {
                const segments = await fetchFromStrava(
                    token,
                    "/segments/starred",
                );
                if (Array.isArray(segments)) {
                    await indexedDBService.saveSegments(segments);
                }
            } catch (e) {
                console.warn("Failed to sync segments:", e);
            }
            syncStatus.progress = 8;

            // Sync athlete stats
            syncStatus.currentTask = "Fetching athlete stats...";
            try {
                const stats = await fetchFromStrava(token, "/athlete/stats");
                if (stats) {
                    await indexedDBService.saveStats(stats as never);
                }
            } catch (e) {
                console.warn("Failed to sync stats:", e);
            }
            syncStatus.progress = 9;

            // Sync athlete zones
            syncStatus.currentTask = "Fetching athlete zones...";
            try {
                const zones = await fetchFromStrava(token, "/athlete/zones");
                if (zones) {
                    await indexedDBService.saveZones(zones as never);
                }
            } catch (e) {
                console.warn("Failed to sync zones:", e);
            }
            syncStatus.progress = 10;

            // Save sync metadata
            await indexedDBService.saveSyncMeta({
                lastSync: new Date().toISOString(),
                activitiesCount: activities.length,
                routesCount: 0,
                segmentsCount: 0,
                gearCount: 0,
                syncDuration: 0,
            });

            syncStatus = {
                status: "completed",
                message: "Sync completed successfully!",
                progress: syncStatus.total,
                total: syncStatus.total,
                currentTask: "Done!",
                activitiesCount: activities.length,
                lastSync: new Date().toISOString(),
            };

            await loadSummary();
            hasExistingData = true;
        } catch (error) {
            console.error("Sync failed:", error);
            syncStatus = {
                status: "error",
                message: "Sync failed",
                progress: 0,
                total: 10,
                currentTask: "Error occurred",
                error: error instanceof Error ? error.message : "Unknown error",
            };
        }
    }

    async function checkNewData() {
        if (!browser) return;

        syncStatus = {
            status: "syncing",
            message: "Checking for new data...",
            progress: 0,
            total: 10,
            currentTask: "Getting access token...",
        };

        try {
            const accessToken = localStorage.getItem("strava_access_token");
            const refreshToken = localStorage.getItem("strava_refresh_token");
            const expiresAt = localStorage.getItem("strava_token_expires_at");
            const now = Math.floor(Date.now() / 1000);

            if (!accessToken || !refreshToken || !expiresAt) {
                throw new Error(
                    "Not authenticated. Please connect your Strava account.",
                );
            }

            let token = accessToken;
            if (parseInt(expiresAt, 10) < now + 30) {
                syncStatus.currentTask = "Refreshing access token...";
                const refreshResponse = await fetch("/api/auth/refresh", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ refreshToken }),
                });

                if (!refreshResponse.ok) {
                    throw new Error("Failed to refresh token");
                }

                const refreshData = await refreshResponse.json();
                token = refreshData.accessToken;

                localStorage.setItem(
                    "strava_access_token",
                    refreshData.accessToken,
                );
                if (refreshData.refreshToken) {
                    localStorage.setItem(
                        "strava_refresh_token",
                        refreshData.refreshToken,
                    );
                }
                localStorage.setItem(
                    "strava_token_expires_at",
                    String(refreshData.expiresAt),
                );
            }

            const meta = await indexedDBService.getSyncMeta();
            const lastSync = meta?.lastSync
                ? new Date(meta.lastSync).getTime()
                : 0;

            syncStatus.currentTask = "Fetching all activities...";
            syncStatus.message = "This may take a moment for large datasets...";

            const activities = await fetchAllActivities(token);

            syncStatus.currentTask = "Filtering new activities...";
            syncStatus.message = `Found ${activities.length} total activities`;

            const newActivities = activities.filter((activity: any) => {
                const activityDate = new Date(activity.start_date).getTime();
                return activityDate > lastSync;
            });

            syncStatus.message = `${newActivities.length} new activities since last sync`;

            if (newActivities.length > 0) {
                await indexedDBService.saveActivities(newActivities);
                syncStatus.currentTask = "Saved new activities";
            }

            const allActivities = await indexedDBService.getActivities();
            await indexedDBService.saveSyncMeta({
                lastSync: new Date().toISOString(),
                activitiesCount: allActivities.length,
                routesCount: meta?.routesCount || 0,
                segmentsCount: meta?.segmentsCount || 0,
                gearCount: meta?.gearCount || 0,
                syncDuration: Date.now() - (meta?.syncDuration || 0),
            });

            syncStatus = {
                status: "completed",
                message: "Check for new data completed",
                progress: syncStatus.total,
                total: syncStatus.total,
                currentTask: "Done!",
                activitiesCount: allActivities.length,
                lastSync: new Date().toISOString(),
            };

            hasExistingData = true;
            await loadSummary();
        } catch (error) {
            console.error("Check new data failed:", error);
            syncStatus = {
                status: "error",
                message: "Failed to check new data",
                progress: 0,
                total: 10,
                currentTask: "Error occurred",
                error: error instanceof Error ? error.message : "Unknown error",
            };
        }
    }

    async function fetchFromStrava(
        token: string,
        endpoint: string,
    ): Promise<any> {
        const response = await fetch(
            `https://www.strava.com/api/v3${endpoint}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            },
        );
        if (!response.ok) {
            throw new Error(`Strava API error: ${response.status}`);
        }
        return response.json();
    }

    async function fetchAllActivities(token: string): Promise<any[]> {
        const allActivities: any[] = [];
        let page = 1;
        const perPage = 200;

        while (true) {
            const activities = await fetchFromStrava(
                token,
                `/athlete/activities?page=${page}&per_page=${perPage}`,
            );
            if (!Array.isArray(activities) || activities.length === 0) break;
            allActivities.push(...activities);
            page++;
        }

        return allActivities;
    }

    async function fetchAthleteProfile(token: string): Promise<any> {
        return fetchFromStrava(token, "/athlete");
    }

    async function exportData() {
        if (!browser) return;
        isExporting = true;
        exportMessage = "Preparing export...";

        try {
            const [
                activities,
                routes,
                segments,
                gear,
                clubs,
                athlete,
                stats,
                zones,
                meta,
            ] = await Promise.all([
                indexedDBService.getActivities(),
                indexedDBService.getRoutes(),
                indexedDBService.getSegments(),
                indexedDBService.getGear(),
                indexedDBService.getClubs(),
                indexedDBService.getAthlete(),
                indexedDBService.getStats(),
                indexedDBService.getZones(),
                indexedDBService.getSyncMeta(),
            ]);

            const exportPayload = {
                version: "1.0",
                exportedAt: new Date().toISOString(),
                athlete,
                stats,
                zones,
                activities,
                routes,
                segments,
                gear,
                clubs,
                meta,
            };

            const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
                type: "application/json",
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `strava-sync-backup-${new Date().toISOString().split("T")[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            exportMessage =
                "Export completed! Download should start automatically.";
        } catch (error) {
            exportMessage =
                "Export failed: " +
                (error instanceof Error ? error.message : "Unknown error");
            console.error("Export failed:", error);
        } finally {
            isExporting = false;
        }
    }

    async function clearAllData() {
        if (
            !confirm(
                "Are you sure you want to delete ALL your synced data? This cannot be undone. Make sure you have exported a backup first!",
            )
        ) {
            return;
        }

        isClearing = true;
        try {
            await indexedDBService.clearAll();
            exportMessage = "All data cleared successfully.";
            hasExistingData = false;
            syncStatus = {
                status: "idle",
                message: "Ready to sync",
                progress: 0,
                total: 10,
                currentTask: "Waiting to start...",
            };
            await loadSummary();
        } catch (error) {
            exportMessage =
                "Failed to clear data: " +
                (error instanceof Error ? error.message : "Unknown error");
        } finally {
            isClearing = false;
        }
    }
</script>

<svelte:head>
    <title>Data Management - Strava Sync</title>
</svelte:head>

<div class="max-w-4xl mx-auto space-y-6">
    <!-- Summary Section -->
    <div
        class="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-6"
    >
        <h2 class="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <svg
                class="w-6 h-6 text-strava-orange"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
            >
                <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
            </svg>
            Summary
        </h2>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div class="bg-gray-800/50 rounded-lg p-4 text-center">
                <div class="text-3xl font-bold text-strava-orange">
                    {summary.activitiesCount}
                </div>
                <div class="text-gray-400 text-sm">Activities</div>
            </div>
            <div class="bg-gray-800/50 rounded-lg p-4 text-center">
                <div class="text-3xl font-bold text-strava-orange">
                    {summary.routesCount}
                </div>
                <div class="text-gray-400 text-sm">Routes</div>
            </div>
            <div class="bg-gray-800/50 rounded-lg p-4 text-center">
                <div class="text-3xl font-bold text-strava-orange">
                    {summary.segmentsCount}
                </div>
                <div class="text-gray-400 text-sm">Segments</div>
            </div>
            <div class="bg-gray-800/50 rounded-lg p-4 text-center">
                <div class="text-3xl font-bold text-strava-orange">
                    {summary.gearCount}
                </div>
                <div class="text-gray-400 text-sm">Gear Items</div>
            </div>
        </div>
        <div class="mt-4 flex flex-wrap gap-4 text-sm text-gray-400">
            {#if summary.hasAthlete}
                <span class="flex items-center gap-1">
                    <svg
                        class="w-4 h-4 text-green-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M5 13l4 4L19 7"
                        />
                    </svg>
                    Athlete Profile
                </span>
            {/if}
            {#if summary.hasStats}
                <span class="flex items-center gap-1">
                    <svg
                        class="w-4 h-4 text-green-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M5 13l4 4L19 7"
                        />
                    </svg>
                    Statistics
                </span>
            {/if}
            {#if summary.hasZones}
                <span class="flex items-center gap-1">
                    <svg
                        class="w-4 h-4 text-green-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M5 13l4 4L19 7"
                        />
                    </svg>
                    Heart Rate Zones
                </span>
            {/if}
            {#if summary.lastSync}
                <span class="text-gray-500">
                    Last sync: {new Date(summary.lastSync).toLocaleString()}
                </span>
            {/if}
        </div>
    </div>

    <!-- Sync Section -->
    <div
        class="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-6"
    >
        <h2 class="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <svg
                class="w-6 h-6 text-strava-orange"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
            >
                <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
            </svg>
            Sync
        </h2>

        {#if !isAuthenticated}
            <div class="text-center py-6">
                <div class="text-4xl mb-3">🔗</div>
                <p class="text-gray-300 text-lg mb-2">
                    Not connected to Strava
                </p>
                <p class="text-gray-500 text-sm">
                    Go to the
                    <a href="/" class="text-strava-orange hover:underline"
                        >Dashboard</a
                    >
                    to connect your Strava account first.
                </p>
            </div>
        {:else}
            <!-- Athlete Info -->
            {#if athlete}
                <div
                    class="flex items-center gap-4 mb-6 pb-4 border-b border-white/10"
                >
                    <img
                        src={athlete.profile}
                        alt={athlete.firstname}
                        class="w-12 h-12 rounded-full border-2 border-strava-orange"
                    />
                    <div>
                        <p class="text-white font-semibold">
                            {athlete.firstname}
                            {athlete.lastname}
                        </p>
                        <p class="text-gray-400 text-sm">Connected to Strava</p>
                    </div>
                </div>
            {/if}

            <!-- Progress Bar -->
            {#if syncStatus.status === "syncing"}
                <div class="mb-6">
                    <div
                        class="flex justify-between text-sm text-gray-300 mb-2"
                    >
                        <span>{syncStatus.currentTask}</span>
                        <span>
                            {Math.round(
                                (syncStatus.progress / syncStatus.total) * 100,
                            )}%
                        </span>
                    </div>
                    <div
                        class="w-full bg-gray-700 rounded-full h-4 overflow-hidden"
                    >
                        <div
                            class="bg-strava-orange h-full transition-all duration-300 ease-out"
                            style="width: {(syncStatus.progress /
                                syncStatus.total) *
                                100}%"
                        ></div>
                    </div>
                </div>
            {/if}

            <!-- Status Message -->
            <div class="mb-6">
                {#if syncStatus.status === "idle"}
                    <div class="text-center">
                        <div class="text-5xl mb-3">📦</div>
                        <p class="text-gray-300 text-lg">
                            {#if hasExistingData}
                                Click below to check for new Strava data.
                            {:else}
                                Click below to sync all your Strava data.
                            {/if}
                        </p>
                        {#if syncStatus.lastSync}
                            <p class="text-gray-500 mt-2 text-sm">
                                Last sync:
                                {new Date(syncStatus.lastSync).toLocaleString()}
                            </p>
                        {/if}
                    </div>
                {:else if syncStatus.status === "syncing"}
                    <p
                        class="text-strava-orange text-center flex items-center justify-center gap-2"
                    >
                        <svg class="animate-spin h-5 w-5" viewBox="0 0 24 24">
                            <circle
                                class="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                stroke-width="4"
                                fill="none"
                            />
                            <path
                                class="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            />
                        </svg>
                        {syncStatus.message}
                    </p>
                {:else if syncStatus.status === "completed"}
                    <div class="text-center">
                        <div class="text-5xl mb-3">✅</div>
                        <p class="text-green-400 text-lg font-semibold">
                            Sync completed successfully!
                        </p>
                        {#if syncStatus.activitiesCount}
                            <p class="text-gray-400 mt-2">
                                {syncStatus.activitiesCount} activities synced.
                            </p>
                        {/if}
                    </div>
                {:else if syncStatus.status === "error"}
                    <div class="text-center">
                        <div class="text-5xl mb-3">❌</div>
                        <p class="text-red-400 text-lg">
                            {syncStatus.error || syncStatus.message}
                        </p>
                    </div>
                {/if}
            </div>

            <!-- Sync Button -->
            <button
                onclick={hasExistingData ? checkNewData : startSync}
                disabled={syncStatus.status === "syncing"}
                class="w-full bg-strava-orange hover:bg-orange-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold py-4 px-6 rounded-xl transition-colors flex items-center justify-center gap-3 text-lg"
            >
                {#if syncStatus.status === "syncing"}
                    <svg class="animate-spin h-6 w-6" viewBox="0 0 24 24">
                        <circle
                            class="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            stroke-width="4"
                            fill="none"
                        />
                        <path
                            class="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                    </svg>
                    Syncing...
                {:else if hasExistingData}
                    <svg
                        class="w-6 h-6"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0020 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74A7.93 7.93 0 004 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"
                        />
                    </svg>
                    Check New Data
                {:else}
                    <svg
                        class="w-6 h-6"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0020 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74A7.93 7.93 0 004 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"
                        />
                    </svg>
                    Start Sync
                {/if}
            </button>
        {/if}
    </div>

    <!-- Export Section -->
    <div
        class="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-6"
    >
        <h2 class="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <svg
                class="w-6 h-6 text-green-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
            >
                <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                />
            </svg>
            Export
        </h2>
        <p class="text-gray-400 mb-4">
            Download all your synced data as a JSON backup file. This includes
            activities, routes, segments, gear, clubs, athlete profile, and
            statistics.
        </p>
        {#if exportMessage}
            <div
                class="mb-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg text-green-400 text-sm"
            >
                {exportMessage}
            </div>
        {/if}
        <button
            onclick={exportData}
            disabled={isExporting || summary.activitiesCount === 0}
            class="w-full md:w-auto px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
        >
            {#if isExporting}
                <svg class="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle
                        class="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        stroke-width="4"
                        fill="none"
                    />
                    <path
                        class="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                </svg>
                Preparing...
            {:else}
                <svg
                    class="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                    />
                </svg>
                Export Backup
            {/if}
        </button>
    </div>

    <!-- Clear Section -->
    <div
        class="bg-red-500/10 backdrop-blur-sm rounded-xl border border-red-500/30 p-6"
    >
        <h2 class="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <svg
                class="w-6 h-6 text-red-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
            >
                <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
            </svg>
            Clear
        </h2>
        <p class="text-gray-400 mb-4">
            Permanently delete all your synced data from this browser. This
            action cannot be undone. Make sure you have exported a backup first!
        </p>
        <button
            onclick={clearAllData}
            disabled={isClearing || summary.activitiesCount === 0}
            class="w-full md:w-auto px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors"
        >
            {#if isClearing}
                Clearing...
            {:else}
                Clear All Data
            {/if}
        </button>
    </div>

    <!-- Notes Section -->
    <div class="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-6">
        <h3 class="text-yellow-400 font-semibold mb-2 flex items-center gap-2">
            <svg
                class="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
            >
                <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
            </svg>
            Notes
        </h3>
        <ul class="text-gray-400 text-sm space-y-2 list-disc list-inside">
            <li>Your data is stored locally in your browser's IndexedDB</li>
            <li>Export regularly to backup your data</li>
            <li>Clearing browser data will delete your synced information</li>
            <li>Each browser/device has its own separate data</li>
            <li>
                Sync fetches activities, routes, segments, gear, clubs, stats,
                and zones from Strava
            </li>
        </ul>
    </div>
</div>
