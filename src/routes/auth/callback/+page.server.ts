import { redirect } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";
import { env } from "$env/dynamic/private";

export const load: PageServerLoad = async ({ url }) => {
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error) {
    console.error("OAuth error:", error);
    throw redirect(303, "/?error=authentication_failed");
  }

  if (!code) {
    throw redirect(303, "/?error=no_authorization_code");
  }

  const clientId = env.STRAVA_CLIENT_ID;
  const clientSecret = env.STRAVA_CLIENT_SECRET;
  const redirectUri = env.STRAVA_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    console.error("Missing Strava configuration in environment variables");
    throw redirect(303, "/?error=configuration_error");
  }

  // Exchange authorization code for access token (server-side to protect client_secret)
  let response: Response;
  try {
    response = await fetch("https://www.strava.com/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code: code,
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
      }),
    });
  } catch (fetchError) {
    // Network error during token exchange
    console.error("Token exchange network error:", fetchError);
    throw redirect(303, "/?error=token_exchange_failed");
  }

  if (!response.ok) {
    const errorData = await response.text();
    console.error("Token exchange failed:", errorData);
    throw redirect(303, "/?error=token_exchange_failed");
  }

  const data = await response.json();

  // Redirect to client-side handler with tokens in URL fragment (not query params)
  // Using hash fragment so tokens don't get sent to server in subsequent requests
  const tokens = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at,
    athlete: data.athlete,
  };

  // Encode tokens and pass via URL hash (client-side only, not sent to server)
  const tokenData = btoa(JSON.stringify(tokens));
  throw redirect(303, `/auth/callback/handle#${tokenData}`);
};
