import { test, expect } from "@playwright/test";
import {
  districtRequest,
  fetchDistricts,
  parseDistrictResponse,
  sampleDistricts,
  TNGIS_BASE,
} from "../src/tngis";

test("request uses the documented URL, method, header and parameters", () => {
  const req = districtRequest("test-app", "33");
  expect(req.url).toBe(`${TNGIS_BASE}/v1/getAdminDropDown`);
  expect(req.init.method).toBe("POST");
  expect(req.init.headers["X-APP-NAME"]).toBe("test-app");
  expect(req.init.body).toBe("case=district&filter_code=33");
});

test("request refuses to build without an app name or lgd code", () => {
  expect(() => districtRequest("  ", "33")).toThrow("X-APP-NAME");
  expect(() => districtRequest("test-app", "")).toThrow("filter_code");
});

test("success response returns districts", () => {
  const result = parseDistrictResponse([
    {
      success: 1,
      message: "Districts Found",
      data: [{ district_code: "610", district_name: "Ariyalur" }],
    },
  ]);
  expect(result).toEqual({ ok: true, districts: sampleDistricts });
});

test("success 0 and empty data report no-data", () => {
  expect(
    parseDistrictResponse([{ success: 0, message: "No data found", data: [] }]),
  ).toEqual({ ok: false, reason: "no-data" });
  expect(
    parseDistrictResponse([{ success: 1, message: "", data: [] }]),
  ).toEqual({ ok: false, reason: "no-data" });
});

test("unrecognised payloads are reported as unexpected", () => {
  expect(parseDistrictResponse(null)).toEqual({ ok: false, reason: "unexpected" });
  expect(parseDistrictResponse([{ success: 2 }])).toEqual({
    ok: false,
    reason: "unexpected",
  });
});

test("fetch maps 405 and forwards the request", async () => {
  let seen = "";
  const mock = (async (url: string, init: RequestInit) => {
    seen = `${init.method} ${url} ${(init.headers as Record<string, string>)["X-APP-NAME"]}`;
    return new Response("", { status: 405 });
  }) as typeof fetch;
  expect(await fetchDistricts("test-app", "33", mock)).toEqual({
    ok: false,
    reason: "method-not-allowed",
  });
  expect(seen).toBe(`POST ${TNGIS_BASE}/v1/getAdminDropDown test-app`);
});

test("fetch parses a 200 response body", async () => {
  const mock = (async () =>
    new Response(
      JSON.stringify([
        { success: 1, message: "ok", data: [{ district_code: "610", district_name: "Ariyalur" }] },
      ]),
      { status: 200 },
    )) as typeof fetch;
  expect(await fetchDistricts("test-app", "33", mock)).toEqual({
    ok: true,
    districts: sampleDistricts,
  });
});
