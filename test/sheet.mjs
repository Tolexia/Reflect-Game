// Contact sheet of all levels and their solutions: node test/sheet.mjs out.html
import { writeFileSync } from 'node:fs'
import { levels } from '../src/engine/levels.js'
import { solve } from '../src/engine/solver.js'
import { printSvg } from '../src/ui/print.js'
const cells = levels.map((l, i) => `<figure><figcaption>${i + 1} ${l.id}</figcaption>${printSvg(l, solve(l).sort((a, b) => b.bounces - a.bounces)[0])}</figure>`)
writeFileSync(process.argv[2], `<style>body{background:#0b2a55;margin:8px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;color:#fff;font:14px sans-serif}figure{margin:0;border:1px solid #4a78b8}</style>${cells.join('')}`)
