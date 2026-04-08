<script lang="ts">
    import { spring, tweened } from "svelte/motion";
    import { fade, slide } from "svelte/transition";
    import { cubicOut, cubicInOut, backOut } from "svelte/easing";
    import { page } from "$app/stores";

    interface SyncStatus {
        status: "idle" | "syncing" | "completed" | "error";
        message: string;
        progress: number;
        total: number;
        currentTask: string;
        lastSync?: string;
        activitiesCount?: number;
        routesCount?: number;
        segmentsCount?: number;
        gearCount?: number;
        syncDuration?: number;
        error?: string;
    }

    interface Athlete {
        id: number;
        firstname: string;
        lastname: string;
        profile: string;
    }

    let syncStatus: SyncStatus = $state({
        status: "idle",
        message: "",
        progress: 0,
        total: 0,
        currentTask: "",
    });

    let isAuthenticated = $state(false);
    let isAuthenticating = $state(false);
    let athlete: Athlete | null = $state(null);

    // Spring for magnetic button effect
    const buttonX = spring(0, { stiffness: 150, damping: 15 });
    const buttonY = spring(0, { stiffness: 150, damping: 15 });

    function handleMouseMove(event: MouseEvent) {
        const rect = (event.target as HTMLElement).getBoundingClientRect();
        buttonX.set(event.clientX - rect.left - rect.width / 2);
        buttonY.set(event.clientY - rect.top - rect.height / 2);
    }

    function handleMouseLeave() {
        buttonX.set(0);
        buttonY.set(0);
    }

    // Progress spring
    const progressSpring = spring(0, { stiffness: 80, damping: 15 });

    $effect(() => {
        progressSpring.set((syncStatus.progress / syncStatus.total) * 100 || 0);
    });

    async function checkAuthStatus() {
        try {
            const accessToken = localStorage.getItem("strava_access_token");
            const refreshToken = localStorage.getItem("strava_refresh_token");
            const expiresAt = localStorage.getItem("strava_token_expires_at");
            const athleteData = localStorage.getItem("strava_athlete");

            const now = Math.floor(Date.now() / 1000);

            if (
                accessToken &&
                expiresAt &&
                parseInt(expiresAt) > now &&
                athleteData
            ) {
                isAuthenticated = true;
                athlete = JSON.parse(athleteData);
                loadSyncStatus();
            } else if (refreshToken) {
                await refreshAccessToken();
            }

            const urlParams = new URLSearchParams(window.location.search);
            const code = urlParams.get("code");
            const error = urlParams.get("error");

            if (error) {
                console.error("Auth error:", error);
                window.history.replaceState({}, document.title, "/");
            } else if (code) {
                await exchangeCodeForToken(code);
            }
        } catch (error) {
            console.error("Auth check failed:", error);
        }
    }

    async function exchangeCodeForToken(code: string) {
        try {
            isAuthenticating = true;
            const response = await fetch("/api/auth/strava/callback", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code }),
            });

            const data = await response.json();

            if (data.access_token) {
                localStorage.setItem("strava_access_token", data.access_token);
                localStorage.setItem(
                    "strava_refresh_token",
                    data.refresh_token,
                );
                localStorage.setItem(
                    "strava_token_expires_at",
                    data.expires_at.toString(),
                );
                localStorage.setItem(
                    "strava_athlete",
                    JSON.stringify(data.athlete),
                );

                isAuthenticated = true;
                athlete = data.athlete;
                window.history.replaceState({}, document.title, "/home1");
            }
        } catch (error) {
            console.error("Token exchange failed:", error);
        } finally {
            isAuthenticating = false;
        }
    }

    async function refreshAccessToken() {
        try {
            const refreshToken = localStorage.getItem("strava_refresh_token");
            const response = await fetch("/api/auth/strava/refresh", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ refresh_token: refreshToken }),
            });

            const data = await response.json();

            if (data.access_token) {
                localStorage.setItem("strava_access_token", data.access_token);
                localStorage.setItem(
                    "strava_refresh_token",
                    data.refresh_token,
                );
                localStorage.setItem(
                    "strava_token_expires_at",
                    data.expires_at.toString(),
                );
                localStorage.setItem(
                    "strava_athlete",
                    JSON.stringify(data.athlete),
                );

                isAuthenticated = true;
                athlete = data.athlete;
            }
        } catch (error) {
            console.error("Token refresh failed:", error);
            localStorage.removeItem("strava_access_token");
            localStorage.removeItem("strava_refresh_token");
            localStorage.removeItem("strava_token_expires_at");
            localStorage.removeItem("strava_athlete");
        }
    }

    async function startAuth() {
        try {
            isAuthenticating = true;
            const response = await fetch("/api/auth/strava", {
                method: "POST",
            });
            const data = await response.json();
            if (data.auth_url) {
                window.location.href = data.auth_url;
            }
        } catch (error) {
            console.error("Auth start failed:", error);
        } finally {
            isAuthenticating = false;
        }
    }

    function handleLogout() {
        localStorage.removeItem("strava_access_token");
        localStorage.removeItem("strava_refresh_token");
        localStorage.removeItem("strava_token_expires_at");
        localStorage.removeItem("strava_athlete");
        localStorage.removeItem("strava_sync_status");

        isAuthenticated = false;
        athlete = null;
        syncStatus = {
            status: "idle",
            message: "",
            progress: 0,
            total: 0,
            currentTask: "",
        };
    }

    function loadSyncStatus() {
        const stored = localStorage.getItem("strava_sync_status");
        if (stored) {
            syncStatus = JSON.parse(stored);
        }
    }

    function saveSyncStatus() {
        localStorage.setItem("strava_sync_status", JSON.stringify(syncStatus));
    }

    async function startSync() {
        try {
            syncStatus = {
                status: "syncing",
                message: "Initializing sync...",
                progress: 0,
                total: 6,
                currentTask: "Preparing",
            };
            saveSyncStatus();

            const accessToken = localStorage.getItem("strava_access_token");
            const refreshToken = localStorage.getItem("strava_refresh_token");
            const expiresAt = localStorage.getItem("strava_token_expires_at");

            if (!accessToken) {
                throw new Error("No access token found");
            }

            const now = Math.floor(Date.now() / 1000);
            let token = accessToken;

            if (expiresAt && parseInt(expiresAt) < now + 300 && refreshToken) {
                syncStatus.currentTask = "Refreshing token...";
                saveSyncStatus();

                const refreshResponse = await fetch(
                    "/api/auth/strava/refresh",
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ refresh_token: refreshToken }),
                    },
                );

                const refreshData = await refreshResponse.json();
                token = refreshData.access_token;
                localStorage.setItem("strava_access_token", token);
            }

            const startTime = Date.now();

            // Fetch activities
            syncStatus.currentTask = "Fetching activities...";
            syncStatus.progress = 1;
            saveSyncStatus();
            const activities = await fetchAllActivities(token);

            // Fetch athlete profile
            syncStatus.currentTask = "Fetching profile...";
            syncStatus.progress = 2;
            saveSyncStatus();
            const athleteProfile = await fetchAthleteProfile(token);

            // Fetch routes
            syncStatus.currentTask = "Fetching routes...";
            syncStatus.progress = 3;
            saveSyncStatus();
            const routes = await fetchFromStrava(
                token,
                "https://www.strava.com/api/v3/routes",
            );

            // Fetch clubs
            syncStatus.currentTask = "Fetching clubs...";
            syncStatus.progress = 4;
            saveSyncStatus();
            const clubs = await fetchFromStrava(
                token,
                "https://www.strava.com/api/v3/athlete/clubs",
            );

            // Fetch segments
            syncStatus.currentTask = "Fetching segments...";
            syncStatus.progress = 5;
            saveSyncStatus();
            const segments = await fetchFromStrava(
                token,
                "https://www.strava.com/api/v3/segments/starred",
            );

            // Fetch stats
            syncStatus.currentTask = "Fetching stats...";
            syncStatus.progress = 6;
            saveSyncStatus();
            const stats = await fetchFromStrava(
                token,
                `https://www.strava.com/api/v3/athletes/${athlete?.id}/stats`,
            );

            // Fetch zones
            syncStatus.currentTask = "Fetching zones...";
            const zones = await fetchFromStrava(
                token,
                "https://www.strava.com/api/v3/athlete/zones",
            );

            const endTime = Date.now();
            const syncDuration = Math.round((endTime - startTime) / 1000);

            syncStatus = {
                status: "completed",
                message: "Sync completed",
                progress: syncStatus.total,
                total: syncStatus.total,
                currentTask: "Complete",
                lastSync: new Date().toISOString(),
                activitiesCount: activities.length,
                routesCount: routes?.length || 0,
                segmentsCount: segments?.length || 0,
                gearCount: athleteProfile?.bikes?.length || 0,
                syncDuration,
            };
            saveSyncStatus();
        } catch (error) {
            console.error("Sync failed:", error);
            syncStatus = {
                ...syncStatus,
                status: "error",
                message: error instanceof Error ? error.message : "Sync failed",
                error: error instanceof Error ? error.message : "Unknown error",
            };
            saveSyncStatus();
        }
    }

    async function fetchFromStrava(
        token: string,
        url: string,
        params: Record<string, string> = {},
    ) {
        const searchParams = new URLSearchParams(params);
        const fullUrl = `${url}${searchParams.toString() ? `?${searchParams}` : ""}`;

        const response = await fetch(fullUrl, {
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
            },
        });

        if (!response.ok) {
            throw new Error(`Strava API error: ${response.status}`);
        }

        return await response.json();
    }

    async function fetchAllActivities(token: string) {
        const allActivities = [];
        let page = 1;
        const perPage = 200;

        while (true) {
            const activities = await fetchFromStrava(
                token,
                "https://www.strava.com/api/v3/athlete/activities",
                {
                    per_page: perPage.toString(),
                    page: page.toString(),
                },
            );

            if (activities.length === 0) break;

            allActivities.push(...activities);
            page++;
        }

        return allActivities;
    }

    async function fetchAthleteProfile(token: string) {
        return await fetchFromStrava(
            token,
            "https://www.strava.com/api/v3/athlete",
        );
    }

    // Card visibility tracking for staggered animations
    let cardVisibility = $state([
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
    ]);

    $effect(() => {
        if (isAuthenticated) {
            cardVisibility.forEach((_, i) => {
                setTimeout(() => {
                    cardVisibility[i] = true;
                }, i * 100);
            });
        }
    });

    $effect(() => {
        checkAuthStatus();
    });
