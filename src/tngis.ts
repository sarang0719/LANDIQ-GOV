// Adapter for the TNEGA generic API (district list), as documented in the
// "Administrative Data - District" specification. Nothing here reads a secret
// or calls the network on import. The app name is passed in by the caller,
// and a server-side proxy should own it so it never ships in the browser bundle.

export const TNGIS_BASE = "https://tngis.tnega.org/generic_api";

export type District = { district_code: string; district_name: string };

export type DistrictResult =
  | { ok: true; districts: District[] }
  | { ok: false; reason: "no-data" | "method-not-allowed" | "unexpected" };

export function districtRequest(appName: string, lgdCode: string) {
  if (!appName.trim()) throw new Error("X-APP-NAME is required");
  if (!lgdCode.trim()) throw new Error("filter_code (lgd_code) is required");
  return {
    url: `${TNGIS_BASE}/v1/getAdminDropDown`,
    init: {
      method: "POST",
      headers: {
        "X-APP-NAME": appName,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        case: "district",
        filter_code: lgdCode,
      }).toString(),
    },
  };
}

function isDistrict(value: unknown): value is District {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.district_code === "string" && typeof v.district_name === "string";
}

// The API wraps its body in a one-element array: [{ success, message, data }].
export function parseDistrictResponse(raw: unknown): DistrictResult {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (!first || typeof first !== "object") return { ok: false, reason: "unexpected" };
  const body = first as { success?: unknown; data?: unknown };
  if (body.success === 1 && Array.isArray(body.data)) {
    const districts = body.data.filter(isDistrict);
    return districts.length
      ? { ok: true, districts }
      : { ok: false, reason: "no-data" };
  }
  if (body.success === 0) return { ok: false, reason: "no-data" };
  return { ok: false, reason: "unexpected" };
}

export async function fetchDistricts(
  appName: string,
  lgdCode: string,
  fetchFn: typeof fetch = fetch,
): Promise<DistrictResult> {
  const req = districtRequest(appName, lgdCode);
  const res = await fetchFn(req.url, req.init);
  if (res.status === 405) return { ok: false, reason: "method-not-allowed" };
  if (!res.ok) return { ok: false, reason: "unexpected" };
  return parseDistrictResponse(await res.json());
}

// Offline sample used by the UI until a proxy and authorized key exist.
// Only the record shown in the specification's example is included.
export const sampleDistricts: District[] = [
  { district_code: "610", district_name: "Ariyalur" },
];
