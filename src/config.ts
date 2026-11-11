export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:8080";
export const USE_MOCK = (process.env.EXPO_PUBLIC_USE_MOCK ?? "true") === "true";
export const REQUEST_TIMEOUT_MS = 15000;
