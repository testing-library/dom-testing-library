import {within} from '..'
function fixture(ids = 'select frameworks-row', value = 'Frameworks') {
  const root = document.createElement('div')
  root.innerHTML = `<div role="row" id="frameworks-row" aria-label="${value}">
    <button id="select" aria-label="Select" aria-labelledby="${ids}">Select</button>
    <span>Frameworks</span><span>Other information</span>
  </div>`
  return {
    root,
    button: root.querySelector('button'),
    row: root.querySelector('[role=row]'),
  }
}
test.each([
  ['select frameworks-row', 'Select Frameworks'],
  ['frameworks-row select', 'Frameworks Select'],
])('finds the full label in IDREF order: %s', (ids, name) => {
  const {root, button} = fixture(ids)
  expect(within(root).queryByLabelText(name)).toBe(button)
})
test('does not make the standalone row label ambiguous', () => {
  const {root, row} = fixture()
  expect(within(root).getAllByLabelText('Frameworks')).toEqual([row])
})
test('still supports an ordinary individual label from multiple references', () => {
  const root = document.createElement('div')
  root.innerHTML =
    '<span id="a">First</span><span id="b">Second</span><input aria-labelledby="a b">'
  expect(within(root).queryByLabelText('Second')).toBe(
    root.querySelector('input'),
  )
})

test('does not add a partial match from the override of a three-reference label', () => {
  const {root, button} = fixture('select frameworks-row suffix')
  const suffix = document.createElement('span')
  suffix.id = 'suffix'
  suffix.textContent = 'section'
  root.append(suffix)

  expect(within(root).getByLabelText('Select Frameworks section')).toBe(button)
  expect(within(root).queryByLabelText('Frameworks section')).toBeNull()
})

test('does not follow another aria-labelledby and preserves first supported adjustable roles', () => {
  const root = document.createElement('div')
  root.innerHTML = `
    <span id="self" role="button" aria-label="Delete" aria-labelledby="self report"></span>
    <a id="report" href="/report" aria-labelledby="other" aria-label="Quarterly report">Visible report</a>
    <span id="other">Do not follow</span>
    <div id="edit" role="unknown textbox" contenteditable aria-label="Editing">4</div>
    <div id="abstract" role="widget textbox" contenteditable aria-label="Editing">5</div>
    <div id="primary" role="button textbox" aria-label="Primary">Old text</div>
    <input id="native" role="button" aria-label="Native label" value="6">
    <span id="suffix" aria-label=" ">times</span>
    <button id="use-edit" aria-labelledby="edit suffix"></button>
    <button id="use-abstract" aria-labelledby="abstract suffix"></button>
    <button id="use-primary" aria-labelledby="primary suffix"></button>
    <button id="use-native" aria-labelledby="native suffix"></button>
  `
  const {getByLabelText, queryByLabelText} = within(root)
  expect(getByLabelText('Delete Quarterly report').id).toBe('self')
  expect(queryByLabelText('Delete Do not follow')).toBeNull()
  expect(getByLabelText('4 times').id).toBe('use-edit')
  expect(getByLabelText('5 times').id).toBe('use-abstract')
  expect(getByLabelText('Primary times').id).toBe('use-primary')
  expect(getByLabelText('6 times').id).toBe('use-native')
})

test('retains the original text join for fuzzy, regular expression and custom-normalizer matches', () => {
  const root = document.createElement('div')
  root.innerHTML = `
    <span id="raw-first" aria-label="Alternate first">Raw first</span>
    <span id="raw-second" aria-label="Alternate second">Raw second</span>
    <button id="query" aria-labelledby="raw-first raw-second"></button>
  `
  const {getByLabelText} = within(root)
  expect(getByLabelText('raw first raw', {exact: false}).id).toBe('query')
  expect(getByLabelText(/^Raw first Raw second$/).id).toBe('query')
  expect(
    getByLabelText('RAW FIRST RAW SECOND', {
      normalizer: text => text.toUpperCase(),
    }).id,
  ).toBe('query')
  expect(getByLabelText('Alternate first Alternate second').id).toBe('query')
})

test('does not re-run the full matcher when the alternate join is unchanged', () => {
  const root = document.createElement('div')
  root.innerHTML = `
    <span id="same" aria-label="Same">Same</span>
    <span id="other">Other</span>
    <button id="track" aria-labelledby="same other"></button>
  `
  const calls = []
  within(root).queryByLabelText((content, element) => {
    calls.push([content, element])
    return false
  })
  const fullMatches = calls
    .filter(([content]) => content === 'Same Other')
    .filter(([, element]) => element?.id === 'track')
  expect(fullMatches).toHaveLength(1)
})

test.each([
  ['\u00a0textbox', 'Override times'],
  ['textbox\u00a0', 'Override times'],
  ['unknown\u00a0 textbox', '4 times'],
  [' \tunknown\r textbox\n', '4 times'],
])(
  'uses ASCII separators when reading the referenced role %j',
  (role, name) => {
    const root = document.createElement('div')
    root.innerHTML = `
    <span id="edit" contenteditable aria-label="Override">4</span>
    <span id="suffix">times</span>
    <button id="target" aria-labelledby="edit suffix"></button>
  `
    root.querySelector('#edit').setAttribute('role', role)

    expect(within(root).getByLabelText(name)).toBe(
      root.querySelector('#target'),
    )
  },
)
