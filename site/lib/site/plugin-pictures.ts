/**
 * The website's own pictures of better-vault's plugins, taken in the current
 * app. Other plugins show the ones in the plugin registry.
 */
export const pluginCovers = {
  "assets/notebook-stats/cover.png": "scene-plugin-stats",
  "assets/piano-coach/cover.png": "scene-plugin-piano",
  "assets/paper/cover.png": "scene-plugin-paper",
  "assets/terminal/cover.png": "scene-plugin-terminal",
} as const;

const shots: Record<string, string> = {
  "assets/notebook-stats/screenshots/1.png": "notebook-stats-dark",
  "assets/notebook-stats/screenshots/2.png": "notebook-stats-light",
  "assets/paper/screenshots/1.png": "paper-note",
  "assets/paper/screenshots/2.png": "paper-dark",
  "assets/piano-coach/screenshots/1-dark.png": "piano-coach-dark",
  "assets/piano-coach/screenshots/2-light.png": "piano-coach-light",
  "assets/terminal/screenshots/1.png": "terminal-note",
  "assets/terminal/screenshots/2.png": "terminal-light",
};

/** Our own screenshot for a registry path, if there is one. */
export const pluginShot = (path: string) =>
  Object.hasOwn(shots, path) ? `/screenshots/plugins/${shots[path]}.webp` : undefined;
