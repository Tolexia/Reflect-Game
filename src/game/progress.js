// tolexia.github.io hosts several projects on one origin, hence the prefixed key.
const KEY = 'reflection-game:v2'

/** { level id: { notch, angle } } for every print the player has made. */
export function loadProgress(storage = globalThis.localStorage) {
  try {
    const data = JSON.parse(storage.getItem(KEY))
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
    return Object.fromEntries(
      Object.entries(data).filter(([, s]) => Number.isInteger(s?.notch) && Number.isFinite(s?.angle))
    )
  } catch {
    return {}
  }
}

export function saveProgress(progress, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(progress))
  } catch {
    // Private browsing: the session still plays, it is just not remembered.
  }
}
