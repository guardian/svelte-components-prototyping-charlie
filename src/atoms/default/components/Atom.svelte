<script>
  // import FurnitureWrapper from "$lib/components/FurnitureWrapper.svelte"
  // import {getExampleData, exampledata} from '$lib/stores/example.svelte.js';
  import { onMount } from "svelte"
  // Dev-only light/dark preview toggle: renders nothing in production builds
  import DarkModeToggle from "$lib/components/guardian/DarkModeToggle.svelte"

  onMount(async () => {
    // await getExampleData()
    // setInterval(async () => {
    //   await getExampleData()
    // }, 60000)
  })

  let { name } = $props()
</script>

<div class="atom">
  <!-- Grabs article elements like title, headline, standfirst, meta and puts them inside a container -->
  <!-- <FurnitureWrapper />  -->
  <!-- {#if exampledata.animals} -->
  <!--   {#each exampledata.animals as animal} -->
  <!--     <p>The {animal.animal} is {animal.size} and has {animal.legCount} legs.</p> -->
  <!--   {/each} -->
  <!-- {/if} -->

  <h2 class="src-article-italic-17">
    Hello {name}
  </h2>
  <!-- <Scrolly></Scrolly> -->
  <!-- <AdvertPlaceholder /> -->
</div>

<DarkModeToggle />

<style lang="scss">
  @include mq($until: tablet) {
    h2 {
      color: var(--vis-news-red);
      // @include vis-chart-axis-label;
    }
  }
</style>
