let Stringifier = require('../lib/stringifier')
let defaultStringify = require('../lib/stringify')
let Declaration = require('../lib/declaration')
let AtRule = require('../lib/at-rule')
let parse = require('../lib/parse')
let Node = require('../lib/node')
let Root = require('../lib/root')
let Rule = require('../lib/rule')

let str
beforeAll(() => {
  str = new Stringifier()
})

it('creates trimmed/raw property', () => {
  let b = new Node({ one: 'trim' })
  b.raws.one = { value: 'trim', raw: 'raw' }
  expect(str.rawValue(b, 'one')).toEqual('raw')

  b.one = 'trim1'
  expect(str.rawValue(b, 'one')).toEqual('trim1')
})

it('works without rawValue magic', () => {
  let b = new Node()
  b.one = '1'
  expect(b.one).toEqual('1')
  expect(str.rawValue(b, 'one')).toEqual('1')
})

it('uses node raw', () => {
  let rule = new Rule({ selector: 'a', raws: { between: '\n' } })
  expect(str.raw(rule, 'between', 'beforeOpen')).toEqual('\n')
})

it('hacks before for nodes without parent', () => {
  let rule = new Rule({ selector: 'a' })
  expect(str.raw(rule, 'before')).toEqual('')
})

it('hacks before for first node', () => {
  let root = new Root()
  root.append(new Rule({ selector: 'a' }))
  expect(str.raw(root.first, 'before')).toEqual('')
})

it('hacks before for first decl', () => {
  let decl = new Declaration({ prop: 'color', value: 'black' })
  expect(str.raw(decl, 'before')).toEqual('')

  let rule = new Rule({ selector: 'a' })
  rule.append(decl)
  expect(str.raw(decl, 'before')).toEqual('\n    ')
})

it('detects after raw', () => {
  let root = new Root()
  root.append({ selector: 'a', raws: { after: ' ' } })
  root.first.append({ prop: 'color', value: 'black' })
  root.append({ selector: 'a' })
  expect(str.raw(root.last, 'after')).toEqual(' ')
})

it('uses defaults without parent', () => {
  let rule = new Rule({ selector: 'a' })
  expect(str.raw(rule, 'between', 'beforeOpen')).toEqual(' ')
})

it('uses defaults for unique node', () => {
  let root = new Root()
  root.append(new Rule({ selector: 'a' }))
  expect(str.raw(root.first, 'between', 'beforeOpen')).toEqual(' ')
})

it('clones raw from first node', () => {
  let root = new Root()
  root.append(new Rule({ selector: 'a', raws: { between: '' } }))
  root.append(new Rule({ selector: 'b' }))

  expect(str.raw(root.last, 'between', 'beforeOpen')).toEqual('')
})

it('indents by default', () => {
  let root = new Root()
  root.append(new AtRule({ name: 'page' }))
  root.first.append(new Rule({ selector: 'a' }))
  root.first.first.append({ prop: 'color', value: 'black' })

  expect(root.toString()).toEqual('@page {\n' +
                                  '    a {\n' +
                                  '        color: black\n' +
                                  '    }\n' +
                                  '}')
})

it('clones style', () => {
  let compress = parse('@page{ a{ } }')
  let spaces = parse('@page {\n  a {\n  }\n}')

  compress.first.first.append({ prop: 'color', value: 'black' })
  expect(compress.toString()).toEqual('@page{ a{ color: black } }')

  spaces.first.first.append({ prop: 'color', value: 'black' })
  expect(spaces.toString())
    .toEqual('@page {\n  a {\n    color: black\n  }\n}')
})

it('clones indent', () => {
  let root = parse('a{\n}')
  root.first.append({ text: 'a' })
  root.first.append({ text: 'b', raws: { before: '\n\n ' } })
  expect(root.toString()).toEqual('a{\n\n /* a */\n\n /* b */\n}')
})

it('clones declaration before for comment', () => {
  let root = parse('a{\n}')
  root.first.append({ text: 'a' })
  root.first.append({
    prop: 'a',
    value: '1',
    raws: { before: '\n\n ' }
  })
  expect(root.toString()).toEqual('a{\n\n /* a */\n\n a: 1\n}')
})

it('clones indent by types', () => {
  let css = parse('a {\n  *color: black\n}\n\nb {\n}')
  css.append(new Rule({ selector: 'em' }))
  css.last.append({ prop: 'z-index', value: '1' })
  expect(css.last.first.raw('before')).toEqual('\n  ')
})

it('ignores non-space symbols in indent cloning', () => {
  let css = parse('a {\n  color: black\n}\n\nb {\n}')
  css.append(new Rule({ selector: 'em' }))
  css.last.append({ prop: 'z-index', value: '1' })

  expect(css.last.raw('before')).toEqual('\n\n')
  expect(css.last.first.raw('before')).toEqual('\n  ')
})

it('clones indent by before and after', () => {
  let css = parse('@page{\n\n a{\n  color: black}}')
  css.first.append(new Rule({ selector: 'b' }))
  css.first.last.append({ prop: 'z-index', value: '1' })

  expect(css.first.last.raw('before')).toEqual('\n\n ')
  expect(css.first.last.raw('after')).toEqual('')
})

