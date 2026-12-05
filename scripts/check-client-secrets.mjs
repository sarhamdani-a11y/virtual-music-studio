#!/usr/bin/env node
/**
 * Fails the build if server-only secrets could reach the browser.
 * 1. Scans client bundles for server-only env var names and secret key shapes.
 * 2. Fails if any NEXT_PUBLIC_ variable name looks like a secret.
 */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const CLIENT_DIR = ".next/static";
const SERVER_ONLY_NAMES = [
  "SUPABASE_SECRET_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "PADDLE_API_KEY",
  "PADDLE_WEBHOOK_SECRET",
  "WEBHOOK_SECRET",
  "PAYMENT_SECRET_KEY",
];
const SECRET_SHAPES = [
  /sb_secret_[A-Za-z0-9_-]{10,}/,
  /"role"\s*:\s*"service_role"/,
  /pdl_(live|sdbx)_apikey_[A-Za-z0-9_]{10,}/,
];

const problems = [];

for (const name of Object.keys(process.env)) {
  if (name.startsWith("NEXT_PUBLIC_") && /SECRET|SERVICE_ROLE|PRIVATE|PASSWORD|API_KEY$/.test(name)) {
    problems.push(`Environment variable ${name} is public (NEXT_PUBLIC_) but its name suggests a secret.`);
  }
}

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(js|mjs|json|txt|map)$/.test(entry)) {
      const text = readFileSync(path, "utf8");
      for (const name of SERVER_ONLY_NAMES)
        if (text.includes(name)) problems.push(`${path} mentions server-only variable ${name}`);
      for (const shape of SECRET_SHAPES)
        if (shape.test(text)) problems.push(`${path} contains a value shaped like a secret (${shape})`);
      for (const name of SERVER_ONLY_NAMES) {
        const value = process.env[name];
        if (value && value.length >= 12 && text.includes(value)) problems.push(`${path} contains the value of ${name}`);
      }
    }
  }
}

if (!existsSync(CLIENT_DIR)) {
  console.error(`${CLIENT_DIR} not found. Run "next build" first.`);
  process.exit(2);
}
walk(CLIENT_DIR);

if (problems.length > 0) {
  console.error("Secret exposure check FAILED:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log("Secret exposure check passed: no server-only secrets in client bundles.");
