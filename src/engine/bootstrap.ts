import type { GuardLimits } from './loopGuard'

/**
 * The script that runs inside the preview frame before any player code.
 *
 * It provides `__qtc.step()` (which the loop guard inserted into every loop),
 * counts timer callbacks, captures console output and runtime errors, and
 * answers heartbeats. It is written in plain ES5 on purpose: it must run even
 * if the player's code is broken.
 *
 * Everything it sends is untrusted by the parent; see engine/messages.ts.
 */
export interface BootstrapConfig extends GuardLimits {
  nonce: string
}

export function bootstrapSource(config: BootstrapConfig): string {
  const cfg = JSON.stringify(config)

  return `(function () {
  'use strict';

  var CFG = ${cfg};
  var root = window;

  function now() {
    return root.performance && root.performance.now ? root.performance.now() : Date.now();
  }

  function post(message) {
    message.qtc = true;
    message.nonce = CFG.nonce;
    try {
      root.parent.postMessage(message, '*');
    } catch (error) {
      /* the parent may be gone; nothing useful to do */
    }
  }

  // Native handles, captured before anything below is patched.
  var nativeSetTimeout = root.setTimeout;
  var nativeSetInterval = root.setInterval;
  var nativeClearInterval = root.clearInterval;
  var rawSchedule = root.setTimeout.bind(root);

  var state = {
    steps: 0,
    windowStart: now(),
    deadline: now() + CFG.maxMs,
    halted: false,
    error: null
  };
  var intervals = [];

  function trip(reason, steps, ms, count) {
    if (!state.halted) {
      state.halted = true;
      var error = new Error('Stopped by the quest guard.');
      error.name = 'QuestGuardError';
      state.error = error;
      for (var i = 0; i < intervals.length; i++) {
        try { nativeClearInterval.call(root, intervals[i]); } catch (ignored) {}
      }
      intervals.length = 0;
      post({ type: 'guard', reason: reason, steps: steps, ms: ms, count: count || 0 });
    }
    throw state.error;
  }

  function step() {
    if (state.halted) {
      throw state.error;
    }
    var turns = ++state.steps;
    if (turns > CFG.maxSteps) {
      trip('loop', turns, Math.round(now() - state.windowStart), 0);
    }
    if ((turns & 255) === 0 && now() > state.deadline) {
      trip('time', turns, Math.round(now() - state.windowStart), 0);
    }
  }

  // A "window" is a slice of time in which a burst of work may run. The timer
  // that opens the next window cannot fire while player code is spinning, so
  // the deadline stays in the past and the guard fires. Using a real timer
  // rather than a loop keeps an idle preview completely quiet.
  function openWindow() {
    state.steps = 0;
    state.windowStart = now();
    state.deadline = state.windowStart + CFG.maxMs;
    rawSchedule(openWindow, 50);
  }

  // ---- timers ------------------------------------------------------------

  var timerWindowStart = now();
  var timerCount = 0;

  function spendTimer() {
    var time = now();
    if (time - timerWindowStart > 1000) {
      timerWindowStart = time;
      timerCount = 0;
    }
    timerCount += 1;
    if (timerCount > CFG.maxTimerCallbacks) {
      trip('timers', state.steps, Math.round(time - state.windowStart), timerCount);
    }
  }

  root.setTimeout = function (fn, delay) {
    if (state.halted) {
      return 0;
    }
    if (typeof fn === 'string') {
      sealed('timer');
    }
    var args = Array.prototype.slice.call(arguments, 2);
    return nativeSetTimeout.call(root, function () {
      if (state.halted) {
        return;
      }
      spendTimer();
      if (typeof fn === 'function') {
        fn.apply(root, args);
      }
    }, delay);
  };

  root.setInterval = function (fn, delay) {
    if (state.halted) {
      return 0;
    }
    if (typeof fn === 'string') {
      sealed('timer');
    }
    var args = Array.prototype.slice.call(arguments, 2);
    var id = nativeSetInterval.call(root, function () {
      if (state.halted) {
        return;
      }
      spendTimer();
      if (typeof fn === 'function') {
        fn.apply(root, args);
      }
    }, delay);
    intervals.push(id);
    return id;
  };

  root.clearInterval = function (id) {
    for (var i = intervals.length - 1; i >= 0; i--) {
      if (intervals[i] === id) {
        intervals.splice(i, 1);
      }
    }
    return nativeClearInterval.call(root, id);
  };

  if (root.requestAnimationFrame) {
    var nativeFrame = root.requestAnimationFrame.bind(root);
    root.requestAnimationFrame = function (fn) {
      if (state.halted) {
        return 0;
      }
      return nativeFrame(function (time) {
        if (state.halted) {
          return;
        }
        spendTimer();
        if (typeof fn === 'function') {
          fn(time);
        }
      });
    };
  }

  // ---- sealed doors ------------------------------------------------------
  // Code that only exists as text at run time can never be parsed by the
  // guard, so it would run unguarded and freeze the page. These doors are
  // sealed rather than left open, and every attempt says why.

  function sealed(feature) {
    var error = new Error('Sealed off by the quest sandbox.');
    error.name = 'QuestSealedError';
    post({ type: 'blocked', feature: feature });
    throw error;
  }

  try {
    root.eval = function () {
      throw sealed('eval');
    };
  } catch (ignored) {}

  try {
    root.Function = function () {
      throw sealed('Function');
    };
  } catch (ignored) {}

  // ---- console -----------------------------------------------------------

  var queue = [];
  var flushScheduled = false;

  function clip(text) {
    return text.length > 4000 ? text.slice(0, 4000) + '\\u2026' : text;
  }

  function describe(value, depth) {
    if (depth > 2) {
      return '\\u2026';
    }
    if (value === null) {
      return 'null';
    }
    var type = typeof value;
    if (type === 'undefined') {
      return 'undefined';
    }
    if (type === 'string') {
      return value;
    }
    if (type === 'number' || type === 'boolean' || type === 'bigint') {
      return String(value);
    }
    if (type === 'symbol') {
      return value.toString();
    }
    if (type === 'function') {
      return '[function ' + (value.name || 'anonymous') + ']';
    }
    if (value instanceof Error) {
      return value.name + ': ' + value.message;
    }
    if (Array.isArray(value)) {
      var parts = [];
      for (var i = 0; i < value.length && i < 20; i++) {
        parts.push(describe(value[i], depth + 1));
      }
      if (value.length > 20) {
        parts.push('\\u2026');
      }
      return '[' + parts.join(', ') + ']';
    }
    if (typeof value.nodeType === 'number' && typeof value.nodeName === 'string') {
      return '<' + value.nodeName.toLowerCase() + '>';
    }
    if (type === 'object') {
      try {
        var keys = Object.keys(value);
        var seen = [];
        for (var k = 0; k < keys.length && k < 12; k++) {
          seen.push(keys[k] + ': ' + describe(value[keys[k]], depth + 1));
        }
        if (keys.length > 12) {
          seen.push('\\u2026');
        }
        return '{ ' + seen.join(', ') + ' }';
      } catch (error) {
        return '[object]';
      }
    }
    try {
      return String(value);
    } catch (error) {
      return '[value]';
    }
  }

  function describeArgs(args) {
    var parts = [];
    for (var i = 0; i < args.length; i++) {
      parts.push(describe(args[i], 0));
    }
    return parts.join(' ');
  }

  function flush() {
    flushScheduled = false;
    if (!queue.length) {
      return;
    }
    post({ type: 'console', entries: queue.splice(0, 40) });
    if (queue.length) {
      scheduleFlush();
    }
  }

  function scheduleFlush() {
    if (flushScheduled) {
      return;
    }
    flushScheduled = true;
    rawSchedule(flush, 16);
  }

  var LEVELS = ['log', 'info', 'warn', 'error', 'debug'];
  for (var levelIndex = 0; levelIndex < LEVELS.length; levelIndex++) {
    (function (level) {
      var original = console[level];
      console[level] = function () {
        if (queue.length > 160) {
          queue.splice(0, 80);
        }
        try {
          queue.push({ level: level, text: clip(describeArgs(Array.prototype.slice.call(arguments))) });
        } catch (error) {
          queue.push({ level: 'error', text: 'A value could not be printed.' });
        }
        if (typeof original === 'function') {
          try { original.apply(console, arguments); } catch (error) {}
        }
        scheduleFlush();
      };
    })(LEVELS[levelIndex]);
  }

  // ---- uncaught errors ---------------------------------------------------

  root.addEventListener('error', function (event) {
    if (state.halted) {
      return;
    }
    var error = event && event.error;
    if (
      error &&
      (error.name === 'QuestGuardError' ||
        error.name === 'QuestSealedError' ||
        error.name === 'QuestEchoError')
    ) {
      return;
    }
    var message = (event && event.message) || (error && error.message);
    if (!message) {
      return;
    }
    post({
      type: 'error',
      message: String(message),
      line: (event && event.lineno) || 0,
      column: (event && event.colno) || 0
    });
  });

  root.addEventListener('unhandledrejection', function (event) {
    if (state.halted) {
      return;
    }
    var reason = event && event.reason;
    var message = reason && reason.message ? reason.message : reason;
    post({ type: 'error', message: String(message || 'Promise rejected'), line: 0, column: 0 });
  });

  // ---- storage -----------------------------------------------------------
  // A sandboxed frame has an opaque origin, so real localStorage throws. The
  // player's code should still run, so give it memory that lasts for the run.

  function memoryStorage() {
    var data = Object.create(null);
    return {
      getItem: function (key) {
        var name = String(key);
        return Object.prototype.hasOwnProperty.call(data, name) ? data[name] : null;
      },
      setItem: function (key, value) {
        data[String(key)] = String(value);
      },
      removeItem: function (key) {
        delete data[String(key)];
      },
      clear: function () {
        data = Object.create(null);
      },
      key: function (index) {
        var names = Object.keys(data);
        return index >= 0 && index < names.length ? names[index] : null;
      },
      get length() {
        return Object.keys(data).length;
      }
    };
  }

  try {
    root.localStorage.getItem('__qtc_probe__');
  } catch (error) {
    try {
      Object.defineProperty(root, 'localStorage', { configurable: true, value: memoryStorage() });
      Object.defineProperty(root, 'sessionStorage', { configurable: true, value: memoryStorage() });
    } catch (ignored) {}
  }

  // ---- dialogs -----------------------------------------------------------
  // A frame sandboxed without allow-modals cannot open a browser dialog at
  // all: alert() would return in silence and the player would conclude their
  // code did nothing. Every tutorial a beginner reads uses alert() early, so
  // it is answered in the console instead, where they are already looking.

  function say(kind, message) {
    post({
      type: 'dialog',
      kind: kind,
      message: clip(message === undefined ? '' : String(message))
    });
  }

  try {
    root.alert = function (message) {
      say('alert', message);
    };
    root.confirm = function (message) {
      say('confirm', message);
      return false;
    };
    root.prompt = function (message) {
      say('prompt', message);
      return null;
    };
  } catch (ignored) {}

  // ---- heartbeat ---------------------------------------------------------

  root.addEventListener('message', function (event) {
    var data = event && event.data;
    if (!data || data.qtc !== true || data.nonce !== CFG.nonce || data.type !== 'ping') {
      return;
    }
    post({ type: 'pong', seq: typeof data.seq === 'number' ? data.seq : 0 });
  });

  root.__qtc = {
    step: step,
    // Called at the top of every catch and finally the guard inserted. Two
    // jobs: raise the guard's error again after a player caught it, and
    // recognize a runaway recursion, which never reaches a loop to step.
    rethrowIfHalted: function (caught) {
      if (state.halted) {
        throw state.error;
      }
      if (caught && caught instanceof Error && !state.halted) {
        var message = String(caught.message || '');
        if (/maximum call stack|too much recursion|stack overflow|allocation failed/i.test(message)) {
          state.halted = true;
          var echo = new Error('An Endless Echo: ' + message);
          echo.name = 'QuestEchoError';
          state.error = echo;
          for (var i = 0; i < intervals.length; i++) {
            try { nativeClearInterval.call(root, intervals[i]); } catch (ignored) {}
          }
          intervals.length = 0;
          post({ type: 'error', message: message, line: 0, column: 0 });
          throw echo;
        }
      }
    },
    done: function () {
      post({ type: 'done' });
    }
  };

  openWindow();
  post({ type: 'ready' });
})();`
}
