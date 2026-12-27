import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Workspace overview"})).toBeVisible();
});
test("dashboard, district and village search, parcel watch and export", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { name: "Workspace overview" }),
  ).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(3);
  await page.getByLabel("Search all parcels").fill("Melur");
  await page.getByLabel("Search all parcels").press("Enter");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByLabel("District", { exact: true }).selectOption("Salem");
  await expect(
    page.getByText("No matching parcels.", { exact: false }),
  ).toBeVisible();
  await page
    .getByLabel("District", { exact: true })
    .selectOption("All districts");
  await page.getByRole("button", { name: "216/3", exact: true }).click();
  await expect(
    page.getByText("Sample boundary discrepancy flagged"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Watch parcel", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByText("Download report").click();
  expect((await download).suggestedFilename()).toBe("landiq-216-3.txt");
  await page.reload();
  await expect(page.getByText("Unwatch parcel")).toBeVisible();
  await page
    .getByRole("button", { name: "Property Watch", exact: true })
    .click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
});
test("terrain controls and plan view", async ({ page }) => {
  await page.getByRole("button", { name: "Explore digital twin" }).click();
  const canvas = page.locator(".viewer canvas");
  await expect(canvas).toBeVisible();
  const snap = await canvas.screenshot();
  await page.getByLabel("Zoom in").click();
  expect(Buffer.compare(snap, await canvas.screenshot())).not.toBe(0);
  await page.getByLabel("Parcel boundary").uncheck();
  await page.getByText("Open plan view").click();
  await expect(
    page.getByRole("heading", { name: "Boundary Mapping" }),
  ).toBeVisible();
  await expect(canvas).toBeVisible();
});
test("parcel-specific draft survives refresh and switching", async ({
  page,
}) => {
  await page.locator("nav").getByText("Smart Deed Studio").click();
  const editor = page.locator("[contenteditable=true]");
  await editor.fill("தமிழ் sample draft");
  await page.reload();
  await expect(editor).toHaveText("தமிழ் sample draft");
  await page.getByLabel("Selected parcel").selectOption("1");
  await expect(editor).toContainText("84/1B");
  await page.getByLabel("Selected parcel").selectOption("0");
  await expect(editor).toHaveText("தமிழ் sample draft");
});
test("mobile navigation and calculator", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByText("Workspace overview")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByLabel("Open navigation").click();
  await page.getByRole("button", { name: "Registration Calculator" }).click();
  await page.getByLabel("Property value").fill("25000");
  await page.getByLabel("Sample rate").fill("3");
  await expect(page.getByRole("heading", { name: "₹750" })).toBeVisible();
});
test("keyboard skip link, global search resets the district, empty watch list", async ({
  page,
}) => {
  await page.keyboard.press("Tab");
  await expect(page.getByText("Skip to workspace")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.getByRole("button", { name: "View all records" }).click();
  await page.getByLabel("District", { exact: true }).selectOption("Salem");
  await page.getByLabel("Search all parcels").fill("Melur");
  await page.getByLabel("Search all parcels").press("Enter");
  await expect(page.locator("tbody")).toContainText("216/3");
  await page
    .getByRole("button", { name: "Property Watch", exact: true })
    .click();
  await expect(
    page.getByText("Open a parcel and select", { exact: false }),
  ).toBeVisible();
});
test("workspace stays usable with WebGL unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        return type.includes("webgl")
          ? null
          : Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  await page.reload();
  await expect(
    page.getByText("3D graphics unavailable on this device."),
  ).toBeVisible();
  await page.getByRole("button", { name: "View all records" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(6);
});
test("local demo can search PostGIS and requires officer sign-in for reviews", async ({
  page,
}) => {
  expect((await page.request.get("/api/reviews")).status()).toBe(401);
  await expect(page.getByRole("button", { name: "Review queue" })).toHaveCount(
    0,
  );
  const result = await page.request.get(
    "/api/parcels?q=melur&district=Madurai",
  );
  const [parcel] = await result.json();
  expect(parcel.survey).toBe("216/3");
  expect(JSON.parse(parcel.geometry).coordinates[0]).toHaveLength(5);
});
test("six survey selections load their own imagery and elevation", async ({page}) => {
  await page.getByRole("button",{name:"Explore digital twin"}).click();
  const records = await (await page.request.get("/api/parcels")).json();
  expect(records).toHaveLength(6);
  for (const [i,record] of records.entries()) {
    await page.getByLabel("Selected parcel").selectOption(String(i));
    await expect(page.locator(".viewer .model-label")).toContainText(record.survey);
    const grid=await (await page.request.get("/terrain/"+record.terrain+".json")).json();
    const range=Math.round(Math.min(...grid.heights))+"–"+Math.round(Math.max(...grid.heights));
    await expect(page.locator(".elevation")).toContainText(range);
    await expect(page.locator(".viewer canvas")).toBeVisible();
  }
});
test("land identity profile opens the selected survey record", async ({
  page,
}) => {
  await page.getByLabel("Search all parcels").fill("Thondamuthur");
  await page.getByLabel("Search all parcels").press("Enter");
  await page.getByRole("button", { name: "84/1B", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Survey 84/1B" }),
  ).toBeVisible();
  await expect(page.getByText("Sample boundaries agree")).toBeVisible();
  await expect(page.getByText("Sample owner B")).toBeVisible();
});
test("calculator rejects an out-of-range sample rate", async ({ page }) => {
  await page.locator("nav").getByText("Registration Calculator").click();
  await page.getByLabel("Sample rate").fill("150");
  await expect(
    page.getByRole("heading", { name: "Enter a valid value and rate" }),
  ).toBeVisible();
});
test("planned services show a status page and return to overview", async ({
  page,
}) => {
  await page.locator("nav").getByText("Secure Document Vault").click();
  await expect(page.getByText("Planned service")).toBeVisible();
  await page.getByRole("button", { name: "Return to overview" }).click();
  await expect(
    page.getByRole("heading", { name: "Workspace overview" }),
  ).toBeVisible();
});
