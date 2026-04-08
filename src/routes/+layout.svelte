<script lang="ts">
    import "../app.css";
    import { page } from "$app/stores";
</script>

<div class="min-h-screen bg-gradient-to-br from-strava-black to-gray-900">
    <header
        class="border-b border-strava-gray/20 bg-strava-black/50 backdrop-blur-sm sticky top-0 z-50"
    >
        <div class="container mx-auto px-4 py-4">
            <div class="flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <a
                        href="/"
                        class="text-white hover:text-strava-orange transition-colors"
                        aria-label="Strava Sync - Home"
                    >
                        <svg
                            class="w-10 h-10 text-strava-orange"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                        >
                            <path
                                d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.533 0 0 24h4.172"
                            />
                        </svg>
                    </a>
                    <h1 class="text-2xl font-bold text-white">Strava Sync</h1>
                </div>
                <nav class="flex items-center gap-4">
                    <a
                        href="/"
                        class="px-4 py-2 rounded-lg font-medium transition-colors {$page
                            .url.pathname === '/'
                            ? 'bg-strava-orange text-white'
                            : 'text-gray-300 hover:bg-white/10'}"
                    >
                        Dashboard
                    </a>
                    <a
                        href="/activities"
                        class="px-4 py-2 rounded-lg font-medium transition-colors {$page.url.pathname.startsWith(
                            '/activities',
                        )
                            ? 'bg-strava-orange text-white'
                            : 'text-gray-300 hover:bg-white/10'}"
                    >
                        Activities
                    </a>
                    <a
                        href="/data"
                        class="px-4 py-2 rounded-lg font-medium transition-colors {$page.url.pathname.startsWith(
                            '/data',
                        )
                            ? 'bg-strava-orange text-white'
                            : 'text-gray-300 hover:bg-white/10'}"
                    >
                        Data
                    </a>
                    <a
                        href="/settings"
                        class="px-4 py-2 rounded-lg font-medium transition-colors {$page.url.pathname.startsWith(
                            '/settings',
                        )
                            ? 'bg-strava-orange text-white'
                            : 'text-gray-300 hover:bg-white/10'}"
                    >
                        Settings
                    </a>
                </nav>
            </div>
        </div>
    </header>

    <main class="container mx-auto px-4 py-8">
        <slot />
    </main>

    <footer class="border-t border-strava-gray/20 mt-16 py-8">
        <div class="container mx-auto px-4 text-center text-gray-400 text-sm">
            <p>
                Strava Sync &copy; {new Date().getFullYear()} - Your personal Strava
                data archive
            </p>
            <p class="text-xs mt-2 text-gray-500">
                All data stored locally in your browser •
                <a
                    href="https://www.strava.com"
                    class="text-strava-orange hover:underline"
                    target="_blank"
                >
                    Powered by Strava API
                </a>
            </p>
        </div>
    </footer>
</div>
