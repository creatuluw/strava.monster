<svelte:head>
    <title>Strava Sync - Dashboard</title>
</svelte:head>

<div class="max-w-4xl mx-auto">
    <div class="text-center py-20">
        <div
            class="w-20 h-20 bg-strava-orange rounded-2xl flex items-center justify-center mx-auto mb-6"
        >
            <svg
                class="w-12 h-12 text-white"
                fill="currentColor"
                viewBox="0 0 24 24"
            >
                <path
                    d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.533 0 0 24h4.172"
                />
            </svg>
        </div>
        <h1 class="text-4xl font-bold text-white mb-4">Strava Sync</h1>
        <p class="text-gray-400 text-lg mb-8">
            Your personal Strava data archive
        </p>
        <div class="flex items-center justify-center gap-4">
            <a
                href="/activities"
                class="px-6 py-3 bg-strava-orange hover:bg-orange-600 text-white font-semibold rounded-lg transition-colors"
            >
                View Activities
            </a>
            <a
                href="/data"
                class="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-lg transition-colors"
            >
                Manage Data
            </a>
        </div>
    </div>
</div>
