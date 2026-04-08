import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { syncProgress } from "../start/+server.js";

export const GET: RequestHandler = async () => {
  return json(syncProgress);
};
