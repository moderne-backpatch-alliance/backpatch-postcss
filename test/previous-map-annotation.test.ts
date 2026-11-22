import {
  existsSync,
  mkdirSync,
  readdirSync,
  rmdirSync,
  unlinkSync,
  writeFileSync
} from 'fs'
import { join } from 'path'
import { test } from 'uvu'
import { is, not, type } from 'uvu/assert'

import { Input, parse } from '../lib/postcss.js'

let dir = join(__dirname, 'prevmap-annotation-fixtures')
let map = JSON.stringify({
  file: null,
  mappings: '',
  names: [],
  sources: [],
  version: 3
})

test.before.each(() => {
  mkdirSync(dir)
})

test.after.each(() => {
  if (existsSync(dir)) {
    for (let i of readdirSync(dir)) unlinkSync(join(dir, i))
    rmdirSync(dir)
  }
})

test('reads .map file from annotation', () => {
  writeFileSync(join(dir, 'a.css.map'), map)
  let root = parse('a{}\n/*# sourceMappingURL=a.css.map */', {
    from: join(dir, 'a.css')
  })
  is(root.source?.input.map.text, map)
})

test('does not read non-.map file from annotation', () => {
  writeFileSync(join(dir, 'a.txt'), map)
  let root = parse('a{}\n/*# sourceMappingURL=a.txt */', {
    from: join(dir, 'a.css')
  })
  type(root.source?.input.map, 'undefined')
})

test('reads non-.map file from annotation with unsafeMap', () => {
  writeFileSync(join(dir, 'a.txt'), map)
  let input = new Input('a{}\n/*# sourceMappingURL=a.txt */', {
    from: join(dir, 'a.css'),
    unsafeMap: true
  })
  is(input.map.text, map)
})

test('reads non-.map file returned by map.prev function', () => {
  writeFileSync(join(dir, 'a.txt'), map)
  let root = parse('a{}\n/*# sourceMappingURL=a.map */', {
    from: join(dir, 'a.css'),
    map: { prev: () => join(dir, 'a.txt') }
  })
  is(root.source?.input.map.text, map)
})

test('ignores non-JSON .map file from annotation', () => {
  writeFileSync(join(dir, 'a.css.map'), 'not a source map')
  let root: ReturnType<typeof parse> | undefined
  not.throws(() => {
    root = parse('a{}\n/*# sourceMappingURL=a.css.map */', {
      from: join(dir, 'a.css')
    })
  })
  type(root?.source?.input.map, 'undefined')
})

test.run()
