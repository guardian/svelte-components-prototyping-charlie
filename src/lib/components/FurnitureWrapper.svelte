<script lang="ts">
    import { onMount } from 'svelte';

    const guNames = [
        'title',
        'headline',
        'standfirst',
        'lines',
        'meta', 
    ];

    onMount(() => {
        const wrapper = document.querySelector('.furniture');
        if (!wrapper) return;

        guNames.forEach((name) => {
            const el = document.querySelector(`[data-gu-name="${name}"]`);
            if (el) wrapper.appendChild(el);
        });
    });
</script>

<div class="furniture"></div>

<style lang="scss">
    .furniture {
        display: flex;
        flex-direction: column;
        justify-content: center;
        height: 100%;
        max-width: 600px;
        margin: 0 auto;
    }

    @each $name in media, title, headline, standfirst, lines, meta {
        :global([data-gu-name='#{$name}']:not(.furniture *)) {
            display: none;
        }
    }
</style>