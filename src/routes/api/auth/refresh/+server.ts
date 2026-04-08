import { json } from "@sveltejs/kit";
import type { RequestHandler } from "@sveltejs/kit";
import { env } from "$env/dynamic/private";

export const POST: RequestHandler = async ({ request }) => {
  try {
    const body = await request.json();
    const { refreshToken } = body;

    if (!refreshToken) {
      return json({ error: "Refresh token required" }, { status: 400 });
    }

    const clientId = env.STRAVA_CLIENT_ID;
    const clientSecret = env.STRAVA_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return json(
        { error: "Strava credentials not configured" },
        { status: 500 }
      );
    }

    const response = await fetch("https://www.strava.com/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("Token refresh failed:", errorData);
      return json(
        { error: "Failed to refresh token" },
        { status: response.status }
      );
    }

    const data = await response.json();

    return json({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at,
    });
  } catch (error) {
    console.error("Token refresh error:", error);
    return json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
};
