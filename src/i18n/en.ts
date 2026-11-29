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
  'app.seals': 'Seals {{sealed}} of {{total}}',
  'app.skipToEditor': 'Skip to the editor',

  'topbar.run': 'Run',
  'topbar.runShortcut': 'Run (⌘ or Ctrl + Enter)',
  'topbar.clear': 'Start over',
  'topbar.clearConfirmInline': 'Erase the code on the bench and its saved draft?',
  'topbar.clearYes': 'Erase it',
  'topbar.clearNo': 'Keep it',

  'quest.step': 'Quest {{n}} of {{total}}',
  'quest.sealLabel': 'Seal of the {{seal}}',
  'quest.taskLabel': 'Your task',
  'quest.lessonLabel': 'The idea',
  'quest.marks': '{{passed}} of {{total}} marks',
  'quest.askHint': 'Ask for a hint',
  'quest.openMentor': 'The scribe',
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

  'threshold.step': 'The threshold · step {{n}} of {{total}}',
  'threshold.before': 'Before the first quest',
  'threshold.mark': 'The mark',
  'threshold.next': 'Next step',
  'threshold.finish': 'Enter the first quest',
  'threshold.skip': 'Skip to the quests',
  'threshold.locked': 'Earn the mark first, then walk on.',
  'threshold.reopen': 'The threshold',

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

  'mentor.title': 'The scribe',
  'mentor.lead':
    'A word, never the answer: the scribe reads the quest, your three ledgers and the marks you have earned, and answers from those.',
  'mentor.empty':
    'Ask about the quest, about your code, or about the monster the console is showing.',
  'mentor.placeholder': 'What are you unsure about?',
  'mentor.composerHint': 'Enter sends · Shift + Enter starts a line',
  'mentor.send': 'Ask',
  'mentor.stop': 'Stop',
  'mentor.clear': 'Clear this quest',
  'mentor.close': 'Close',
  'mentor.settings': 'Settings',
  'mentor.thinking': 'The scribe is thinking…',
  'mentor.youLabel': 'You',
  'mentor.scribeLabel': 'The scribe',

  'mentor.setupTitle': 'The scribe has no address yet',
  'mentor.setupBody':
    'Give it a base URL, a model and a key under Settings. Nothing leaves this browser except the request to that address.',
  'mentor.setupAction': 'Open the settings',

  'mentor.settingsTitle': 'The scribe’s settings',
  'mentor.settingsLead':
    'Any address that answers the OpenAI chat API works: the bench calls /chat/completions on it with the key below. There is no server of ours in between.',
  'mentor.baseUrlLabel': 'Base URL',
  'mentor.baseUrlHelp':
    'For example https://api.openai.com/v1 — https, or http only for an address on your own machine.',
  'mentor.modelLabel': 'Model',
  'mentor.modelHelp': 'The name that address expects, for example gpt-4o-mini.',
  'mentor.apiKeyLabel': 'API key',
  'mentor.apiKeyHelp':
    'Kept in this browser and sent only to the address above. A model on your own machine may need none.',
  'mentor.remember': 'Keep the key on this device',
  'mentor.rememberHelp':
    'Left off, the key lives only until this tab closes. Kept on, it is written to this browser’s storage, where anything else running on this page could read it.',
  'mentor.save': 'Save',
  'mentor.saved': 'Kept in this browser.',
  'mentor.check': 'Check the address',
  'mentor.checking': 'Checking…',
  'mentor.checkOk': 'The address answered.',
  'mentor.checkOkModels': 'The address answered, and named {{count}} models.',
  'mentor.checkOkNoList': 'The address answered but does not list its models. That is fine.',
  'mentor.forget': 'Forget it',
  'mentor.forgetConfirm': 'Forget the address, the model and the key?',
  'mentor.forgetYes': 'Forget',
  'mentor.forgetNo': 'Keep',

  'mentor.problem.baseUrl':
    'That is not an address the bench can call. Use https, or http only for an address on your own machine.',
  'mentor.problem.model': 'Give the model a name.',
  'mentor.problem.storage':
    'This browser refused to keep the settings: they will be gone when the page reloads.',

  'mentor.error.notConfigured':
    'The scribe has no address yet. Open its settings and give it a base URL and a model.',
  'mentor.error.unreachable':
    'The address did not answer. It may be wrong, out of reach, or refusing to be called from a page like this (CORS).',
  'mentor.error.unauthorized': 'The address refused the key. Check the key, then the model name.',
  'mentor.error.notFound':
    'Nothing answers at that address. Check the base URL: it usually ends at /v1.',
  'mentor.error.rate': 'The address wants a pause: too many requests, or a quota used up.',
  'mentor.error.server': 'The address failed on its side. Try again in a moment.',
  'mentor.error.model': 'The address does not know the model “{{name}}”.',
  'mentor.error.refused': 'The address refused the request ({{status}}).',
  'mentor.error.timeout': 'The address said nothing in time.',
  'mentor.error.empty': 'The scribe said nothing. Try again.',

  'crash.title': 'The bench has come apart',
  'crash.body':
    'Something the page could not read broke it. Reloading is usually enough. If it is not, the saved drafts can be erased and the quests walked again — the scribe’s address and key are kept either way.',
  'crash.reload': 'Reload the bench',
  'crash.erase': 'Erase the drafts and reload',
} as const

export type StringKey = keyof typeof en
export type Locale = Record<StringKey, string>
