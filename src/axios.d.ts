import "axios";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Statuses the page handles itself, so the app shows no error toast for them (main.ts). */
    quietStatuses?: number[];
  }
}
