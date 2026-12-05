import test from 'node:test';
import assert from 'node:assert/strict';
import { CROP_SIZE, cropGeometry, cropSource } from './imageCrop.js';

const dimensions = { width: 600, height: 400 };
const start = cropGeometry(dimensions, 2, { x: 0, y: 0 });

const dragOffsets = [{ x: -24, y: 0 }, { x: 24, y: 0 }, { x: 0, y: -24 }, { x: 0, y: 24 }];

test('pointer drag offsets move the preview in the same visual direction', () => {
  const [left, right, up, down] = dragOffsets.map((offset) => cropGeometry(dimensions, 2, offset));

  assert.ok(left.left < start.left);
  assert.ok(right.left > start.left);
  assert.ok(up.top < start.top);
  assert.ok(down.top > start.top);
  assert.equal(left.top, start.top);
  assert.equal(up.left, start.left);
});

test('canvas source covers the exact pixels displayed by the crop preview', () => {
  for (const zoom of [1, 1.5, 2, 3]) {
    for (const direction of dragOffsets) {
      const preview = cropGeometry(dimensions, zoom, direction);
      const source = cropSource(preview);
      for (const point of [0, CROP_SIZE / 2, CROP_SIZE]) {
        assert.ok(Math.abs(source.x + point * source.size / CROP_SIZE - (point - preview.left) / preview.scale) < 1e-9);
        assert.ok(Math.abs(source.y + point * source.size / CROP_SIZE - (point - preview.top) / preview.scale) < 1e-9);
      }
    }
  }
});

test('pan stays inside source image at every zoom', () => {
  for (const zoom of [1, 2, 3]) {
    const preview = cropGeometry(dimensions, zoom, { x: 10000, y: -10000 });
    const source = cropSource(preview);
    assert.ok(source.x >= 0 && source.y >= 0);
    assert.ok(source.x + source.size <= dimensions.width + 1e-9);
    assert.ok(source.y + source.size <= dimensions.height + 1e-9);
  }
});
