import { API_BASE_URL, REQUEST_TIMEOUT_MS } from "../config";
import { ApiClient } from "./ApiClient";

// One shared client for the whole app.
export const api = new ApiClient(API_BASE_URL, REQUEST_TIMEOUT_MS);
