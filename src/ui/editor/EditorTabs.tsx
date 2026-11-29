import type { TabId } from '../../content/quests/types'
import { t, type StringKey } from '../../i18n'

const TABS: ReadonlyArray<{ id: TabId; label: StringKey; title: StringKey }> = [
  { id: 'html', label: 'editor.tab.html', title: 'editor.tabTitle.html' },
  { id: 'css', label: 'editor.tab.css', title: 'editor.tabTitle.css' },
  { id: 'js', label: 'editor.tab.js', title: 'editor.tabTitle.js' },
]

export interface EditorTabsProps {
  active: TabId
  onChange: (tab: TabId) => void
}

/**
 * A pressed-button group rather than an ARIA tablist: there is one editing
 * surface behind all three, and a real tablist would promise arrow-key
 * navigation between three separate panels.
 */
export function EditorTabs({ active, onChange }: EditorTabsProps) {
  return (
    <div className="tabs" role="group" aria-label={t('editor.label')}>
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={tab.id === active ? 'tab tab--active' : 'tab'}
          aria-pressed={tab.id === active}
          title={t(tab.title)}
          onClick={() => onChange(tab.id)}
        >
          {t(tab.label)}
        </button>
      ))}
    </div>
  )
}
