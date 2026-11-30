/**
 * DEV-ONLY: emulate the device's light/dark setting by rewriting
 * `prefers-color-scheme` media queries in the page's stylesheets.
 *
 * A page can't change what `prefers-color-scheme` reports, so styles that only
 * switch on the device setting (eg. interactive-style-library's `.vis-chart-*`
 * classes and `--vis-*` colours) ignore `data-color-scheme`. This rewrites
 * their media queries in place instead:
 *
 *   emulateColorScheme("dark")  → `(prefers-color-scheme: dark)` always matches,
 *                                 `(prefers-color-scheme: light)` never does
 *   emulateColorScheme("light") → the reverse
 *   emulateColorScheme("auto")  → original queries restored
 *
 * Rules are edited in place (not copied), so cascade order and any other
 * conditions in the query, eg. `and (min-width: 740px)`, are kept.
 *
 * Stylesheets added or hot-reloaded later (Vite HMR) are picked up
 * automatically. Cross-origin stylesheets can't be read and are skipped.
 *
 * Used by DarkModeToggle. Don't ship this: it's only meant for previewing.
 */

const ALWAYS = "(min-width: 0px)"
const NEVER = "(max-width: 0px)"
const PREFERS = /\(\s*prefers-color-scheme\s*:\s*(dark|light)\s*\)/gi
const MENTIONS_PREFERS = /prefers-color-scheme/i

/** @type {WeakMap<CSSMediaRule, string | null>} original media text per rule */
const originals = new WeakMap()

/** @type {"auto" | "light" | "dark"} */
let current = "auto"
/** @type {MutationObserver | null} */
let observer = null
let scheduled = false

/**
 * @param {string} mediaText
 * @param {"light" | "dark"} scheme
 */
function rewrite(mediaText, scheme) {
  return mediaText.replace(PREFERS, (_, value) =>
    value.toLowerCase() === scheme ? ALWAYS : NEVER,
  )
}

/** @param {CSSRuleList} rules */
function walk(rules) {
  for (const rule of rules) {
    if (rule instanceof CSSMediaRule) {
      let original = originals.get(rule)
      if (original === undefined) {
        // Only track rules that mention prefers-color-scheme (null = ignore)
        const text = rule.media.mediaText
        original = MENTIONS_PREFERS.test(text) ? text : null
        originals.set(rule, original)
      }

      if (original) {
        const next = current === "auto" ? original : rewrite(original, current)
        if (rule.media.mediaText !== next) rule.media.mediaText = next
      }
    }

    // @import
    if (rule instanceof CSSImportRule && rule.styleSheet) {
      walkSheet(rule.styleSheet)
    }

    // Nested rules: @media, @supports, @layer, @container, CSS nesting
    if ("cssRules" in rule && rule.cssRules) {
      walk(rule.cssRules)
    }
  }
}

/** @param {CSSStyleSheet} sheet */
function walkSheet(sheet) {
  let rules
  try {
    rules = sheet.cssRules
  } catch {
    return // cross-origin stylesheet: can't be read
  }
  walk(rules)
}

function applyAll() {
  scheduled = false
  for (const sheet of document.styleSheets) walkSheet(sheet)
}

function schedule() {
  if (scheduled) return
  scheduled = true
  requestAnimationFrame(applyAll)
}

/**
 * @param {"auto" | "light" | "dark"} scheme
 */
export function emulateColorScheme(scheme) {
  current = scheme
  applyAll()

  // Watch for stylesheets being added or replaced (Vite injects and
  // hot-reloads CSS as <style> tags). Only needed while emulating.
  if (scheme !== "auto" && !observer) {
    // Watch <head> in full (where Vite puts CSS) but only direct children of
    // <body>, so the atom's own DOM updates don't trigger a re-scan.
    observer = new MutationObserver(schedule)
    observer.observe(document.head, { childList: true, subtree: true, characterData: true })
    observer.observe(document.body, { childList: true })
    // <link rel="stylesheet"> rules only exist once the file has loaded
    document.addEventListener("load", schedule, true)
  } else if (scheme === "auto" && observer) {
    stopEmulatingColorScheme()
  }
}

/** Restore all original media queries and stop watching. */
export function stopEmulatingColorScheme() {
  observer?.disconnect()
  observer = null
  document.removeEventListener("load", schedule, true)
  if (current !== "auto") {
    current = "auto"
    applyAll()
  }
}
