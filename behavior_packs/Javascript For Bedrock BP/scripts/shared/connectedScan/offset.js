/** Pack a relative offset into one integer key, so the visited set stays a Set of numbers. */
export const packOffset = (dx, dy, dz, half, stride) => ((dx + half) * stride + (dy + half)) * stride + (dz + half);
