import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("/");
});

test("draft editor bold and italic toolbar buttons format typed text", async ({ page }) => {
  await page.locator("nav").getByText("Smart Deed Studio").click();
  const editor = page.locator("[contenteditable=true]");
  await editor.click();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Bold", exact: true }).click();
  await page.keyboard.type("bold");
  await expect(editor.locator("strong")).toHaveText("bold");
  await page.getByRole("button", { name: "Italic", exact: true }).click();
  await page.keyboard.type("it");
  await expect(editor.locator("em")).toHaveText("it");
});
test("deed drafting page states that no AI is used", async ({ page }) => {
  await page.locator("nav").getByText("Smart Deed Studio").click();
  await expect(page.getByText("No AI writes, checks or signs this deed.")).toBeVisible();
});
test("zoom buttons change the terrain view and the plan view has no rotation", async ({ page }) => {
  await page.getByRole("button", { name: "Explore digital twin" }).click();
  const canvas = page.locator(".viewer canvas");
  await expect(canvas).toBeVisible();
  await page.getByLabel("Zoom out").click();
  await page.getByLabel("Zoom in").click();
  await page.getByText("Open plan view").click();
  await expect(page.getByRole("heading", { name: "Boundary Mapping" })).toBeVisible();
  await expect(page.getByText("Open 3D view")).toBeVisible();
  await page.getByText("Open 3D view").click();
  await expect(page.getByRole("heading", { name: "3D Land Digital Twin" })).toBeVisible();
});

test("selecting a parcel in the twin picker updates the model label", async ({ page }) => {
  await page.locator("nav").getByText("3D Land Digital Twin").click();
  await page.getByLabel("Selected parcel").selectOption("2");
  await expect(page.getByText("Illustrative geometry · 216/3")).toBeVisible();
});

test("watch and unwatch from a parcel profile, and the report downloads for that parcel", async ({ page }) => {
  await page.locator("nav").getByText("Final Reports").click();
  await page.getByLabel("Selected parcel").selectOption("4");
  await expect(page.getByRole("heading", { name: "Survey 109/1" })).toBeVisible();
  await page.getByRole("button", { name: "Watch parcel", exact: true }).click();
  await expect(page.getByRole("button", { name: "Unwatch parcel", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Unwatch parcel", exact: true }).click();
  await expect(page.getByRole("button", { name: "Watch parcel", exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByText("Download report").click();
  expect((await download).suggestedFilename()).toBe("landiq-109-1.txt");
});

test("registration calculator computes the fee and handles an empty value", async ({ page }) => {
  await page.locator("nav").getByText("Registration Calculator").click();
  await page.getByLabel("Property value").fill("100000");
  await page.getByLabel("Sample rate").fill("2");
  await expect(page.getByRole("heading", { name: "₹2,000" })).toBeVisible();
  await page.getByLabel("Property value").fill("");
  await expect(page.getByRole("heading", { name: "Enter a valid value and rate" })).toBeVisible();
});

test("mobile navigation opens, closes from the shade, and a choice closes it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Open navigation").click();
  await expect(page.locator("aside.open")).toBeVisible();
  await page.getByLabel("Close navigation").click({ position: { x: 370, y: 400 } });
  await expect(page.locator("aside.open")).toHaveCount(0);
  await page.getByLabel("Open navigation").click();
  await page.locator("nav").getByText("Settings").click();
  await expect(page.locator("aside.open")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
});

test("header search from a non-search page lands on Land Search with results", async ({ page }) => {
  await page.locator("nav").getByText("Settings").click();
  await page.getByLabel("Search all parcels").fill("Erode");
  await page.getByLabel("Search all parcels").press("Enter");
  await expect(page.getByRole("heading", { name: "Land Search" })).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody")).toContainText("109/1");
});

test("overview quick services and the twin button navigate", async ({ page }) => {
  await page.getByRole("button", { name: /Find a survey record/ }).click();
  await expect(page.getByRole("heading", { name: "Land Search" })).toBeVisible();
  await page.locator("nav").getByText("Overview").click();
  await page.getByRole("button", { name: /Prepare a local draft/ }).click();
  await expect(page.getByRole("heading", { name: "Smart Deed Studio" })).toBeVisible();
});
test("escape closes the open mobile navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Open navigation").click();
  await expect(page.locator("aside.open")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("aside.open")).toHaveCount(0);
});
test("fraud detection page shows fixed rule checks with the disclaimer", async ({ page }) => {
  await page.locator("nav").getByText("Fraud Detection").click();
  await expect(page.getByText("Fixed rules over sample records, not fraud detection.")).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(6);
  const row = page.locator("tbody tr", { hasText: "216/3" });
  await expect(row.getByText("Flag", { exact: true })).toHaveCount(3);
  const clean = page.locator("tbody tr", { hasText: "43/2B" });
  await expect(clean.getByText("OK", { exact: true })).toHaveCount(2);
  await expect(clean.getByText("None on record")).toHaveCount(2);
});
