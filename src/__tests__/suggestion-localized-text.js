import {getSuggestedQuery} from '..'
import {render} from './helpers/test-utils'

test.each([
  ['Role', '<button>İstanbul</button>'],
  ['PlaceholderText', '<input placeholder="İsim" />'],
  ['Text', '<p>İzmir</p>'],
])(
  'the suggested %s query finds text with a dotted capital I',
  (method, html) => {
    const rendered = render(html)
    const target = rendered.container.firstElementChild
    const {queryMethod, queryArgs} = getSuggestedQuery(target, 'get', method)
    expect(rendered[queryMethod](...queryArgs)).toBe(target)
  },
)
