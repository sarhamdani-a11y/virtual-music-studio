import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { decodeWav } from "../../src/lib/audio/wav";
import { peak } from "../../src/lib/audio/dsp";

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByTestId("audio-status")).toHaveAttribute("data-hydrated", "true");
}

async function recordAndDownload(page: Page, play: () => Promise<void>) {
  await page.getByRole("button", { name: "Record" }).click();
  await expect(page.getByTestId("recorder")).toHaveAttribute("data-status", "recording");
  await play();
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /Stop/ }).click();
  const link = page.getByTestId("download-recording");
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("download", /\.wav$/);
  const [download] = await Promise.all([page.waitForEvent("download"), link.click()]);
  const bytes = await readFile((await download.path())!);
  return decodeWav(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
}

test("records the piano to a WAV that contains the notes played", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page, "/virtual-piano");
  const wav = await recordAndDownload(page, async () => {
    const key = page.locator('[data-color="white"]:not([data-disabled])').nth(3);
    await key.click();
    await page.waitForTimeout(300);
    await key.click();
  });
  expect(wav.channels).toHaveLength(2);
  const seconds = wav.channels[0].length / wav.sampleRate;
  expect(seconds).toBeGreaterThan(0.5);
  expect(seconds).toBeLessThan(10);
  expect(peak(wav.channels[0])).toBeGreaterThan(0.05);
  await expect(page.locator('audio[aria-label="Your recording"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("records the drum kit", async ({ page }) => {
  await open(page, "/virtual-drums");
  const wav = await recordAndDownload(page, async () => {
    await page.locator('[data-pad="snare"]').click();
    await page.locator('[data-pad="kick"]').click();
  });
  expect(peak(wav.channels[0])).toBeGreaterThan(0.05);
});

test("discarding a take removes it", async ({ page }) => {
  await open(page, "/virtual-guitar");
  await page.getByRole("button", { name: "Record" }).click();
  await page.locator('[data-chord="G"]').click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: /Stop/ }).click();
  await expect(page.getByTestId("download-recording")).toBeVisible();
  await page.getByRole("button", { name: "Discard" }).click();
  await expect(page.getByTestId("download-recording")).toHaveCount(0);
});
