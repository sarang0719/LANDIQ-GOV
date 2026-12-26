import { test, expect } from "@playwright/test";
import { login } from "./login";
test("anonymous requests require sign-in", async ({ request, page }) => {
  expect((await request.get("/api/parcels")).status()).toBe(401);
  expect((await request.get("/api/reviews")).status()).toBe(401);
  await page.goto("/");
  await expect(page.locator("#username")).toBeVisible();
});
test("officer MFA, review queue, search and session logout", async ({
  page,
}) => {
  await login(page, "officer");
  await page.getByRole("button", { name: "Review queue" }).click();
  await expect(
    page.getByRole("heading", { name: "Flagged parcels" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "216/3 · Melur" }).click();
  await expect(
    page.getByRole("heading", { name: "Survey 216/3" }),
  ).toBeVisible();
  const records = await (
    await page.request.get("/api/parcels?q=125%2F2A")
  ).json();
  expect(records).toHaveLength(1);
  expect(JSON.parse(records[0].geometry).type).toBe("Polygon");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(
    page.getByRole("heading", { name: "You are signed out." }),
  ).toBeVisible();
  expect((await page.request.get("/api/parcels")).status()).toBe(401);
});
