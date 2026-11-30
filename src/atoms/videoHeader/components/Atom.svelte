<script>
  // Dev-only light/dark preview toggle: renders nothing in production builds
  import DarkModeToggle from "$lib/components/guardian/DarkModeToggle.svelte"
  import { onMount, onDestroy } from "svelte"
  import Header from "./Header.svelte"
</script>

<div class="atom">
  <Header  />
</div>

<DarkModeToggle />

<style lang="scss">
  .atom {
    width: 100%;
  }
</style>