<!--
  @component
  Dev-only colour scheme toggle for previewing an atom in light and dark mode.

  It sets `data-color-scheme` on <html>, as the Guardian site does when a reader
  picks light or dark mode themselves:
    Auto  - attribute removed, follows the device (prefers-color-scheme)
    Light - data-color-scheme="light"
    Dark  - data-color-scheme="dark"

  The choice is remembered between reloads (localStorage).

  Only renders on the Vite dev server (`npm run dev`): production builds contain
  nothing, so it's safe to leave in an atom.

  It also emulates the device setting (`emulateDevice`, on by default): "Light"
  and "Dark" rewrite every `prefers-color-scheme` media query on the page so it
  matches the choice, and "Auto" restores them. This makes styles that only
  follow the device, like interactive-style-library's `.vis-chart-headline`,
  `-standfirst`, `-source` and the `--vis-*` colours, switch with the toggle.
  See $lib/helpers/guardian/emulateColorScheme.js.

  Your atom's own styles should still respond to `:root[data-color-scheme="dark"]`
  (see the default atom's main.scss), because that's what the live Guardian site
  sets when a reader picks dark mode, and emulation only happens in dev.

  @example
  <script>
    import DarkModeToggle from "$lib/components/guardian/DarkModeToggle.svelte"
  </script>

  <DarkModeToggle />
-->
<script>
  import { onMount } from "svelte"
  import { emulateColorScheme, stopEmulatingColorScheme } from "$lib/helpers/guardian/emulateColorScheme.js"

  /**
   * @typedef {"auto" | "light" | "dark"} Scheme
   * @type {{
   *   storageKey?: string,
   *   position?: "bottom-right" | "bottom-left" | "top-right" | "top-left",
   *   emulateDevice?: boolean,
   * }}
   */
  let {
    storageKey = "dev-color-scheme",
    position = "bottom-right",
    emulateDevice = true,
  } = $props()

  const isDev = import.meta.env.DEV

  /** @type {Scheme[]} */
  const schemes = ["auto", "light", "dark"]
  const labels = { auto: "Auto", light: "Light", dark: "Dark" }

  /** @type {Scheme} */
  let scheme = $state("auto")

  /** @param {Scheme} next */
  function apply(next) {
    scheme = next
    const root = document.documentElement
    if (next === "auto") root.removeAttribute("data-color-scheme")
    else root.setAttribute("data-color-scheme", next)

    // Make device-only (prefers-color-scheme) styles follow the choice too
    // (isDev check lets production builds drop the helper entirely)
    if (isDev && emulateDevice) emulateColorScheme(next)
  }

  /** @param {Scheme} next */
  function choose(next) {
    apply(next)
    try {
      localStorage.setItem(storageKey, next)
    } catch {
      // localStorage unavailable (eg. private mode): just don't remember it
    }
  }

  onMount(() => {
    if (!isDev) return

    let saved = null
    try {
      saved = localStorage.getItem(storageKey)
    } catch {
      // ignore
    }

    // With no saved choice, keep whatever the harness template sets
    const initial = saved ?? document.documentElement.getAttribute("data-color-scheme")
    apply(schemes.includes(initial) ? initial : "auto")

    return () => {
      if (isDev && emulateDevice) stopEmulatingColorScheme()
    }
  })
</script>

{#if isDev}
  <div class="dev-scheme-toggle {position}" role="group" aria-label="Colour scheme (dev only)">
    {#each schemes as s}
      <button type="button" aria-pressed={scheme === s} onclick={() => choose(s)}>
        {labels[s]}
      </button>
    {/each}
  </div>
{/if}

<style lang="scss">
  .dev-scheme-toggle {
    position: fixed;
    z-index: 2147483647;
    display: flex;
    gap: 2px;
    padding: 3px;
    border-radius: 999px;
    background: #121212;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
    font: 600 13px/1 "Guardian Text Sans Web", "Helvetica Neue", Helvetica, Arial, sans-serif;

    &.bottom-right {
      right: 12px;
      bottom: 12px;
    }
    &.bottom-left {
      left: 12px;
      bottom: 12px;
    }
    &.top-right {
      right: 12px;
      top: 12px;
    }
    &.top-left {
      left: 12px;
      top: 12px;
    }
  }

  button {
    border: 0;
    border-radius: 999px;
    padding: 7px 12px;
    background: transparent;
    color: #dcdcdc;
    font: inherit;
    cursor: pointer;

    &[aria-pressed="true"] {
      background: #ffe500;
      color: #121212;
    }
  }
</style>
