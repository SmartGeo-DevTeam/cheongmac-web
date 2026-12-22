import assert from 'node:assert/strict';
import sharp from 'sharp';
import { optimizeImage } from '../src/app/_lib/images/optimize.server.ts';
for (const format of ['png', 'jpeg', 'webp']) {
  const input = await sharp({create:{width:2400,height:1200,channels:4,background:{r:20,g:100,b:180,alpha:0.5}}})[format]().toBuffer();
  const result = await optimizeImage(new File([input], `test.${format}`, {type:`image/${format}`}), 'heroDesktop');
  const meta = await sharp(result.bytes).metadata();
  assert.equal(meta.format, 'webp'); assert.equal(meta.width, 1920); assert.equal(meta.height, 960);
  if (format !== 'jpeg') assert.equal(meta.hasAlpha, true);
  console.log(`PASS ${format} -> webp: ${input.length} -> ${result.bytes.length} bytes`);
}
await assert.rejects(optimizeImage(new File(['invalid'], 'bad.png', {type:'image/png'})));
const png = await sharp({create:{width:100,height:50,channels:3,background:'red'}}).png().toBuffer();
await assert.rejects(optimizeImage(new File([png], 'bad.jpg', {type:'image/jpeg'})));
const small = await optimizeImage(new File([png], 'small.png', {type:'image/png'}));
assert.equal(small.width,100); assert.equal(small.height,50);
console.log('PASS invalid input, MIME mismatch, no enlargement');
