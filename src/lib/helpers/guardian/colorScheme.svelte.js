/**
 * Reactive light/dark mode detection for use in Svelte 5 components.
 *
 * Matches the rules in the atoms' main.scss:
 *  - <html data-color-scheme="dark">  → dark (reader picked dark mode, or DarkModeToggle)
 *  - <html data-color-scheme="light"> → light
 *  - no attribute                     → follows the device (prefers-color-scheme)
 *
 * Must be called during component initialisation (top level of a component's
 * <script>), as it uses $effect to watch for changes. On the server (prerender)
 * it always reports light mode, then updates once the atom hydrates.
 *
 * @example
 *   import { watchColorScheme } from "$lib/helpers/guardian/colorScheme.svelte.js"
 *   const scheme = watchColorScheme()
 *   let palette = $derived(scheme.isDark ? categoricalDark : categoricalLight)
 */
export function watchColorScheme() {
  let isDark = $state(false)

  $effect(() => {
    const root = document.documentElement
    const media = window.matchMedia("(prefers-color-scheme: dark)")

    const update = () => {
      const attr = root.getAttribute("data-color-scheme")
      isDark = attr === "dark" || (attr !== "light" && media.matches)
    }

    update()

    // Device setting changes
    media.addEventListener("change", update)

    // Page's own choice changes (Guardian site setting, or DarkModeToggle)
    const observer = new MutationObserver(update)
    observer.observe(root, { attributes: true, attributeFilter: ["data-color-scheme"] })

    return () => {
      media.removeEventListener("change", update)
      observer.disconnect()
    }
  })

  return {
    get isDark() {
      return isDark
    },
  }
}
