export function canSendOphanEvents() {
  return typeof window?.guardian?.ophan?.record === "function"
}

/**
 * @typedef
 * {"INSERT"|"VIEW"|"EXPAND"|"LIKE"|"DISLIKE"|"SUBSCRIBE"|"ANSWER"|"VOTE"|"CLICK"|"SIGN_IN"|"CREATE_ACCOUNT"|"ACCEPT_DEFAULT_CONSENT"|"MANAGE_CONSENT"|"CONSENT_ACCEPT_ALL"|"CONSENT_REJECT_ALL"|"STICK"|"CLOSE"|"RETURN"}
 * OphanAction
 */

/**
 * Sends a custom tracking event to Ophan.
 *
 * This function uses the `window.guardian.ophan.record` function that's added by DCR.
 *
 * If the atom is rendered in an iframe, we try to reach the parent article page's method:
 * `window.parent.guardian.ophan.record`.
 *
 * And if this isn't available - if the iframe is served from a different origin (this doesn't
 * happen for atoms but may in future) - we `postMessage` to an event listener in the parent
 * article page, which posts it for us.
 *
 * See our [custom Ophan tracking
 * documentation](https://github.com/guardian/visuals-documentation/wiki/Tracking-user-interactions-in-Ophan) for more info.
 *
 * @param {Object} params
 * @param {OphanAction} params.action Action key describing the interaction that triggered this event
 * @param {string} params.componentId ID of the piece/application sending the events. Use your
 * interactive's project path (eg. "2025/07/manosphere").
 * @param {string} [params.value] An optional string to further identify the ACTION, eg. "zoom-in-click", "zoom-out-click".
 * @param {string} [params.componentLabels] A list of arbitrary labels to further identify the component, eg. "post-code-search-input".
 */
export function sendOphanEvent({
  action,
  value,
  componentId,
  componentLabels,
}) {
  if (!componentId) {
    throw new Error("`componentId` is required to send Ophan tracking events")
  }
  if (!action) {
    throw new Error("`action` is required to send Ophan tracking events")
  }

  let ophanRecord

  if (window.guardian?.ophan?.record) {
    ophanRecord = window.guardian.ophan.record
  } else if (window.parent?.guardian?.ophan?.record) {
    // When we're in an iframe, call the same method via window.parent
    ophanRecord = window.parent.guardian.ophan.record
  } else if (window.frameElement && window.parent?.postMessage) {
    // If we're in an iframe on a different origin (unlikely, but you never know),
    // post a message to a listener set up on the article page
    ophanRecord = (event) => {
      window.parent.postMessage({
        type: "ophan-iframe-component-event",
        value: event,
      })
    }
  } else {
    console.warn(
      "sendOphanEvent couldn't find window.guardian.ophan.record, window.parent.guardian.ophan.record or postMessage to the parent frame",
    )

    return
  }

  const componentEvent = {
    component: {
      componentType: "INTERACTIVE_ATOM",
      id: componentId,
    },
    action,
  }

  if (value) {
    componentEvent.value = value
  }

  if (componentLabels) {
    componentEvent.component.labels = componentLabels
  }

  ophanRecord({ componentEvent })
}
