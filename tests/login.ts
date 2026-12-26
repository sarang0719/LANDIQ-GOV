import { expect, Page } from "@playwright/test";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHmac } from "node:crypto";

type Role = "citizen" | "officer";

// RFC 6238 authenticator for the isolated local test identities.
function otp(base32: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...base32.replace(/\s|=/g, "").toUpperCase()]
    .map((c) => {
      const n = alphabet.indexOf(c);
      if (n < 0) throw Error("Invalid enrollment key");
      return n.toString(2).padStart(5, "0");
    })
    .join("");
  const secret = Buffer.from(
    (bits.match(/.{8}/g) || []).map((b) => parseInt(b, 2)),
  );
  const timestamp = Buffer.alloc(8);
  timestamp.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const hash = createHmac("sha1", secret).update(timestamp).digest();
  return String(
    (hash.readUInt32BE(hash[19] & 15) & 0x7fffffff) % 1000000,
  ).padStart(6, "0");
}

export async function login(page: Page, role: Role) {
  const user = "test-" + role;
  const password = JSON.parse(readFileSync(".local/credentials.json", "utf8"))[
    user
  ];
  const keyFile = ".local/" + user + "-otp";
  await page.goto("/");
  await page.locator("#username").fill(user);
  await page.locator("#password").fill(password);
  await page.locator("#kc-login").click();
  const manual = page.locator("#mode-manual");
  const totp = page.locator("#otp, #totp");
  await expect(totp).toBeVisible({ timeout: 20000 });
  expect((await page.request.get('http://127.0.0.1:4180/api/parcels')).status()).toBe(401);
  let secret: string;
  if (await manual.count()) {
    await manual.click();
    secret = (await page.locator("#kc-totp-secret-key").innerText()).replace(
      /\s/g,
      "",
    );
    writeFileSync(keyFile, secret, { mode: 0o600 });
  } else {
    if (!existsSync(keyFile))
      throw Error("Test identity is enrolled with a different local state");
    secret = readFileSync(keyFile, "utf8");
  }
  // Wait for a fresh time step on each subsequent login (one-use code policy).
  const lastFile = keyFile + ".step",
    counter = () => Math.floor(Date.now() / 30000);
  if (
    (existsSync(lastFile) &&
      Number(readFileSync(lastFile, "utf8")) === counter()) ||
    Date.now() % 30000 > 27000
  ) {
    await new Promise((done) => setTimeout(done, 30200 - (Date.now() % 30000)));
  }
  const label = page.locator("#userLabel");
  if (await label.count()) await label.fill("Local integration tests");
  writeFileSync(lastFile, String(counter()), { mode: 0o600 });
  await totp.fill(otp(secret));
  await page
    .locator("form")
    .filter({ has: totp })
    .locator("[type=submit]")
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Workspace overview" }),
  ).toBeVisible({ timeout: 30000 });
}
