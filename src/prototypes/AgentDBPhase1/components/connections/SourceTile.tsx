import React from 'react';
import { SourceMark } from '../bits';
import styles from './connections.module.css';

// Six tints, picked by the name, in the PM prototype's order: blue, green, purple, amber, teal, red.
// Radiant has no teal accent, so the fifth is gray.
const TINTS = ['blue', 'green', 'purple', 'yellow', 'gray', 'red'] as const;

/** The letter tile of a source. Sources show a plain letter tile here, not the product logos. */
export const SourceTile: React.FC<{ name: string; large?: boolean; /** Exploration 2: the same mark AgentDB uses, a logo where there is one. */ fixes?: boolean; /** Exploration 3: no letter tiles. A source with no logo shows a plain data icon. */ generic?: boolean }> = ({ name, large, fixes, generic }) => {
  if (fixes) return <SourceMark name={name} size={large ? 'l' : 'm'} generic={generic} />;
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span className={[styles.tile, large && styles.tileLarge, styles[TINTS[h % TINTS.length]]].filter(Boolean).join(' ')} aria-hidden>
      {name[0].toUpperCase()}
    </span>
  );
};
