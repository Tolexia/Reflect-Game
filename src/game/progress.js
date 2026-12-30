import { levels } from '../engine/levels.js'
import { trace } from '../engine/optics.js'

// tolexia.github.io hosts several projects on one origin, hence the prefixed key.
const KEY = 'reflection-game:v2'

/** A stored print only counts if it still solves its level. */
function valid(level, print) {
  const notch = level.notches[print?.notch]
  return !!notch && Number.isFinite(print.angle) && trace(level, ...notch, print.angle).solved
}

// The default storage is read inside the try blocks: merely touching
// localStorage throws when the browser blocks it.

/** { level id: { notch, angle } } for every print the player has made. */
export function loadProgress(storage) {
  try {
    const data = JSON.parse((storage ?? globalThis.localStorage).getItem(KEY)) ?? {}
    return Object.fromEntries(levels.filter((l) => valid(l, data[l.id])).map((l) => [l.id, data[l.id]]))
  } catch {
    return {}
  }
}

export function saveProgress(progress, storage) {
  try {
    ;(storage ?? globalThis.localStorage).setItem(KEY, JSON.stringify(progress))
  } catch {
    // The session still plays, it is just not remembered.
  }
}
