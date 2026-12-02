import assert from 'node:assert/strict';
import { validatePosterImage, POSTER_MAX_BYTES } from './poster-image.js';

const image = { size: POSTER_MAX_BYTES, type: 'image/png', width: 1200, height: 1600 };
validatePosterImage(image);
validatePosterImage({ ...image, type: 'image/jpeg', width: 600, height: 800 });
assert.throws(() => validatePosterImage({ ...image, size: POSTER_MAX_BYTES + 1 }), /5MB/);
for (const [width, height] of [[512,512],[1200,800],[600,1600]]) validatePosterImage({ ...image, width, height });
for (const [width, height] of [[0,800],[-1,800],[NaN,800]]) assert.throws(() => validatePosterImage({ ...image, width, height }), /サイズ/);
assert.throws(() => validatePosterImage({ ...image, width: 1600, height: 1200 }), /1200/);
assert.throws(() => validatePosterImage({ ...image, width: 2400, height: 3200 }), /1200/);
assert.throws(() => validatePosterImage({ ...image, type: 'image/svg+xml' }), /PNG/);
console.log('Poster ratio, dimensions, byte limit and file type validation passed.');
