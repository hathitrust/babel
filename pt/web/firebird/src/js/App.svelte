<!--
TO FIX: what's up with ConfiguringView?? after I migrated View, it started acting up
-->
<script>
  import { run } from 'svelte/legacy';

  import { onMount, setContext, untrack } from 'svelte';
  import { writable, get } from 'svelte/store';
  import { MediaQuery } from 'svelte/reactivity';
  import { consent } from '~firebird-common/src/js/lib/store.svelte.js';

  import dialogPolyfill from 'dialog-polyfill';

  import { Manifest } from './lib/manifest';
  import { updateHistory } from './lib/history';
  import Emittery from 'emittery';
  import { tooltippy } from './lib/tippy';
  import { constrain } from './lib/layout.js';

  // components
  import WebsiteHeader from '~firebird-common/src/js/components/Header';
  import AlertBanner from '~firebird-common/src/js/components/AlertBanner';

  import ViewerToolbar from './components/ViewerToolbar';

  import SurveyPanel from './components/SurveyPanel';
  import MetadataPanel from './components/MetadataPanel/index.svelte';
  import VersionPanel from './components/VersionPanel';
  import JumpToSectionPanel from './components/JumpToSectionPanel';
  import GetThisItemPanel from './components/GetThisItemPanel';
  import SharePanel from './components/SharePanel';
  import CollectionsPanel from './components/CollectionsPanel';
  import SearchInItemPanel from './components/SearchInItemPanel';
  import DownloadPanel from './components/DownloadPanel';

  import ErrorMessage from './components/ErrorMessage';

  // view components
  import SearchView from './components/SearchView';
  import RestrictedView from './components/RestrictedView';

  import OneUpView from './components/Reader/OneUpView';
  import TwoUpView from './components/Reader/TwoUpView';
  import GridView from './components/Reader/GridView';
  import ConfiguringView from './components/Reader/ConfiguringView';

  import { imgsrvFetchError } from './lib/error.svelte';

  // set up context
  const emitter = new Emittery();
  setContext('emitter', emitter);

  const manifest = new Manifest(HT.params);
  setContext('manifest', manifest);

  setContext('HT', globalThis.HT);

  document.documentElement.dataset.originalTitle = document.title;

  let isBuildingView = false;
  let showLoadingView = false;

  // build environment
  const views = $state({});
  views['1up'] = OneUpView;
  views['2up'] = TwoUpView;
  views['thumb'] = GridView;
  views['default'] = OneUpView;

  // restricted.xsl and searchresults.xsl set view from the XSLT

  /**
   * @typedef {Object} Props
   * @property {any} [view] - otherwise, set it from the parameter
   * @property {any} [format]
   */

  /** @type {Props} */
  let { view = $bindable(manifest.view), format = manifest.format || 'image' } = $props();

  let isReaderView = views[view] != null;

  // && ! isEmbed
  if (window.innerWidth < 800 && manifest.ui != 'embed' && isReaderView) {
    view = '1up';
  } else if (manifest.ui == 'embed' && window.innerWidth > window.innerHeight) {
    view = '2up';
  }

  //remove cookie banner from embed UI
  if (manifest.ui == 'embed') {
    document.querySelector('hathi-cookie-consent-banner').remove();
  }

  if (manifest.totalSeq == 1 && view == '2up' && isReaderView) {
    view = '1up';
  }

  let lastView = '1up';
  const currentView = writable(view);
  // svelte-ignore state_referenced_locally
  const currentFormat = writable(format);
  const currentSeq = writable(manifest.currentSeq);

  let instance;
  manifest.instance = instance;

  manifest.currentView = currentView;
  manifest.currentFormat = currentFormat;
  manifest.currentSeq = currentSeq;
  manifest.q1 = writable(manifest.q1 || '');
  manifest.currentLocation = writable({});
  manifest.interfaceMode = writable(document.body.dataset.interface);
  const interfaceMode = manifest.interfaceMode;
  manifest.isFullscreen = writable(false);
  const isFullscreen = manifest.isFullscreen;
  manifest.initialDetailsOpenState = true;
  if (manifest.ui == 'embed') {
    manifest.initialDetailsOpenState = false;
  }
  if (window.innerWidth < 800) {
    manifest.initialDetailsOpenState = false;
  }

  const storedSelected = JSON.parse(sessionStorage.getItem(manifest.selectedKey) || '[]');
  manifest.selected = writable(new Set(storedSelected));

  window.manifest = manifest;
  window.emitter = emitter;

  const largeScreen = new MediaQuery('min-width: 768px');

  // aside
  let priority = 'min';
  let disabled = false;

  let container = $state();
  let type = 'horizontal';
  let dragging = $state(false);
  let w = $state(0);
  let h = $state(0);
  let pos = `${26 * 16}px`; // '26rem';
  let min = `${10 * 16}px`; // '10rem';
  let max = '50%';

  let position = pos;

  let stage = $state();

  /**
   * @param {HTMLElement} node
   * @param {(event: PointerEvent) => void} callback
   */
  function drag(node, callback) {
    /** @param {PointerEvent} event */
    const pointerdown = (event) => {
      if (event.target.closest('button')) {
        return;
      }

      if ((event.pointerType === 'mouse' && event.button === 2) || (event.pointerType !== 'mouse' && !event.isPrimary))
        return;

      node.setPointerCapture(event.pointerId);

      event.preventDefault();

      dragging = true;

      const onpointerup = () => {
        dragging = false;

        node.setPointerCapture(event.pointerId);

        window.removeEventListener('pointermove', callback, false);
        window.removeEventListener('pointerup', onpointerup, false);
        // snapPane();
      };

      window.addEventListener('pointermove', callback, false);
      window.addEventListener('pointerup', onpointerup, false);
    };

    node.addEventListener('pointerdown', pointerdown, { capture: true, passive: false });

    return {
      destroy() {
        node.removeEventListener('pointerdown', pointerdown);
      },
    };
  }

  function update(x, y) {
    if (disabled) return;

    const { top, left } = container.getBoundingClientRect();

    const pos_px = type === 'horizontal' ? x - left : y - top;
    const size = type === 'horizontal' ? w : h;

    const raw = pos.endsWith('%') ? `${(100 * pos_px) / size}%` : `${pos_px}px`;

    position = constrain(container, size, min, max, raw, priority);

    document.body.style.setProperty('--aside-width', position);
    // dispatch('change');
  }

  let lastPosition;
  let asideExpanded = $state(true);
  let sidebarButtonText = $state('Close sidebar');
  function togglePane() {
    asideExpanded = !asideExpanded;
    document.body.style.setProperty('--aside-collapsed-width', asideExpanded ? null : '16px');
    if (asideExpanded) {
      sidebarButtonText = 'Close sidebar';
    } else {
      sidebarButtonText = 'Open sidebar';
    }
  }

  let optionsToggled = $state(false);
  function toggleOptions() {
    optionsToggled = !optionsToggled;
    document.body.dataset.optionsToggled = optionsToggled.toString();
  }

  let lightboxModal = $state();
  let lightboxImg = $state();
  function openLightbox(options) {
    lightboxImg.style.visibility = 'hidden';
    lightboxImg.addEventListener('load', () => (lightboxImg.style.visibility = 'visible'), { once: true });
    lightboxImg.src = options.src;
    lightboxImg.alt = options.alt;
    lightboxModal.showModal();
  }

  function closeLightbox(event) {
    event.stopPropagation();
    lightboxModal.close();
  }

  // emitter.on('view.switch', switchView);
  emitter.on('lightbox.open', openLightbox);

  function viewDisplayLabel(view) {
    if (view == '2up') {
      return 'two pages, side-by-side';
    } else if (view == '1up') {
      return 'single page';
    } else if (view == 'thumb') {
      return 'thumbnails grid';
    }
  }

  let targetView;
  function switchView(options) {
    // console.log("-- switchView", options);
    targetView = options.view || lastView;
    if (targetView == '2up' && window.innerWidth < 800) {
      targetView = '1up';
    }
    if (targetView == $currentView) {
      return;
    }
    if ($currentView != 'thumb') {
      lastView = $currentView;
    }
    if (options.seq) {
      $currentSeq = options.seq;
    }
    // $currentView = targetView;
    // updateHistory({ view: targetView, seq: $currentSeq });
    setupLoadingView();
    setTimeout(() => {
      $currentView = targetView;
      updateHistory({ view: targetView, seq: $currentSeq });
      HT.live.announce(`Viewing item in ${viewDisplayLabel(targetView)} view.`);
      if (consent.preferencesConsent === 'true') {
        HT.prefs.set({ pt: { view: targetView } });
      }
    }, 0);
  }

  function switchFormat(options) {
    // console.log("-- switchFormat", options);
    if ($currentFormat != options.format) {
      $currentFormat = options.format;
      updateHistory({ format: options.format });
      HT.live.announce(`Viewing item in ${options.format} format.`);
      if (consent.preferencesConsent === 'true') {
        HT.prefs.set({ pt: { format: options.format } });
      }
    }
  }

  let loadingTimeout;
  function setupLoadingView() {
    if (!isReaderView) {
      return;
    }
    isBuildingView = true;
    loadingTimeout = setTimeout(() => {
      showLoadingView = true;
    }, 100);
  }

  function hideLoadingView() {
    clearTimeout(loadingTimeout);
    showLoadingView = false;
    setTimeout(() => {
      isBuildingView = false;
      document.querySelector('#root').scrollTop = 0; // always
    }, 500);
  }

  function handleAuthRenew(entityID) {
    setTimeout(() => {
      const reauthUrl = `https://${
        HT.service_domain
      }/Shibboleth.sso/Login?entityID=${entityID}&target=${encodeURIComponent(window.location.href)}`;
      const retval = window.confirm(`We're having a problem with your session; select OK to log in again.`);
      if (retval) {
        window.location.href = reauthUrl;
      }
    }, 100);
  }

  async function handleLogAction(options = {}) {
    let url = new URL(location.href.replace(/;/g, '&'));
    const searchParams = new URLSearchParams(url.searchParams);
    let action = options.action || '-';
    if (options.value) {
      action += ':' + options.value;
    }
    searchParams.set('a', action);
    url.search = searchParams.toString();
    const response = await fetch(url.toString(), { credentials: 'include' });
    let entityID;
    if (response.headers.get('x-hathitrust-renew')) {
      emitter.emit('auth.renew', response.headers.get('x-hathitrust-renew'));
    }
  }

  emitter.on('view.switch', switchView);
  emitter.on('view.switch.format', switchFormat);
  emitter.on('view.ready', hideLoadingView);
  emitter.on('log.action', handleLogAction);
  emitter.on('update.history', updateHistory);
  emitter.once('auth.renew').then((data) => {
    handleAuthRenew(data);
  });

  emitter.on('view.relocated', () => {
    if (optionsToggled) {
      toggleOptions();
    }
    handleLogAction();
  });

  // console.log("-- startup.seq", $currentSeq);

  $effect(() => {
    if (stage) {
      stage.style.setProperty('--stage-header-height', document.querySelector('hathi-website-header').clientHeight);
    }
  });

  onMount(() => {
    // force this in case we're doing id=open/id=r, etc.
    updateHistory({ id: manifest.id });
    setupLoadingView();

    if (!globalThis.HTMLDialogElement) {
      dialogPolyfill.registerDialog(lightboxModal);
    }

    container = document.querySelector('#root');
    w = container.clientWidth;
    h = container.clientHeight;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      // const contentBoxSize = entry.contentBoxSize[0];
      if (entry.contentBoxSize) {
        w = entry.contentBoxSize[0].inlineSize;
        h = entry.contentBoxSize[0].blockSize;
      } else {
        w = entry.contentRect.width;
        h = entry.contentRect.height;
      }
      stage.style.setProperty('--stage-header-height', document.querySelector('hathi-website-header').clientHeight);

      // // --- if the window becomes too short switch to minimal
      // // --- disable: chrome's download interface can trigger this
      // if ( window.innerHeight < 600 ) {
      //   manifest.interfaceMode.set('minimal');
      //   document.body.dataset.interface = 'minimal';
      // }

      clampHeight = h <= 600 ? '600px' : '0px';
    });

    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      emitter.off('view.switch', switchView);
      emitter.off('view.switch.format', switchFormat);
      emitter.off('lightbox.open', openLightbox);
      emitter.off('update.history', updateHistory);
    };
  });

  let clampHeight = $state('0px');

  // run(() => {
  //   position = pos;
  // });
  $effect(() => {
    if (!container) return;

    const size = type === 'horizontal' ? w : h;
    position = constrain(container, size, min, max, position, priority);
  });
  $effect(() => {
    // if (isReaderView && currentSeq) {
    if (isReaderView && currentSeq) {
      updateHistory({ seq: $currentSeq });
    }
  });

  onMount(() => {
    let resizeObserver = new ResizeObserver((entries) => {
      const entry = entries.at(0);
      const height = entry.contentRect.height;
      if (height < 600) {
        clampHeight = `600px`;
      } else {
        clampHeight = `0px`;
      }
    });
    resizeObserver.observe(container);

    const searchLink = document.querySelector('a[href="#input-search-text"]');
    if (searchLink) {
      searchLink.addEventListener('click', (event) => {
        event.preventDefault();
        emitter.emit('search-form.focus');
      });
    }
  });
