<script>
  // Dev-only light/dark preview toggle: renders nothing in production builds
  import DarkModeToggle from "$lib/components/guardian/DarkModeToggle.svelte"
  import Firemap from "./Firemap.svelte"
  import Resizer from "$lib/components/guardian/Resizer.svelte"
  import { getAtomCustomData } from "$lib/helpers/guardian/toolbelt.js"
  import config from "../../../../project.config.js"
  import { onMount } from "svelte"

  // Which state the map shows. Set `state` in the atom's custom data in Composer
  // (e.g. { "state": "nsw" }). In local dev, `?state=vic` in the URL overrides it.
  //
  // Optional view override: add `center` ([lng, lat] or "lng, lat") and `zoom`
  // to zoom to one area of the state, e.g.
  //   { "state": "nsw", "center": [150.31, -33.71], "zoom": 9 }
  // Both are needed; otherwise the whole state is shown. In local dev,
  // `?center=150.31,-33.71&zoom=9` overrides them. To find values, pan and zoom
  // the map in dev: Firemap logs the current center and zoom to the console.
  const DEFAULT_STATE = "nsw"

  // Fire boundary (burnt area) feeds exist for every state
  const BOUNDARIES_BASE = "https://interactive.guim.co.uk/2025/16/aus-fire-map/latest"

  /**
   * @typedef {{ url: string, timestampURL: string }} WarningFeed
   * @typedef {{ code: string, headline: string, bounds: [[number, number], [number, number]], agency: string, agencyURL: string, warnings?: WarningFeed }} StateSettings
   */

  // States with a `warnings` feed get a warnings map (coloured by warning level).
  // Every other state gets a fire boundaries map.

  // bounds: [[west, south], [east, north]]. The map fits these to its width,
  // so each state frames properly on mobile and desktop.
  /** @type {Record<string, StateSettings>} */
  const STATES = {
    nsw: {
      code: "NSW",
      headline: "New South Wales bushfires",
      bounds: [[140.9, -37.6], [153.7, -28.1]],
      agency: "NSW Rural Fire Service",
      agencyURL: "https://www.rfs.nsw.gov.au/fire-information/fires-near-me",
      warnings: {
        url: "https://interactive.guim.co.uk/2025/12/aus-fire-map/NSW-warning.json",
        timestampURL: "https://interactive.guim.co.uk/2025/12/aus-fire-map/NSW-warning-timestamp.json",
      },
    },
    vic: {
      code: "VIC",
      headline: "Victorian bushfires",
      bounds: [[140.9, -39.2], [150.0, -33.9]],
      agency: "VicEmergency",
      agencyURL: "https://emergency.vic.gov.au/",
      warnings: {
        url: "https://interactive.guim.co.uk/2025/12/aus-fire-map/VIC-warning.json",
        timestampURL: "https://interactive.guim.co.uk/2025/12/aus-fire-map/VIC-warning-timestamp.json",
      },
    },
    qld: {
      code: "QLD",
      headline: "Queensland bushfires",
      bounds: [[137.9, -29.2], [153.6, -10.6]],
      agency: "Queensland Fire Department",
      agencyURL: "https://www.fire.qld.gov.au/",
    },
    sa: {
      code: "SA",
      headline: "South Australian bushfires",
      bounds: [[129.0, -38.1], [141.0, -26.0]],
      agency: "SA Country Fire Service",
      agencyURL: "https://www.cfs.sa.gov.au/",
    },
    wa: {
      code: "WA",
      headline: "Western Australian bushfires",
      bounds: [[112.9, -35.2], [129.0, -13.7]],
      agency: "Emergency WA",
      agencyURL: "https://www.emergency.wa.gov.au/",
    },
    tas: {
      code: "TAS",
      headline: "Tasmanian bushfires",
      bounds: [[144.5, -43.7], [148.5, -40.6]],
      agency: "TasALERT",
      agencyURL: "https://www.tasalert.com/",
    },
    act: {
      code: "ACT",
      headline: "ACT bushfires",
      bounds: [[148.7, -35.95], [149.45, -35.1]],
      agency: "ACT Emergency Services Agency",
      agencyURL: "https://esa.act.gov.au/",
    },
  }

  let { name, state: stateProp = null } = $props()

  // Resolved after mount, because custom data is only readable in the browser.
  /** @type {string | null} */
  let stateKey = $state(null)
  /** @type {{ center: [number, number], zoom: number } | null} */
  let viewOverride = $state(null)
  let timestamp = $state(null)

  let settings = $derived(stateKey ? STATES[stateKey] : null)
  // "warnings" or "boundaries"
  let mapType = $derived(settings?.warnings ? "warnings" : "boundaries")
  let feed = $derived(
    settings?.warnings ?? {
      url: `${BOUNDARIES_BASE}/${settings?.code}-boundaries.json`,
      timestampURL: null,
    },
  )
  let agencyLink = $derived(
    settings
      ? `<a href='${settings.agencyURL}' target='_blank'>${settings.agency} website</a>`
      : "",
  )

  function readCustomData() {
    /** @type {any} */
    const cfg = config
    return (
      getAtomCustomData(`${cfg.path}/${cfg.id}`, `gv-atom-${cfg.id}`) ??
      cfg.liveHarnessConfig?.customData ??
      {}
    )
  }

  /**
   * Accepts [lng, lat] or "lng, lat". Returns null if it isn't a valid point
   * in or near Australia.
   * @param {any} value
   * @returns {[number, number] | null}
   */
  function parseCenter(value) {
    const parts = Array.isArray(value) ? value : String(value).split(",")
    if (parts.length !== 2) return null
    const [lng, lat] = parts.map(Number)
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null
    if (lng < 100 || lng > 170 || lat < -50 || lat > 0) return null
    return [lng, lat]
  }

  /**
   * @param {URLSearchParams} params
   * @param {any} customData
   */
  function resolveView(params, customData) {
    const rawCenter = params.get("center") ?? customData?.center
    const rawZoom = params.get("zoom") ?? customData?.zoom
    if (rawCenter == null && rawZoom == null) return null

    const center = rawCenter == null ? null : parseCenter(rawCenter)
    const zoom = rawZoom == null || rawZoom === "" ? NaN : Number(rawZoom)
    if (!center || !Number.isFinite(zoom) || zoom < 0 || zoom > 22) {
      console.warn(
        `Firemap: ignoring view override (center: ${JSON.stringify(rawCenter)}, zoom: ${JSON.stringify(rawZoom)}). ` +
          `Set both, e.g. "center": [150.31, -33.71], "zoom": 9. Showing the whole state.`,
      )
      return null
    }
    return { center, zoom }
  }

  /**
   * @param {URLSearchParams} params
   * @param {any} customData
   */
  function resolveState(params, customData) {
    const fromURL = params.get("state")
    const requested = (fromURL ?? stateProp ?? customData?.state ?? DEFAULT_STATE)
      .toString()
      .trim()
      .toLowerCase()

    if (!STATES[requested]) {
      console.warn(
        `Firemap: unknown state "${requested}", falling back to "${DEFAULT_STATE}". ` +
          `Use one of: ${Object.keys(STATES).join(", ")}`,
      )
      return DEFAULT_STATE
    }
    return requested
  }

  onMount(() => {
    const params = new URLSearchParams(window.location.search)
    const customData = readCustomData()
    viewOverride = resolveView(params, customData)
    stateKey = resolveState(params, customData)
  })
</script>

<Resizer atomName="#{name}" />

{#if settings}
  <!-- Keyed so a change of state rebuilds the map from scratch -->
  {#key stateKey}
    <Firemap
      fireURL={feed.url}
      timestampURL={feed.timestampURL}
      dataType={mapType}
      MAP_INTERACTIVE={true}
      bounds={viewOverride ? null : settings.bounds}
      center={viewOverride?.center}
      zoom={viewOverride?.zoom}
      headline={settings.headline}
      emptyMessage={mapType === "warnings"
        ? `No current bushfire warnings in ${settings.code}`
        : `No current fire boundaries reported in ${settings.code}`}
      subtitle={`${mapType === "warnings" ? "Showing bushfire warning areas." : "Showing current fire boundaries."} ${timestamp ? `Data last checked ${timestamp}${mapType === "warnings" ? " (AEST)" : ""}. ` : ""}This map should not be relied on in an emergency, please check the ${agencyLink} for the latest information`}
      source={`${settings.agency}, OpenStreetMap`}
      on:timestamp={(e) => (timestamp = e.detail)}
    />
  {/key}
{/if}

<DarkModeToggle />

<style lang="scss">
</style>
