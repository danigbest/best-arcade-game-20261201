// LUMEN DRIFT — the entry program for the make.fun arcade bounty.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's dossier builder.
// Standard library only; runs under Node 22 with no network.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = new URL('.', import.meta.url).pathname;
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(name: string): void {
  const src = join(repoRoot, name);
  const dst = join(outDir, name);
  if (!existsSync(src) || !statSync(src).isDirectory()) {
    throw new Error(`main.ts: ${name}/ is missing from the repository`);
  }
  rmSync(dst, { recursive: true, force: true });
  cpSync(src, dst, { recursive: true });
}

function sha256(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

// After copying, verify every copied file byte for byte: a silent
// partial copy must fail loudly instead of handing in a broken entry.
function verifyTree(name: string): void {
  const src = join(repoRoot, name);
  const dst = join(outDir, name);
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
  for (const file of walk(src)) {
    const rel = file.slice(src.length + 1);
    if (sha256(file) !== sha256(join(dst, rel))) {
      throw new Error(`main.ts: copied ${name}/${rel} does not match the repository`);
    }
  }
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');
verifyTree('game');
verifyTree('screenshots');

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

// A short manifest on stdout so the run log shows what was handed in.
const shotNames = ['1-title.jpg', '2-play.jpg', '3-surge.jpg', '4-gameover.jpg'];
for (const name of shotNames) {
  const p = join(outDir, 'screenshots', name);
  if (!existsSync(p)) throw new Error(`main.ts: screenshot ${name} is missing`);
}
console.log(`LUMEN DRIFT: wrote ${outDir}/dossier.json (${dossier.length} bytes)`);
console.log(`LUMEN DRIFT: game/ + ${shotNames.length} screenshots copied`);
