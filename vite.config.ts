import { defineConfig, type Plugin } from "vite";
import tailwind from "@tailwindcss/vite";
import { fetchDistricts } from "./src/tngis";

// Server-side proxy for the TNGIS district lookup. TNGIS_APP_NAME is read only
// here, in the Node process; it has no VITE_ prefix, so it never enters the bundle.
function districtProxy(): Plugin {
  const send = (res: any, status: number, body: unknown) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(body));
  };
  const handler = async (req: any, res: any, next: () => void) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname !== "/api/districts") return next();
    if (req.method !== "GET") return send(res, 405, { error: "method-not-allowed" });
    const lgd = url.searchParams.get("lgd_code") ?? "";
    if (!/^\d{1,4}$/.test(lgd)) return send(res, 400, { error: "invalid-lgd-code" });
    const appName = process.env.TNGIS_APP_NAME?.trim();
    if (!appName) return send(res, 503, { error: "not-configured" });
    try {
      const result = await fetchDistricts(appName, lgd, (input, init) =>
        fetch(input, { ...init, signal: AbortSignal.timeout(10000) }),
      );
      if (result.ok) return send(res, 200, result);
      if (result.reason === "no-data") return send(res, 200, result);
      return send(res, 502, result);
    } catch {
      return send(res, 502, { ok: false, reason: "unreachable" });
    }
  };
  return {
    name: "tngis-district-proxy",
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

export default defineConfig({
  plugins: [tailwind(), districtProxy()],
  build: { chunkSizeWarningLimit: 1200 },
});
