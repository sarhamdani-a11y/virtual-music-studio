import { expect, test, type Page } from "@playwright/test";

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  return errors;
}

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByTestId("audio-status")).toHaveAttribute("data-hydrated", "true");
}

async function expectSound(page: Page) {
  await expect
    .poll(async () => Number(await page.getByTestId("output-meter").getAttribute("data-peak")), { timeout: 5000 })
    .toBeGreaterThan(0.02);
}

test.describe("/online-metronome", () => {
  test("clicks in time and cycles through the bar", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "/online-metronome");
    await page.getByLabel("Time signature").selectOption("3/4");
    await page.getByRole("button", { name: /Start/ }).click();
    await expectSound(page);
    // At 100 BPM a 3/4 bar lasts 1.8 s: every beat dot lights up within about two bars.
    const seen = new Set<number>();
    const beats = page.getByTestId("beats").locator("li");
    await expect
      .poll(
        async () => {
          const active = await beats.evaluateAll((items) => items.findIndex((li) => li.hasAttribute("data-active")));
          if (active >= 0) seen.add(active);
          return seen.size;
        },
        { timeout: 6000, intervals: [50] },
      )
      .toBe(3);
    await page.getByRole("button", { name: /Stop/ }).click();
    expect(errors).toEqual([]);
  });

  test("tap tempo and arrow keys change the tempo", async ({ page, isMobile }) => {
    test.skip(isMobile, "Physical keyboard test runs on desktop");
    await open(page, "/online-metronome");
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("t");
      await page.waitForTimeout(500);
    }
    // Four taps 500 ms apart (plus input latency) is close to 120 BPM.
    const tapped = Number((await page.getByTestId("bpm").textContent())!.replace(/\D/g, ""));
    expect(tapped).toBeGreaterThan(105);
    expect(tapped).toBeLessThan(125);
    await page.keyboard.press("Shift+ArrowUp");
    await expect(page.getByTestId("bpm")).toContainText(String(tapped + 10));
  });
});

test.describe("/guitar-tuner", () => {
  test("hears a 110 Hz tone from the microphone as A2 in tune", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "/guitar-tuner");
    await page.getByRole("button", { name: /Start tuner/ }).click();
    await expect(page.getByTestId("mic-status")).toHaveAttribute("data-state", "listening");
    await expect(page.getByTestId("tuner-note")).toHaveText("A2", { timeout: 8000 });
    await expect(page.getByText(/in tune/)).toBeVisible();
    await page.getByRole("button", { name: "Stop listening" }).click();
    expect(errors).toEqual([]);
  });

  test("plays reference notes", async ({ page }) => {
    await open(page, "/guitar-tuner");
    await page.locator('[data-string="0"]').click();
    await expect(page.locator('[data-string="0"]')).toHaveAttribute("aria-pressed", "true");
    await expectSound(page);
    await page.locator('[data-string="0"]').click();
    await expect(page.locator('[data-string="0"]')).toHaveAttribute("aria-pressed", "false");
  });
});

test.describe("/piano-chord-finder", () => {
  test("shows, spells and plays a chord", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "/piano-chord-finder");
    await expect(page.getByTestId("chord-notes")).toHaveText("C – E – G");
    await page.getByLabel("Root note").selectOption("E♭");
    await page.getByLabel("Chord type").selectOption("m7");
    await expect(page.getByTestId("chord-symbol")).toContainText("E♭m7");
    await expect(page.getByTestId("chord-notes")).toHaveText("E♭ – G♭ – B♭ – D♭");
    await expect(page.locator('[data-midi][aria-pressed="true"]')).toHaveCount(4);
    await page.getByRole("button", { name: "Play chord" }).click();
    await expectSound(page);
    expect(errors).toEqual([]);
  });
});

test.describe("/music-scales", () => {
  test("shows, spells and plays a scale", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "/music-scales");
    await page.getByLabel("Root note").selectOption("F");
    await expect(page.getByTestId("scale-notes")).toHaveText("F – G – A – B♭ – C – D – E");
    await page.getByLabel("Scale type").selectOption("minor-pentatonic");
    await page.getByLabel("Root note").selectOption("A");
    await expect(page.getByTestId("scale-notes")).toHaveText("A – C – D – E – G");
    await page.getByRole("button", { name: "Play up" }).click();
    await expectSound(page);
    expect(errors).toEqual([]);
  });
});
