import * as prettyFormat from 'pretty-format'
import createDOMElementFilter, {isShadowRoot} from './DOMElementFilter'
import {getUserCodeFrame} from './get-user-code-frame'
import {getDocument} from './helpers'
import {getConfig} from './config'

const shouldHighlight = () => {
  if (typeof process === 'undefined') {
    // Don't colorize in non-node environments (e.g. Browsers)
    return false
  }
  let colors
  // Try to safely parse env COLORS: We will default behavior if any step fails.
  try {
    const colorsJSON = process.env?.COLORS
    if (colorsJSON) {
      colors = JSON.parse(colorsJSON)
    }
  } catch {
    // If this throws, process.env?.COLORS wasn't parsable. Since we only
    // care about `true` or `false`, we can safely ignore the error.
  }

  if (typeof colors === 'boolean') {
    // If `colors` is set explicitly (both `true` and `false`), use that value.
    return colors
  } else {
    // If `colors` is not set, colorize if we're in node.
    return process.versions !== undefined && process.versions.node !== undefined
  }
}

const {DOMCollection} = prettyFormat.plugins

// https://developer.mozilla.org/en-US/docs/Web/API/Node/nodeType#node_type_constants
const ELEMENT_NODE = 1
const COMMENT_NODE = 8

// https://github.com/facebook/jest/blob/615084195ae1ae61ddd56162c62bbdda17587569/packages/pretty-format/src/plugins/DOMElement.ts#L50
function filterCommentsAndDefaultIgnoreTagsTags(value) {
  return (
    value.nodeType !== COMMENT_NODE &&
    (value.nodeType !== ELEMENT_NODE ||
      !value.matches(getConfig().defaultIgnore))
  )
}

function truncateHighlighted(content, maxLength) {
  // Ignore pretty-format's ANSI styles when counting visible characters.
  const escape = '\u001b'
  const colors = new RegExp(`${escape}\\[\\d+m`, 'g')
  let end = Number(maxLength)
  let match = colors.exec(content)

  while (match && match.index <= end) {
    end += match[0].length
    match = colors.exec(content)
  }

  if (content.length <= end) {
    return content
  }

  const reset = end > maxLength ? `${escape}[0m` : ''
  return `${content.slice(0, end)}${reset}...`
}

function prettyDOM(dom, maxLength, options = {}) {
  if (!dom) {
    dom = getDocument().body
  }
  if (typeof maxLength !== 'number') {
    maxLength =
      (typeof process !== 'undefined' &&
        typeof process.env !== 'undefined' &&
        process.env.DEBUG_PRINT_LIMIT) ||
      7000
  }

  if (maxLength === 0) {
    return ''
  }
  if (dom.documentElement) {
    dom = dom.documentElement
  }

  let domTypeName = typeof dom
  if (domTypeName === 'object') {
    domTypeName = dom.constructor.name
  } else {
    // To don't fall with `in` operator
    dom = {}
  }
  let includesShadowRoot = isShadowRoot(dom)
  if (!('outerHTML' in dom) && !includesShadowRoot) {
    throw new TypeError(
      `Expected an element, document or shadow root but got ${domTypeName}`,
    )
  }

  const {
    filterNode = filterCommentsAndDefaultIgnoreTagsTags,
    ...prettyFormatOptions
  } = options

  const domPlugin = createDOMElementFilter(filterNode, () => {
    includesShadowRoot = true
  })
  const formatOptions = {
    plugins: [domPlugin, DOMCollection],
    printFunctionName: false,
    highlight: shouldHighlight(),
    ...prettyFormatOptions,
  }
  const debugContent = prettyFormat.format(dom, formatOptions)

  // outerHTML omits the contents of shadow roots.
  const length = includesShadowRoot ? debugContent.length : dom.outerHTML.length
  if (length > maxLength) {
    if (includesShadowRoot && formatOptions.highlight && maxLength > 0) {
      return truncateHighlighted(debugContent, maxLength)
    }

    return `${debugContent.slice(0, maxLength)}...`
  }

  return debugContent
}

const logDOM = (...args) => {
  const userCodeFrame = getUserCodeFrame()
  if (userCodeFrame) {
    console.log(`${prettyDOM(...args)}\n\n${userCodeFrame}`)
  } else {
    console.log(prettyDOM(...args))
  }
}

export {prettyDOM, logDOM, prettyFormat}
