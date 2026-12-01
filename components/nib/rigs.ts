/**
 * How each moving pose of Nib moves. A part is a soft circle that swings
 * about a point: centre x and y, radius, pivot x and y (as shares of the
 * picture; the radius of its width), degrees, phase, and how much its tip
 * trails.
 */
export type Part = readonly [number, number, number, number, number, number, number, number];

export interface Rig {
  parts: readonly Part[];
  /** Where the closed eyes (the pose's -blink picture) go: x, y, width, height in its pixels. */
  blink?: readonly [number, number, number, number];
}

export const rigs = {
  peek: {
    parts: [
      [0.743, 0.1724, 0.243, 0.8738, 0.591, 4, 0, 0.8],
      [0.4439, 0.4454, 0.3364, 0.4533, 0.864, 1.6, 0.9, 0],
    ],
    blink: [309, 231, 337, 216],
  },
  key: {
    parts: [
      [0.4719, 0.1786, 0.2525, 0.3317, 0.4622, 3, 0, 0],
      [0.126, 0.8308, 0.3366, 0.5935, 0.8781, 4, 1, 1.4],
      [0.4252, 0.5189, 0.2057, 0.3504, 0.3488, 1.8, 2, 0],
    ],
    blink: [398, 114, 114, 130],
  },
  build: {
    parts: [
      [0.0981, 0.189, 0.243, 0.2477, 0.6555, 6, 0, 1.3],
      [0.5, 0.2754, 0.1402, 0.4252, 0.5864, 3, 0.9, 0],
      [0.4626, 0.4914, 0.1402, 0.3692, 0.4654, 1.6, 2, 0],
    ],
    blink: [642, 135, 77, 94],
  },
  ink: {
    parts: [
      [0.4158, 0.1701, 0.2151, 0.2755, 0.4246, 2.6, 0, 0],
      [0.1445, 0.8676, 0.2432, 0.5, 0.9336, 3, 1, 1.2],
    ],
    blink: [411, 135, 110, 136],
  },
  teach: {
    parts: [
      [0.1822, 0.1655, 0.1495, 0.1262, 0.5, 3, 0, 0.5],
      [0.5374, 0.2198, 0.1589, 0.4252, 0.4819, 2.6, 0.8, 0],
    ],
    blink: [669, 128, 90, 112],
  },
  make: {
    parts: [
      [0.3318, 0.2132, 0.1589, 0.2196, 0.5, 2.8, 0, 0],
      [0.7056, 0.3477, 0.1682, 0.9112, 0.4642, 4, 1, 1],
    ],
    blink: [402, 120, 101, 123],
  },
  team: {
    parts: [
      [0.1542, 0.2909, 0.2991, 0.4626, 0.2818, 5, 0, 1.2],
      [0.5, 0.3546, 0.1963, 0.5093, 0.6091, 1.6, 1.2, 0],
      [0.2103, 0.7363, 0.1262, 0.2383, 0.9363, 4.5, 0, 0],
      [0.3645, 0.7545, 0.1075, 0.3785, 0.9363, -4, 0.9, 0],
      [0.6215, 0.7818, 0.1075, 0.6215, 0.9363, 4, 2.2, 0],
      [0.7617, 0.7363, 0.1262, 0.7523, 0.9363, -4.5, 3.1, 0],
    ],
    blink: [445, 236, 197, 116],
  },
} as const satisfies Record<string, Rig>;
