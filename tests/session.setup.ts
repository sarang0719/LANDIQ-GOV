import { test as setup } from "@playwright/test";
import { login } from "./login";
setup(
  "Sign in with the test citizen and an authenticator code",
  async ({ page }) => {
    await login(page, "citizen");
    await page.context().storageState({ path: ".local/citizen-session.json" });
  },
);
