/**
 * Resize cross-origin Guardian embed iframes when the child sends
 * iframe-messenger ({@link https://github.com/guardian/iframe-messenger}) or
 * AMP-style embed-size heights via postMessage.
 *
 * @param {HTMLIFrameElement} iframe
 * @returns {() => void}
 */
export function attachIframeEmbedResize(iframe) {
  let expectedOrigin
  try {
    expectedOrigin = new URL(iframe.src).origin
  } catch {
    return () => {}
  }

  /** @param {unknown} value */
  function heightToPx(value) {
    if (typeof value === "number" && value >= 0) return value
    if (typeof value === "string") {
      if (value.endsWith("%")) return null
      const n = parseFloat(value)
      if (!Number.isNaN(n) && n >= 0) return n
    }
    return null
  }

  /** @param {MessageEvent} event */
  function onMessage(event) {
    if (event.source !== iframe.contentWindow) return
    if (event.origin !== expectedOrigin) return

    let data = event.data
    if (typeof data === "string") {
      try {
        data = JSON.parse(data)
      } catch {
        return
      }
    }
    if (!data || typeof data !== "object") return

    const msg = /** @type {Record<string, unknown>} */ (data)

    /** @type {number | null} */
    let px = null
    if (msg.type === "set-height") px = heightToPx(msg.value)
    else if (msg.type === "embed-size") px = heightToPx(msg.height)

    if (px !== null && px > 0) iframe.style.height = `${Math.ceil(px)}px`
  }

  // postMessage from the child is delivered to the window that hosts this iframe's
  // document (not necessarily the frame running this script, e.g. atom in iframe,
  // interactive iframe inserted into parent document).
  const hostWindow = iframe.ownerDocument.defaultView ?? window
  hostWindow.addEventListener("message", onMessage)
  return () => hostWindow.removeEventListener("message", onMessage)
}
