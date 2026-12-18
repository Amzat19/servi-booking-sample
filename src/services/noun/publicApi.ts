import axios from "axios";
import type { PaginatedResponse, Service } from "../../utils/types";

/**
 * Read-only client for public listings (trimmed to the one this feature uses).
 *
 * A separate axios instance on purpose: the app-wide instance toasts every failed request, which is right inside the app but wrong
 * for a section of a public page. Here a failure only reaches the section that asked, which shows its own error state.
 */
export const publicApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "",
  withCredentials: false,
  timeout: 20000,
  headers: { Accept: "application/json" },
});

export type ListQuery = {
  keyword?: string;
  page?: number;
  perPage?: number;
  signal?: AbortSignal;
};

type Params = Record<string, string | number | ReadonlyArray<string | number> | undefined>;

async function list<T>(path: string, query: ListQuery, params: Params = {}) {
  const { signal, keyword, page = 1, perPage = 12 } = query;
  const { data } = await publicApi.get<PaginatedResponse<T>>(path, {
    params: { ...params, keyword: keyword || undefined, page, perPage },
    signal,
  });
  return data;
}

export const fetchServices = (query: ListQuery = {}) => list<Service>("/services", query, { status: "published" });
