<script>
  import View from './View.svelte';

  let { view = $bindable(), ...rest } = $props();
</script>

<View format="plaintext" {...rest} bind:this={view}></View>
