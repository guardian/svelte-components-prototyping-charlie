<script>
  let { gift, onclick } = $props()

  function onkeydown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      onclick?.(event)
    }
  }
</script>

<div
  class="facewall_block facewall_quads"
  style="order: {gift.order};"
  role="button"
  tabindex="0"
  {onclick}
  {onkeydown}
>
  <div
    class="facewall_image"
    style="background-image: url('{gift.imageUrl || gift.image}');"
  ></div>

  <div class="facewall_title">
    <div class="faces_and_heads">{gift.outsideTitle}</div>
  </div>
</div>

<style lang="scss">
  .facewall_block {
    background-color: transparent
  }
</style>