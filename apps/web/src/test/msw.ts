import { setupServer } from "msw/node";

export const API_URL = "http://localhost:8080";

// Handlers are added per test with server.use(...).
export const server = setupServer();
