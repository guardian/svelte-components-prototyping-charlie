<script>
  // import FurnitureWrapper from "$lib/components/FurnitureWrapper.svelte"
  // Dev-only light/dark preview toggle: renders nothing in production builds
  import DarkModeToggle from "$lib/components/guardian/DarkModeToggle.svelte"
  import { getFacewallData, facewalldata as exampledata } from "$lib/stores/facewall.svelte.js"
  import { getAtomCustomData, getDimensions } from "$lib/helpers/guardian/toolbelt.js"
  import config from "../../../../project.config.js"
  import { onMount, tick } from "svelte"
  import GiftCard from "./GiftCard.svelte"
  import GiftPanel from "./GiftPanel.svelte"
  import Resizer from "$lib/components/guardian/Resizer.svelte"

  // Spreadsheet used when the atom has no `key` in its custom data. This project's
  // project.config.js is shared by every atom, so the facewall's default sheet
  // lives here instead. Set `key` in the atom's custom data in Composer to override.
  const FALLBACK_KEY = "1TEWklMryaE165DPqXkogW14j3qhowvT3ypBkQCfYHAM"

  let selectedIndex = $state(null)
  let panelOrder = $state(0)
  let facewallEl = $state(null)
  let panelEl = $state(null)
  // Page position from before the panel scrolled into view, restored on close.
  let returnScroll = null
  let scrollTimer = null

  // Sheet rows arrive after mount. Give each one the index and order the wall layout uses.
  let cards = $derived.by(() => {
    const rows = exampledata.data ?? []

    return rows.map((row, index) => ({
      ...row,
      index,
      order: (index + 1) * 2,
    }))
  })

  let selectedGift = $derived(
    selectedIndex == null
      ? null
      : cards.find((g) => g.index === selectedIndex) || null,
  )

  function pageOffset() {
    if (window.parent && window.parent !== window) {
      try {
        if (window.frameElement) return window.parent.pageYOffset
      } catch {
        return null
      }
      return null
    }
    return window.pageYOffset
  }

  function scrollToOffset(top) {
    if (window.parent && window.parent !== window) {
      try {
        if (window.frameElement) {
          window.parent.scrollTo({ top, behavior: "smooth" })
          return
        }
      } catch {
        // Cross-origin parent. Ask it to scroll instead.
      }
      window.iframeMessenger?.scrollTo?.(0, top)
      return
    }
    window.scrollTo({ top, behavior: "smooth" })
  }

  function rememberScrollPosition() {
    if (returnScroll != null) return
    const offset = pageOffset()
    if (offset != null) {
      returnScroll = offset
      return
    }
    window.iframeMessenger?.getPositionInformation?.((position) => {
      if (returnScroll != null) return
      returnScroll = position?.pageYOffset || 0
    })
  }

  async function closePanel() {
    clearTimeout(scrollTimer)
    scrollTimer = null
    const top = returnScroll
    returnScroll = null
    selectedIndex = null
    if (typeof top !== "number") return
    await tick()
    scrollToOffset(top)
  }

  function scrollPanelIntoView(panel) {
    const localTop = panel.getBoundingClientRect().top + window.pageYOffset
    const framed = window.parent && window.parent !== window

    if (!framed) {
      scrollToOffset(localTop)
      return
    }

    // Same-origin parent, including the local article harness srcdoc iframe.
    try {
      const frame = window.frameElement
      if (frame) {
        const frameTop =
          frame.getBoundingClientRect().top + window.parent.pageYOffset
        scrollToOffset(frameTop + localTop)
        return
      }
    } catch {
      // Cross-origin parent. Ask it to scroll instead.
    }

    // Guardian article pages listen for iframe-messenger's scroll-to message.
    // y is a position in the parent document, so add the iframe's page offset.
    const messenger = window.iframeMessenger
    if (messenger?.getPositionInformation && messenger?.scrollTo) {
      messenger.getPositionInformation((position) => {
        const absoluteTop =
          (position?.pageYOffset || 0) + (position?.iframeTop || 0) + localTop
        messenger.scrollTo(0, absoluteTop)
      })
    }
  }

  async function activate(event, number) {
    if (!facewallEl) return

    const face = getDimensions(facewallEl)
    const dem = getDimensions(event.currentTarget)
    const percentage = (100 / face[0]) * dem[0]

    rememberScrollPosition()

    const columns =
      percentage <= 26 ? 4 : percentage <= 34 ? 3 : percentage <= 51 ? 2 : 1

    // Tiles use even orders. The panel takes the odd order just after the last tile in this row.
    const row = Math.floor(number / columns)
    const lastInRow = Math.min(cards.length - 1, (row + 1) * columns - 1)
    panelOrder = (lastInRow + 1) * 2 + 1

    selectedIndex = number
    await tick()

    if (panelEl) {
      clearTimeout(scrollTimer)
      scrollTimer = setTimeout(() => {
        scrollTimer = null
        if (panelEl) scrollPanelIntoView(panelEl)
      }, 400)
    }
  }

  onMount(async () => {
    const atomId = `${config.path}/${config.id}`
    const customData =
      getAtomCustomData(atomId, `gv-atom-${config.id}`) ??
      config.liveHarnessConfig?.customData
    const key = customData?.key ?? FALLBACK_KEY

    if (!key) {
      console.warn("Gallery not loaded: no spreadsheet key in atom custom data")
      return
    }

    await getFacewallData(key)
    // setInterval(async () => {
    //   await getExampleData()
    // }, 60000)
  })
</script>

<Resizer atomName="#gv-atom" />

<div class="facewall_container">
{#if exampledata.furniture}
  <div class="people-wrapper">
    <div class="vis-chart-headline">
      {exampledata.furniture[0].headline}
    </div>
    <div class="vis-chart-standfirst">
      {exampledata.furniture[0].standfirst}
    </div>
  </div>
{/if}
  <div class="facewall_block_container" bind:this={facewallEl}>
    {#if cards.length}
      {#if selectedGift}
        <GiftPanel
          gift={selectedGift}
          order={panelOrder}
          onclose={closePanel}
          bind:panelEl
        />
      {/if}

      {#each cards as gift (gift.index)}
        <GiftCard {gift} onclick={(event) => activate(event, gift.index)} />
      {/each}
    {/if}
  </div>
</div>

<DarkModeToggle />

<style lang="scss">

.facewall_container {
  padding-bottom: 20px;
}

.people-wrapper {
    width: 100%;
    box-sizing: border-box;
    border-top: 1px solid var(--border-divider-color);
    background-color: var(--primary-bg-color);
    padding: 5px;
}

</style>