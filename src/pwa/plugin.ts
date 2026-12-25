/** Escribe `sw.js` en la compilación, con la lista de archivos y sus huellas. */
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import type { Plugin } from 'vite'

const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p] })
/** Tipografías de alfabetos que la interfaz no usa, y archivos que solo se leen con conexión. */
const SKIP = /cyrillic|greek|vietnamese|^licenses|^sw\.js$|^install\/|\.map$/

export function serviceWorker(source: string): Plugin {
  let out = ''
  return {
    name: 'orbita-sw', apply: 'build',
    configResolved(c) { out = resolve(c.root, c.build.outDir) },
    closeBundle: { order: 'post', sequential: true, handler() {
      const all = walk(out).map((p) => ({ p, name: relative(out, p).replaceAll('\\', '/') })).filter((f) => !SKIP.test(f.name)).sort((a, b) => (a.name < b.name ? -1 : 1))
      const shell: string[] = [], files: Record<string, [string, number]> = {}, version = createHash('sha256')
      for (const f of all) {
        const data = readFileSync(f.p), hash = createHash('sha256').update(data).digest('hex').slice(0, 10)
        version.update(f.name + hash)
        if (f.name === 'index.html' || f.name.startsWith('assets/') || /^(favicon|icon|apple|manifest)/.test(f.name)) shell.push(f.name)
        else files[f.name] = [hash, data.length]
      }
      const code = readFileSync(source, 'utf8')
      version.update(code)
      writeFileSync(join(out, 'sw.js'), code.replace('__VERSION__', version.digest('hex').slice(0, 12)).replace('__SHELL__', () => JSON.stringify(shell)).replace('__FILES__', () => JSON.stringify(files)))
    } },
  }
}
