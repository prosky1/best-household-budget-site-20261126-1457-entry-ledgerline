// Ledgerline hand-in program.
//
// What this does, in plain terms: it takes the finished budget site that
// lives next to this file (the app/ folder and the screenshots/ folder)
// and delivers a copy to the grader's output folder, together with a
// dossier.json summary produced by the kit's own dossier builder. The
// grader then re-runs that same builder on what was delivered and expects
// the two dossier files to match exactly, so the caps below must stay in
// sync with the scorer's limits.
//
// Runs on Node 22 with nothing beyond the standard library. When the
// MAKEFUN_OUTPUT_DIR environment variable is set it replaces the default
// output location, which makes local trial runs possible.

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// Limits handed to the dossier builder. Only the text cap changes the
// bytes that come out; the rest make an oversized entry fail here, with a
// clear message, instead of failing later inside the scorer.
const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
} as const;

// Folder that contains this file; the site folders sit beside it.
const entryRoot = dirname(fileURLToPath(import.meta.url));

// Destination: the grader's output folder, or the override for local runs.
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

// Copies one folder tree into another, creating folders as needed and
// keeping only regular files. Returns how many files were copied.
function deliverFolder(sourceDir: string, targetDir: string): number {
  let copied = 0;
  mkdirSync(targetDir, { recursive: true });
  for (const entry of readdirSync(sourceDir, { withFileTypes: true })) {
    const from = join(sourceDir, entry.name);
    const to = join(targetDir, entry.name);
    if (entry.isDirectory()) {
      copied += deliverFolder(from, to);
    } else if (entry.isFile()) {
      copyFileSync(from, to);
      copied += 1;
    } else {
      throw new Error(`Cannot hand in ${from}: it is neither a file nor a folder.`);
    }
  }
  return copied;
}

function requireRegularFile(path: string, what: string): void {
  if (!existsSync(path) || !statSync(path).isFile()) {
    throw new Error(
      `Hand-in stopped: ${what} was not found at ${path}. ` +
        `Build the site first, then run this program again.`,
    );
  }
}

// Total size of every regular file under a folder, for the run summary.
function folderBytes(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) total += folderBytes(full);
    else if (entry.isFile()) total += statSync(full).size;
  }
  return total;
}

function main(): void {
  const appSource = join(entryRoot, "app");
  const shotsSource = join(entryRoot, "screenshots");

  // Fail early and clearly if the site itself is not there.
  requireRegularFile(join(appSource, "index.html"), "the site entry page (app/index.html)");

  mkdirSync(destination, { recursive: true });

  const appFiles = deliverFolder(appSource, join(destination, "app"));

  let shotFiles = 0;
  if (existsSync(shotsSource)) {
    shotFiles = deliverFolder(shotsSource, join(destination, "screenshots"));
  } else {
    mkdirSync(join(destination, "screenshots"), { recursive: true });
  }

  const dossierBytes = buildDossier(destination, DOSSIER_LIMITS);
  writeFileSync(join(destination, "dossier.json"), dossierBytes);

  const deliveredBytes =
    folderBytes(join(destination, "app")) +
    folderBytes(join(destination, "screenshots")) +
    dossierBytes.byteLength;
  console.log(
    `Delivered ${appFiles} site file(s) and ${shotFiles} screenshot(s) to ${destination}; ` +
      `dossier.json is ${dossierBytes.byteLength} bytes; ` +
      `total handed in: ${deliveredBytes} bytes.`,
  );
}

main();
