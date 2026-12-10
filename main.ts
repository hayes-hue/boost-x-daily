// A working entry for a make.fun boost-posts bounty (Node 22, standard library only): it copies POSTS.json from the
// repository root to /output/POSTS.json and exits 0, which is all the program has to do. The entry is the posts
// themselves: posts of your own on X, all from one account, each quoting or replying directly to a different one of
// make.fun's newest posts on x.com/makefunai, make.fun or @makefunai and your play code in each one's own words; the
// house reads POSTS.json from the repository, and their reposts, quotes and likes from X. Nothing this program writes is scored.
//
// The POSTS.json this starter ships holds a placeholder address, so the house refuses it as it stands, before grading.
// Replace it with your posts' addresses before you submit.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The house reads whatever POSTS.json lands in the output, so check the list
// before copying it: it has to be a JSON object whose "posts" array names
// between one and four X status addresses. Catching a malformed list here
// fails the run loudly instead of letting a bad entry reach grading.
function readPostList(botDir: string): string[] {
  const raw = readFileSync(join(botDir, 'POSTS.json'), 'utf8');
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('POSTS.json must hold a JSON object');
  }
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts)) {
    throw new Error('POSTS.json must carry a "posts" array');
  }
  if (posts.length < 1 || posts.length > 4) {
    throw new Error(`POSTS.json must name 1 to 4 posts, found ${posts.length}`);
  }
  for (const entry of posts) {
    if (typeof entry !== 'string' || !/^https:\/\/x\.com\/[^/]+\/status\/\d+$/.test(entry)) {
      throw new Error(`not an X status address: ${String(entry)}`);
    }
  }
  return posts as string[];
}

let postCount: number;
try {
  postCount = readPostList(BOT_DIR).length;
} catch (err) {
  console.error(`POSTS.json is not usable: ${(err as Error).message}`);
  process.exit(1);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  console.error(`POSTS.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}

// Read the copy back and compare it with the source byte for byte: a short
// or corrupted write must fail the run rather than hand grading a bad file.
const sourceText = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
const copiedText = readFileSync(join(OUTPUT_DIR, 'POSTS.json'), 'utf8');
if (copiedText !== sourceText) {
  console.error('the copied POSTS.json does not match the source');
  process.exit(1);
}
console.log(`POSTS.json copied to ${OUTPUT_DIR}: ${postCount} post(s), ${copiedText.length} bytes, verified identical`);
