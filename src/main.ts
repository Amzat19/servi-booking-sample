import { createApp } from "vue";
import { createPinia } from "pinia";
import { createHead } from "@unhead/vue";
import axios from "axios";
import Vue3Toastify, { type ToastContainerOptions } from "vue3-toastify";
import "vue3-toastify/dist/index.css";
import App from "./App.vue";
import router from "./router";
import { installMockApi } from "./mock/api";
import { publicApi } from "./services/noun/publicApi";
import "./style.css";

axios.defaults.baseURL = import.meta.env.VITE_API_URL ?? "";
axios.defaults.headers.common.Accept = "application/json";
installMockApi(publicApi);

createApp(App)
  .use(createPinia())
  .use(createHead())
  .use(router)
  .use(Vue3Toastify, { autoClose: 4000 } as ToastContainerOptions)
  .mount("#app");
