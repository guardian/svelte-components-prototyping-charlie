<script>
  import { onMount } from "svelte"

  const generateRandomId = () => {
    return Math.random().toString(36).substring(2, 10)
  }

  let { name = generateRandomId() } = $props()

  const slotId = `dfp-ad--${name}`

  const disableAutomaticAdInsertion = () => {
    /*
    Spacefinder script looks for the article-body-commercial-selector selector to insert ads automatically: 
    https://github.com/guardian/dotcom-rendering/blob/main/dotcom-rendering/docs/contracts/001-commercial-selectors.md?plain=1#L9
    */
    const autoAdSelector = document.querySelector(
      ".article-body-commercial-selector",
    )
    if (!autoAdSelector) {
      return
    }
    autoAdSelector.classList.remove("article-body-commercial-selector")
  }

  onMount(() => {
	disableAutomaticAdInsertion()
  })

</script>

<!-- Platform applies standard ad styling to elements with "ad-slot-container" class -->
<div class="ad-slot-container container">
  <div
    id={slotId}
    class="js-ad-slot ad-slot interactive-ad-slot slot"
    data-link-name={`ad slot ${name}`}
    data-name={`${name}-interactive-ad-slot`}
    data-label-show="true"
    ad-label-text="Advertisement"
    aria-hidden="true"
    data-mobile="300,250"
    data-tablet="300,250"
    data-desktop="300,250"
  ></div>
</div>

<style lang="scss">
  .ad-slot-container {
    .container {
      max-width: fit-content;
    }

    .slot {
      display: block;
      max-width: 100%;
    }
  }
</style>
