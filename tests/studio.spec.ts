import { test, expect } from "@playwright/test";
test("anonymous bilingual drafting, version restore, persistence and printable PDF", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("nav").getByText("Smart Deed Studio").click();
  const editor = page.locator("[contenteditable=true]");
  await expect(editor).toBeVisible();
  await page.getByRole("button", { name: "Tamil template" }).click();
  await expect(editor).toContainText("விற்பனை");
  const text = "தமிழ் English deed " + Date.now();
  await editor.fill(text);
  await page.getByRole("button", { name: "Save version", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Saved version");
  await page.reload();
  await expect(editor).toHaveText(text);
  await editor.fill(text + " revision");
  await page.getByRole("button", { name: "Save version", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Saved version");
  await page.locator("draft-editor .review-item").nth(1).click();
  await expect(editor).toHaveText(text);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("aside")).toBeHidden();
  const pdf = await page.pdf({ format: "A4" });
  expect(pdf.length).toBeGreaterThan(5000);
});
