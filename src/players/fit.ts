const TOP = 46 // the drawing keeps this much clear for the phone's own status bar

/** Scales the 390 by 844 drawing to the screen, below the notch, without moving any part of it. */
export function fit(width: number, height: number, safeTop: number) {
  const plain = Math.min(width / 390, height / 844)
  const scale = safeTop > TOP * plain ? Math.min(width / 390, (height - safeTop) / (844 - TOP)) : plain
  const lowest = safeTop - TOP * scale
  return { scale, left: (width - 390 * scale) / 2, top: Math.max(lowest, (height - 844 * scale) / 2) }
}
