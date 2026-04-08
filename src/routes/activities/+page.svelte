<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import { indexedDBService, type StravaActivity } from '$lib/db';
	import { stravaClient } from '$lib/client/strava-client';

	let activities: StravaActivity[] = [];
	let loading = true;
	let filter = 'all';
	let sortBy = 'start_date';
	let athlete: { firstname: string; lastname: string; profile: string } | null = null;

	type FilterType = 'all' | 'run' | 'ride' | 'workout' | 'other';
	type SortType = 'start_date' | 'distance' | 'elevation' | 'time';

	onMount(async () => {
		if (!browser) return;

		// Check authentication
		if (!stravaClient.isAuthenticated()) {
			athlete = null;
		} else {
			const a = stravaClient.getAthlete();
			if (a) {
				athlete = {
					firstname: a.firstname,
					lastname: a.lastname,
					profile: a.profile
				};
			}
		}

		await loadActivities();
	});

	async function loadActivities() {
		loading = true;
		try {
			activities = await indexedDBService.getActivities();
		} catch (error) {
			console.error('Failed to load activities:', error);
			activities = [];
		} finally {
			loading = false;
		}
	}

	function getFilteredAndSortedActivities(): StravaActivity[] {
		let filtered = activities;

		// Apply filter
		if (filter !== 'all') {
			if (filter === 'run') {
				filtered = activities.filter(a =>
					a.sport_type?.toLowerCase().includes('run') ||
					a.type?.toLowerCase() === 'run'
				);
			} else if (filter === 'ride') {
				filtered = activities.filter(a =>
					a.sport_type?.toLowerCase().includes('ride') ||
					a.type?.toLowerCase() === 'ride'
				);
			} else if (filter === 'workout') {
				filtered = activities.filter(a =>
					a.sport_type?.toLowerCase().includes('workout') ||
					a.sport_type?.toLowerCase().includes('weight') ||
					a.type?.toLowerCase() === 'workout'
				);
			}
		}

		// Apply sort
		return filtered.sort((a, b) => {
			if (sortBy === 'start_date') {
				return new Date(b.start_date).getTime() - new Date(a.start_date).getTime();
			} else if (sortBy === 'distance') {
				return (b.distance || 0) - (a.distance || 0);
			} else if (sortBy === 'elevation') {
				return (b.total_elevation_gain || 0) - (a.total_elevation_gain || 0);
			} else if (sortBy === 'time') {
				return (b.moving_time || 0) - (a.moving_time || 0);
			}
			return 0;
		});
	}

	function formatDistance(meters: number): string {
		if (!meters) return '0 m';
		if (meters >= 1000) {
			return `${(meters / 1000).toFixed(2)} km`;
		}
		return `${meters} m`;
	}

	function formatTime(seconds: number): string {
		if (!seconds) return '0:00';
		const hours = Math.floor(seconds / 3600);
		const minutes = Math.floor((seconds % 3600) / 60);
		if (hours > 0) {
			return `${hours}:${minutes.toString().padStart(2, '0')}`;
		}
		return `${minutes}:${(seconds % 60).toString().padStart(2, '0')}`;
	}

	function formatDate(dateString: string): string {
		const date = new Date(dateString);
		return date.toLocaleDateString('en-US', {
			weekday: 'short',
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}

	function getSportIcon(sportType: string): string {
		const type = sportType?.toLowerCase() || '';
		if (type.includes('run')) return '🏃';
		if (type.includes('ride') || type.includes('bike')) return '🚴';
		if (type.includes('swim')) return '🏊';
		if (type.includes('walk') || type.includes('hike')) return '🥾';
		if (type.includes('workout') || type.includes('weight')) return '💪';
		if (type.includes('yoga')) return '🧘';
		return '🏅';
	}

	function handleSync() {
		window.location.href = '/';
	}
</script>

<svelte:head>
	<title>Activities - Strava Sync</title>
</svelte:head>

<div class="min-h-screen bg-gradient-to-br from-strava-black to-gray-900">
	<!-- Header -->
	<header class="border-b border-strava-gray/20 bg-strava-black/50 backdrop-blur-sm sticky top-0 z-50">
		<div class="container mx-auto px-4 py-4">
			<div class="flex items-center justify-between">
				<div class="flex items-center gap-3">
					<a href="/" class="text-white hover:text-strava-orange transition-colors">
						<svg class="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
							<path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.533 0 0 24h4.172"/>
						</svg>
					</a>
					<div>
						<h1 class="text-2xl font-bold text-white">Activities</h1>
						<p class="text-gray-400 text-sm">{activities.length} activities in database</p>
					</div>
				</div>
				<div class="flex items-center gap-3">
					{#if athlete}
						<div class="hidden md:flex items-center gap-2 text-gray-300 text-sm">
							<img src={athlete.profile} alt={athlete.firstname} class="w-8 h-8 rounded-full" />
							<span>{athlete.firstname} {athlete.lastname}</span>
						</div>
					{/if}
					<button
						onclick={handleSync}
						class="px-4 py-2 bg-strava-orange hover:bg-orange-600 text-white rounded-lg font-medium transition-colors text-sm flex items-center gap-2"
					>
						<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
						</svg>
						Sync
					</button>
				</div>
			</div>
		</div>
	</header>

	<!-- Main Content -->
	<main class="container mx-auto px-4 py-8">
		{#if loading}
			<div class="flex items-center justify-center py-20">
				<div class="text-center">
					<svg class="animate-spin h-12 w-12 text-strava-orange mx-auto mb-4" viewBox="0 0 24 24">
						<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"/>
						<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
					</svg>
					<p class="text-gray-300">Loading activities...</p>
				</div>
			</div>
		{:else if activities.length === 0}
			<div class="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-12 text-center">
				<div class="text-6xl mb-4">📭</div>
				<h3 class="text-xl font-semibold text-white mb-2">No Activities Yet</h3>
				<p class="text-gray-400 mb-6">
					{#if athlete}
						Sync your Strava data to see your activities here.
					{:else}
						Connect to Strava and sync your data to see your activities here.
					{/if}
				</p>
				<a
					href="/"
					class="inline-block px-6 py-3 bg-strava-orange hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
				>
					{#if athlete}
						Go to Sync
					{:else}
						Connect to Strava
					{/if}
				</a>
			</div>
		{:else}
			<!-- Filters and Sorting -->
			<div class="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-6 mb-6">
				<div class="flex flex-col md:flex-row gap-4 justify-between items-center">
					<div class="flex gap-2 flex-wrap">
						<button
							onclick={() => filter = 'all'}
							class="px-4 py-2 rounded-lg font-medium text-sm transition-colors {
								filter === 'all'
									? 'bg-strava-orange text-white'
									: 'bg-white/10 text-gray-300 hover:bg-white/20'
							}"
						>
							All
						</button>
						<button
							onclick={() => filter = 'ride'}
							class="px-4 py-2 rounded-lg font-medium text-sm transition-colors {
								filter === 'ride'
									? 'bg-strava-orange text-white'
									: 'bg-white/10 text-gray-300 hover:bg-white/20'
							}"
						>
							🚴 Rides
						</button>
						<button
							onclick={() => filter = 'run'}
							class="px-4 py-2 rounded-lg font-medium text-sm transition-colors {
								filter === 'run'
									? 'bg-strava-orange text-white'
									: 'bg-white/10 text-gray-300 hover:bg-white/20'
							}"
						>
							🏃 Runs
						</button>
						<button
							onclick={() => filter = 'workout'}
							class="px-4 py-2 rounded-lg font-medium text-sm transition-colors {
								filter === 'workout'
									? 'bg-strava-orange text-white'
									: 'bg-white/10 text-gray-300 hover:bg-white/20'
							}"
						>
							💪 Workouts
						</button>
					</div>

					<div class="flex gap-2">
						<select
							bind:value={sortBy}
							class="bg-white/10 text-white border border-white/20 rounded-lg px-4 py-2 focus:outline-none focus:border-strava-orange"
						>
							<option value="start_date">Sort by Date</option>
							<option value="distance">Sort by Distance</option>
							<option value="elevation">Sort by Elevation</option>
							<option value="time">Sort by Time</option>
						</select>
					</div>
				</div>
			</div>

			<!-- Activities Grid -->
			<div class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
				{#each getFilteredAndSortedActivities() as activity}
					<div class="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-6 hover:border-strava-orange/50 transition-colors group">
						<!-- Activity Header -->
						<div class="flex items-start justify-between mb-4">
							<div class="flex items-center gap-3">
								<span class="text-3xl">{getSportIcon(activity.sport_type)}</span>
								<div>
									<h3 class="text-lg font-semibold text-white group-hover:text-strava-orange transition-colors line-clamp-1">
										{activity.name}
									</h3>
									<p class="text-sm text-gray-400">{formatDate(activity.start_date_local)}</p>
								</div>
							</div>
						</div>

						<!-- Stats -->
						<div class="grid grid-cols-3 gap-3 mb-4">
							<div class="bg-gray-800/50 rounded-lg p-3 text-center">
								<div class="text-xs text-gray-400 mb-1">Distance</div>
								<div class="text-white font-semibold">{formatDistance(activity.distance)}</div>
							</div>
							<div class="bg-gray-800/50 rounded-lg p-3 text-center">
								<div class="text-xs text-gray-400 mb-1">Time</div>
								<div class="text-white font-semibold">{formatTime(activity.moving_time)}</div>
							</div>
							<div class="bg-gray-800/50 rounded-lg p-3 text-center">
								<div class="text-xs text-gray-400 mb-1">Elevation</div>
								<div class="text-white font-semibold">{activity.total_elevation_gain || 0} m</div>
							</div>
						</div>

						<!-- Additional Info -->
						<div class="flex items-center justify-between text-sm text-gray-400">
							{#if activity.average_heartrate}
								<span class="flex items-center gap-1">
									<span class="text-red-400">♥</span>
									{Math.round(activity.average_heartrate)} bpm
								</span>
							{:else}
								<span>&nbsp;</span>
							{/if}
							<span class="flex items-center gap-1">
								<span>👏</span>
								{activity.kudos_count || 0}
							</span>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</main>

	<!-- Footer -->
	<footer class="border-t border-strava-gray/20 mt-12 py-6">
		<div class="container mx-auto px-4 text-center text-gray-400 text-sm">
			<p>Strava Sync • Your personal Strava data archive</p>
			<p class="mt-1">All data stored locally in your browser</p>
		</div>
	</footer>
</div>
