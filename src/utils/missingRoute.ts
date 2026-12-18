import axios, { AxiosError } from "axios";

/**
 * Whether a call failed because the API doesn't have the route at all, rather than because the record behind it doesn't exist. Laravel
 * answers both with 404; only the first says "The route api/… could not be found."
 */
export function isMissingRoute(error: unknown): boolean {
  if (!(error instanceof AxiosError) || error.response?.status !== 404) return false;
  return /^The route .+ could not be found\.?$/i.test(String(error.response.data?.message ?? ""));
}

/**
 * Whether the API has this GET route, or hasn't said. A timeout or a server error is no answer, so unlike hasRoute it doesn't count as
 * having it: ask this one before switching a sample off.
 */
export async function routeState(path: string): Promise<"there" | "missing" | "unknown"> {
  try {
    await axios.get(path, { quietStatuses: [500, 502, 503, 504, 520, 521, 522, 523, 524] });
    return "there";
  } catch (error) {
    if (isMissingRoute(error)) return "missing";
    const status = error instanceof AxiosError ? error.response?.status : undefined;
    return status !== undefined && status < 500 ? "there" : "unknown";
  }
}

/**
 * Whether the API has this GET route. Anything but a missing route counts as yes (no such record, no permission, a server error), so a
 * feature is only called unconnected when it really is. Ask with a GET the API will have: one it only has as a POST would answer 405.
 */
export async function hasRoute(path: string): Promise<boolean> {
  try {
    await axios.get(path);
    return true;
  } catch (error) {
    return !isMissingRoute(error);
  }
}
