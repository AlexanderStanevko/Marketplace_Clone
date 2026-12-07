const maxArtworkPathLength = 512;
const rasterPath =
  /^\/images\/(?:[A-Za-z0-9][A-Za-z0-9_-]*\/)*[A-Za-z0-9][A-Za-z0-9_.-]*\.(?:png|jpe?g|webp|avif)$/;

export function isArtworkPath(path: unknown): path is string {
  return typeof path === 'string' && path.length <= maxArtworkPathLength && rasterPath.test(path);
}
