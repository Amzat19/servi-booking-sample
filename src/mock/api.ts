import axios, { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { SAMPLE_SERVICES } from "./services";

/**
 * A mock of the backend as it stood when this feature was built: the public service listings existed, and none of the booking
 * routes did yet. The real API is Laravel, which answers an unknown route with 404 and "The route api/… could not be found.";
 * the screens tell that apart from "no such record" (utils/missingRoute.ts) and fall back to sample bookings kept in the browser
 * (services/sampleBookings.ts). So this mock exercises the same code path the screens took on the product's test site.
 */
function respond<T>(config: InternalAxiosRequestConfig, status: number, data: T): AxiosResponse<T> {
  return { data, status, statusText: String(status), headers: {}, config, request: {} };
}

function pathOf(config: InternalAxiosRequestConfig) {
  return new URL(config.url ?? "", "http://mock.local").pathname.replace(/^\/+/, "");
}

export const mockAdapter: AxiosAdapter = async (config) => {
  await new Promise((resolve) => setTimeout(resolve, 250)); // a little latency, so loading states show
  if (config.signal?.aborted) throw new axios.Cancel("aborted");
  const path = pathOf(config);
  const method = (config.method ?? "get").toLowerCase();

  if (method === "get" && path === "services") {
    const keyword = String(config.params?.keyword ?? "").toLowerCase();
    const page = Number(config.params?.page ?? 1);
    const perPage = Number(config.params?.perPage ?? 12);
    const matching = SAMPLE_SERVICES.filter(
      (s) => !keyword || `${s.title} ${s.skills?.map((k) => k.name).join(" ")}`.toLowerCase().includes(keyword),
    );
    const data = matching.slice((page - 1) * perPage, page * perPage);
    const last = Math.max(1, Math.ceil(matching.length / perPage));
    return respond(config, 200, {
      data,
      links: { first: null, last: null, next: page < last ? "next" : null, prev: page > 1 ? "prev" : null },
      meta: { current_page: page, from: (page - 1) * perPage + 1, last_page: last, links: [], path, per_page: perPage, to: (page - 1) * perPage + data.length, total: matching.length },
    });
  }

  const response = respond(config, 404, { message: `The route api/${path} could not be found.` });
  throw new AxiosError(response.data.message, "ERR_BAD_REQUEST", config, {}, response);
};

/** Point every axios instance the app uses at the mock, unless a real API is configured. */
export function installMockApi(...instances: { defaults: { adapter?: unknown } }[]) {
  if (import.meta.env.VITE_API_URL) return;
  for (const instance of [axios, ...instances]) instance.defaults.adapter = mockAdapter;
}