</script>

<hathi-website-header>
  <WebsiteHeader searchState="toggle" compact={true} />
</hathi-website-header>
<hathi-alert-banner>
  <AlertBanner />
</hathi-alert-banner>
<div style="grid-area: options">
  <button
    data-action="toggle-options"
    id="toggle-options"
    style="grid-area: options"
    class="btn btn-dark shadow rounded-0 w-100 d-flex justify-content-between align-items-center d-md-none"
    class:d-none={$interfaceMode == 'minimal'}
    onclick={toggleOptions}
    aria-expanded={optionsToggled}
  >
    <span>Options</span>
    <i class="fa-solid fa-angle-down" class:fa-rotate-180={optionsToggled} aria-hidden="true"></i>
  </button>
</div>
{#if isReaderView && !imgsrvFetchError.current}
  <ViewerToolbar />
{/if}
<aside
  class:invisible={$interfaceMode == 'minimal' ||
    (largeScreen.current && !asideExpanded) ||
    (!largeScreen.current && !optionsToggled)}
>
  <div class="inner">
    <div class="accordion">
      <SurveyPanel />
    </div>
    <div class="accordion" id="controls">
      <MetadataPanel />
      {#if manifest.ui != 'crms'}
        <DownloadPanel />
      {/if}
      {#if isReaderView && manifest.finalAccessAllowed}
        <SearchInItemPanel />
        <JumpToSectionPanel />
      {/if}
      {#if manifest.ui != 'crms'}
        <GetThisItemPanel />
        <CollectionsPanel />
        <SharePanel />
      {/if}
    </div>
    <VersionPanel />
  </div>
</aside>
<div class="divider" use:drag={(e) => update(e.clientX, e.clientY, e)}>
  <button
    type="button"
    class="btn x-btn-lg btn-outline-dark shadow rounded-circle"
    use:tooltippy={{ content: sidebarButtonText }}
    aria-label={asideExpanded ? 'Close sidebar' : 'Open sidebar'}
    onclick={togglePane}
  >
    <i class="fa-solid fa-arrow-right-from-bracket" class:fa-flip-horizontal={asideExpanded} aria-hidden="true"></i>
  </button>
</div>
<main bind:this={stage} style:--clampHeight={clampHeight} id="main">
  {#if imgsrvFetchError.current}
    <ErrorMessage status={imgsrvFetchError.current.status} rayID={imgsrvFetchError.current.rayID} />
  {:else}
    {#if stage}
      {#if view == 'search'}
        <SearchView />
      {:else if view == 'restricted'}
        <RestrictedView />
      {:else}
        <!-- <ViewerToolbar></ViewerToolbar> -->
        {@const SvelteComponent = views[$currentView]}
        <SvelteComponent format={$currentFormat} startSeq={$currentSeq} container={stage} />
      {/if}
    {/if}
  {/if}
</main>
<!-- {#if isBuildingView}
  <ConfiguringView show={showLoadingView} />
{/if} -->

{#if dragging}
  <div class="mousecatcher"></div>
{/if}

<dialog bind:this={lightboxModal} class="lightbox border-0 rounded">
  <div class="d-flex align-items-center justify-content-center h-100 w-100 overflow-auto position-relative">
    <button
      type="button"
      class="btn btn-outline-dark text-uppercase shadow"
      style="position: absolute; top: 0; right: 0"
      aria-label="Close Modal"
      onclick={closeLightbox}>Close <i class="fa-solid fa-xmark" aria-hidden="true"></i></button
    >
    <img alt="" bind:this={lightboxImg} class="h-auto w-auto mw-100 mh-100 border border-dark" />
  </div>
</dialog>

<style lang="scss">
  main:focus-visible {
    outline-offset: -10px;
  }
  .mousecatcher {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    background: rgba(255, 255, 255, 0.0001);
  }

  .lightbox {
    width: 98dvw;
    height: 98dvh;
    position: fixed;
    top: 50%;
    transform: translateY(-50%);
    margin: 0 auto;

    background: #ddd;
    z-index: 5000;
  }

  .lightbox::backdrop {
    background: rgba(0, 0, 0, 0.5);
  }
  button#toggle-options {
    border: 3px solid #0f1010 !important;
    &:hover {
      border: 3px solid #333434 !important;
    }
    &:focus-visible {
      border: 3px solid #086ab4 !important;
    }
  }
</style>
