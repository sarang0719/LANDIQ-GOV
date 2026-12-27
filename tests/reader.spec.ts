import { test, expect } from "@playwright/test";
test("image OCR and record matching", async ({ page }) => {
  await page.goto("/");
  await page
    .locator("nav")
    .getByText("AI Document Reader", { exact: true })
    .click();
  const image = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 400;
    const x = c.getContext("2d")!;
    x.fillStyle = "white";
    x.fillRect(0, 0, 1200, 400);
    x.fillStyle = "black";
    x.font = "40px Arial";
    x.fillText("Survey No: 125/2A", 40, 100);
    x.fillText("Owner: Sample owner A", 40, 180);
    return c.toDataURL().split(",")[1];
  });
  await page
    .getByLabel("Upload document")
    .setInputFiles({
      name: "sample.png",
      mimeType: "image/png",
      buffer: Buffer.from(image, "base64"),
    });
  await expect(page.getByLabel("Extracted text")).toContainText("", {
    timeout: 1000,
  });
  await expect(page.getByRole("status")).toContainText("Text extracted", {
    timeout: 90000,
  });
  await page.getByText("Check against local registry", { exact: true }).click();
  await expect(
    page.getByText("Owner text matches.", { exact: false }),
  ).toBeVisible();
});
test("PDF extraction, Tamil labels and mismatches", async ({
  page,
  browser,
}) => {
  const source = await browser.newPage();
  await source.setContent(
    "<p>Survey No: 125/2A</p><p>Owner: Sample owner A</p>",
  );
  const pdf = await source.pdf();
  await source.close();
  await page.goto("/");
  await page
    .locator("nav")
    .getByText("AI Document Reader", { exact: true })
    .click();
  await page
    .getByLabel("Upload document")
    .setInputFiles({
      name: "deed.pdf",
      mimeType: "application/pdf",
      buffer: pdf,
    });
  await expect(page.getByRole("status")).toContainText("Text extracted", {
    timeout: 60000,
  });
  await expect(page.getByLabel("Extracted text")).toHaveValue(/125\/2A/);
  await page
    .getByLabel("Extracted text")
    .fill("புல எண்: 125/2A\nஉரிமையாளர்: வேறு பெயர்");
  await page.getByText("Check against local registry", { exact: true }).click();
  await expect(page.getByText("Owner differs", { exact: false })).toBeVisible();
});
test("map renders local survey polygons", async ({ page }) => {
  await page.goto("/");
  await page.locator("nav").getByText("Land Search", { exact: true }).click();
  await expect(
    page.locator("parcel-map .leaflet-overlay-pane path"),
  ).toHaveCount(6);
  await expect(page.locator("parcel-map .leaflet-tooltip").first()).toHaveText(
    "125/2A",
  );
});
