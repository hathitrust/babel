<script>
  import { onMount } from 'svelte';
  let { status, rayID } = $props();

  onMount(() => {
    const _mtm = (window._mtm = window._mtm || []);

    _mtm.push({
      event: 'pt-imgsrv-error',
      errorStatus: status,
    });
  });
</script>

<div class="message-container">
  <div class="error-message d-flex flex-column justify-content-between">
    <div class="d-flex flex-column gap-larger">
      <div class="title d-flex flex-column gap-default">
        <div class="d-flex flex-column gap-smaller align-items-center">
          <p class="status-code text-uppercase">Error: {status}</p>
          {#if status == '403'}
            <h2>Access denied</h2>
          {:else if status == '429'}
            <h2>Temporarily unavailable</h2>
          {:else}
            <h2>Application error</h2>
          {/if}
        </div>
        <p class="subtitle text-center">
          {#if status == '403' || status == '429'}Sorry, your attempt to access this book has been blocked.{:else}We
            have run into an unexpected issue on our end.{/if}
        </p>
        <div class="message-divider d-flex align-items-center gap-smaller w-100">
          <span class="line"></span>
          <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10" fill="none">
            <circle cx="5" cy="5" r="4.5" stroke="#333739" />
          </svg>
          <span class="line"></span>
        </div>
      </div>
      <div class="details d-flex flex-column gap-smaller">
        <p>What should I do next?</p>
        <ul class="d-flex flex-column gap-smaller">
          {#if status == '403' || status == '429'}
            <li><a href="https://babel.hathitrust.org/cgi/wayf">Log in to HathiTrust.</a></li>
            <li>Use a different web browser or device.</li>
            <li>Visit the HathiTrust website later.</li>
            <li>
              If you are using a VPN or proxy server, disconnect from it and access the HathiTrust website directly.
            </li>
          {:else}
            <li>Refresh the page.</li>
            <li>Verify the accuracy of the URL in your browser's address bar.</li>
            <li>Search for the title again using the HathiTrust search bar.</li>
          {/if}
        </ul>
      </div>
    </div>
    {#if rayID}<p class="status-code text-uppercase align-self-center">Ray ID: {rayID}</p>{/if}
  </div>
</div>

<style lang="scss">
  .message-container {
    container-name: error;
    container-type: inline-size;
    margin-top: 1.5rem;
  }
  .error-message {
    --size-00: -0.011rem;
    --size-0: 0.015rem;
    --size-1: 0.5rem;
    --size-2: 0.75rem;
    --size-3: 1rem;
    --size-4: 1.1125rem;
    --size-5: 1.25rem;
    --size-6: 1.3125rem;
    --size-7: 1.5rem;
    --size-8: 1.6875rem;
    --size-9: 1.875rem;
    --size-10: 2rem;
    --size-11: 2.5rem;

    max-width: 32.8125rem;
    min-height: 43rem;
    margin: auto;
    padding: var(--size-5) var(--size-3);

    border-radius: 0.5rem;

    // dashed border
    --dash: 14px;
    --gap: 10px;
    --w: 2.5px;
    --c: var(--color-neutral-300);

    background:
      repeating-linear-gradient(90deg, var(--c) 0 var(--dash), transparent 0 calc(var(--dash) + var(--gap))) top / 100%
        var(--w) no-repeat,
      repeating-linear-gradient(90deg, var(--c) 0 var(--dash), transparent 0 calc(var(--dash) + var(--gap))) bottom /
        100% var(--w) no-repeat,
      repeating-linear-gradient(0deg, var(--c) 0 var(--dash), transparent 0 calc(var(--dash) + var(--gap))) left /
        var(--w) 100% no-repeat,
      repeating-linear-gradient(0deg, var(--c) 0 var(--dash), transparent 0 calc(var(--dash) + var(--gap))) right /
        var(--w) 100% no-repeat;
  }
  .error-message * {
    margin: 0;
  }
  h2 {
    font-size: var(--size-7);
    font-weight: 700;
    line-height: var(--size-9);
    letter-spacing: var(--size-0);
  }
  .status-code {
    color: var(--color-neutral-600);
    font-family: 'Roboto Mono';
    font-size: var(--size-2);
    font-weight: 400;
    line-height: var(--size-4);
    margin-bottom: 0;
  }
  .subtitle {
    font-size: var(--size-5);
    font-weight: 400;
    color: var(--color-neutral-700);
    line-height: var(--size-9);
  }
  .details p {
    font-size: var(--size-5);
    font-weight: 700;
    line-height: var(--size-9);
  }
  .details ul {
    font-size: var(--size-3);
    padding-inline-start: var(--size-7);
    letter-spacing: var(--size-00);
    li {
      line-height: var(--size-7);
      a {
        color: var(--color-primary-700);
      }
    }
  }
  .gap-smaller {
    gap: var(--size-1);
  }
  .gap-default {
    gap: var(--size-1);
  }
  .gap-larger {
    gap: var(--size-7);
  }
  .message-divider .line {
    flex: 1;
    height: 1px;
    background-image: repeating-linear-gradient(
      var(--dir, to right),
      var(--color-neutral-700) 0,
      var(--color-neutral-700) 8px,
      /* dash length */ transparent 8px,
      transparent 12px /* dash length + gap */
    );
  }
  .message-divider .line:first-child {
    --dir: to left;
  }
  @container error (width > 32.8125rem) {
    .error-message {
      min-height: 39.375rem;
      padding: var(--size-10) var(--size-11);
    }
    h2 {
      font-size: var(--size-10);
      line-height: var(--size-11);
    }
    .status-code {
      font-size: var(--size-3);
      line-height: var(--size-6);
    }
    .subtitle {
      font-size: var(--size-7);
      line-height: var(--size-9);
    }

    .gap-smaller {
      gap: var(--size-1);
    }
    .gap-default {
      gap: var(--size-3);
    }
    .gap-larger {
      gap: var(--size-10);
    }
  }
</style>
