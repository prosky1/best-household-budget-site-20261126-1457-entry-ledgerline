// Ledgerline hand-in program.
//
// Job: mirror the site's two payload trees (app/ and screenshots/) into the
// output directory and seal them with the dossier the kit library builds
// from exactly those bytes. The grader rebuilds the dossier with the same
// library and compares byte for byte, so this file adds no formatting of
// its own: the dossier bytes come straight out of buildDossier.
//
// The run is a small pipeline of named stages, each failing loudly with
// the stage name so a broken hand-in is easy to locate:
//
//   1. locateOutput   where the payload goes (MAKEFUN_OUTPUT_DIR, else /output)
//   2. auditSources   refuse early when app/index.html or the shots are absent
//   3. mirrorTree     copy one tree across, plain files and directories only
//   4. sealDossier    buildDossier over the mirrored output, written verbatim
//
// Standard library only; Node runs this .ts file directly.

import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-frontend.ts';

/** Caps the scorer hands buildDossier; passing them makes this run refuse where it would. */
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
} as const;

/** The two trees an entry hands in, relative to this program. */
const PAYLOAD_TREES = ['app', 'screenshots'] as const;

/** A stage-tagged failure: the message always names the stage that stopped the run. */
class HandInError extends Error {
  readonly stage: string;
  constructor(stage: string, detail: string) {
    super(`[${stage}] ${detail}`);
    this.name = 'HandInError';
    this.stage = stage;
  }
}

/** Stage 1 — the output directory: MAKEFUN_OUTPUT_DIR outside the grader, /output inside it. */
function locateOutput(): string {
  const override = process.env.MAKEFUN_OUTPUT_DIR;
  const target = override !== undefined && override.trim() !== '' ? override : '/output';
  return resolve(target);
}

/** The directory this program lives in: the repository root holding app/ and screenshots/. */
function repositoryRoot(): string {
  return dirname(fileURLToPath(import.meta.url));
}

/** Stage 2 — check the payload exists before a single byte is copied. */
function auditSources(root: string): void {
  const stage = 'auditSources';

  const indexPage = join(root, 'app', 'index.html');
  if (!existsSync(indexPage)) {
    throw new HandInError(stage, 'app/index.html is missing: the site must open at app/index.html');
  }
  if (!lstatSync(indexPage).isFile()) {
    throw new HandInError(stage, 'app/index.html is not a regular file');
  }

  const shotsDir = join(root, 'screenshots');
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    throw new HandInError(stage, 'screenshots/ is missing: an entry hands in 3 or 4 screenshots of the site');
  }
  const shots = readdirSync(shotsDir, { withFileTypes: true }).filter(
    (entry) => entry.isFile() && !entry.name.startsWith('.'),
  );
  if (shots.length < 3 || shots.length > 4) {
    throw new HandInError(stage, `screenshots/ holds ${shots.length} image file(s); the entry needs 3 or 4`);
  }
}

/**
 * Stage 3 — mirror one payload tree into the output, entry by entry.
 * Only plain files and directories cross over: a symbolic link or any
 * other special file stops the run, because the gate refuses them too.
 * Returns how many files were copied.
 */
function mirrorTree(sourceDir: string, targetDir: string): number {
  const stage = 'mirrorTree';
  let copied = 0;

  const walk = (from: string, to: string): void => {
    mkdirSync(to, { recursive: true });
    for (const entry of readdirSync(from, { withFileTypes: true })) {
      const sourcePath = join(from, entry.name);
      const targetPath = join(to, entry.name);
      if (entry.isDirectory()) {
        walk(sourcePath, targetPath);
      } else if (entry.isFile()) {
        copyFileSync(sourcePath, targetPath);
        copied++;
      } else {
        throw new HandInError(stage, `${sourcePath}: not a plain file or directory (links and special files are refused)`);
      }
    }
  };

  walk(sourceDir, targetDir);
  return copied;
}

/** Stage 4 — build the dossier from the mirrored output and write it untouched. */
function sealDossier(outputDir: string): number {
  const dossierBytes = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
  return dossierBytes.length;
}

/** Run the stages in order; any failure names its stage and ends the run non-zero. */
function main(): void {
  const outputDir = locateOutput();
  const root = repositoryRoot();

  auditSources(root);

  mkdirSync(outputDir, { recursive: true });
  let totalFiles = 0;
  for (const tree of PAYLOAD_TREES) {
    totalFiles += mirrorTree(join(root, tree), join(outputDir, tree));
  }

  const dossierSize = sealDossier(outputDir);
  console.log(`hand-in complete: ${totalFiles} payload file(s) mirrored to ${outputDir}, dossier.json ${dossierSize} bytes`);
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}
