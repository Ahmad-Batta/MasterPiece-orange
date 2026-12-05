export const CROP_SIZE = 256;

export function cropGeometry(dimensions, zoom, offset) {
  const scale = Math.max(CROP_SIZE / dimensions.width, CROP_SIZE / dimensions.height) * zoom;
  const width = dimensions.width * scale;
  const height = dimensions.height * scale;
  const maxX = Math.max(0, (width - CROP_SIZE) / 2);
  const maxY = Math.max(0, (height - CROP_SIZE) / 2);
  const x = Math.max(-maxX, Math.min(maxX, offset.x));
  const y = Math.max(-maxY, Math.min(maxY, offset.y));

  return {
    scale, width, height, maxX, maxY,
    x, y,
    left: (CROP_SIZE - width) / 2 + x,
    top: (CROP_SIZE - height) / 2 + y,
  };
}

export function cropSource(geometry) {
  return {
    x: -geometry.left / geometry.scale,
    y: -geometry.top / geometry.scale,
    size: CROP_SIZE / geometry.scale,
  };
}
