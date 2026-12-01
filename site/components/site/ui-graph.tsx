const primary = [[120, 120], [318, 128], [300, 262], [130, 268], [222, 92], [246, 334]];
const secondary = [
  [62, 74], [52, 154], [384, 84], [392, 160], [382, 240], [372, 318],
  [58, 244], [72, 324], [176, 42], [276, 40], [176, 362], [318, 376],
];

export function UiGraph() {
  return (
    <svg className="demo-graph" viewBox="0 0 440 420" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Graph of linked notes about cellular respiration">
      <path fill="none" stroke="var(--color-night-line)" strokeWidth="1.5" d="M214 196L120 120M214 196L318 128M214 196L300 262M214 196L130 268M214 196L222 92M120 120L62 74M120 120L52 154M120 120L222 92M318 128L384 84M318 128L392 160M318 128L222 92M300 262L382 240M300 262L372 318M300 262L246 334M130 268L58 244M130 268L72 324M130 268L246 334M222 92L176 42M222 92L276 40M246 334L176 362M246 334L318 376M382 240L392 160M62 74L52 154M72 324L176 362M372 318L318 376" />
      <g fill="var(--color-pad-deep)">
        {secondary.map(([x,y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="6" />)}
      </g>
      <g fill="var(--color-bird-cyan)">
        {primary.map(([x,y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="9" />)}
      </g>
      <circle cx="214" cy="196" r="15" fill="var(--color-white)" />
      <text x="214" y="234">Cellular respiration</text>
      <text x="120" y="148">Glycolysis</text>
      <text x="318" y="156">Krebs cycle</text>
      <text x="130" y="296">Exam plan</text>
      <text x="308" y="290">Fermentation</text>
    </svg>
  );
}
