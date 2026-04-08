import { json } from "@sveltejs/kit";
import type { RequestHandler } from "@sveltejs/kit";
import { env } from "$env/dynamic/private";

export const GET: RequestHandler = async () => {
  const clientId = env.STRAVA_CLIENT_ID;
  const redirectUri = env.STRAVA_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    return json(
      {
        error:
          "Strava client ID and redirect URI must be configured in environment variables",
      },
      { status: 500 },
    );
  }

  const scope = "read,activity:read_all,profile:read_all";
  const authUrl = `https://www.strava.com/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}`;

  return json({ url: authUrl });
};
