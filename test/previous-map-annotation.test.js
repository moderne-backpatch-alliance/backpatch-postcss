let fs = require('fs-extra')
let path = require('path')

let Input = require('../lib/input')
let parse = require('../lib/parse')

let dir = path.join(__dirname, 'prevmap-annotation-fixtures')
let map = JSON.stringify({
  version: 3,
  file: null,
  sources: [],
  names: [],
  mappings: ''
})

afterEach(() => {
  if (fs.existsSync(dir)) fs.removeSync(dir)
})

it('reads .map file from annotation', () => {
  fs.outputFileSync(path.join(dir, 'a.css.map'), map)
  let root = parse('a{}\n/*# sourceMappingURL=a.css.map */', {
    from: path.join(dir, 'a.css')
  })
  expect(root.source.input.map.text).toEqual(map)
})

it('does not read non-.map file from annotation', () => {
  fs.outputFileSync(path.join(dir, 'a.txt'), map)
  let root = parse('a{}\n/*# sourceMappingURL=a.txt */', {
    from: path.join(dir, 'a.css')
  })
  expect(root.source.input.map).not.toBeDefined()
})

it('reads non-.map file from annotation with unsafeMap', () => {
  fs.outputFileSync(path.join(dir, 'a.txt'), map)
  let input = new Input('a{}\n/*# sourceMappingURL=a.txt */', {
    from: path.join(dir, 'a.css'),
    unsafeMap: true
  })
  expect(input.map.text).toEqual(map)
})

it('reads non-.map file returned by map.prev function', () => {
  fs.outputFileSync(path.join(dir, 'a.txt'), map)
  let root = parse('a{}\n/*# sourceMappingURL=a.map */', {
    from: path.join(dir, 'a.css'),
    map: { prev: () => path.join(dir, 'a.txt') }
  })
  expect(root.source.input.map.text).toEqual(map)
})

it('ignores non-JSON .map file from annotation', () => {
  fs.outputFileSync(path.join(dir, 'a.css.map'), 'not a source map')
  let root
  expect(() => {
    root = parse('a{}\n/*# sourceMappingURL=a.css.map */', {
      from: path.join(dir, 'a.css')
    })
  }).not.toThrow()
  expect(root.source.input.map).not.toBeDefined()
})
