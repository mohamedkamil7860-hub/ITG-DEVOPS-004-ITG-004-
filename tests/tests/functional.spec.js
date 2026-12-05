const { test, expect } = require("@playwright/test");

const STORAGE_KEY = "ittechgenie.assets.v1";

async function registerAsset(page, model = "Latitude 5440") {
  await page.goto("/register.html");

  await page.locator("#assetType").selectOption("Laptop");
  await page.locator("#manufacturer").fill("Dell");
  await page.locator("#model").fill(model);
  await page.locator("#purchaseDate").fill("2024-02-01");

  const assetId = await page.locator("#assetId").inputValue();

  await page.locator("#assetForm button[type='submit']").click();

  await expect(page.locator(".toast.success").last())
    .toContainText(`Registered ${assetId}`);

  return assetId;
}

async function getStoredAssets(page) {
  return page.evaluate((key) => {
    return JSON.parse(localStorage.getItem(key) || "[]");
  }, STORAGE_KEY);
}

test.describe("ITTechGenie functional tests", () => {

test.beforeEach(async ({ page }) => {
  await page.goto("/index.html");

  await page.evaluate((key) => {
    localStorage.removeItem(key);
  }, STORAGE_KEY);
});

  test("TC01 - Register an asset and generate unique IDs", async ({ page }) => {
    const firstId = await registerAsset(page, "Latitude 5440");

    expect(firstId).toBe("LAP-0001");

    const secondId = await registerAsset(page, "Latitude 5450");

    expect(secondId).toBe("LAP-0002");

    const assets = await getStoredAssets(page);

    expect(assets).toHaveLength(2);
    expect(assets[0].status).toBe("Available");
    expect(assets[1].status).toBe("Available");
  });

  test("TC02 - Reject a future purchase date", async ({ page }) => {
    await page.goto("/register.html");

    await page.locator("#assetType").selectOption("Laptop");
    await page.locator("#manufacturer").fill("Dell");
    await page.locator("#model").fill("Future Model");
    await page.locator("#purchaseDate").fill("2099-01-01");

    await page.locator("#assetForm button[type='submit']").click();

    await expect(page.locator(".toast.error").last())
      .toContainText("Purchase date cannot be in the future");

    const assets = await getStoredAssets(page);
    expect(assets).toHaveLength(0);
  });

  test("TC03 - Allocate an available asset", async ({ page }) => {
    const assetId = await registerAsset(page);

    await page.goto("/allocations.html");

    await page.locator("#allocAssetId").fill(assetId);
    await page.locator("#employeeId").fill("EMP1001");
    await page.locator("#employeeName").fill("Mano Krishna");
    await page.locator("#department").fill("Engineering");

    await page.locator("#allocForm button[type='submit']").click();

    await expect(page.locator("#allocatedBody"))
      .toContainText(assetId);

    await expect(page.locator("#allocatedBody"))
      .toContainText("Mano Krishna");

    const assets = await getStoredAssets(page);

    expect(assets[0].status).toBe("Allocated");
    expect(assets[0].employee.id).toBe("EMP1001");
  });

  test("TC04 - Prevent duplicate allocation", async ({ page }) => {
    const assetId = await registerAsset(page);

    await page.goto("/allocations.html");

    await page.locator("#allocAssetId").fill(assetId);
    await page.locator("#employeeId").fill("EMP1001");
    await page.locator("#employeeName").fill("Mano Krishna");

    await page.locator("#allocForm button[type='submit']").click();

    await expect(page.locator("#allocatedBody"))
      .toContainText("Mano Krishna");

    await page.locator("#allocAssetId").fill(assetId);
    await page.locator("#employeeId").fill("EMP1002");
    await page.locator("#employeeName").fill("Arun Kumar");

    await page.locator("#allocForm button[type='submit']").click();

    await expect(page.locator(".toast.error").last())
      .toContainText("already allocated");

    const assets = await getStoredAssets(page);

    expect(assets[0].status).toBe("Allocated");
    expect(assets[0].employee.id).toBe("EMP1001");
  });

  test("TC05 - Return an allocated asset", async ({ page }) => {
    const assetId = await registerAsset(page);

    await page.goto("/allocations.html");

    await page.locator("#allocAssetId").fill(assetId);
    await page.locator("#employeeId").fill("EMP1001");
    await page.locator("#employeeName").fill("Mano Krishna");

    await page.locator("#allocForm button[type='submit']").click();

    await expect(page.locator("#allocatedBody"))
      .toContainText(assetId);

    await page.locator(`[data-return="${assetId}"]`).click();

    await expect(page.locator("#allocatedBody"))
      .not.toContainText(assetId);

    const assets = await getStoredAssets(page);

    expect(assets[0].status).toBe("Available");
    expect(assets[0].employee).toBeNull();
  });

  test("TC06 - Automatically return an asset when status changes", async ({ page }) => {
    const assetId = await registerAsset(page);

    await page.goto("/allocations.html");

    await page.locator("#allocAssetId").fill(assetId);
    await page.locator("#employeeId").fill("EMP1001");
    await page.locator("#employeeName").fill("Mano Krishna");

    await page.locator("#allocForm button[type='submit']").click();

    await page.locator("#statusAsset").selectOption(assetId);
    await page.locator("#newStatus")
      .selectOption({ label: "Under Maintenance" });

    await page.locator("#statusForm button[type='submit']").click();

    const assets = await getStoredAssets(page);

    expect(assets[0].status).toBe("Under Maintenance");
    expect(assets[0].employee).toBeNull();

    expect(assets[0].history.map((item) => item.action))
      .toContain("Auto-returned");
  });

  test("TC07 - Prevent allocation of an asset under maintenance", async ({ page }) => {
    const assetId = await registerAsset(page);

    await page.goto("/allocations.html");

    await page.locator("#statusAsset").selectOption(assetId);
    await page.locator("#newStatus")
      .selectOption({ label: "Under Maintenance" });

    await page.locator("#statusForm button[type='submit']").click();

    await page.locator("#allocAssetId").fill(assetId);
    await page.locator("#employeeId").fill("EMP1001");
    await page.locator("#employeeName").fill("Mano Krishna");

    await page.locator("#allocForm button[type='submit']").click();

    await expect(page.locator(".toast.error").last())
      .toContainText("cannot be allocated");

    const assets = await getStoredAssets(page);

    expect(assets[0].status).toBe("Under Maintenance");
  });

  test("TC08 - Activity log records registration and allocation", async ({ page }) => {
    const assetId = await registerAsset(page);

    await page.goto("/allocations.html");

    await page.locator("#allocAssetId").fill(assetId);
    await page.locator("#employeeId").fill("EMP1001");
    await page.locator("#employeeName").fill("Mano Krishna");

    await page.locator("#allocForm button[type='submit']").click();

    await page.goto("/activity.html");

    await expect(page.locator("#timeline"))
      .toContainText(assetId);

    await expect(page.locator("#timeline"))
      .toContainText("Allocated");

    await expect(page.locator("#timeline"))
      .toContainText("Registered");
  });

  test("TC09 - Reports show correct asset totals", async ({ page }) => {
    await registerAsset(page, "Latitude 5440");

    await page.goto("/reports.html");

    await expect(page.locator("#rpTotal")).toHaveText("1");
    await expect(page.locator("#rpAvailable")).toHaveText("1");
    await expect(page.locator("#rpAllocated")).toHaveText("0");
  });

});