</script>

<svelte:head>
    <title>Dashboard - Strava Sync</title>
</svelte:head>

<div
    class="min-h-[100dvh] bg-gradient-to-br from-strava-black via-gray-900 to-black"
>
    <!-- Subtle grain overlay -->
    <div
        class="fixed inset-0 z-50 pointer-events-none opacity-[0.03]"
        style="background-image: url('data:image/svg+xml,%3Csvg viewBox=%220 0 400 400%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E');"
    ></div>

    <main class="relative z-10 container mx-auto px-4 py-8 max-w-[1400px]">
        {#if !isAuthenticated}
            <!-- Auth State - Split Screen Layout -->
            <div class="min-h-[80dvh] flex items-center">
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 w-full">
                    <!-- Left: Content -->
                    <div class="flex flex-col justify-center">
                        <div
                            in:slide={{
                                axis: "x",
                                duration: 600,
                                easing: cubicOut,
                            }}
                        >
                            <div
                                class="inline-flex items-center gap-2 px-4 py-2 bg-white/5 backdrop-blur-sm border border-white/10 rounded-full mb-6"
                            >
                                <div
                                    class="w-2 h-2 bg-strava-orange rounded-full animate-pulse"
                                ></div>
                                <span class="text-gray-400 text-sm font-medium"
                                    >Secure Browser Sync</span
                                >
                            </div>

                            <h1
                                class="text-5xl md:text-7xl font-bold text-white mb-6 tracking-tighter leading-none"
                            >
                                Your Strava Data,
                                <br />
                                <span
                                    class="text-transparent bg-clip-text bg-gradient-to-r from-strava-orange to-orange-500"
                                >
                                    Your Control
                                </span>
                            </h1>

                            <p
                                class="text-lg text-gray-400 mb-8 max-w-[50ch] leading-relaxed"
                            >
                                Sync all your activities, routes, and
                                performance data directly to your browser's
                                IndexedDB. Private, fast, and always accessible.
                            </p>

                            <button
                                onmousemove={handleMouseMove}
                                onmouseleave={handleMouseLeave}
                                onclick={startAuth}
                                disabled={isAuthenticating}
                                class="group relative bg-strava-orange hover:bg-orange-600 disabled:bg-gray-700 text-white font-semibold py-4 px-8 rounded-2xl transition-colors flex items-center gap-4 text-lg overflow-hidden"
                                style="transform: translate({$buttonX *
                                    0.08}px, {$buttonY * 0.08}px);"
                            >
                                <div
                                    class="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
                                    style="transform: translate({$buttonX *
                                        0.1}px, {$buttonY * 0.1}px);"
                                />
                                {#if isAuthenticating}
                                    <svg
                                        class="animate-spin h-6 w-6"
                                        viewBox="0 0 24 24"
                                    >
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
                                    Connecting...
                                {:else}
                                    <svg
                                        class="w-6 h-6"
                                        fill="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.533 0 0 24h4.172"
                                        />
                                    </svg>
                                    Connect with Strava
                                    <svg
                                        class="w-5 h-5 ml-auto transition-transform group-hover:translate-x-1"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            stroke-linecap="round"
                                            stroke-linejoin="round"
                                            stroke-width="2"
                                            d="M17 8l4 4m0 0l-4 4m4-4H3"
                                        />
                                    </svg>
                                {/if}
                            </button>

                            <div
                                class="mt-8 flex items-center gap-6 text-sm text-gray-500"
                            >
                                <div class="flex items-center gap-2">
                                    <svg
                                        class="w-5 h-5 text-emerald-500"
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
                                    <span>No server storage</span>
                                </div>
                                <div class="flex items-center gap-2">
                                    <svg
                                        class="w-5 h-5 text-emerald-500"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            stroke-linecap="round"
                                            stroke-linejoin="round"
                                            stroke-width="2"
                                            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                                        />
                                    </svg>
                                    <span>Encrypted locally</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Right: Visual -->
                    <div class="hidden lg:flex items-center justify-center">
                        <div
                            in:fade={{ duration: 800, delay: 200 }}
                            class="relative"
                        >
                            <div
                                class="w-[400px] h-[500px] bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm border border-white/10 rounded-[2.5rem] p-8 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.3)]"
                            >
                                <div class="space-y-4">
                                    <div
                                        class="h-4 bg-gradient-to-r from-strava-orange/30 to-orange-500/30 rounded-full w-3/4"
                                        style="animation: pulse 2s ease-in-out infinite"
                                    />
                                    <div
                                        class="h-32 bg-gradient-to-r from-white/5 via-white/10 to-white/5 rounded-2xl relative overflow-hidden"
                                        style="animation: shimmer 2s linear infinite"
                                    >
                                        <div
                                            class="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                                            style="transform: skewX(-20deg)"
                                        ></div>
                                    </div>
                                    <div class="grid grid-cols-2 gap-3">
                                        <div
                                            class="h-20 bg-white/5 border border-white/10 rounded-2xl"
                                            style="animation: float 3s ease-in-out infinite"
                                        />
                                        <div
                                            class="h-20 bg-white/5 border border-white/10 rounded-2xl"
                                            style="animation: float 3s ease-in-out infinite 0.5s"
                                        />
                                    </div>
                                    <div
                                        class="flex items-center gap-3 pt-4 border-t border-white/10"
                                    >
                                        <div
                                            class="w-10 h-10 bg-strava-orange rounded-full flex items-center justify-center"
                                        >
                                            <svg
                                                class="w-6 h-6 text-white"
                                                fill="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.533 0 0 24h4.172"
                                                />
                                            </svg>
                                        </div>
                                        <div class="flex-1">
                                            <div
                                                class="h-3 bg-white/10 rounded-full w-1/2 mb-2"
                                            ></div>
                                            <div
                                                class="h-2 bg-white/5 rounded-full w-1/3"
                                            ></div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Floating badges -->
                            <div
                                class="absolute -top-4 -right-4 bg-white/10 backdrop-blur-sm border border-white/20 px-4 py-2 rounded-full"
                                style="animation: float 3s ease-in-out infinite 0.3s"
                            >
                                <span class="text-white text-sm font-medium"
                                    >IndexedDB</span
                                >
                            </div>

                            <div
                                class="absolute -bottom-4 -left-4 bg-strava-orange/20 backdrop-blur-sm border border-strava-orange/30 px-4 py-2 rounded-full"
                                style="animation: float 3s ease-in-out infinite 0.7s"
                            >
                                <span
                                    class="text-strava-orange text-sm font-medium"
                                    >Real-time Sync</span
                                >
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        {:else}
            <!-- Dashboard State - Bento Grid -->
            <div class="space-y-8">
                <!-- Header Row -->
                <div
                    in:slide={{ axis: "y", duration: 500, easing: cubicOut }}
                    class="flex items-center justify-between mb-8"
                >
                    <div>
                        <h1
                            class="text-4xl font-bold text-white tracking-tight mb-2"
                        >
                            Welcome back, {athlete?.firstname}
                        </h1>
                        <p class="text-gray-400">
                            Your personal Strava data archive
                        </p>
                    </div>
                    {#if athlete}
                        <div class="flex items-center gap-4">
                            <img
                                src={athlete.profile}
                                alt={athlete.firstname}
                                class="w-12 h-12 rounded-full border-2 border-strava-orange"
                            />
                            <button
                                onclick={handleLogout}
                                class="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-medium transition-colors"
                            >
                                Disconnect
                            </button>
                        </div>
                    {/if}
                </div>

                <!-- Bento Grid -->
                <div
                    class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 auto-rows-[180px]"
                >
                    <!-- Card 1: Sync Status (Large) -->
                    {#if cardVisibility[0]}
                        <div
                            in:slide={{
                                axis: "y",
                                duration: 500,
                                easing: cubicOut,
                                delay: 0,
                            }}
                            class="md:col-span-2 lg:col-span-2 row-span-2 bg-white/5 backdrop-blur-sm border border-white/10 rounded-[2.5rem] p-8 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] relative overflow-hidden group"
                        >
                            <div
                                class="absolute top-0 right-0 w-32 h-32 bg-strava-orange/10 rounded-full blur-3xl group-hover:bg-strava-orange/20 transition-colors"
                            ></div>

                            <div class="relative z-10 h-full flex flex-col">
                                <div class="flex items-center gap-3 mb-6">
                                    <div
                                        class="w-10 h-10 bg-strava-orange rounded-2xl flex items-center justify-center"
                                    >
                                        <svg
                                            class="w-6 h-6 text-white"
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
                                    </div>
                                    <h2
                                        class="text-xl font-semibold text-white"
                                    >
                                        Sync Status
                                    </h2>
                                </div>

                                <div
                                    class="flex-1 flex flex-col justify-center"
                                >
                                    {#if syncStatus.status === "idle"}
                                        <div
                                            in:fade={{ duration: 300 }}
                                            class="text-center"
                                        >
                                            <div class="text-5xl mb-4">
                                                <svg
                                                    class="w-16 h-16 mx-auto text-gray-400"
                                                    fill="none"
                                                    viewBox="0 0 24 24"
                                                    stroke="currentColor"
                                                >
                                                    <path
                                                        stroke-linecap="round"
                                                        stroke-linejoin="round"
                                                        stroke-width="1.5"
                                                        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                                                    />
                                                </svg>
                                            </div>
                                            <p
                                                class="text-gray-300 text-lg mb-2"
                                            >
                                                Ready to sync your data
                                            </p>
                                            {#if syncStatus.lastSync}
                                                <p
                                                    class="text-gray-500 text-sm"
                                                >
                                                    Last sync: {new Date(
                                                        syncStatus.lastSync,
                                                    ).toLocaleDateString()}
                                                </p>
                                            {/if}
                                        </div>
                                    {:else if syncStatus.status === "syncing"}
                                        <div class="space-y-4">
                                            <div
                                                class="flex justify-between text-sm"
                                            >
                                                <span class="text-gray-300"
                                                    >{syncStatus.currentTask}</span
                                                >
                                                <span
                                                    class="text-white font-mono"
                                                    >{Math.round(
                                                        (syncStatus.progress /
                                                            syncStatus.total) *
                                                            100,
                                                    )}%</span
                                                >
                                            </div>
                                            <div
                                                class="w-full bg-gray-800 rounded-full h-3 overflow-hidden"
                                            >
                                                <div
                                                    class="bg-gradient-to-r from-strava-orange to-orange-500 h-full rounded-full"
                                                    style="width: {$progressSpring}%"
                                                />
                                            </div>
                                            <p
                                                class="text-strava-orange text-sm flex items-center gap-2"
                                            >
                                                <svg
                                                    class="animate-spin h-4 w-4"
                                                    viewBox="0 0 24 24"
                                                >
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
                                        </div>
                                    {:else if syncStatus.status === "completed"}
                                        <div
                                            in:fade={{ duration: 300 }}
                                            class="text-center"
                                        >
                                            <div class="text-5xl mb-4">
                                                <svg
                                                    class="w-16 h-16 mx-auto text-emerald-500"
                                                    fill="none"
                                                    viewBox="0 0 24 24"
                                                    stroke="currentColor"
                                                >
                                                    <path
                                                        stroke-linecap="round"
                                                        stroke-linejoin="round"
                                                        stroke-width="1.5"
                                                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                                                    />
                                                </svg>
                                            </div>
                                            <p
                                                class="text-emerald-400 text-lg font-semibold mb-2"
                                            >
                                                Sync completed!
                                            </p>
                                            {#if syncStatus.activitiesCount}
                                                <p
                                                    class="text-gray-400 text-sm"
                                                >
                                                    {syncStatus.activitiesCount} activities
                                                    synced
                                                </p>
                                            {/if}
                                            {#if syncStatus.syncDuration}
                                                <p
                                                    class="text-gray-500 text-xs mt-2"
                                                >
                                                    Completed in {syncStatus.syncDuration}s
                                                </p>
                                            {/if}
                                        </div>
                                    {:else if syncStatus.status === "error"}
                                        <div class="text-center">
                                            <div class="text-5xl mb-4">
                                                <svg
                                                    class="w-16 h-16 mx-auto text-red-500"
                                                    fill="none"
                                                    viewBox="0 0 24 24"
                                                    stroke="currentColor"
                                                >
                                                    <path
                                                        stroke-linecap="round"
                                                        stroke-linejoin="round"
                                                        stroke-width="1.5"
                                                        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                                    />
                                                </svg>
                                            </div>
                                            <p class="text-red-400 text-lg">
                                                {syncStatus.error ||
                                                    syncStatus.message}
                                            </p>
                                        </div>
                                    {/if}
                                </div>

                                <button
                                    onclick={startSync}
                                    disabled={syncStatus.status === "syncing"}
                                    class="mt-6 w-full bg-strava-orange hover:bg-orange-600 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-semibold py-4 px-6 rounded-2xl transition-colors flex items-center justify-center gap-3 active:scale-[0.98]"
                                >
                                    {#if syncStatus.status === "syncing"}
                                        <svg
                                            class="animate-spin h-5 w-5"
                                            viewBox="0 0 24 24"
                                        >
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
                                                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                            />
                                        </svg>
                                        Start Sync
                                    {/if}
                                </button>
                            </div>
                        </div>
                    {/if}

                    <!-- Card 2: Activities Count -->
                    {#if cardVisibility[1]}
                        <div
                            in:slide={{
                                axis: "y",
                                duration: 500,
                                easing: cubicOut,
                                delay: 100,
                            }}
                            class="bg-white/5 backdrop-blur-sm border border-white/10 rounded-[2.5rem] p-6 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] group hover:bg-white/[0.07] transition-colors"
                        >
                            <div class="h-full flex flex-col justify-between">
                                <div class="flex items-start justify-between">
                                    <div
                                        class="w-10 h-10 bg-blue-500/20 rounded-2xl flex items-center justify-center"
                                    >
                                        <svg
                                            class="w-6 h-6 text-blue-400"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                stroke-linecap="round"
                                                stroke-linejoin="round"
                                                stroke-width="2"
                                                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                                            />
                                        </svg>
                                    </div>
                                    <div
                                        class="w-2 h-2 bg-blue-400 rounded-full animate-pulse"
                                    />
                                </div>
                                <div>
                                    <p class="text-gray-400 text-sm mb-1">
                                        Activities
                                    </p>
                                    <p
                                        class="text-4xl font-bold text-white font-mono"
                                    >
                                        {syncStatus.activitiesCount || 0}
                                    </p>
                                </div>
                            </div>
                        </div>
                    {/if}

                    <!-- Card 3: Routes -->
                    {#if cardVisibility[2]}
                        <div
                            in:slide={{
                                axis: "y",
                                duration: 500,
                                easing: cubicOut,
                                delay: 200,
                            }}
                            class="bg-white/5 backdrop-blur-sm border border-white/10 rounded-[2.5rem] p-6 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] group hover:bg-white/[0.07] transition-colors"
                        >
                            <div class="h-full flex flex-col justify-between">
                                <div class="flex items-start justify-between">
                                    <div
                                        class="w-10 h-10 bg-emerald-500/20 rounded-2xl flex items-center justify-center"
                                    >
                                        <svg
                                            class="w-6 h-6 text-emerald-400"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                stroke-linecap="round"
                                                stroke-linejoin="round"
                                                stroke-width="2"
                                                d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                                            />
                                        </svg>
                                    </div>
                                    <div
                                        class="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"
                                        style="animation-delay: 0.2s"
                                    />
                                </div>
                                <div>
                                    <p class="text-gray-400 text-sm mb-1">
                                        Routes
                                    </p>
                                    <p
                                        class="text-4xl font-bold text-white font-mono"
                                    >
                                        {syncStatus.routesCount || 0}
                                    </p>
                                </div>
                            </div>
                        </div>
                    {/if}

                    <!-- Card 4: Segments -->
                    {#if cardVisibility[3]}
                        <div
                            in:slide={{
                                axis: "y",
                                duration: 500,
                                easing: cubicOut,
                                delay: 300,
                            }}
                            class="bg-white/5 backdrop-blur-sm border border-white/10 rounded-[2.5rem] p-6 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] group hover:bg-white/[0.07] transition-colors"
                        >
                            <div class="h-full flex flex-col justify-between">
                                <div class="flex items-start justify-between">
                                    <div
                                        class="w-10 h-10 bg-purple-500/20 rounded-2xl flex items-center justify-center"
                                    >
                                        <svg
                                            class="w-6 h-6 text-purple-400"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                stroke-linecap="round"
                                                stroke-linejoin="round"
                                                stroke-width="2"
                                                d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                                            />
                                        </svg>
                                    </div>
                                    <div
                                        class="w-2 h-2 bg-purple-400 rounded-full animate-pulse"
                                        style="animation-delay: 0.4s"
                                    />
                                </div>
                                <div>
                                    <p class="text-gray-400 text-sm mb-1">
                                        Segments
                                    </p>
                                    <p
                                        class="text-4xl font-bold text-white font-mono"
                                    >
                                        {syncStatus.segmentsCount || 0}
                                    </p>
                                </div>
                            </div>
                        </div>
                    {/if}

                    <!-- Card 5: Gear -->
                    {#if cardVisibility[4]}
                        <div
                            in:slide={{
                                axis: "y",
                                duration: 500,
                                easing: cubicOut,
                                delay: 400,
                            }}
                            class="bg-white/5 backdrop-blur-sm border border-white/10 rounded-[2.5rem] p-6 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] group hover:bg-white/[0.07] transition-colors"
                        >
                            <div class="h-full flex flex-col justify-between">
                                <div class="flex items-start justify-between">
                                    <div
                                        class="w-10 h-10 bg-orange-500/20 rounded-2xl flex items-center justify-center"
                                    >
                                        <svg
                                            class="w-6 h-6 text-orange-400"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                stroke-linecap="round"
                                                stroke-linejoin="round"
                                                stroke-width="2"
                                                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                                            />
                                            <path
                                                stroke-linecap="round"
                                                stroke-linejoin="round"
                                                stroke-width="2"
                                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                            />
                                        </svg>
                                    </div>
                                    <div
                                        class="w-2 h-2 bg-orange-400 rounded-full animate-pulse"
                                        style="animation-delay: 0.6s"
                                    />
                                </div>
                                <div>
                                    <p class="text-gray-400 text-sm mb-1">
                                        Gear
                                    </p>
                                    <p
                                        class="text-4xl font-bold text-white font-mono"
                                    >
                                        {syncStatus.gearCount || 0}
                                    </p>
                                </div>
                            </div>
                        </div>
                    {/if}

                    <!-- Card 6: Quick Actions (Wide) -->
                    {#if cardVisibility[5]}
                        <div
                            in:slide={{
                                axis: "y",
                                duration: 500,
                                easing: cubicOut,
                                delay: 500,
                            }}
                            class="md:col-span-2 lg:col-span-2 bg-white/5 backdrop-blur-sm border border-white/10 rounded-[2.5rem] p-6 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)]"
                        >
                            <div class="h-full flex flex-col">
                                <h3
                                    class="text-white font-semibold mb-4 flex items-center gap-2"
                                >
                                    <svg
                                        class="w-5 h-5 text-gray-400"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            stroke-linecap="round"
                                            stroke-linejoin="round"
                                            stroke-width="2"
                                            d="M13 10V3L4 14h7v7l9-11h-7z"
                                        />
                                    </svg>
                                    Quick Actions
                                </h3>
                                <div class="grid grid-cols-2 gap-3 flex-1">
                                    <a
                                        href="/activities"
                                        class="group flex items-center gap-3 px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl transition-colors"
                                    >
                                        <div
                                            class="w-10 h-10 bg-strava-orange/20 rounded-xl flex items-center justify-center group-hover:bg-strava-orange/30 transition-colors"
                                        >
                                            <svg
                                                class="w-5 h-5 text-strava-orange"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path
                                                    stroke-linecap="round"
                                                    stroke-linejoin="round"
                                                    stroke-width="2"
                                                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                                                />
                                            </svg>
                                        </div>
                                        <div>
                                            <p
                                                class="text-white font-medium text-sm"
                                            >
                                                Activities
                                            </p>
                                            <p class="text-gray-500 text-xs">
                                                View all synced
                                            </p>
                                        </div>
                                        <svg
                                            class="w-4 h-4 text-gray-500 ml-auto group-hover:translate-x-1 transition-transform"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                stroke-linecap="round"
                                                stroke-linejoin="round"
                                                stroke-width="2"
                                                d="M9 5l7 7-7 7"
                                            />
                                        </svg>
                                    </a>
                                    <a
                                        href="/data"
                                        class="group flex items-center gap-3 px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl transition-colors"
                                    >
                                        <div
                                            class="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center group-hover:bg-blue-500/30 transition-colors"
                                        >
                                            <svg
                                                class="w-5 h-5 text-blue-400"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path
                                                    stroke-linecap="round"
                                                    stroke-linejoin="round"
                                                    stroke-width="2"
                                                    d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4"
                                                />
                                            </svg>
                                        </div>
                                        <div>
                                            <p
                                                class="text-white font-medium text-sm"
                                            >
                                                Data
                                            </p>
                                            <p class="text-gray-500 text-xs">
                                                Manage storage
                                            </p>
                                        </div>
                                        <svg
                                            class="w-4 h-4 text-gray-500 ml-auto group-hover:translate-x-1 transition-transform"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                stroke-linecap="round"
                                                stroke-linejoin="round"
                                                stroke-width="2"
                                                d="M9 5l7 7-7 7"
                                            />
                                        </svg>
                                    </a>
                                </div>
                            </div>
                        </div>
                    {/if}

                    <!-- Card 7: Last Sync (Tall) -->
                    {#if cardVisibility[6]}
                        <div
                            in:slide={{
                                axis: "y",
                                duration: 500,
                                easing: cubicOut,
                                delay: 600,
                            }}
                            class="row-span-2 bg-gradient-to-br from-strava-orange/10 to-orange-500/10 backdrop-blur-sm border border-strava-orange/20 rounded-[2.5rem] p-6 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)]"
                        >
                            <div class="h-full flex flex-col">
                                <div class="flex items-center gap-2 mb-4">
                                    <div
                                        class="w-2 h-2 bg-strava-orange rounded-full animate-pulse"
                                    />
                                    <h3 class="text-white font-semibold">
                                        Last Sync
                                    </h3>
                                </div>

                                {#if syncStatus.lastSync}
                                    <div
                                        in:fade={{ duration: 300, delay: 100 }}
                                        class="flex-1 flex flex-col justify-center"
                                    >
                                        <p
                                            class="text-3xl font-bold text-white font-mono mb-2"
                                        >
                                            {new Date(
                                                syncStatus.lastSync,
                                            ).toLocaleDateString(undefined, {
                                                month: "short",
                                                day: "numeric",
                                            })}
                                        </p>
                                        <p class="text-gray-400 text-sm">
                                            {new Date(
                                                syncStatus.lastSync,
                                            ).toLocaleTimeString(undefined, {
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            })}
                                        </p>

                                        {#if syncStatus.syncDuration}
                                            <div
                                                class="mt-6 pt-6 border-t border-white/10"
                                            >
                                                <p
                                                    class="text-gray-500 text-xs mb-2"
                                                >
                                                    Sync Duration
                                                </p>
                                                <p
                                                    class="text-2xl font-bold text-white font-mono"
                                                >
                                                    {syncStatus.syncDuration}s
                                                </p>
                                            </div>
                                        {/if}
                                    </div>
                                {:else}
                                    <div
                                        class="flex-1 flex flex-col justify-center text-center"
                                    >
                                        <svg
                                            class="w-12 h-12 mx-auto text-gray-500 mb-3"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                stroke-linecap="round"
                                                stroke-linejoin="round"
                                                stroke-width="1.5"
                                                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                                            />
                                        </svg>
                                        <p class="text-gray-500 text-sm">
                                            No sync yet
                                        </p>
                                    </div>
                                {/if}
                            </div>
                        </div>
                    {/if}

                    <!-- Card 8: Activity Feed (Wide - Intelligent List with animations) -->
                    {#if cardVisibility[7]}
                        <div
                            in:slide={{
                                axis: "y",
                                duration: 500,
                                easing: cubicOut,
                                delay: 700,
                            }}
                            class="md:col-span-2 lg:col-span-2 bg-white/5 backdrop-blur-sm border border-white/10 rounded-[2.5rem] p-6 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] overflow-hidden"
                        >
                            <div class="h-full flex flex-col">
                                <h3
                                    class="text-white font-semibold mb-4 flex items-center gap-2"
                                >
                                    <svg
                                        class="w-5 h-5 text-gray-400"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            stroke-linecap="round"
                                            stroke-linejoin="round"
                                            stroke-width="2"
                                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                                        />
                                    </svg>
                                    Recent Activity
                                </h3>

                                <div class="flex-1 overflow-hidden">
                                    {#if syncStatus.activitiesCount && syncStatus.activitiesCount > 0}
                                        <div class="space-y-2">
                                            {#each Array(Math.min(3, syncStatus.activitiesCount)) as _, i}
                                                <div
                                                    in:slide={{
                                                        axis: "x",
                                                        duration: 300,
                                                        easing: cubicOut,
                                                        delay: i * 100,
                                                    }}
                                                    class="flex items-center gap-3 px-3 py-2 bg-white/5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
                                                >
                                                    <div
                                                        class="w-8 h-8 bg-gradient-to-br from-strava-orange to-orange-500 rounded-lg flex items-center justify-center"
                                                    >
                                                        <svg
                                                            class="w-4 h-4 text-white"
                                                            fill="none"
                                                            viewBox="0 0 24 24"
                                                            stroke="currentColor"
                                                        >
                                                            <path
                                                                stroke-linecap="round"
                                                                stroke-linejoin="round"
                                                                stroke-width="2"
                                                                d="M13 10V3L4 14h7v7l9-11h-7z"
                                                            />
                                                        </svg>
                                                    </div>
                                                    <div class="flex-1 min-w-0">
                                                        <p
                                                            class="text-white text-sm font-medium truncate"
                                                        >
                                                            Activity #{syncStatus.activitiesCount -
                                                                i}
                                                        </p>
                                                        <p
                                                            class="text-gray-500 text-xs"
                                                        >
                                                            Synced recently
                                                        </p>
                                                    </div>
                                                    <svg
                                                        class="w-4 h-4 text-gray-500"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        stroke="currentColor"
                                                    >
                                                        <path
                                                            stroke-linecap="round"
                                                            stroke-linejoin="round"
                                                            stroke-width="2"
                                                            d="M9 5l7 7-7 7"
                                                        />
                                                    </svg>
                                                </div>
                                            {/each}
                                        </div>
                                    {:else}
                                        <div
                                            class="h-full flex flex-col items-center justify-center text-center"
                                        >
                                            <svg
                                                class="w-12 h-12 text-gray-600 mb-3"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path
                                                    stroke-linecap="round"
                                                    stroke-linejoin="round"
                                                    stroke-width="1.5"
                                                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                                                />
                                            </svg>
                                            <p class="text-gray-500 text-sm">
                                                No activities synced yet
                                            </p>
                                            <p
                                                class="text-gray-600 text-xs mt-1"
                                            >
                                                Start a sync to see your data
                                            </p>
                                        </div>
                                    {/if}
                                </div>
                            </div>
                        </div>
                    {/if}
                </div>

                <!-- Navigation Links -->
                <div
                    in:slide={{
                        axis: "y",
                        duration: 500,
                        easing: cubicOut,
                        delay: 800,
                    }}
                    class="flex flex-wrap gap-4 pt-8 border-t border-white/10"
                >
                    <a
                        href="/activities"
                        class="inline-flex items-center gap-2 px-5 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white font-medium transition-colors"
                    >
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
                                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                            />
                        </svg>
                        View All Activities
                    </a>
                    <a
                        href="/data"
                        class="inline-flex items-center gap-2 px-5 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white font-medium transition-colors"
                    >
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
                                d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4"
                            />
                        </svg>
                        Manage Data
                    </a>
                    <a
                        href="/settings"
                        class="inline-flex items-center gap-2 px-5 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white font-medium transition-colors"
                    >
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
                                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                            />
                            <path
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                stroke-width="2"
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                        </svg>
                        Settings
                    </a>
                </div>
            </div>
        {/if}
    </main>

    <style>
        @keyframes pulse {
            0%,
            100% {
                transform: scale(1);
            }
            50% {
                transform: scale(1.02);
            }
        }

        @keyframes shimmer {
            0% {
                transform: translateX(-100%) skewX(-20deg);
            }
            100% {
                transform: translateX(100%) skewX(-20deg);
            }
        }

        @keyframes float {
            0%,
            100% {
                transform: translateY(0);
            }
            50% {
                transform: translateY(-8px);
            }
        }
    </style>
</div>
