import {within} from '..'

test.each([
  ['no reference', '', 'Fallback'],
  ['unresolved reference', 'aria-describedby="missing"', 'Fallback'],
  ['valid reference', 'aria-describedby="message"', 'Referenced'],
])('uses the accessible description with %s', (_, reference, name) => {
  const container = document.createElement('div')
  container.innerHTML = `
    <input aria-description="Fallback" ${reference}>
    <span id="message">Referenced</span>
  `
  document.body.append(container)
  try {
    const input = container.querySelector('input')
    const queries = within(container)
    expect(queries.getByRole('textbox', {description: name})).toBe(input)
    if (name === 'Referenced') {
      expect(
        queries.queryByRole('textbox', {description: 'Fallback'}),
      ).toBeNull()
    }
  } finally {
    container.remove()
  }
})
