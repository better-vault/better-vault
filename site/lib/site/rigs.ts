/**
 * How each picture of Nib moves. A part is a soft circle that swings about a
 * point: centre x and y, radius, pivot x and y (all as shares of the picture;
 * the radius of its width), degrees, phase, and how much its tip trails.
 */
export type Part = readonly [number, number, number, number, number, number, number, number];

export interface Rig {
  parts: readonly Part[];
  /** The picture's eyes closed, and where they go (x, y, width, height in its pixels). */
  blink?: { file: string; box: readonly [number, number, number, number] };
  /** Mouths that open and close in turn, as shares of the picture. */
  mouths?: readonly { x: number; y: number; color: string; voice: number }[];
}

export const rigs: Readonly<Record<string, Rig>> = {
  "nib-notes": {
    parts: [
      [0.4439, 0.1264, 0.2713, 0.2567, 0.3659, 3, 0, 0],
      [0.2006, 0.8736, 0.393, 0.7339, 0.7874, 4.5, 1, 1.4],
      [0.5374, 0.4042, 0.2058, 0.4064, 0.2701, 1.8, 2, 0],
    ],
    blink: { file: "nib-notes-blink.webp", box: [275, 87, 80, 99] },
  },
  "nib-peeking": {
    parts: [
      [0.743, 0.1724, 0.243, 0.8738, 0.591, 4, 0, 0.8],
      [0.4439, 0.4454, 0.3364, 0.4533, 0.864, 1.6, 0.9, 0],
    ],
    blink: { file: "nib-peeking-blink.webp", box: [309, 231, 337, 216] },
  },
  "nib-sheltering-bots": {
    parts: [
      [0.1542, 0.2909, 0.2991, 0.4626, 0.2818, 5, 0, 1.2],
      [0.5, 0.3546, 0.1963, 0.5093, 0.6091, 1.6, 1.2, 0],
      [0.2103, 0.7363, 0.1262, 0.2383, 0.9363, 4.5, 0, 0],
      [0.3645, 0.7545, 0.1075, 0.3785, 0.9363, -4, 0.9, 0],
      [0.6215, 0.7818, 0.1075, 0.6215, 0.9363, 4, 2.2, 0],
      [0.7617, 0.7363, 0.1262, 0.7523, 0.9363, -4.5, 3.1, 0],
    ],
    blink: { file: "nib-sheltering-bots-blink.webp", box: [445, 236, 197, 116] },
  },
  "nib-podcast": {
    parts: [
      [0.1262, 0.158, 0.2804, 0.5, 0.266, 4, 0, 1.3],
      [0.2103, 0.446, 0.1589, 0.2103, 0.824, 2.2, 0.6, 0],
      [0.8084, 0.446, 0.1589, 0.7991, 0.824, -2.2, 1.8, 0],
      [0.4907, 0.374, 0.1402, 0.4626, 0.734, 1.8, 1.2, 0],
    ],
    mouths: [
      { x: 0.229, y: 0.5855, color: "#13824c", voice: 0 },
      { x: 0.7794, y: 0.5864, color: "#4a22c9", voice: 1 },
    ],
  },
  "nib-whiteboard": {
    parts: [
      [0.2664, 0.1919, 0.1262, 0.1916, 0.4094, 3.4, 0, 0],
      [0.7056, 0.7084, 0.2804, 0.3692, 0.8625, 3, 1, 1.4],
      [0.3972, 0.5181, 0.0748, 0.3224, 0.5363, 1.5, 2.2, 0],
      [0.1542, 0.5, 0.1121, 0.1822, 0.3731, 2.5, 0.6, 0],
    ],
    blink: { file: "nib-whiteboard-blink.webp", box: [365, 128, 86, 108] },
  },
  "nib-plugin-blocks": {
    parts: [
      [0.0981, 0.189, 0.243, 0.2477, 0.6555, 6, 0, 1.3],
      [0.5, 0.2754, 0.1402, 0.4252, 0.5864, 3, 0.9, 0],
      [0.4626, 0.4914, 0.1402, 0.3692, 0.4654, 1.6, 2, 0],
    ],
    blink: { file: "nib-plugin-blocks-blink.webp", box: [642, 135, 77, 94] },
  },
  "nib-workbench": {
    parts: [
      [0.1822, 0.1655, 0.1495, 0.1262, 0.5, 3, 0, 0.5],
      [0.5374, 0.2198, 0.1589, 0.4252, 0.4819, 2.6, 0.8, 0],
    ],
    blink: { file: "nib-workbench-blink.webp", box: [669, 128, 90, 112] },
  },
  "nib-guarding-key": {
    parts: [
      [0.4719, 0.1786, 0.2525, 0.3317, 0.4622, 3, 0, 0],
      [0.126, 0.8308, 0.3366, 0.5935, 0.8781, 4, 1, 1.4],
      [0.4252, 0.5189, 0.2057, 0.3504, 0.3488, 1.8, 2, 0],
    ],
    blink: { file: "nib-guarding-key-blink.webp", box: [398, 114, 114, 130] },
  },
  "nib-download": {
    parts: [
      [0.2383, 0.1256, 0.2243, 0.1729, 0.5891, 5, 0, 1.2],
      [0.5, 0.3396, 0.1402, 0.3879, 0.5891, 3, 0.8, 0],
      [0.6402, 0.4376, 0.1075, 0.5093, 0.5535, 6, 2, 0],
    ],
    blink: { file: "nib-download-blink.webp", box: [598, 201, 103, 125] },
  },
  "nib-plan-pro": {
    parts: [
      [0.4158, 0.1701, 0.2151, 0.2755, 0.4246, 2.6, 0, 0],
      [0.1445, 0.8676, 0.2432, 0.5, 0.9336, 3, 1, 1.2],
    ],
    blink: { file: "nib-plan-pro-blink.webp", box: [411, 135, 110, 136] },
  },
};
