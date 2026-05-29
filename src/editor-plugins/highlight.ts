import Prism from 'prismjs'
import type { Node } from '@milkdown/kit/prose/model'

// Import commonly used language grammars
import 'prismjs/components/prism-javascript'
import 'prismjs/components/prism-typescript'
import 'prismjs/components/prism-python'
import 'prismjs/components/prism-java'
import 'prismjs/components/prism-c'
import 'prismjs/components/prism-cpp'
import 'prismjs/components/prism-csharp'
import 'prismjs/components/prism-go'
import 'prismjs/components/prism-rust'
import 'prismjs/components/prism-ruby'
import 'prismjs/components/prism-php'
import 'prismjs/components/prism-swift'
import 'prismjs/components/prism-kotlin'
import 'prismjs/components/prism-scala'
import 'prismjs/components/prism-r'
import 'prismjs/components/prism-sql'
import 'prismjs/components/prism-bash'
import 'prismjs/components/prism-powershell'
import 'prismjs/components/prism-json'
import 'prismjs/components/prism-xml-doc'
import 'prismjs/components/prism-css'
import 'prismjs/components/prism-scss'
import 'prismjs/components/prism-yaml'
import 'prismjs/components/prism-toml'
import 'prismjs/components/prism-markdown'
import 'prismjs/components/prism-diff'
import 'prismjs/components/prism-graphql'
import 'prismjs/components/prism-docker'

// Language name aliases to Prism grammar names
const langAliases: Record<string, string> = {
  js: 'javascript',
  ts: 'typescript',
  py: 'python',
  rb: 'ruby',
  sh: 'bash',
  zsh: 'bash',
  ps1: 'powershell',
  yml: 'yaml',
  md: 'markdown',
  dockerfile: 'docker',
  makefile: 'makefile',
  'c++': 'cpp',
  'c#': 'csharp',
  'objective-c': 'c',
  plaintext: '',
}

interface FlatToken {
  from: number
  to: number
  types: string[]
}

/**
 * Flatten PrismJS token tree into flat token positions.
 * PrismJS tokens can be strings, Token objects, or arrays of these.
 */
function flattenTokens(
  token: string | Prism.Token | Array<string | Prism.Token>,
  offset: number,
  parentTypes: string[]
): FlatToken[] {
  if (typeof token === 'string') {
    return parentTypes.length > 0
      ? [{ from: offset, to: offset + token.length, types: parentTypes }]
      : []
  }

  if (Array.isArray(token)) {
    const results: FlatToken[] = []
    let pos = offset
    for (const t of token) {
      const childResults = flattenTokens(t, pos, parentTypes)
      results.push(...childResults)
      // Calculate how far we advanced
      if (typeof t === 'string') {
        pos += t.length
      } else if (Array.isArray(t)) {
        for (const subt of t) {
          if (typeof subt === 'string') pos += subt.length
          else pos += (subt as Prism.Token).length
        }
      } else {
        pos += (t as Prism.Token).length
      }
    }
    return results
  }

  // It's a Prism.Token
  const tokenObj = token as Prism.Token
  const newTypes = [...parentTypes, tokenObj.type]
  if (typeof tokenObj.content === 'string') {
    return [{ from: offset, to: offset + tokenObj.length, types: newTypes }]
  }
  return flattenTokens(tokenObj.content, offset, newTypes)
}

/**
 * Get highlighted tokens for a code block node.
 * Returns array of { from, to, class } decorations or empty if no language/highlighting.
 */
export function getCodeBlockTokens(node: Node, pos: number): Array<{ from: number; to: number; classes: string[] }> {
  const lang = node.attrs?.language || ''
  if (!lang) {

    return []
  }

  const grammarName = langAliases[lang] || lang
  const grammar = Prism.languages[grammarName]
  if (!grammar) {

    return []
  }

  const text = node.textContent
  if (!text) return []

  try {
    const tokens = Prism.tokenize(text, grammar)
    const flat = flattenTokens(tokens, pos + 1, []) // +1 to skip the opening of the code block node
    const result = flat.map(t => ({
      from: t.from,
      to: t.to,
      classes: t.types.map(ty => 'token ' + ty),
    }))

    return result
  } catch (e) {

    return []
  }
}
