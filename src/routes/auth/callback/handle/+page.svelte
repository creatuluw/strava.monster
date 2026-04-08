<script lang="ts">
    import { onMount } from "svelte";
    import { browser } from "$app/environment";
    import { goto } from "$app/navigation";

    let status: "processing" | "success" | "error" = "processing";
    let message = "Processing authentication...";
    let error = "";

    onMount(() => {
        if (!browser) return;

        try {
            // Get token data from URL hash (sent by server)
            const hash = window.location.hash.slice(1);
            if (!hash) {
                throw new Error("No token data received");
            }

            // Decode base64 token data
            const tokenData = JSON.parse(atob(hash));

            if (
                !tokenData.access_token ||
                !tokenData.refresh_token ||
                !tokenData.expires_at
            ) {
                throw new Error("Invalid token data");
            }

            // Store tokens in localStorage
            localStorage.setItem("strava_access_token", tokenData.access_token);
            localStorage.setItem(
                "strava_refresh_token",
                tokenData.refresh_token,
            );
            localStorage.setItem(
                "strava_token_expires_at",
                tokenData.expires_at.toString(),
            );

            // Store athlete info
            if (tokenData.athlete) {
                localStorage.setItem(
                    "strava_athlete",
                    JSON.stringify(tokenData.athlete),
                );
            }

            // Clear hash from URL
            window.history.replaceState(
                {},
                document.title,
                window.location.pathname,
            );

            status = "success";
            message = "Authentication successful! Redirecting...";

            // Redirect to home page
            setTimeout(() => {
                goto("/?auth_success=true");
            }, 1500);
        } catch (err) {
            status = "error";
            message = "Failed to complete authentication";
            error = err instanceof Error ? err.message : "Unknown error";
            console.error("Auth callback error:", err);
        }
    });
</script>

<svelte:head>
    <title>Authenticating - Strava Sync</title>
</svelte:head>

<div
    class="min-h-screen bg-gradient-to-br from-strava-black to-gray-900 flex items-center justify-center p-4"
>
    <div
        class="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-8 max-w-md w-full text-center"
    >
        {#if status === "processing"}
            <div
                class="w-20 h-20 bg-strava-orange rounded-2xl flex items-center justify-center mx-auto mb-6"
            >
                <svg
                    class="animate-spin h-12 w-12 text-white"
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
            </div>
            <h1 class="text-2xl font-bold text-white mb-4">
                Connecting to Strava
            </h1>
            <p class="text-gray-400">{message}</p>
        {:else if status === "success"}
            <div
                class="w-20 h-20 bg-green-500 rounded-2xl flex items-center justify-center mx-auto mb-6"
            >
                <svg
                    class="h-12 w-12 text-white"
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
            </div>
            <h1 class="text-2xl font-bold text-white mb-4">Connected!</h1>
            <p class="text-gray-400">{message}</p>
        {:else if status === "error"}
            <div
                class="w-20 h-20 bg-red-500 rounded-2xl flex items-center justify-center mx-auto mb-6"
            >
                <svg
                    class="h-12 w-12 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M6 18L18 6M6 6l12 12"
                    />
                </svg>
            </div>
            <h1 class="text-2xl font-bold text-white mb-4">
                Authentication Failed
            </h1>
            <p class="text-gray-400 mb-2">{message}</p>
            {#if error}
                <p class="text-red-400 text-sm bg-red-500/10 rounded-lg p-3">
                    {error}
                </p>
            {/if}
            <a
                href="/"
                class="mt-6 inline-block px-6 py-2 bg-strava-orange hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
            >
                Go Back Home
            </a>
        {/if}
    </div>
</div>
