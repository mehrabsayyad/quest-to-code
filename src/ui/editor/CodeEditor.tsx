import { useEffect, useRef } from 'react'
import { basicSetup } from 'codemirror'
import { EditorState, type Extension } from '@codemirror/state'
import { EditorView, keymap } from '@codemirror/view'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { javascript } from '@codemirror/lang-javascript'
import type { TabId } from '../../content/quests/types'

const inkTheme = EditorView.theme(
  {
    '&': { backgroundColor: 'transparent', color: '#241b3f' },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#241b3f' },
    '.cm-placeholder': { color: '#6f6690' },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': {
      backgroundColor: 'rgba(124, 32, 51, 0.16)',
    },
    '.cm-matchingBracket, .cm-nonmatchingBracket': {
      backgroundColor: 'rgba(124, 32, 51, 0.14)',
      color: '#241b3f',
    },
    '.cm-tooltip': {
      border: '1px solid rgba(36, 27, 63, 0.28)',
      backgroundColor: '#fdf9f0',
      color: '#241b3f',
    },
    '.cm-searchMatch': { backgroundColor: 'rgba(138, 90, 18, 0.2)' },
  },
  { dark: false },
)

function languageFor(tab: TabId): Extension {
  if (tab === 'css') return css()
  if (tab === 'js') return javascript()
  return html()
}

export interface CodeEditorProps {
  value: string
  tab: TabId
  label: string
  onChange: (value: string) => void
  onRun: () => void
}

export function CodeEditor({ value, tab, label, onChange, onRun }: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const viewRef = useRef<EditorView | null>(null)

  // Callbacks change identity on every render; the editor must not care.
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const onRunRef = useRef(onRun)
  onRunRef.current = onRun

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined

    const view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup,
          languageFor(tab),
          inkTheme,
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({ 'aria-label': label, 'aria-multiline': 'true' }),
          keymap.of([
            {
              key: 'Mod-Enter',
              preventDefault: true,
              run: () => {
                onRunRef.current()
                return true
              },
            },
          ]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              onChangeRef.current(update.state.doc.toString())
            }
          }),
        ],
      }),
    })

    viewRef.current = view
    return () => {
      view.destroy()
      viewRef.current = null
    }
    // Rebuild when the language or its document changes; the value is read
    // fresh below and kept in sync by the second effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, label])

  // Adopt changes that came from outside (draft restored, editor reset).
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const current = view.state.doc.toString()
    if (current === value) return
    view.dispatch({ changes: { from: 0, to: current.length, insert: value } })
  }, [value])

  return <div className="editor__host" ref={hostRef} />
}