it('clones semicolon only from rules with children', () => {
  let css = parse('a{}b{one:1;}')
  expect(str.raw(css.first, 'semicolon')).toBeTruthy()
})

it('clones only spaces in before', () => {
  let css = parse('a{*one:1}')
  css.first.append({ prop: 'two', value: '2' })
  css.append({ name: 'keyframes', params: 'a' })
  css.last.append({ selector: 'from' })
  expect(css.toString()).toEqual('a{*one:1;two:2}\n@keyframes a{\nfrom{}}')
})

it('clones only spaces in between', () => {
  let css = parse('a{one/**/:1}')
  css.first.append({ prop: 'two', value: '2' })
  expect(css.toString()).toEqual('a{one/**/:1;two:2}')
})

it('uses optional raws.indent', () => {
  let rule = new Rule({ selector: 'a', raws: { indent: ' ' } })
  rule.append({ prop: 'color', value: 'black' })
  expect(rule.toString()).toEqual('a {\n color: black\n}')
})

it('escapes </style & <!-- with \\3c CSS escape', () => {
  let root = new Root()
  root.append(new Rule({ selector: '</style>' }))
  root.append(new AtRule({ name: 'media', params: '<style>' }))
  root.append({ text: '</style><!--<style>' })
  let rule = new Rule({ selector: 'a' })
  rule.raws.before = '\n</style>'
  rule.raws.after = '</style>'
  rule.append(new Declaration({ prop: 'color', value: '</style>' }))
  root.append(rule)

  expect(root.toString()).toEqual(
    '\\3c /style> {}\n' +
      '@media \\3c style>;\n' +
      '/* \\3c /style>\\3c !--\\3c style> */\n' +
      'a {\n' +
      '    color: \\3c /style>' +
      '\\3c /style>}'
  )
})

it('escapes </style split between nodes and raws', () => {
  let payload = ':@x</style><script>alert(1)</script>'
  expect(parse(payload).toString()).toEqual(
    ':@x\\3c /style><script>alert(1)</script>'
  )
  expect(parse('.user{color:red;' + payload + '}').toString()).toEqual(
    '.user{color:red;:@x\\3c /style><script>alert(1)</script>}'
  )

  let root = parse('a{}')
  root.first.raws.before = '</'
  root.first.selector = 'STYLE><script>alert(1)</script>'
  expect(root.toString()).toEqual('\\3c /STYLE><script>alert(1)</script>{}')

  root = new Root()
  root.append(new Declaration({ prop: 'le>', value: 'a' }))
  root.first.raws.before = '</sty'
  root.append(new Declaration({ prop: '-', value: 'b' }))
  root.last.raws.before = '<!-'
  expect(root.toString()).toEqual('\\3c /style>: a;\\3c !--: b')
})

it('keeps < which does not need escaping', () => {
  let css = 'a<{b:c<}\n@x<;'
  expect(parse(css).toString()).toEqual(css)
})

it('escapes only output of the default stringifier', () => {
  let root = parse(':@x</style>')
  expect(root.first.toString()).toEqual('/style>')

  let chunks = []
  new Stringifier(chunk => chunks.push(chunk)).stringify(root)
  expect(chunks).toEqual([':@x<', '/style>'])

  let custom = (node, builder) => new Stringifier(builder).stringify(node)
  expect(root.toString(custom)).toEqual(':@x</style>')
  expect(root.toString({ stringify: custom })).toEqual(':@x</style>')
  expect(root.toString({ stringify: defaultStringify })).toEqual(
    ':@x\\3c /style>'
  )
})

it('escapes </style in output of every node type', () => {
  let root = parse(
    'a{b:"</style>"}@media </style>{c{}}@x <!--;/* </style> */' +
      '.user{color:red;:@x</style><script>alert(1)</script>}'
  )
  let [rule, media, atrule, comment, user] = root.nodes

  expect(rule.toString()).toEqual('a{b:"\\3c /style>"}')
  expect(rule.first.toString()).toEqual('b:"\\3c /style>"')
  expect(media.toString()).toEqual('@media \\3c /style>{c{}}')
  expect(atrule.toString()).toEqual('@x \\3c !--')
  expect(comment.toString()).toEqual('/* \\3c /style> */')
  expect(user.toString()).toEqual(
    '.user{color:red;:@x\\3c /style><script>alert(1)</script>}'
  )
  expect(
    new Declaration({ prop: 'a', value: '</STYLE>' }).toString()
  ).toEqual('a: \\3c /STYLE>')

  let css = ''
  defaultStringify(rule, chunk => (css += chunk))
  expect(css).toEqual('a{b:"\\3c /style>"}')
})

it('calls the builder with every node when escaping', () => {
  let root = parse('a{}b{color:red}</style>c{}')
  let chunks = []
  defaultStringify(root, (chunk, node, type) => {
    chunks.push([chunk, node && node.type, type])
  })

  expect(chunks).toEqual([
    ['a{', 'rule', 'start'],
    ['}', 'rule', 'end'],
    ['b{', 'rule', 'start'],
    ['color:red', 'decl', undefined],
    ['}', 'rule', 'end'],
    ['\\3c /style>c{', 'rule', 'start'],
    ['}', 'rule', 'end']
  ])
  expect(chunks.map(chunk => chunk[0]).join('')).toEqual(root.toString())
})
