import { useEffect, useRef, useState } from 'react';

/**
 * Whether a stage's deal should be showing, so it plays every time the stage
 * scrolls in rather than only the first time.
 *
 * `show` turns it on; `gone` turns it off and calls `onLeave`, where the
 * stage closes whatever is open. The two are separate thresholds so a stage
 * hovering at the edge of the screen does not flicker between them. Each
 * caller decides what they measure: the desktop stage its card area, the
 * phone stage its deck, or its whole height while a posting is open.
 */
export function useReplayInView(show: boolean, gone: boolean, onLeave: () => void): boolean {
  const [inView, setInView] = useState(false);
  const leave = useRef(onLeave);
  useEffect(() => {
    leave.current = onLeave;
  });

  useEffect(() => {
    if (show) setInView(true);
  }, [show]);

  useEffect(() => {
    if (!gone || !inView) return;
    setInView(false);
    leave.current();
  }, [gone, inView]);

  return inView;
}
