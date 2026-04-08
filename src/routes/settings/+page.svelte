<script lang="ts">
    import { onMount } from "svelte";
    import { browser } from "$app/environment";
    import { stravaClient } from "$lib/client/strava-client";

    let isAuthenticated = false;
    let athlete: {
        firstname: string;
        lastname: string;
        profile: string;
    } | null = null;

    onMount(() => {
        if (!browser) return;

        // Check if user is authenticated
        const accessToken = localStorage.getItem("strava_access_token");
        const athleteData = localStorage.getItem("strava_athlete");

        if (accessToken && athleteData) {
            isAuthenticated = true;
            athlete = JSON.parse(athleteData);
        }
    });

    function handleDisconnect() {
        if (
            confirm(
                "Are you sure you want to disconnect? This will clear your tokens from this browser (synced data will remain in IndexedDB).",
            )
        ) {
            localStorage.removeItem("strava_access_token");
            localStorage.removeItem("strava_refresh_token");
            localStorage.removeItem("strava_token_expires_at");
            localStorage.removeItem("strava_athlete");
            isAuthenticated = false;
            athlete = null;
        }
    }
</script>

<svelte:head>
    <title>Settings - Strava Sync</title>
</svelte:head>

<div class="min-h-screen bg-gradient-to-br from-strava-black to-gray-900">
    <!-- Header -->
    <header
        class="border-b border-strava-gray/20 bg-strava-black/50 backdrop-blur-sm"
    >
        <div class="container mx-auto px-4 py-4">
            <div class="flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <a
                        href="/"
                        class="text-white hover:text-strava-orange transition-colors"
                    >
                        <svg
                            class="w-8 h-8"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.533 0 0 24h4.172"
                            />
                        </svg>
                    </a>
                    <h1 class="text-2xl font-bold text-white">Settings</h1>
                </div>
                <a
                    href="/"
                    class="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium transition-colors text-sm"
                >
                    ← Back to Home
                </a>
            </div>
        </div>
    </header>

    <!-- Main Content -->
    <main class="container mx-auto px-4 py-8">
        <div class="max-w-3xl mx-auto space-y-6">
            <!-- Connection Status -->
            <div
                class="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-6"
            >
                <h2
                    class="text-xl font-bold text-white mb-4 flex items-center gap-2"
                >
                    <svg
                        class="w-6 h-6 text-strava-orange"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.533 0 0 24h4.172"
                        />
                    </svg>
                    Connection Status
                </h2>

                {#if isAuthenticated}
                    <div class="flex items-center gap-4 mb-4">
                        <img
                            src={athlete?.profile || ""}
                            alt={athlete?.firstname || "Profile"}
                            class="w-16 h-16 rounded-full border-2 border-green-500"
                        />
                        <div>
                            <p class="text-green-400 font-semibold">
                                ✓ Connected to Strava
                            </p>
                            <p class="text-gray-300">
                                {athlete?.firstname}
                                {athlete?.lastname}
                            </p>
                        </div>
                    </div>
                    <button
                        onclick={handleDisconnect}
                        class="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                    >
                        Disconnect from Strava
                    </button>
                {:else}
                    <div class="mb-4">
                        <p class="text-gray-400 mb-4">
                            You are not currently connected to Strava. Connect
                            to sync your activities, routes, and other data to
                            your browser.
                        </p>
                    </div>
                    <a
                        href="/"
                        class="inline-block px-6 py-3 bg-strava-orange hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
                    >
                        Connect to Strava
                    </a>
                {/if}
            </div>

            <!-- How It Works -->
            <div
                class="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-6"
            >
                <h2
                    class="text-xl font-bold text-white mb-4 flex items-center gap-2"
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
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                    </svg>
                    How It Works
                </h2>
                <div class="text-gray-300 space-y-4">
                    <p>
                        This app uses a single Strava API application to allow
                        users to connect their own Strava accounts. When you
                        connect:
                    </p>
                    <ol
                        class="list-decimal list-inside space-y-2 text-gray-400"
                    >
                        <li>
                            You authorize the app to access your Strava data
                        </li>
                        <li>
                            OAuth tokens are stored in your browser's
                            localStorage
                        </li>
                        <li>
                            Your activities, routes, and stats are synced to
                            IndexedDB (your browser only)
                        </li>
                        <li>
                            All data stays on your device - nothing is stored on
                            our servers
                        </li>
                    </ol>
                </div>
            </div>

            <!-- Data Storage Info -->
            <div
                class="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-6"
            >
                <h2
                    class="text-xl font-bold text-white mb-4 flex items-center gap-2"
                >
                    <svg
                        class="w-6 h-6 text-green-400"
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
                    Data Storage
                </h2>
                <div class="text-gray-300 space-y-4">
                    <p>
                        <strong class="text-white"
                            >Where is my data stored?</strong
                        >
                        <br />
                        All your synced data is stored locally in your browser's IndexedDB.
                        It never leaves your device.
                    </p>
                    <p>
                        <strong class="text-white"
                            >What if I clear my browser data?</strong
                        >
                        <br />
                        Clearing browser data will delete your synced information.
                        Use the Export feature on the Data page to create backups.
                    </p>
                    <p>
                        <strong class="text-white"
                            >Can I use this on multiple devices?</strong
                        >
                        <br />
                        Yes! Just connect with Strava on each device. Each browser
                        has its own separate data storage.
                    </p>
                    <p>
                        <strong class="text-white"
                            >How do I backup my data?</strong
                        >
                        <br />
                        Go to the
                        <a
                            href="/data"
                            class="text-strava-orange hover:underline">Data</a
                        > page to export your data as a JSON backup file.
                    </p>
                </div>
            </div>

            <!-- Security Info -->
            <div
                class="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-6"
            >
                <h3
                    class="text-yellow-400 font-semibold mb-3 flex items-center gap-2"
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
                            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                    </svg>
                    Security & Privacy
                </h3>
                <ul class="text-gray-400 text-sm space-y-2">
                    <li>✓ OAuth tokens stored only in your browser</li>
                    <li>✓ No server-side storage of your personal data</li>
                    <li>✓ Direct API calls: Your Browser ↔ Strava</li>
                    <li>✓ HTTPS required for secure OAuth flow</li>
                    <li>✓ Tokens auto-refresh when expired</li>
                </ul>
            </div>
        </div>
    </main>

    <!-- Footer -->
    <footer class="border-t border-strava-gray/20 mt-12 py-6">
        <div class="container mx-auto px-4 text-center text-gray-400 text-sm">
            <p>Strava Sync • Your personal Strava data archive</p>
            <p class="mt-1">All data stored locally in your browser</p>
        </div>
    </footer>
</div>
