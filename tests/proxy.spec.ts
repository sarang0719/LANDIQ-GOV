import { test, expect } from "@playwright/test";

test("district proxy rejects non-GET methods", async ({ request }) => {
  const res = await request.post("/api/districts?lgd_code=33");
  expect(res.status()).toBe(405);
});

test("district proxy validates the lgd code before calling upstream", async ({
  request,
}) => {
  for (const q of ["", "?lgd_code=abc", "?lgd_code=12345", "?lgd_code=3%203"]) {
    const res = await request.get("/api/districts" + q);
    expect(res.status(), q).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid-lgd-code" });
  }
});

test("district proxy reports not-configured without a server-side app name", async ({
  request,
}) => {
  test.skip(!!process.env.TNGIS_APP_NAME, "TNGIS_APP_NAME is set; skipping");
  const res = await request.get("/api/districts?lgd_code=33");
  expect(res.status()).toBe(503);
  expect(await res.json()).toEqual({ error: "not-configured" });
});
