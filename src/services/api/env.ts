const latency = Number(import.meta.env.VITE_MOCK_LATENCY_MS ?? 350);

export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api',
  useMockApi: (import.meta.env.VITE_USE_MOCK_API ?? 'true') !== 'false',
  mockLatencyMs: import.meta.env.MODE === 'test' ? 0 : Number.isFinite(latency) ? latency : 350,
};
