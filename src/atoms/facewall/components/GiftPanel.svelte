<script>
  let { gift, order, onclose, panelEl = $bindable(null) } = $props()

  let showQuote = $derived(
    gift.quote === true || String(gift.quote ?? "").toUpperCase() === "TRUE",
  )
</script>

<div class="facewall_panel" style="order: {order};" bind:this={panelEl}>
  <div class="facewall_panel_closure">
    <button
      type="button"
      class="facewall_panel_close"
      aria-label="Close gift details"
      onclick={onclose}
    >
      <svg
        class="icon icon--plus"
        width="20"
        height="20"
        viewBox="0 0 20 20"
        aria-hidden="true"
      >
        <path
          d="M8.2 0h1.6l.4 7.8 7.8.4v1.6l-7.8.4-.4 7.8H8.2l-.4-7.8L0 9.8V8.2l7.8-.4.4-7.8z"
        ></path>
      </svg>
    </button>
  </div>

  <div id="facewall_panel">
    <div class="facewall_panel_container">

      <div class={["facewall_panel_editorial", { "has-quote": showQuote }]}>
        <h2>{gift.cardTitle}</h2>
        <div class="facewall_panel_lead">
          {#if showQuote}
            <div class="facewall_panel_quote">
              <svg viewBox="0 0 30 30" aria-hidden="true">
                <path
                  fill="var(--quote-color)"
                  d="M16.6,25.7V19c0-8.4,3.6-12.7,10.4-14.3v4.5c-3.4,1-4.9,3.6-4.9,7.4h3.9v9.1H16.6z M2.1,25.7V19c0-8.4,3.6-12.7,10.4-14.3v4.5c-3.4,1-4.9,3.6-4.9,7.4h3.9v9.1H2.1z"
                />
              </svg>
            </div>
          {/if}
          <div class="facewall_panel_copy">
            <p>{@html gift.cardText}</p>
            {#if gift.sourceText}
              <p class="facewall_panel_source">{gift.sourceText}</p>
            {/if}
          </div>
        </div>
      </div>
      <div
        class="facewall_panel_image"
        style="background-image: url('{gift.imageUrl || gift.image}');"
      ></div>
    </div>
  </div>
</div>


<style lang="scss">
  .facewall_panel_close {
    background-color: var(--primary-text-color);
  }

  .facewall_panel_lead {
    display: flex;
    align-items: flex-start;
    gap: 16px;
  }

  .facewall_panel_editorial.has-quote {
    display: grid;
    grid-template-columns: 36px minmax(0, 1fr);
    column-gap: 16px;
    align-items: start;

    h2,
    .facewall_panel_copy {
      grid-column: 2;
    }

    .facewall_panel_lead {
      display: contents;
    }

    .facewall_panel_quote {
      grid-column: 1;
      grid-row: 2;
    }

    .facewall_panel_copy {
      grid-row: 2;
    }
  }

  .facewall_panel_quote {
    flex: 0 0 36px;
    width: 36px;
    --quote-color: var(--primary-text-color);

    svg {
      display: block;
      width: 100%;
      height: auto;
    }
  }

  .facewall_panel_copy {
    flex: 1;
    min-width: 0;
  }

  .facewall_panel_source {
    text-align: right;
    font-family: GuardianTextSans, "Guardian Text Sans Web", "Helvetica Neue", Helvetica, Arial, "Lucida Grande", sans-serif;
    font-size: 0.875rem;
    line-height: 1.3;
    font-weight: 400;
    font-style: normal;
    overflow-wrap: break-word;
    color: var(--caption-main-media-text);
    margin-bottom: 6px;
    width:100%;
  }

</style>