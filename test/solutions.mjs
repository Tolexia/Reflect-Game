// Solutions as JSON, for an external driver: node test/solutions.mjs
import { levels } from '../src/engine/levels.js'
import { solve } from '../src/engine/solver.js'
import { trace } from '../src/engine/optics.js'
console.log(JSON.stringify(levels.map((l) => {
  const [{ notch, angle }] = solve(l)
  const [x, y] = l.notches[notch]
  const s = trace(l, x, y, angle).segments[0]
  return { id: l.id, start: l.notches[l.start], notch: [x, y], aim: [s.x2, s.y2] }
})))
