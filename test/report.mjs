// Human readable summary of every level: node test/report.mjs
import { levels } from '../src/engine/levels.js'
import { solve } from '../src/engine/solver.js'
for (const [i, l] of levels.entries())
  console.log(i + 1, l.id, 'start', l.start, solve(l).map((w) => `n${w.notch} ${w.from.toFixed(1)}..${w.to.toFixed(1)} (${w.width.toFixed(2)}°, ${w.bounces}b)`).join(' | ') || 'UNSOLVED')
