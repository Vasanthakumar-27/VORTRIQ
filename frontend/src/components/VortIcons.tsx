/**
 * VORTRIQ Custom Icon Set
 * Dark-tech / circuit-board aesthetic matching VORTRIQ's design palette.
 * Each icon accepts `size` (default 24) and `className` props.
 */

interface VortIconProps {
  size?: number;
  className?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Scenario — circuit board with checkmarks/X marks (blue/violet glow)
// ─────────────────────────────────────────────────────────────────────────────
export function IconScenario({ size = 24, className = '' }: VortIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Scenario"
    >
      {/* Board outline */}
      <rect x="2" y="3" width="20" height="15" rx="2" stroke="#0D4475" strokeWidth="1.5" fill="#0D4475" fillOpacity="0.15" />
      {/* Circuit traces */}
      <line x1="6" y1="8" x2="10" y2="8" stroke="#818cf8" strokeWidth="1" strokeLinecap="round" />
      <line x1="10" y1="8" x2="10" y2="11" stroke="#818cf8" strokeWidth="1" strokeLinecap="round" />
      <line x1="10" y1="11" x2="14" y2="11" stroke="#818cf8" strokeWidth="1" strokeLinecap="round" />
      <line x1="14" y1="11" x2="14" y2="8" stroke="#818cf8" strokeWidth="1" strokeLinecap="round" />
      <line x1="14" y1="8" x2="18" y2="8" stroke="#818cf8" strokeWidth="1" strokeLinecap="round" />
      {/* Node dots */}
      <circle cx="6" cy="8" r="1.2" fill="#818cf8" />
      <circle cx="10" cy="8" r="1.2" fill="#60a5fa" />
      <circle cx="14" cy="8" r="1.2" fill="#60a5fa" />
      <circle cx="18" cy="8" r="1.2" fill="#818cf8" />
      {/* Checkmark — green */}
      <polyline points="5.5,13 7,14.5 9.5,12" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* X mark — red */}
      <line x1="13" y1="12" x2="15.5" y2="14.5" stroke="#f87171" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="15.5" y1="12" x2="13" y2="14.5" stroke="#f87171" strokeWidth="1.5" strokeLinecap="round" />
      {/* Bottom pins */}
      <line x1="8" y1="18" x2="8" y2="21" stroke="#0D4475" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="18" x2="12" y2="21" stroke="#0D4475" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="16" y1="18" x2="16" y2="21" stroke="#0D4475" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Bug Type — insect with </> code symbol (silver/cyan tech)
// ─────────────────────────────────────────────────────────────────────────────
export function IconBugType({ size = 24, className = '' }: VortIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Bug Type"
    >
      {/* Bug body */}
      <ellipse cx="12" cy="13" rx="4.5" ry="5.5" stroke="#94a3b8" strokeWidth="1.5" fill="#94a3b8" fillOpacity="0.1" />
      {/* Bug head */}
      <circle cx="12" cy="7" r="2" stroke="#94a3b8" strokeWidth="1.5" fill="#94a3b8" fillOpacity="0.1" />
      {/* Antennae */}
      <line x1="10.5" y1="5.5" x2="8.5" y2="3.5" stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
      <line x1="13.5" y1="5.5" x2="15.5" y2="3.5" stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
      <circle cx="8.2" cy="3.2" r="0.7" fill="#60a5fa" />
      <circle cx="15.8" cy="3.2" r="0.7" fill="#60a5fa" />
      {/* Legs left */}
      <line x1="7.5" y1="11" x2="5" y2="10" stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
      <line x1="7.5" y1="13" x2="5" y2="13" stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
      <line x1="7.5" y1="15" x2="5" y2="16" stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
      {/* Legs right */}
      <line x1="16.5" y1="11" x2="19" y2="10" stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
      <line x1="16.5" y1="13" x2="19" y2="13" stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
      <line x1="16.5" y1="15" x2="19" y2="16" stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
      {/* </> code symbol on body */}
      <text x="12" y="14.5" textAnchor="middle" fontSize="4" fontFamily="monospace" fontWeight="bold" fill="#60a5fa">
        &lt;/&gt;
      </text>
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Expected Output — document with <> tag and checkmark (teal glow)
// ─────────────────────────────────────────────────────────────────────────────
export function IconExpectedOutput({ size = 24, className = '' }: VortIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Expected Output"
    >
      {/* Document */}
      <path d="M5 3h9l5 5v13a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="#2dd4bf" strokeWidth="1.5" fill="#2dd4bf" fillOpacity="0.08" />
      {/* Folded corner */}
      <polyline points="14,3 14,8 19,8" stroke="#2dd4bf" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Code tag lines */}
      <line x1="7" y1="11" x2="17" y2="11" stroke="#2dd4bf" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.5" />
      <line x1="7" y1="13.5" x2="14" y2="13.5" stroke="#2dd4bf" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.5" />
      {/* <> tag */}
      <polyline points="7,16.5 9,15 7,13.5" stroke="#2dd4bf" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <polyline points="11,16.5 9.5,15 11,13.5" stroke="#2dd4bf" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* Checkmark badge */}
      <circle cx="17.5" cy="17.5" r="3.5" fill="#14b8a6" />
      <polyline points="15.8,17.5 17,18.8 19.2,16.2" stroke="white" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Hint — lightbulb with circuitry and arrow (cyan glow)
// ─────────────────────────────────────────────────────────────────────────────
export function IconHint({ size = 24, className = '' }: VortIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Hint"
    >
      {/* Bulb body */}
      <path
        d="M12 2a7 7 0 00-4 12.73V17a1 1 0 001 1h6a1 1 0 001-1v-2.27A7 7 0 0012 2z"
        stroke="#22d3ee"
        strokeWidth="1.5"
        fill="#22d3ee"
        fillOpacity="0.1"
      />
      {/* Base */}
      <rect x="10" y="18" width="4" height="1.5" rx="0.5" stroke="#22d3ee" strokeWidth="1" fill="#22d3ee" fillOpacity="0.2" />
      <rect x="10.5" y="19.5" width="3" height="1" rx="0.5" stroke="#22d3ee" strokeWidth="1" fill="#22d3ee" fillOpacity="0.2" />
      {/* Circuit traces inside bulb */}
      <line x1="12" y1="7" x2="12" y2="10" stroke="#06b6d4" strokeWidth="1" strokeLinecap="round" />
      <line x1="12" y1="10" x2="10" y2="10" stroke="#06b6d4" strokeWidth="1" strokeLinecap="round" />
      <line x1="12" y1="10" x2="14" y2="10" stroke="#06b6d4" strokeWidth="1" strokeLinecap="round" />
      <circle cx="10" cy="10" r="0.8" fill="#22d3ee" />
      <circle cx="14" cy="10" r="0.8" fill="#22d3ee" />
      <circle cx="12" cy="7" r="0.8" fill="#22d3ee" />
      {/* Arrow pointing right inside bulb */}
      <line x1="10.5" y1="13" x2="13.5" y2="13" stroke="#22d3ee" strokeWidth="1.2" strokeLinecap="round" />
      <polyline points="12.2,11.8 13.5,13 12.2,14.2" stroke="#22d3ee" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Explanation — document with binary code and magnifying glass (blue glow)
// ─────────────────────────────────────────────────────────────────────────────
export function IconExplanation({ size = 24, className = '' }: VortIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Explanation"
    >
      {/* Document */}
      <path d="M4 3h10l5 5v13a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="#3b82f6" strokeWidth="1.5" fill="#3b82f6" fillOpacity="0.08" />
      {/* Folded corner */}
      <polyline points="14,3 14,8 19,8" stroke="#3b82f6" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Binary text lines */}
      <text x="6" y="12" fontSize="3.5" fontFamily="monospace" fill="#60a5fa" fillOpacity="0.85">10110</text>
      <text x="6" y="15.5" fontSize="3.5" fontFamily="monospace" fill="#60a5fa" fillOpacity="0.6">01001</text>
      {/* Magnifying glass */}
      <circle cx="15.5" cy="16.5" r="3" stroke="#60a5fa" strokeWidth="1.4" fill="#3b82f6" fillOpacity="0.15" />
      <line x1="17.6" y1="18.6" x2="20" y2="21" stroke="#60a5fa" strokeWidth="1.4" strokeLinecap="round" />
      {/* ℹ symbol inside magnifier */}
      <line x1="15.5" y1="15.5" x2="15.5" y2="17.5" stroke="#60a5fa" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="15.5" cy="14.7" r="0.5" fill="#60a5fa" />
    </svg>
  );
}
