import React, { useRef, useState } from 'react';
import { ActionMenu } from '@/components';

/** Height of one Radiant ActionMenu row, and of the menu's own padding and group dividers. */
const ROW = 36;
const CHROME = 28;
/** Kept clear at the foot of the window: the prototype's floating button sits there. */
const FOOT = 56;

/**
 * Exploration 2: a Radiant ActionMenu that opens upwards when there is no room below, so the menu
 * of a row near the bottom of the window is never cut off (blind test, round 1: Alter table and
 * Drop table were hidden under the window's edge). Radiant's ActionMenu takes a fixed placement, so
 * this measures the room just before it opens and passes the side that fits.
 */
export const FlipMenu: React.FC<{
  trigger: React.ReactElement;
  /** How many items the menu has. */
  items: number;
  children: React.ReactNode;
  /** Exploration 3: told when the menu opens and closes, so its row can be marked meanwhile. */
  onOpen?: () => void;
  onClose?: () => void;
}> = ({ trigger, items, children, onOpen, onClose }) => {
  const anchor = useRef<HTMLSpanElement>(null);
  const [up, setUp] = useState(false);

  const place = () => {
    const el = anchor.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const frame = el.closest('[data-agentdb-scroll]')?.getBoundingClientRect();
    const below = (frame ? frame.bottom : window.innerHeight) - FOOT - r.bottom;
    const above = r.top - (frame ? frame.top : 0);
    const need = items * ROW + CHROME;
    setUp(below < need && above > below);
  };

  return (
    // Measured on the way down to the button, so the side is set before the click opens the menu.
    <span ref={anchor} onPointerDownCapture={place} onKeyDownCapture={place}>
      <ActionMenu placement={up ? 'top-end' : 'bottom-end'} trigger={trigger} onOpen={onOpen} onClose={onClose}>
        {children}
      </ActionMenu>
    </span>
  );
};
