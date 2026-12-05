
const { test, expect } = require("@playwright/test");

const pages = [
  { path: "/index.html", heading: "Know every" },
  { path: "/dashboard.html", heading: "Asset Dashboard" },
  { path: "/register.html", heading: "Register Asset" },
  { path: "/allocations.html", heading: "Allocations" },
  { path: "/reports.html", heading: "Reports" },
  { path: "/activity.html", heading: "Activity Log" }
];

test.describe("ITTechGenie application pages", () => {
  for (const item of pages) {
    test(`Load ${item.path}`, async ({ page }) => {
      await page.goto(item.path);

      await expect(page.locator("body")).toBeVisible();
      await expect(page.locator("main h1").first())
        .toContainText(item.heading);
    });
  }
});

test("Required application files are available", async ({ request }) => {
  const files = [
    "/css/styles.css",
    "/js/theme.js",
    "/js/store.js",
    "/js/common.js",
    "/js/home.js",
    "/js/dashboard.js",
    "/js/register.js",
    "/js/allocations.js",
    "/js/reports.js",
    "/js/activity.js"
  ];

  for (const file of files) {
    const response = await request.get(file);

    expect(
      response.status(),
      `Missing application file: ${file}`
    ).toBe(200);
  }
});
