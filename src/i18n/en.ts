/*
 * Every user-facing string lives here, keyed by dotted name. Components never
 * contain prose, so a second language is one more file beside this one and a
 * call to setLocale().
 *
 * Quest content is the one exception: a quest's story, task, hints and check
 * labels are writing, not interface, and live with the quest that owns them
 * (see content/quests/q01.ts and its siblings).
 */
export const en = {
  'app.title': 'Quest to Code',
  'app.tagline': 'Learn to code, one quest at a time',
  'app.stage': 'Stage II · The quests',
  'app.skipToEditor': 'Skip to the editor',

  'topbar.run': 'Run',
  'topbar.runShortcut': 'Run (⌘ or Ctrl + Enter)',
  'topbar.clear': 'Start over',
  'topbar.clearConfirmInline': "Erase this quest's code and its saved draft?",
  'topbar.clearYes': 'Erase it',
  'topbar.clearNo': 'Keep it',

  'quest.step': 'Quest {{n}} of {{total}}',
  'quest.sealLabel': 'Seal of the {{seal}}',
  'quest.taskLabel': 'Your task',
  'quest.marks': '{{passed}} of {{total}} marks',
  'quest.askScribe': 'Ask the scribe',
  'quest.openIndex': 'All quests · {{sealed}}/{{total}}',
  'quest.sealAction': 'Seal the quest',
  'quest.sealedAction': 'Sealed',
  'quest.sealedNow': 'The seal of the {{seal}} is yours.',
  'quest.sealReady': 'Every mark is earned. Press to seal the quest.',
  'quest.sealLocked': 'Earn every mark first, then seal.',
  'quest.indexTitle': 'The ten quests',
  'quest.indexLead': 'Take them in order or jump ahead: the bench keeps a draft for each one.',
  'quest.sealedMark': 'Sealed',
  'quest.close': 'Close',

  'editor.label': 'Code editor',
  'editor.tab.html': 'HTML',
  'editor.tab.css': 'CSS',
  'editor.tab.js': 'JavaScript',
  'editor.tabTitle.html': 'HTML: the structure of the page',
  'editor.tabTitle.css': 'CSS: how the page looks',
  'editor.tabTitle.js': 'JavaScript: what the page does',
  'editor.hint': 'Press ⌘ or Ctrl + Enter to run',
  'editor.draftRestored': 'Your last draft was restored.',

  'preview.title': 'Preview',
  'preview.subtitle': 'Sandboxed',
  'preview.frameLabel': 'Live preview of your code',
  'preview.empty': 'Press Run to see your work.',
  'preview.running': 'Running…',
  'preview.frozen.title': 'A monster has frozen your quest',
  'preview.frozen.body':
    'The Endless Spiral has caught your code: a loop that never reaches its end. Break the spell to wake the page, then find the loop and give it a way out.',
  'preview.frozen.action': 'Break the spell',

  'console.title': 'Console',
  'console.clear': 'Clear',
  'console.empty': 'Nothing has spoken yet. Messages from console.log appear here.',
  'console.logLabel': 'Console output',
  'console.hint': 'An error is a monster. Read its name, then try again.',

  'guard.loop':
    'The Endless Spiral was stopped after {{steps}} turns. A loop needs a condition that can become false — check yours.',
  'guard.time':
    'The Endless Spiral was stopped after {{ms}} ms without pause. Something is repeating with no way out.',
  'guard.timers':
    'A Runaway Bell rang {{count}} times in one second and was silenced. Timers must be cleared, or given slower intervals.',

  'error.recursion':
    'An Endless Echo: a function keeps calling itself and never turns back.',
  'error.undefinedWord': 'The scribes do not know the word “{{name}}”.',
  'error.notAFunction': '“{{name}}” is not something that can be called.',
  'error.nullish': 'You reached for something that is not there.',
  'error.syntax': 'A slip of the quill: the browser cannot read this code.',
  'error.generic': 'The page reported an error.',

  'autosave.saving': 'Saving…',
  'autosave.saved': 'Saved {{when}}',
  'autosave.justNow': 'Saved just now',
  'autosave.unavailable': 'Autosave is unavailable — this browser is blocking storage.',

  'time.secondsAgo': '{{n}}s ago',
  'time.minutesAgo': '{{n}} min ago',

  'dialog.alert':
    'alert() cannot open a window in this sandbox, so the message came here instead: “{{message}}”',
  'dialog.confirm':
    'confirm() cannot ask for a click in this sandbox, so it answered false. Ask with a button and addEventListener instead: “{{message}}”',
  'dialog.prompt':
    'prompt() cannot ask for typing in this sandbox, so it answered null. Use an <input> and read its .value instead: “{{message}}”',

  'blocked.text':
    'Sealed off: code written as text (eval, new Function) cannot be watched by the loop guard, so it does not run here. Write a function instead.',
  'blocked.timer':
    'Sealed off: a timer written as text cannot be watched by the guard. Pass a function to setTimeout or setInterval instead.',
  'blocked.url':
    'A link that runs code (javascript:) was removed from your HTML, because code inside a link cannot be watched by the guard. Use addEventListener instead.',
} as const

export type StringKey = keyof typeof en
export type Locale = Record<StringKey, string>
