// Undo and redo. One step is everything done by one tap or one stroke.
import { applyChanges, revertChanges } from './city.js';

export function createHistory(limit = 300) {
  const done = []; const undone = []; let open = null;
  const push = (step) => { if (!step.length) return; done.push(step); if (done.length > limit) done.shift(); undone.length = 0; };
  return {
    /** Starts a stroke: changes added until end() are undone together. */
    begin() { open = []; },
    add(changes) { if (open) open.push(...changes); else push(changes); },
    end() { if (open) push(open); open = null; },
    /** Takes back a stroke that is still open, as when a second finger shows it was a pinch. */
    cancel(city) { if (open) revertChanges(city, open); const had = open ?? []; open = null; return had; },
    undo(city) { this.end(); const step = done.pop(); if (!step) return null; revertChanges(city, step); undone.push(step); return step; },
    redo(city) { this.end(); const step = undone.pop(); if (!step) return null; applyChanges(city, step); done.push(step); return step; },
    clear() { done.length = 0; undone.length = 0; open = null; },
    get canUndo() { return done.length > 0 || !!open?.length; },
    get canRedo() { return undone.length > 0; },
  };
}
