<script>
  import View from './View.svelte';

  let { view = $bindable(), ...rest } = $props();
</script>

<!-- <View format='image' {container} {startSeq} {findTarget} {currentLocation} bind:this={view}></View> -->
<View format="image" {...rest} bind:this={view}></View>
