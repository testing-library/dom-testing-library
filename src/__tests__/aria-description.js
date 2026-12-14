import {within} from '..'

test.each([
  ['no reference', '', 'Fallback', 'Referenced'],
  [
    'unresolved reference',
    'aria-describedby="missing"',
    'Fallback',
    'Referenced',
  ],
  ['valid reference', 'aria-describedby="message"', 'Referenced', 'Fallback'],
])(
  'uses the accessible description with %s',
  (_, reference, description, otherDescription) => {
    const container = document.createElement('div')
    container.innerHTML = `
    <input aria-description="Fallback" ${reference}>
    <span id="message">Referenced</span>
  `
    document.body.append(container)
    try {
      const input = container.querySelector('input')
      const queries = within(container)
      expect(queries.getByRole('textbox', {description})).toBe(input)
      expect(
        queries.queryByRole('textbox', {description: otherDescription}),
      ).toBeNull()
    } finally {
      container.remove()
    }
  },
)
