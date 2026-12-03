import { expect, test } from "@playwright/test";

const cardSelector = ".fs-virtual-waterfall-item";

async function nextPaint(page) {
  await page.evaluate(() => new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  }));
}

test("resizes without overlaps or horizontal overflow", async ({ page }) => {
  await page.goto("/");
  await page.locator("article").first().waitFor();
  for (const [width, height, columns] of [[280, 653, 1], [390, 844, 2], [768, 1024, 3], [1440, 900, 6]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.locator(cardSelector).evaluateAll((cards) => {
      const rects = cards.map((card) => card.getBoundingClientRect());
      const ends = new Map();
      let correctlySpaced = true;
      for (const rect of rects) {
        if (ends.has(rect.left) && Math.abs(rect.top - ends.get(rect.left) - 15) > 1) {
          correctlySpaced = false;
        }
        ends.set(rect.left, rect.bottom);
      }
      const doc = document.documentElement;
      return { columns: ends.size, correctlySpaced, overflow: doc.scrollWidth - doc.clientWidth };
    })).toEqual({ columns, correctlySpaced: true, overflow: 0 });
  }
});

test("keeps card footers visible at fractional zoom", async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 800 });
  await page.goto("/");
  await page.addStyleTag({ content: ".feed-page { zoom: 0.9 }" });
  await page.locator("article").first().waitFor();
  await expect.poll(() => page.locator(cardSelector).evaluateAll((cards) => {
    const tested = [];
    for (const card of cards) {
      for (const field of card.querySelectorAll(".title, .name, .like")) {
        const r = field.getBoundingClientRect();
        const y = r.top + r.height / 2;
        if (y < 0 || y >= card.closest('[role="region"]').getBoundingClientRect().bottom) continue;
        tested.push(card.contains(document.elementFromPoint(r.left + r.width / 2, y)));
      }
    }
    return tested.length >= 6 && tested.every(Boolean);
  })).toBe(true);
});

test("traverses every note with a bounded number of mounted cards", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const titles = page.locator("article .title");
  await titles.first().waitFor();
  const firstTitle = await titles.first().textContent();
  const seen = new Set();
  const region = page.getByRole("region", { name: "瀑布流" });
  let peak = 0;
  await expect(async () => {
    await nextPaint(page);
    const mounted = await titles.allTextContents();
    for (const title of mounted) seen.add(title);
    peak = Math.max(peak, mounted.length);
    if (seen.size < 57) {
      await region.evaluate((el) => { el.scrollTop += el.clientHeight / 2; });
    }
    expect(seen.size).toBe(57);
  }).toPass({ timeout: 20000, intervals: [60] });
  expect(peak).toBeLessThan(15);
  await expect(page.getByText(firstTitle.trim(), { exact: true })).toHaveCount(0);
  await region.evaluate((el) => { el.scrollTop = 0; });
  await expect(titles.first()).toHaveText(firstTitle.trim());
});

test("retries the failed page and stops after an empty page", async ({ page }) => {
  const requests = [];
  await page.route("**/notes?*", async (route) => {
    const number = Number(new URL(route.request().url()).searchParams.get("page"));
    requests.push(number);
    if (requests.length === 1) return route.fulfill({ status: 503 });
    const json = number === 1 ? [{ id: "one", width: 100, height: 200 }] : [];
    return route.fulfill({ json });
  });
  await page.goto("/tests/browser/pagination.html");
  await page.getByRole("button", { name: "重新加载" }).click();
  await expect(page.locator(cardSelector)).toHaveCount(1);
  const region = page.getByRole("region", { name: "瀑布流" });
  const lastPage = page.waitForResponse("**/notes?page=2&size=1");
  await region.evaluate((el) => { el.scrollTop = el.scrollHeight; });
  await lastPage;
  await region.evaluate((el) => { el.scrollTop = 0; });
  await nextPaint(page);
  await region.evaluate((el) => { el.scrollTop = el.scrollHeight; });
  await nextPaint(page);
  expect(requests).toEqual([1, 1, 2]);
});
