import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("/");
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
  await page.locator("nav").getByText("AI Document Reader").click();
  await expect(page.getByText("Planned service")).toBeVisible();
  await page.getByRole("button", { name: "Return to overview" }).click();
  await expect(
    page.getByRole("heading", { name: "Workspace overview" }),
  ).toBeVisible();
});
test("ownership history follows the selected parcel", async ({ page }) => {
  await page.locator("nav").getByText("Ownership History").click();
  await expect(
    page.getByRole("heading", { name: "Survey 125/2A · ownership history" }),
  ).toBeVisible();
  await expect(page.locator(".timeline li")).toHaveCount(3);
  await expect(page.getByText("Sale registered")).toBeVisible();
  await page.getByLabel("Selected parcel").selectOption("1");
  await expect(
    page.getByRole("heading", { name: "Survey 84/1B · ownership history" }),
  ).toBeVisible();
});
test("approval verification finds known references only", async ({ page }) => {
  await page.locator("nav").getByText("Approval Verification").click();
  await expect(page.getByLabel("Selected parcel")).toHaveCount(0);
  await page.getByLabel("Approval reference").fill("apr-tn-2026-041");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page.getByText("Approved", { exact: true })).toBeVisible();
  await page.getByLabel("Approval reference").fill("APR-TN-0000-000");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(
    page.getByText("No matching approval in the sample records."),
  ).toBeVisible();
});
test("registration tracker and audit log list sample records", async ({
  page,
}) => {
  await page.locator("nav").getByText("Registration Tracker").click();
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await expect(page.getByText("Fee paid", { exact: true })).toBeVisible();
  await page.locator("nav").getByText("Audit Logs").click();
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await expect(page.getByText("Exported report")).toBeVisible();
});
test("district filter uses the official list when the proxy returns it", async ({
  page,
}) => {
  await page.route("**/api/districts*", (route) =>
    route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        districts: [
          { district_code: "610", district_name: "Ariyalur" },
          { district_code: "999", district_name: "Test District" },
        ],
      }),
    }),
  );
  await page.reload();
  await page.locator("nav").getByText("Land Search").click();
  await expect(page.getByText("District list: Official district list")).toBeVisible();
  const select = page.getByLabel("District", { exact: true });
  await expect(select.locator("option", { hasText: "Ariyalur" })).toHaveCount(1);
  await expect(select.locator("option", { hasText: "Salem" })).toHaveCount(0);
});
test("district filter keeps sample districts when the proxy is unavailable", async ({
  page,
}) => {
  await page.route("**/api/districts*", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: '{"error":"not-configured"}' }),
  );
  await page.reload();
  await page.locator("nav").getByText("Land Search").click();
  await expect(
    page.getByText("Sample records (official list unavailable)"),
  ).toBeVisible();
  await expect(
    page.getByLabel("District", { exact: true }).locator("option", { hasText: "Salem" }),
  ).toHaveCount(1);
});
test("user management and security operations show labelled sample data", async ({
  page,
}) => {
  await page.locator("nav").getByText("User Management").click();
  await expect(page.locator("tbody tr")).toHaveCount(3);
  await expect(page.getByText("Sample registrar B")).toBeVisible();
  await expect(page.getByLabel("Selected parcel")).toHaveCount(0);
  await page.locator("nav").getByText("Security Operations").click();
  await expect(page.locator("tbody tr")).toHaveCount(3);
  await expect(page.getByText("Boundary review flagged for 109/1")).toBeVisible();
});
test("settings preference persists across reloads", async ({ page }) => {
  await page.locator("nav").getByText("Settings").click();
  const box = page.getByLabel("Show parcel boundary by default");
  await expect(box).toBeChecked();
  await box.uncheck();
  await expect(page.getByText("Preference saved on this device")).toBeVisible();
  await page.reload();
  await page.locator("nav").getByText("Settings").click();
  await expect(page.getByLabel("Show parcel boundary by default")).not.toBeChecked();
  await page.getByLabel("Show parcel boundary by default").check();
});
test("document verification checks sample references only", async ({ page }) => {
  await page.locator("nav").getByText("Document Verification").click();
  await expect(page.getByLabel("Selected parcel")).toHaveCount(0);
  await page.getByLabel("Document reference").fill("doc-tn-2026-1119");
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(page.getByText("Not verified", { exact: true })).toBeVisible();
  await page.getByLabel("Document reference").fill("DOC-TN-0000-0000");
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(
    page.getByText("No matching document in the sample register."),
  ).toBeVisible();
});
test("secure document vault lists sample register entries", async ({ page }) => {
  await page.locator("nav").getByText("Secure Document Vault").click();
  await expect(page.locator("tbody tr")).toHaveCount(3);
  await expect(page.getByText("Patta copy")).toBeVisible();
  await expect(page.getByText("Nothing is uploaded, stored or encrypted", { exact: false })).toBeVisible();
});
