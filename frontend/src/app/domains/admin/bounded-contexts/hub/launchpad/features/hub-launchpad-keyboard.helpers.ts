/**
 * Pure helper functions for the keyboard-accessible reorder path in the launchpad.
 *
 * These functions are extracted from the component to allow direct unit testing
 * without mounting the DOM. All functions are side-effect-free.
 *
 * The keyboard interaction model (WCAG 2.1.1):
 * - "idle"    → grip is focused, not grabbed.
 * - "grabbed" → Enter/Space was pressed; the tile is in move mode.
 *
 * Two-independent-grids model (final architecture):
 * - There are TWO grids and NO cross-grid move. A keyboard grab operates WITHIN the
 *   grid the grip belongs to: arrows reorder the tile inside that grid only.
 * - Favorites dock: a single horizontal row — only left/right matter; `y` stays 0 and
 *   `cols` is the dock tile count.
 * - All-apps grid: a 2D grid — left/right/up/down move within it; `cols` is the grid's
 *   actual column count (`dockColsForViewport`). There is no divider and no zone crossing.
 *
 * Moving between zones is done EXCLUSIVELY by the card's star toggle, never by drag or
 * keyboard. So this state machine has no `isFavorite` / `dividerRow` concept at all.
 *
 * Transitions: idle→grabbed (Enter/Space), grabbed→idle (Enter/Space=commit | Escape=cancel).
 * Movement: arrow keys move the grabbed tile one cell, clamped to the grid bounds.
 */

// ── Types ─────────────────────────────────────────────────────────────────────

/** The two possible grip interaction states. */
export type GripInteractionState = 'idle' | 'grabbed';

/** Intent produced by a keyboard event, or null if the key is not handled. */
export type KeyboardMoveIntent =
  | 'grab'
  | 'commit'
  | 'cancel'
  | 'move-right'
  | 'move-left'
  | 'move-up'
  | 'move-down'
  | null;

/**
 * The pure state describing a tile that is currently being keyboard-moved within ONE grid.
 * Immutable — every transition returns a new object.
 *
 * No `isFavorite` / `dividerRow`: zone membership is fixed for the duration of a grab
 * (the star toggle is the only zone transfer), so the state only tracks position and bounds.
 */
export interface KeyboardMoveState {
  /** The app being moved. */
  appId: string;
  /** Current column within this grid. */
  x: number;
  /** Current row within this grid (always 0 for the single-row dock). */
  y: number;
  /** Position before the grab (used to revert on Escape). */
  originX: number;
  originY: number;
  /** Number of columns in THIS grid (dock tile count, or `dockColsForViewport` for apps). */
  cols: number;
  /**
   * Whether this grid is a single horizontal row (the favorites dock). When true, vertical
   * moves are no-ops — `y` is pinned to 0 and the tile only travels left/right.
   */
  singleRow: boolean;
}

// ── Intent resolver ───────────────────────────────────────────────────────────

/**
 * Maps a keyboard event key + current grip state to a semantic move intent.
 *
 * The intent is null if the key is not handled in the current state (caller
 * should NOT call preventDefault in that case).
 *
 * @param key   The `KeyboardEvent.key` value.
 * @param state The current interaction state of the grip.
 */
export function resolveKeyboardMoveIntent(
  key: string,
  state: GripInteractionState,
): KeyboardMoveIntent {
  if (state === 'idle') {
    if (key === 'Enter' || key === ' ') return 'grab';
    return null;
  }

  // state === 'grabbed'
  switch (key) {
    case 'Enter':
    case ' ':
      return 'commit';
    case 'Escape':
      return 'cancel';
    case 'ArrowRight':
      return 'move-right';
    case 'ArrowLeft':
      return 'move-left';
    case 'ArrowUp':
      return 'move-up';
    case 'ArrowDown':
      return 'move-down';
    default:
      return null;
  }
}

// ── State transitions ─────────────────────────────────────────────────────────

/**
 * Applies a directional move intent to the current keyboard move state and returns
 * a new state (never mutates the input). Movement is clamped to THIS grid's bounds;
 * there is no zone crossing.
 *
 * Rules:
 * - Horizontal: `x` is clamped to `[0, cols-1]`.
 * - Vertical (2D grid only): `y` is clamped to `[0, ∞)`. In a single-row dock
 *   (`singleRow=true`), up/down are no-ops — `y` stays 0.
 *
 * @param state   Current move state (not mutated).
 * @param intent  A directional intent (move-right | move-left | move-up | move-down).
 * @returns       A new KeyboardMoveState reflecting the transition.
 */
export function applyKeyboardMove(
  state: KeyboardMoveState,
  intent: 'move-right' | 'move-left' | 'move-up' | 'move-down',
): KeyboardMoveState {
  const { x, y, cols, singleRow } = state;

  switch (intent) {
    case 'move-right': {
      return { ...state, x: Math.min(x + 1, cols - 1) };
    }

    case 'move-left': {
      return { ...state, x: Math.max(x - 1, 0) };
    }

    case 'move-down': {
      // The single-row dock has no vertical axis — pin y to 0.
      return singleRow ? state : { ...state, y: y + 1 };
    }

    case 'move-up': {
      return singleRow ? state : { ...state, y: Math.max(y - 1, 0) };
    }
  }
}
