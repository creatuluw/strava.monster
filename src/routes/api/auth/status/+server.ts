import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const accessToken = env.STRAVA_ACCESS_TOKEN;
	const refreshToken = env.STRAVA_REFRESH_TOKEN;
	const expiresAt = env.STRAVA_TOKEN_EXPIRES_AT;

	// Check if we have valid tokens
	const hasValidTokens = !!(
		accessToken &&
		refreshToken &&
		expiresAt &&
		parseInt(expiresAt, 10) > Date.now() / 1000
	);

	return json({
		authenticated: hasValidTokens,
		expiresAt: expiresAt ? parseInt(expiresAt, 10) : null
	});
};
