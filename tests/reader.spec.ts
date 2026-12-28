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
test("Tamil image and scanned PDF extraction",async({page,browser})=>{
 const source=await browser.newPage({viewport:{width:1400,height:420}});
 await source.setContent('<div style="background:white;color:black;padding:35px;font:40px Arial"><p>புல எண்: 125/2A</p><p>உரிமையாளர்: குமார்</p></div>');
 const image=await source.screenshot();
 await source.setContent('<img style="width:700px" src="data:image/png;base64,'+image.toString('base64')+'">');
 const pdf=await source.pdf();await source.close();
 await page.goto('/');await page.locator('nav').getByText('AI Document Reader',{exact:true}).click();
 for(const file of [{name:'tamil.png',mimeType:'image/png',buffer:image},{name:'scan.pdf',mimeType:'application/pdf',buffer:pdf}]){
 await page.getByLabel('Upload document').setInputFiles(file);
 await expect(page.getByRole('status')).toContainText('Text extracted',{timeout:90000});
 await expect(page.getByLabel('Extracted text')).toHaveValue(/125/);
 await expect(page.getByLabel('Extracted text')).toHaveValue(/[அ-ஹ]/);
 }
});
test("verification updates, bad uploads recover, labels are legible",async({page})=>{
 await page.goto('/');await page.locator('nav').getByText('Document Verification',{exact:true}).click();
 await page.getByLabel('Upload document').setInputFiles({name:'bad.pdf',mimeType:'application/pdf',buffer:Buffer.from('bad pdf')});
 await expect(page.getByRole('status')).toContainText('Unable to read');
 await expect(page.getByLabel('Upload document')).toBeEnabled();
 const input=page.getByLabel('Extracted text');
 await input.fill('Survey number: 125/2A\nOwner: Sample owner A');
 await page.getByText('Check against local registry',{exact:true}).click();await expect(page.getByText('Owner text matches.',{exact:false})).toBeVisible();
 await input.fill('புல எண்: ௧௨௫/௨A\nஉரிமையாளர்: Sample owner A');await expect(page.getByText('Record comparison',{exact:true})).toHaveCount(0);
 await page.getByText('Check against local registry',{exact:true}).click();await expect(page.getByText('Owner text matches.',{exact:false})).toBeVisible();
 await page.locator('nav').getByText('Land Search',{exact:true}).click();
 await page.getByLabel('Focus survey').selectOption('216/3');
 const label=page.locator('.survey-label').filter({hasText:'216/3'});
 await expect(label).toBeVisible();expect(await label.evaluate(e=>getComputedStyle(e).fontSize)).toBe('15px');
});
