import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const context = vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('./poster-service.gs', import.meta.url), 'utf8'), context);
function png(width, height) {
  const bytes = Buffer.alloc(32);
  Buffer.from([137,80,78,71,13,10,26,10]).copy(bytes);
  bytes.write('IHDR', 12);
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return Array.from(bytes);
}
assert.equal(context.validatePosterBytes_(png(1200,1600)).width, 1200);
assert.equal(context.validatePosterBytes_(png(300,400)).height, 400);
for (const [width,height] of [[512,512],[1200,800],[600,1600]]) assert.equal(context.validatePosterBytes_(png(width,height)).width,width);
assert.throws(() => context.validatePosterBytes_(png(0,512)), /サイズ/);
assert.throws(() => context.validatePosterBytes_(png(2400,3200)), /1200/);
assert.throws(() => context.validatePosterBytes_(new Array(5*1024*1024+1).fill(0)), /5MB/);
assert.throws(() => context.validatePosterBytes_([1,2,3]), /PNG/);
let reads = 0;
context.DriveApp = { getFileById: () => { reads++; throw Error('Unexpected private file lookup'); } };
context.applySubmissionPoster_({}, 2, ['掲載用ポスター画像（任意）'], () => '', {snapshot:{}}, 'draft');
assert.equal(reads, 0);
console.log('Server-side poster limits and existing-empty submission compatibility passed.');
