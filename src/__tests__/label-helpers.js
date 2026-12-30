import {getRealLabels} from '../label-helpers'

class FormAssociatedElement extends HTMLElement {
  static get formAssociated() {
    return true
  }
}
customElements.define('form-associated', FormAssociatedElement)
customElements.define('plain-button', class extends HTMLElement {})

afterEach(() => {
  document.body.innerHTML = ''
})

test('hidden inputs are not labelable', () => {
  const element = document.createElement('input')
  element.type = 'hidden'
  expect(getRealLabels(element)).toEqual([])
})

describe('form-associated custom elements', () => {
  test('are labelable with `for`', () => {
    document.body.innerHTML = `
      <label for="control">Label</label>
      <label for="other">Other label</label>
      <form-associated id="control"></form-associated>
    `
    expect(getRealLabels(document.querySelector('form-associated'))).toEqual([
      document.querySelector('label'),
    ])
  })

  test('are labelable with a wrapping label', () => {
    document.body.innerHTML = `
      <label>Label <span><form-associated></form-associated></span></label>
    `
    expect(getRealLabels(document.querySelector('form-associated'))).toEqual([
      document.querySelector('label'),
    ])
  })

  test('are only labelable by labels in the same shadow root', () => {
    document.body.innerHTML = `
      <label for="control">Outer label</label>
      <div></div>
    `
    const shadowRoot = document
      .querySelector('div')
      .attachShadow({mode: 'open'})
    shadowRoot.innerHTML = `
      <label for="control">Label</label>
      <form-associated id="control"></form-associated>
    `
    expect(getRealLabels(shadowRoot.querySelector('form-associated'))).toEqual([
      shadowRoot.querySelector('label'),
    ])
  })

  test('are not labelled when an earlier element has the same ID', () => {
    document.body.innerHTML = `
      <label for="control">Label</label>
      <input id="control" />
      <form-associated id="control"></form-associated>
    `
    expect(getRealLabels(document.querySelector('form-associated'))).toEqual([])
  })
})

test('custom elements that are not form-associated are not labelable', () => {
  document.body.innerHTML = `
    <label for="control">Label</label>
    <plain-button id="control"></plain-button>
  `
  expect(getRealLabels(document.querySelector('plain-button'))).toEqual([])
})
