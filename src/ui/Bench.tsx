import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { readDemoScenario } from '../content/devDemo'
import { TOTAL_QUESTS, evaluateChecks } from '../content/quests'
import type { QuestId } from '../content/quests/types'
import { THRESHOLD, THRESHOLD_DRAFT_ID, THRESHOLD_STARTER } from '../content/threshold'
import { useDraft } from '../hooks/useDraft'
import { useMentor } from '../hooks/useMentor'
import { useMentorSettings } from '../hooks/useMentorSettings'
import { usePreview } from '../hooks/usePreview'
import { useQuest } from '../hooks/useQuest'
import { useThreshold } from '../hooks/useThreshold'
import { t } from '../i18n'
import { ConsolePanel } from './editor/ConsolePanel'
import { CodeEditor } from './editor/CodeEditor'
import { EditorTabs } from './editor/EditorTabs'
import { PreviewPanel } from './editor/PreviewPanel'
import { MentorPanel } from './mentor/MentorPanel'
import { MentorSettings } from './mentor/MentorSettings'
import { QuestIndex } from './quest/QuestIndex'
import { QuestLine } from './quest/QuestLine'
import { ThresholdLine } from './quest/ThresholdLine'
import { TopBar } from './TopBar'

/**
 * The guard test pages (see content/devDemo.ts) are a development aid, not a
 * feature: they are reachable only through a query string or hash, and this
 * switch keeps them out of the shipped build. Set it to `true` for one build
 * when checking a change to the guard, then put it back.
 */
const DEMOS_ENABLED: boolean = import.meta.env.DEV

/** How long the "seal earned" line stays up after a quest is sealed. */
const SEAL_NOTE_MS = 8000

export function Bench() {
  const { quest, sealed, sealedCount, selectQuest, sealCurrent } = useQuest()
  const threshold = useThreshold()
  // A beginner starts at the threshold, and the bench is the same bench: the
  // only thing that changes is what the band above it is about.
  const lesson = threshold.active ? THRESHOLD[threshold.step] : quest
  const target = useMemo(
    () => (threshold.active ? { id: THRESHOLD_DRAFT_ID, starter: THRESHOLD_STARTER } : quest),
    [threshold.active, quest],
  )
  const draft = useDraft(target)
  const preview = usePreview()
  const mentorSettings = useMentorSettings()
  const mentor = useMentor(mentorSettings.settings, quest.id)

  const { run, stop, clear, frameRef, status, entries } = preview
  const { files, activeTab, saveState, savedAt, restored, setFile, setActiveTab, resetDraft } =
    draft

  const results = useMemo(() => evaluateChecks(lesson, files), [lesson, files])
  const allPassed = results.length > 0 && results.every((result) => result.passed)

  const [indexOpen, setIndexOpen] = useState(false)
  const [mentorOpen, setMentorOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [sealNote, setSealNote] = useState<string | null>(null)

  const runNow = useCallback(() => {
    run(files)
  }, [run, files])

  // Asking first happens in the top bar (see TopBar), not in a native dialog:
  // sandboxed pages and some in-app browsers silently ignore window.confirm.
  const resetAll = useCallback(() => {
    resetDraft()
    stop()
    clear()
  }, [resetDraft, stop, clear])

  const openQuest = useCallback(
    (id: QuestId) => {
      selectQuest(id)
      setIndexOpen(false)
    },
    [selectQuest],
  )

  const seal = useCallback(() => {
    if (!allPassed) return
    setSealNote(t('quest.sealedNow', { seal: quest.seal }))
    sealCurrent()
  }, [allPassed, quest.seal, sealCurrent])

  useEffect(() => {
    if (sealNote === null) return undefined
    const handle = window.setTimeout(() => setSealNote(null), SEAL_NOTE_MS)
    return () => window.clearTimeout(handle)
  }, [sealNote])

  const demoRan = useRef(false)
  useEffect(() => {
    if (demoRan.current || !DEMOS_ENABLED) return
    const scenario = readDemoScenario()
    if (!scenario) return
    demoRan.current = true
    run(scenario.files, { guardLoops: scenario.guardLoops })
  }, [run])

  return (
    <div className="app__shell">
      <TopBar
        saveState={saveState}
        savedAt={savedAt}
        sealedCount={sealedCount}
        total={TOTAL_QUESTS}
        onReset={resetAll}
      />

      <main className="app__main">
        <section
          className="bench"
          aria-labelledby={threshold.active ? 'threshold-title' : 'quest-title'}
        >
          {threshold.active ? (
            <ThresholdLine
              key={lesson.id}
              step={THRESHOLD[threshold.step]}
              number={threshold.step + 1}
              total={threshold.total}
              results={results}
              last={threshold.step + 1 === threshold.total}
              onNext={threshold.next}
              onSkip={threshold.skip}
            />
          ) : (
            <QuestLine
              key={quest.id}
              quest={quest}
              results={results}
              total={TOTAL_QUESTS}
              sealed={sealed.includes(quest.id)}
              sealedCount={sealedCount}
              onSeal={seal}
              onOpenIndex={() => setIndexOpen(true)}
              onOpenMentor={() => setMentorOpen(true)}
            />
          )}

          {sealNote ? (
            <p className="notice" role="status">
              {sealNote}
            </p>
          ) : null}
          {restored ? <p className="notice">{t('editor.draftRestored')}</p> : null}

          <div className="bench__grid">
            <div className="bench__pane">
              <section className="panel workbench" aria-labelledby="workbench-heading">
                <div className="workbench__bar">
                  <h3 className="panel__title" id="workbench-heading">
                    {t('editor.label')}
                  </h3>
                  <div className="workbench__actions">
                    <EditorTabs active={activeTab} onChange={setActiveTab} />
                    <button
                      type="button"
                      className="btn btn--ink"
                      onClick={runNow}
                      title={t('topbar.runShortcut')}
                    >
                      {t('topbar.run')}
                    </button>
                  </div>
                </div>
                <div className="editor" id="editor-target" tabIndex={-1}>
                  <CodeEditor
                    tab={activeTab}
                    value={files[activeTab]}
                    label={t('editor.label')}
                    onChange={(value) => setFile(activeTab, value)}
                    onRun={runNow}
                  />
                </div>
                <div className="workbench__foot">{t('editor.hint')}</div>
              </section>
            </div>

            <div className="bench__pane bench__pane--output">
              <PreviewPanel frameRef={frameRef} status={status} onBreak={stop} />
              <ConsolePanel entries={entries} onClear={clear} />
            </div>
          </div>
        </section>
      </main>

      {indexOpen ? (
        <QuestIndex
          current={quest.id}
          sealed={sealed}
          onSelect={openQuest}
          onOpenThreshold={() => {
            threshold.reopen()
            setIndexOpen(false)
          }}
          onClose={() => setIndexOpen(false)}
        />
      ) : null}

      {mentorOpen ? (
        <MentorPanel
          settings={mentorSettings.settings}
          messages={mentor.messages}
          status={mentor.status}
          onAsk={(question) =>
            mentor.ask(question, {
              quest,
              files,
              results,
              entries,
              sealed: sealed.includes(quest.id),
            })
          }
          onStop={mentor.stop}
          onClear={mentor.clear}
          onOpenSettings={() => setSettingsOpen(true)}
          onClose={() => setMentorOpen(false)}
        />
      ) : null}

      {settingsOpen ? (
        <MentorSettings
          settings={mentorSettings.settings}
          onSave={mentorSettings.save}
          onForget={mentorSettings.forget}
          onClose={() => setSettingsOpen(false)}
        />
      ) : null}
    </div>
  )
}
