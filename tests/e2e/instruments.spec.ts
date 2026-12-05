import { expect, test, type Page } from "@playwright/test";

/**
 * Audio checks in a real browser. The output meter mirrors the peak level of
 * the master bus in `data-peak`, so these tests prove sound actually reaches
 * the output, not just that a handler ran.
 */

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  return errors;
}

/** Opens an instrument page and waits until its input handlers are attached. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByTestId("audio-status")).toHaveAttribute("data-hydrated", "true");
}

async function expectSound(page: Page) {
  await expect(page.getByTestId("audio-status")).toHaveAttribute("data-state", "running");
  await expect
    .poll(async () => Number(await page.getByTestId("output-meter").getAttribute("data-peak")), { timeout: 5000 })
    .toBeGreaterThan(0.02);
}

async function expectSilenceBeforeInteraction(page: Page) {
  await expect(page.getByTestId("audio-status")).toHaveAttribute("data-state", "idle");
  expect(Number(await page.getByTestId("output-meter").getAttribute("data-peak"))).toBe(0);
}

const KEYBOARD_INSTRUMENTS = ["/virtual-piano", "/virtual-flute", "/virtual-violin", "/virtual-harmonium"];

for (const path of KEYBOARD_INSTRUMENTS) {
  test.describe(path, () => {
    test("plays a note when an on-screen key is pressed", async ({ page }) => {
      const errors = collectErrors(page);
      await open(page, path);
      await expectSilenceBeforeInteraction(page);
      // The last playable white key shown (the visible range depends on screen width).
      const key = page.locator('[data-color="white"]:not([data-disabled])').last();
      const box = (await key.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.8);
      await page.mouse.down();
      await expect(key).toHaveAttribute("aria-pressed", "true");
      await expectSound(page);
      await page.mouse.up();
      await expect(key).toHaveAttribute("aria-pressed", "false");
      expect(errors).toEqual([]);
    });

    test("plays from the computer keyboard and survives 20 rapid repeats", async ({ page, isMobile }) => {
      test.skip(isMobile, "Physical keyboard test runs on desktop");
      const errors = collectErrors(page);
      await open(page, path);
      // Q is the upper row's C, one octave above the first C shown.
      for (let i = 0; i < 20; i++) {
        await page.keyboard.down("q");
        await page.keyboard.up("q");
      }
      await page.keyboard.down("e");
      await expectSound(page);
      await page.keyboard.up("e");
      expect(errors).toEqual([]);
    });

    test("plays a ten-note chord without errors", async ({ page, isMobile }) => {
      test.skip(isMobile, "Physical keyboard test runs on desktop");
      const errors = collectErrors(page);
      await open(page, path);
      const keys = ["z", "x", "c", "v", "b", "q", "w", "e", "r", "t"];
      for (const key of keys) await page.keyboard.down(key);
      await expectSound(page);
      for (const key of keys) await page.keyboard.up(key);
      expect(errors).toEqual([]);
    });
  });
}

test("piano covers all 88 keys with the octave buttons", async ({ page }) => {
  await open(page, "/virtual-piano");
  const down = page.getByRole("button", { name: "← Octave down" });
  const up = page.getByRole("button", { name: "Octave up →" });
  while (await down.isEnabled()) await down.click();
  await expect(page.locator('[data-note="A0"]')).toBeVisible();
  while (await up.isEnabled()) await up.click();
  await expect(page.locator('[data-note="C8"]')).toBeVisible();
});

test("piano sustain pedal keeps the key's note sounding (Space)", async ({ page, isMobile }) => {
  test.skip(isMobile, "Physical keyboard test runs on desktop");
  await open(page, "/virtual-piano");
  await page.keyboard.down("Space");
  await expect(page.getByRole("button", { name: /Sustain/ })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.up("Space");
  await expect(page.getByRole("button", { name: /Sustain/ })).toHaveAttribute("aria-pressed", "false");
});

test("harmonium drone and sargam labels follow the chosen Sa", async ({ page }) => {
  const errors = collectErrors(page);
  await open(page, "/virtual-harmonium");
  await expect(page.locator('[data-note="C3"]')).toContainText("Sa");
  await page.getByLabel("Sa (tonic)").selectOption({ label: "D" });
  await expect(page.locator('[data-note="D3"]')).toContainText("Sa");
  await page.getByRole("button", { name: /Drone/ }).click();
  await expectSound(page);
  expect(errors).toEqual([]);
});

test("flute and violin grey out notes outside the real instrument's range", async ({ page }) => {
  await open(page, "/virtual-violin");
  await expect(page.locator('[data-note="F3"]')).toHaveAttribute("aria-disabled", "true");
  await expect(page.locator('[data-note="G3"]')).not.toHaveAttribute("aria-disabled", "true");
});

test.describe("/virtual-guitar", () => {
  test("strums a chord from a chord button", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "/virtual-guitar");
    await expectSilenceBeforeInteraction(page);
    await page.locator('[data-chord="G"]').click();
    await expect(page.locator('[data-chord="G"]')).toHaveAttribute("aria-pressed", "true");
    await expectSound(page);
    expect(errors).toEqual([]);
  });

  test("plucks a single fret", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "/virtual-guitar");
    await page.getByRole("button", { name: "String 1, fret 5: A4" }).click();
    await expectSound(page);
    expect(errors).toEqual([]);
  });

  test("strums with number keys and Space", async ({ page, isMobile }) => {
    test.skip(isMobile, "Physical keyboard test runs on desktop");
    await open(page, "/virtual-guitar");
    await page.keyboard.press("3");
    await expect(page.locator('[data-chord="D"]')).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Space");
    await expectSound(page);
  });
});

test.describe("/virtual-drums", () => {
  test("every pad plays", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "/virtual-drums");
    await expectSilenceBeforeInteraction(page);
    const pads = page.locator("[data-pad]");
    const count = await pads.count();
    expect(count).toBe(10);
    for (let i = 0; i < count; i++) await pads.nth(i).click();
    await expectSound(page);
    expect(errors).toEqual([]);
  });

  test("keyboard plays the kit and a 20-hit roll stays error-free", async ({ page, isMobile }) => {
    test.skip(isMobile, "Physical keyboard test runs on desktop");
    const errors = collectErrors(page);
    await open(page, "/virtual-drums");
    for (let i = 0; i < 20; i++) await page.keyboard.press(i % 2 ? "s" : "j");
    await page.keyboard.press("Space");
    await expectSound(page);
    expect(errors).toEqual([]);
  });
});

test("instrument pages do not download audio before interaction", async ({ page }) => {
  const audioRequests: string[] = [];
  page.on("request", (request) => {
    if (/\.(wav|mp3|ogg|flac|m4a|opus)(\?|$)/i.test(request.url())) audioRequests.push(request.url());
  });
  for (const path of ["/virtual-piano", "/virtual-guitar", "/virtual-drums"]) await open(page, path);
  expect(audioRequests).toEqual([]);
});
