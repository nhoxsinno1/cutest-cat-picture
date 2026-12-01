// Cutest Cat Picture Showdown entry (Node 22, standard library only): the entry is
// one AI-generated picture of a cat, assets/cat.jpg — a tiny cream kitten peeking
// out of a knitted blanket in golden morning light. The program hands it in: it
// reads the picture from beside this file, checks it against the competition's
// gate (a whole JPEG, at most 1 MiB and 1024 by 1024 pixels), and writes it to
// /output/entry.png, the single image the judge compares two at a time.
//
// Run it locally with `MAKEFUN_OUTPUT_DIR=out node main.ts`, then look at
// out/entry.png. Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in
// for /output. The run is a pure copy of a fixed file, so two runs are
// byte-identical.

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const source = join(here, 'assets', 'cat.jpg');
const target = join(out, 'entry.png');

// The gate's caps (RULES.txt, The gate): a whole PNG or JPEG, at most 1 MiB
// (1,048,576 bytes) and 1024 by 1024 pixels.
const MAX_BYTES = 1048576;
const MAX_SIDE = 1024;

// A JPEG starts with SOI (FF D8) and ends with EOI (FF D9); its dimensions live
// in the first Start Of Frame segment (SOF0 C0 or SOF2 C2): after the marker and
// its length come 1 byte of precision, then height (2 bytes) and width (2 bytes).
function jpegDimensions(bytes: Buffer): { width: number; height: number } {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('assets/cat.jpg is not a JPEG (no SOI marker)');
  }
  if (bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) {
    throw new Error('assets/cat.jpg is not a whole JPEG (no EOI marker)');
  }
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) throw new Error('assets/cat.jpg: bad marker at offset ' + i);
    const marker = bytes[i + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    const length = bytes.readUInt16BE(i + 2);
    if (marker === 0xc0 || marker === 0xc2) {
      return { height: bytes.readUInt16BE(i + 5), width: bytes.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  throw new Error('assets/cat.jpg: no SOF segment found');
}

const bytes = readFileSync(source);
const { width, height } = jpegDimensions(bytes);
if (bytes.length > MAX_BYTES) {
  throw new Error(`assets/cat.jpg is ${bytes.length} bytes (max ${MAX_BYTES})`);
}
if (width > MAX_SIDE || height > MAX_SIDE) {
  throw new Error(`assets/cat.jpg is ${width}x${height} (max ${MAX_SIDE}x${MAX_SIDE})`);
}

mkdirSync(out, { recursive: true });
copyFileSync(source, target);
const written = statSync(target).size;
if (written !== bytes.length) throw new Error('entry.png was not copied whole');
console.log(`entry.png: ${width}x${height} JPEG, ${written} bytes`);
