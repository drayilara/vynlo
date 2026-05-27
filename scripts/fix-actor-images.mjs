/**
 * Fix actor image_url: regenerate 2K PNGs from cover_url webps.
 *
 * Problem: Some actors have temp vendor URLs in image_url (e.g. tempfile.aiquickdraw.com)
 * while cover_url has valid Supabase storage URLs. This script downloads each cover,
 * upscales to 2048px PNG, uploads to the actors bucket, and updates image_url.
 *
 * Usage: node scripts/fix-actor-images.mjs
 *        node scripts/fix-actor-images.mjs --dry-run   (preview without writing)
 *
 * Requires: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY in .env.development
 *           sharp (already in devDependencies)
 */

import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import { readFileSync } from 'fs';
import { resolve } from 'path';

// ── Config ──
const DRY_RUN = process.argv.includes('--dry-run');
const TARGET_WIDTH = 2048;
const BUCKET = 'actors';

// ── Load env ──
const envPath = resolve(process.cwd(), '.env.development');
const envFile = readFileSync(envPath, 'utf8');
const env = Object.fromEntries(
  envFile.split('\n')
    .filter(line => line && !line.startsWith('#'))
    .map(line => {
      const [key, ...rest] = line.split('=');
      return [key.trim(), rest.join('=').trim().replace(/^"|"$/g, '')];
    })
);

const db = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const SUPABASE_STORAGE_HOST = new URL(env.NEXT_PUBLIC_SUPABASE_URL).host;

// ── Main ──
async function main() {
  console.log(DRY_RUN ? '🔍 DRY RUN — no writes\n' : '🚀 Running migration\n');

  // Query all actors
  const { data: actors, error } = await db
    .from('actors')
    .select('id, name, image_url, cover_url');

  if (error) {
    console.error('Failed to query actors:', error.message);
    process.exit(1);
  }

  // Filter to broken rows: image_url doesn't point to our Supabase storage
  const broken = actors.filter(a =>
    a.image_url && !a.image_url.includes(SUPABASE_STORAGE_HOST)
  );

  // Skip rows without a cover_url to regenerate from
  const fixable = broken.filter(a => a.cover_url);
  const unfixable = broken.filter(a => !a.cover_url);

  console.log(`Total actors:    ${actors.length}`);
  console.log(`Broken image_url: ${broken.length}`);
  console.log(`Fixable (has cover_url): ${fixable.length}`);
  if (unfixable.length) {
    console.log(`⚠ Unfixable (no cover_url): ${unfixable.length}`);
    unfixable.forEach(a => console.log(`  - ${a.id} ${a.name || '(unnamed)'}`));
  }
  console.log('');

  if (fixable.length === 0) {
    console.log('Nothing to fix.');
    return;
  }

  let succeeded = 0;
  let failed = 0;
  const failures = [];

  for (const actor of fixable) {
    try {
      console.log(`Processing: ${actor.name || actor.id}`);
      console.log(`  cover_url: ${actor.cover_url}`);
      console.log(`  old image_url: ${actor.image_url}`);

      if (DRY_RUN) {
        console.log(`  → would regenerate as ${BUCKET}/${actor.id}_full.png\n`);
        succeeded++;
        continue;
      }

      // 1. Download cover image
      const res = await fetch(actor.cover_url);
      if (!res.ok) throw new Error(`Download failed: ${res.status} ${res.statusText}`);
      const coverBuffer = Buffer.from(await res.arrayBuffer());

      // 2. Upscale to 2048px wide PNG
      const pngBuffer = await sharp(coverBuffer)
        .resize({ width: TARGET_WIDTH, withoutEnlargement: false })
        .png()
        .toBuffer();

      console.log(`  cover: ${(coverBuffer.length / 1024).toFixed(0)}KB → png: ${(pngBuffer.length / 1024).toFixed(0)}KB`);

      // 3. Upload to storage
      const storagePath = `${actor.id}_full.png`;
      const { error: uploadErr } = await db.storage
        .from(BUCKET)
        .upload(storagePath, pngBuffer, {
          contentType: 'image/png',
          upsert: true,
        });
      if (uploadErr) throw new Error(`Upload failed: ${uploadErr.message}`);

      // 4. Get public URL
      const { data: urlData } = db.storage.from(BUCKET).getPublicUrl(storagePath);
      const newUrl = urlData.publicUrl;

      // 5. Update DB
      const { error: updateErr } = await db
        .from('actors')
        .update({ image_url: newUrl })
        .eq('id', actor.id);
      if (updateErr) throw new Error(`DB update failed: ${updateErr.message}`);

      console.log(`  ✓ new image_url: ${newUrl}\n`);
      succeeded++;
    } catch (err) {
      console.error(`  ✗ FAILED: ${err.message}\n`);
      failures.push({ id: actor.id, name: actor.name, error: err.message });
      failed++;
    }
  }

  // Summary
  console.log('─'.repeat(50));
  console.log(`Done. ${succeeded} succeeded, ${failed} failed out of ${fixable.length}.`);
  if (failures.length) {
    console.log('\nFailures:');
    failures.forEach(f => console.log(`  ${f.id} (${f.name}): ${f.error}`));
  }
}

main().catch(err => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
