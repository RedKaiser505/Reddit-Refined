import type { UserConfig } from '../types';

/**
 * Compiles the user's active configuration into a clean, single-file,
 * production-ready Tampermonkey / Violentmonkey userscript targeting sh.reddit.com
 * and embedded Redgifs iframes.
 */
export function generateUserscript(config: UserConfig): string {
  const e = config.enabledModules;
  const p = config.params;
  const k = config.keybinds;

  const activeNames = Object.entries(e)
    .filter(([, enabled]) => enabled)
    .map(([id]) => id);

  const cssRules: string[] = [];

  if (e.contentVisibility) {
    cssRules.push(`  /* Speed: Skip layout & paint for offscreen posts and comments */
  shreddit-post,
  shreddit-feed > article {
    content-visibility: auto;
    contain-intrinsic-size: auto 440px;
  }
  shreddit-comment {
    content-visibility: auto;
    contain-intrinsic-size: auto 120px;
  }`);
  }

  if (e.killAnimations) {
    cssRules.push(`  /* Speed: Strip GPU-heavy blurs, shadows, pulsing skeletons & loops */
  *, *::before, *::after {
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.05s !important;
  }
  faceplate-loader,
  shreddit-loading {
    animation: none !important;
  }`);
  }

  if (e.hideAdsAndPromos) {
    cssRules.push(`  /* Clutter: Hide promoted posts and inline ad slots */
  shreddit-ad-post,
  shreddit-dynamic-ad-link,
  shreddit-comment-tree-ad,
  shreddit-comments-page-ad,
  [data-adclicklocation] {
    display: none !important;
  }`);
  }

  if (e.hideRightRailAndNags) {
    cssRules.push(`  /* Clutter: Hide right sidebar noise, recent games & promos */
  #right-sidebar-container,
  reddit-recent-pages,
  shreddit-async-loader[bundlename*="recent"],
  shreddit-async-loader[bundlename*="games"] {
    display: none !important;
  }`);
  }

  if (e.blockAsyncWidgets) {
    cssRules.push(`  /* Speed: Suppress non-essential live chat & presence widgets */
  reddit-chat-button,
  shreddit-async-loader[bundlename*="chat"],
  shreddit-async-loader[bundlename*="games"],
  shreddit-status-indicator {
    display: none !important;
  }`);
  }

  if (e.stripAvatarsBanners) {
    cssRules.push(`  /* Speed: Strip Snoovatar SVGs, animated flair icons & banners */
  [slot="authorAvatar"],
  shreddit-comment-author-modifier-icon,
  shreddit-subreddit-header .community-banner,
  faceplate-img[src*="styles.redditmedia.com"] {
    display: none !important;
  }`);
  }

  if (e.bypassNsfwWalls && p.dismissAppNags) {
    cssRules.push(`  /* Friction: Suppress "View in App" nag overlays and bottom sheets */
  xpromo-app-selector,
  shreddit-async-loader[bundlename*="xpromo"],
  shreddit-experience-tree,
  [data-testid="xpromo-nsfw-blocking-container-upsell"] {
    display: none !important;
  }`);
  }

  if (e.bypassNsfwWalls && p.autoUnlockBlur) {
    cssRules.push(`  /* Friction: Remove inline mature content blur filters */
  shreddit-blurred-container::part(blurred-overlay) {
    display: none !important;
  }
  shreddit-blurred-container [style*="blur"] {
    filter: none !important;
  }`);
  }

  if (e.expandReadingWidth) {
    cssRules.push(`  /* Clutter: Expand center reading column width */
  main.main,
  .main-container,
  shreddit-feed {
    max-width: ${p.feedMaxWidthPx}px !important;
    width: 100% !important;
  }`);
  }

  if (e.compactDensity) {
    cssRules.push(`  /* Clutter: Tighter classic vertical density */
  shreddit-post {
    padding-top: 8px !important;
    padding-bottom: 8px !important;
    margin-bottom: 6px !important;
  }`);
  }

  if (e.galleryArrowNav) {
    cssRules.push(`  /* Visual focus ring for hovered/active keyboard post */
  shreddit-post[data-rr-focused="true"] {
    outline: 1.5px solid #FF5E2B !important;
    outline-offset: 2px;
    border-radius: 8px;
  }`);
  }

  if (e.collapseAutoMod) {
    cssRules.push(`  /* AutoMod collapsed summary bar */
  shreddit-comment[data-rr-automod-collapsed="true"] > [slot="comment"] {
    display: none !important;
  }`);
  }

  if (e.pruneRedgifsUi) {
    cssRules.push(`  /* Redgifs iframe clean overlays */
  .rr-redgifs-iframe .player-meta,
  .rr-redgifs-iframe .logo-link,
  .rr-redgifs-iframe .share-button,
  .rr-redgifs-iframe .user-info {
    display: none !important;
  }`);
  }

  if (e.paginationReplaceScroll) {
    cssRules.push(`  /* Pagination bar */
  #rr-pagination-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    margin: 16px 0 32px;
    background: #14171C;
    border: 1px solid #262B34;
    border-radius: 8px;
    color: #ECEFF4;
    font: 500 13px/1 system-ui, -apple-system, sans-serif;
  }
  #rr-pagination-bar button {
    background: #1B1F26;
    border: 1px solid #343B47;
    color: #ECEFF4;
    padding: 7px 14px;
    border-radius: 6px;
    cursor: pointer;
  }
  #rr-pagination-bar button:hover:not(:disabled) {
    border-color: #FF5E2B;
    color: #FF5E2B;
  }
  #rr-pagination-bar button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }`);
  }

  if (e.lazyMediaPlaceholders) {
    cssRules.push(`  /* Zero-cost lazy embed placeholder */
  .rr-lazy-stub {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 240px;
    background: #14171C;
    border: 1px dashed #343B47;
    border-radius: 8px;
    color: #ECEFF4;
    cursor: pointer;
    font: 500 13px/1.4 system-ui, sans-serif;
    text-align: center;
    padding: 16px;
  }
  .rr-lazy-stub:hover {
    border-color: #FF5E2B;
  }`);
  }

  if (e.commentFoldAndJump) {
    cssRules.push(`  /* Floating next root comment jump button */
  .rr-jump-thread-btn {
    position: fixed;
    right: 24px;
    bottom: 24px;
    z-index: 99999;
    padding: 10px 14px;
    border-radius: 8px;
    border: 1px solid #343B47;
    background: #14171C;
    color: #ECEFF4;
    font: 600 12px/1 system-ui, sans-serif;
    cursor: pointer;
  }
  .rr-jump-thread-btn:hover {
    border-color: #FF5E2B;
    color: #FF5E2B;
  }`);
  }

  const serializedConfig = JSON.stringify(
    {
      enabled: e,
      params: p,
      keybinds: k,
    },
    null,
    2
  )
    .split('\n')
    .map((line, i) => (i === 0 ? line : '  ' + line))
    .join('\n');

  return `// ==UserScript==
// @name         RedditRefined (Unified Speed, Redgifs, Gallery & Pagination)
// @namespace    https://redditrefined.local
// @version      1.0.0
// @description  Unified sh.reddit.com script replacing Redgifs Embed Tweaks, Gallery Arrow Navigation, and Remove Infinite Scroll — plus speed & de-bloat optimizations. Active modules: ${activeNames.length}.
// @match        *://*.reddit.com/*
// @match        *://*.redgifs.com/ifr/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_addStyle
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  const CONFIG = ${serializedConfig};

  const HOST = location.hostname;
  const IS_REDGIFS = HOST.includes('redgifs.com');
  const IS_REDDIT = HOST.includes('reddit.com');
  const STORAGE_MUTE_KEY = 'rr_media_muted';
  const STORAGE_VOL_KEY = 'rr_media_volume';

  const gmGet = (key, fallback) => {
    try { return typeof GM_getValue === 'function' ? GM_getValue(key, fallback) : fallback; }
    catch { return fallback; }
  };
  const gmSet = (key, value) => {
    try { if (typeof GM_setValue === 'function') GM_setValue(key, value); }
    catch {}
  };

  function injectStyle(cssText) {
    if (!cssText.trim()) return;
    if (typeof GM_addStyle === 'function') {
      GM_addStyle(cssText);
      return;
    }
    const style = document.createElement('style');
    style.textContent = cssText;
    (document.head || document.documentElement).appendChild(style);
  }

  /* ------------------------------------------------------------------ *
   * 1. DOCUMENT-START TELEMETRY & URL CLEANUP
   * ------------------------------------------------------------------ */
${
  e.stripTranslationParam
    ? `  if (IS_REDDIT && location.search.includes('tl=')) {
    const url = new URL(location.href);
    url.searchParams.delete('tl');
    history.replaceState(null, '', url.toString());
  }`
    : `  // (?tl= auto-translation cleanup disabled)`
}

${
  e.blockTelemetry
    ? `  if (typeof navigator.sendBeacon === 'function') {
    const origBeacon = navigator.sendBeacon.bind(navigator);
    const BLOCKED_RE = /(\\/svc\\/shreddit\\/events|events\\.redditmedia\\.com|w3-reporting|error-reporting|\\/events$|telemetry|analytics)/i;
    navigator.sendBeacon = function (url, data) {
      if (typeof url === 'string' && BLOCKED_RE.test(url)) {
        return true; // Silently drop telemetry beacon without breaking callers
      }
      return origBeacon(url, data);
    };
  }`
    : `  // (Telemetry beacon silencer disabled)`
}

  /* ------------------------------------------------------------------ *
   * 2. REDGIFS EMBED CONTEXT (*.redgifs.com/ifr/*)
   * ------------------------------------------------------------------ */
  if (IS_REDGIFS) {
    const initRedgifsFrame = () => {
      document.documentElement.classList.add('rr-redgifs-iframe');
${
  e.pruneRedgifsUi
    ? `      injectStyle(\`
        .player-meta, .logo-link, .share-button, .user-info, .bottom-banner { display: none !important; }
      \`);`
    : ''
}
      const syncVolume = (video) => {
        if (!CONFIG.enabled.volumeSyncAndHover) return;
        video.muted = gmGet(STORAGE_MUTE_KEY, CONFIG.params.startMuted);
        video.volume = Math.max(0, Math.min(1, gmGet(STORAGE_VOL_KEY, CONFIG.params.defaultVolume) / 100));
      };

      const enhanceVideo = (video) => {
        if (video.dataset.rrBound) return;
        video.dataset.rrBound = '1';

        if (CONFIG.enabled.lazyMediaPlaceholders) video.preload = 'none';
        if (CONFIG.enabled.loopAndAutoplayControl) {
          video.loop = !!CONFIG.params.loopVideos;
          if (!CONFIG.params.autoplayOnLoad) {
            video.autoplay = false;
            video.pause();
          }
        }
        syncVolume(video);

        video.addEventListener('volumechange', () => {
          gmSet(STORAGE_MUTE_KEY, video.muted);
          gmSet(STORAGE_VOL_KEY, Math.round(video.volume * 100));
          window.parent.postMessage({ source: 'rr-redgifs', type: 'volume', muted: video.muted, volume: video.volume }, '*');
        });

        video.addEventListener('play', () => {
          window.parent.postMessage({ source: 'rr-redgifs', type: 'playing', href: location.href }, '*');
        });

        if (CONFIG.enabled.preventRedgifsRedirect) {
          document.addEventListener('click', (ev) => {
            const link = ev.target && ev.target.closest ? ev.target.closest('a[href*="redgifs.com"]') : null;
            if (link && !ev.ctrlKey && !ev.metaKey) {
              ev.preventDefault();
              ev.stopPropagation();
              video.paused ? video.play().catch(() => {}) : video.pause();
            }
          }, true);
        }

        if (CONFIG.enabled.videoDownloadMenu && !document.getElementById('rr-dl-btn')) {
          const btn = document.createElement('button');
          btn.id = 'rr-dl-btn';
          btn.textContent = 'Save Video';
          btn.style.cssText = 'position:fixed;top:10px;right:10px;z-index:99999;padding:5px 10px;background:#14171Ccc;color:#ECEFF4;border:1px solid #343B47;border-radius:6px;font:600 11px system-ui;cursor:pointer;';
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const src = video.currentSrc || video.src;
            if (!src) return;
            const a = document.createElement('a');
            a.href = src;
            a.download = 'redgifs-clip.mp4';
            a.click();
          });
          document.body.appendChild(btn);
        }
      };

      window.addEventListener('message', (ev) => {
        if (!ev.data || ev.data.source !== 'rr-host') return;
        const video = document.querySelector('video');
        if (!video) return;
        if (ev.data.type === 'pause') video.pause();
        if (ev.data.type === 'sync-volume') syncVolume(video);
        if (ev.data.type === 'release' && CONFIG.enabled.releaseVideoMemory) {
          video.pause();
          video.removeAttribute('src');
          video.load();
        }
      });

      const obs = new MutationObserver(() => {
        const v = document.querySelector('video');
        if (v) enhanceVideo(v);
      });
      obs.observe(document.documentElement, { childList: true, subtree: true });
      const initial = document.querySelector('video');
      if (initial) enhanceVideo(initial);
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initRedgifsFrame, { once: true });
    } else {
      initRedgifsFrame();
    }
    return;
  }

  if (!IS_REDDIT) return;

  /* ------------------------------------------------------------------ *
   * 3. INSTANT STATIC CSS INJECTION (ZERO FLASH OF BLOAT)
   * ------------------------------------------------------------------ */
  injectStyle(\`
${cssRules.join('\n\n')}
  \`);

  /* ------------------------------------------------------------------ *
   * 4. REDDIT HOST ENGINE (SINGLE rAF-BATCHED OBSERVER + SHARED IO)
   * ------------------------------------------------------------------ */
  const processed = new WeakSet();
  let activeMediaEl = null;
  let hoveredPost = null;
  let focusedIndex = -1;
  let currentPage = 1;
  let rafQueued = false;

  const deepQuery = (root, selector) => {
    const out = Array.from(root.querySelectorAll(selector));
    if (root.shadowRoot) {
      out.push(...deepQuery(root.shadowRoot, selector));
    }
    for (const el of root.querySelectorAll('*')) {
      if (el.shadowRoot) {
        out.push(...deepQuery(el.shadowRoot, selector));
      }
    }
    return out;
  };

  const pauseElement = (el) => {
    if (el.tagName === 'IFRAME') {
      el.contentWindow?.postMessage({ source: 'rr-host', type: 'pause' }, '*');
    } else if (typeof el.pause === 'function') {
      el.pause();
    }
  };

  const enforceSinglePlayer = (el) => {
    if (!CONFIG.enabled.singlePlayerLock) return;
    if (activeMediaEl && activeMediaEl !== el) {
      pauseElement(activeMediaEl);
    }
    activeMediaEl = el;
  };

  // Shared IntersectionObserver for auto-pause & optional scroll lazy-loading
  const mediaObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target;
        const threshold = (CONFIG.params.pauseThreshold || 40) / 100;
        if (CONFIG.enabled.pauseOnScroll && entry.intersectionRatio < threshold) {
          pauseElement(el);
        }
        if (
          CONFIG.enabled.lazyMediaPlaceholders &&
          CONFIG.params.lazyLoadMode === 'scroll' &&
          entry.isIntersecting &&
          el.dataset.rrLazySrc
        ) {
          el.src = el.dataset.rrLazySrc;
          delete el.dataset.rrLazySrc;
        }
      }
    },
    { threshold: [0, 0.15, 0.4, 0.65, 1] }
  );

  // Listen for playback events coming from Redgifs iframes
  window.addEventListener('message', (ev) => {
    if (!ev.data || ev.data.source !== 'rr-redgifs') return;
    if (ev.data.type === 'playing') {
      const iframe = Array.from(document.querySelectorAll('iframe')).find(
        (f) => f.contentWindow === ev.source
      );
      if (iframe) enforceSinglePlayer(iframe);
    }
  });

  function stubLazyIframe(iframe) {
    if (!CONFIG.enabled.lazyMediaPlaceholders || processed.has(iframe)) return;
    const src = iframe.getAttribute('src') || '';
    if (!src.includes('redgifs.com')) return;
    processed.add(iframe);

    if (CONFIG.params.lazyLoadMode === 'scroll') {
      iframe.dataset.rrLazySrc = src;
      iframe.removeAttribute('src');
      mediaObserver.observe(iframe);
      return;
    }

    const stub = document.createElement('div');
    stub.className = 'rr-lazy-stub';
    stub.textContent = 'Redgifs embed paused (lazy stub) · Click to load';
    stub.addEventListener('click', () => {
      const live = document.createElement('iframe');
      live.src = src;
      live.width = iframe.width || '100%';
      live.height = iframe.height || '420';
      live.allow = 'autoplay; fullscreen';
      live.style.cssText = 'border:0;border-radius:8px;width:100%;min-height:420px;';
      stub.replaceWith(live);
      mediaObserver.observe(live);
      enforceSinglePlayer(live);
    });
    iframe.replaceWith(stub);
  }

  function enhanceVideoNode(video) {
    if (processed.has(video)) return;
    processed.add(video);

    if (CONFIG.enabled.lazyMediaPlaceholders) video.preload = 'none';
    if (CONFIG.enabled.loopAndAutoplayControl) {
      video.loop = !!CONFIG.params.loopVideos;
      if (!CONFIG.params.autoplayOnLoad) {
        video.autoplay = false;
        video.pause();
      }
    }
    if (CONFIG.enabled.volumeSyncAndHover) {
      video.muted = gmGet(STORAGE_MUTE_KEY, CONFIG.params.startMuted);
      video.volume = Math.max(0, Math.min(1, gmGet(STORAGE_VOL_KEY, CONFIG.params.defaultVolume) / 100));
      video.addEventListener('volumechange', () => {
        gmSet(STORAGE_MUTE_KEY, video.muted);
        gmSet(STORAGE_VOL_KEY, Math.round(video.volume * 100));
      });
    }
    video.addEventListener('play', () => enforceSinglePlayer(video));
    mediaObserver.observe(video);
  }

  function collapseAutoModComment(comment) {
    if (!CONFIG.enabled.collapseAutoMod || processed.has(comment)) return;
    const author = comment.getAttribute('author') || '';
    if (author !== 'AutoModerator') return;
    processed.add(comment);

    comment.setAttribute('data-rr-automod-collapsed', 'true');
    const bar = document.createElement('button');
    bar.textContent = 'AutoModerator pinned comment collapsed · Click to expand';
    bar.style.cssText = 'display:block;width:100%;text-align:left;padding:6px 10px;margin:4px 0;border:1px solid #262B34;border-radius:6px;background:#14171C;color:#9AA4B2;font:500 12px system-ui;cursor:pointer;';
    bar.addEventListener('click', () => {
      const collapsed = comment.getAttribute('data-rr-automod-collapsed') === 'true';
      comment.setAttribute('data-rr-automod-collapsed', String(!collapsed));
      bar.textContent = collapsed
        ? 'AutoModerator pinned comment · Click to collapse'
        : 'AutoModerator pinned comment collapsed · Click to expand';
    });
    comment.prepend(bar);
  }

  function collapseDeepComment(comment) {
    if (!CONFIG.enabled.highlightOpAndChains || CONFIG.params.commentDepthAutoCollapse <= 0) return;
    const depth = parseInt(comment.getAttribute('depth') || '0', 10);
    if (depth >= CONFIG.params.commentDepthAutoCollapse && !processed.has(comment)) {
      processed.add(comment);
      comment.setAttribute('collapsed', '');
    }
  }

  function applyPagination() {
    if (!CONFIG.enabled.paginationReplaceScroll) return;
    const feed = document.querySelector('shreddit-feed');
    if (!feed) return;

    // Disable automatic endless append trigger
    feed.querySelectorAll('faceplate-partial[loading="lazy"]').forEach((partial) => {
      partial.setAttribute('loading', 'action');
    });

    const posts = Array.from(feed.querySelectorAll('shreddit-post'));
    const perPage = CONFIG.params.pageSize || 25;
    const totalPages = Math.max(1, Math.ceil(posts.length / perPage));
    const start = (currentPage - 1) * perPage;
    const end = start + perPage;

    posts.forEach((post, i) => {
      const visible = i >= start && i < end;
      post.style.display = visible ? '' : 'none';
      if (!visible && CONFIG.enabled.releaseVideoMemory) {
        deepQuery(post, 'video').forEach((v) => {
          v.pause();
          v.removeAttribute('src');
          v.load();
        });
      }
    });

    let bar = document.getElementById('rr-pagination-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'rr-pagination-bar';
      feed.after(bar);
    }
    bar.innerHTML = '';

    const prevBtn = document.createElement('button');
    prevBtn.textContent = 'Previous Page';
    prevBtn.disabled = currentPage <= 1;
    prevBtn.onclick = () => {
      currentPage = Math.max(1, currentPage - 1);
      applyPagination();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const label = document.createElement('span');
    label.textContent = \`Page \${currentPage} of \${totalPages} · Showing \${Math.min(posts.length, end) - start} of \${posts.length} posts\`;

    const nextBtn = document.createElement('button');
    nextBtn.textContent = 'Next Page';
    nextBtn.disabled = currentPage >= totalPages;
    nextBtn.onclick = () => {
      currentPage = Math.min(totalPages, currentPage + 1);
      if (CONFIG.enabled.pruneOldPages && currentPage > CONFIG.params.maxKeptPages) {
        const pruneCount = (currentPage - CONFIG.params.maxKeptPages) * perPage;
        posts.slice(0, pruneCount).forEach((old) => old.remove());
      }
      applyPagination();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    bar.append(prevBtn, label, nextBtn);
  }

  function addJumpThreadButton() {
    if (!CONFIG.enabled.commentFoldAndJump) return;
    if (!location.pathname.includes('/comments/')) return;
    if (document.getElementById('rr-jump-thread')) return;

    const btn = document.createElement('button');
    btn.id = 'rr-jump-thread';
    btn.className = 'rr-jump-thread-btn';
    btn.textContent = 'Next Thread ↓';
    btn.addEventListener('click', () => {
      const roots = Array.from(document.querySelectorAll('shreddit-comment[depth="0"]'));
      const currentY = window.scrollY + 80;
      const next = roots.find((r) => r.getBoundingClientRect().top + window.scrollY > currentY);
      if (next) next.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    document.body.appendChild(btn);
  }

  function runSweep() {
    rafQueued = false;
    document.querySelectorAll('iframe[src*="redgifs.com"]').forEach(stubLazyIframe);
    document.querySelectorAll('video').forEach(enhanceVideoNode);
    document.querySelectorAll('shreddit-comment').forEach((c) => {
      collapseAutoModComment(c);
      collapseDeepComment(c);
    });
    applyPagination();
    addJumpThreadButton();
  }

  const scheduleSweep = () => {
    if (rafQueued) return;
    rafQueued = true;
    requestAnimationFrame(runSweep);
  };

  /* ------------------------------------------------------------------ *
   * 5. UNIFIED EVENT DELEGATION (GALLERY ARROWS, FEED KEYS, CLIPBOARD)
   * ------------------------------------------------------------------ */
  document.addEventListener('pointerover', (ev) => {
    const post = ev.target && ev.target.closest ? ev.target.closest('shreddit-post') : null;
    if (post) hoveredPost = post;
  }, { passive: true });

  ${
    e.stripShareTrackers
      ? `if (navigator.clipboard && navigator.clipboard.writeText) {
    const origWrite = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = (text) => {
      if (typeof text === 'string' && text.includes('reddit.com')) {
        try {
          const u = new URL(text);
          ['utm_source', 'utm_medium', 'utm_name', 'share_id', 'tl'].forEach((param) => u.searchParams.delete(param));
          return origWrite(u.toString());
        } catch {}
      }
      return origWrite(text);
    };
  }`
      : '// (Share link tracker stripper disabled)'
  }

  ${
    e.fixMiddleClickNewTab
      ? `document.addEventListener('auxclick', (ev) => {
    if (ev.button !== 1) return;
    const anchor = ev.target && ev.target.closest ? ev.target.closest('shreddit-post a[href]') : null;
    if (anchor) ev.stopPropagation();
  }, true);`
      : '// (Middle-click fix disabled)'
  }

  document.addEventListener('keydown', (ev) => {
    const tag = (ev.target && ev.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (ev.target && ev.target.isContentEditable)) return;

    // Native fullscreen lightbox conflict guard (prevents double slide skipping)
    const lightboxOpen = !!document.querySelector('shreddit-media-lightbox-listener[open], [role="dialog"] gallery-carousel');

    // Hover-based gallery arrow navigation
    if (CONFIG.enabled.galleryArrowNav && !lightboxOpen && hoveredPost) {
      if (ev.key === CONFIG.keybinds.galleryNext || ev.key === CONFIG.keybinds.galleryPrev) {
        const carousel = hoveredPost.querySelector('gallery-carousel');
        if (carousel) {
          const direction = ev.key === CONFIG.keybinds.galleryNext ? 'next' : 'prev';
          const btn = deepQuery(carousel, \`button[aria-label*="\${direction}" i], button[slot="\${direction}-button"]\`)[0];
          if (btn) {
            ev.preventDefault();
            ev.stopPropagation();
            btn.click();
            return;
          }
        }
      }
    }

    // Feed keyboard navigation
    if (CONFIG.enabled.feedKeyNavigation && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      const posts = Array.from(document.querySelectorAll('shreddit-post')).filter((p) => p.style.display !== 'none');
      if (ev.key === CONFIG.keybinds.nextPost || ev.key === CONFIG.keybinds.prevPost) {
        ev.preventDefault();
        if (posts.length === 0) return;
        const delta = ev.key === CONFIG.keybinds.nextPost ? 1 : -1;
        focusedIndex = Math.max(0, Math.min(posts.length - 1, focusedIndex + delta));
        posts.forEach((p, idx) => p.setAttribute('data-rr-focused', String(idx === focusedIndex)));
        posts[focusedIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (ev.key === CONFIG.keybinds.nextCommentThread) {
        const btn = document.getElementById('rr-jump-thread');
        if (btn) {
          ev.preventDefault();
          btn.click();
        }
      } else if (ev.key === CONFIG.keybinds.toggleMute && activeMediaEl && activeMediaEl.tagName === 'VIDEO') {
        ev.preventDefault();
        activeMediaEl.muted = !activeMediaEl.muted;
      } else if (ev.key === CONFIG.keybinds.playPause && activeMediaEl && activeMediaEl.tagName === 'VIDEO') {
        ev.preventDefault();
        activeMediaEl.paused ? activeMediaEl.play().catch(() => {}) : activeMediaEl.pause();
      }
    }
  });

  /* ------------------------------------------------------------------ *
   * 6. QUICK USERSCRIPT MENU COMMANDS
   * ------------------------------------------------------------------ */
  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Toggle Auto-Pause on Scroll', () => {
      CONFIG.enabled.pauseOnScroll = !CONFIG.enabled.pauseOnScroll;
    });
    GM_registerMenuCommand('Toggle Pagination', () => {
      CONFIG.enabled.paginationReplaceScroll = !CONFIG.enabled.paginationReplaceScroll;
      applyPagination();
    });
    GM_registerMenuCommand('Jump to Next Root Thread', () => {
      document.getElementById('rr-jump-thread')?.click();
    });
  }

  /* ------------------------------------------------------------------ *
   * 7. BOOT SINGLE SHARED MUTATION OBSERVER
   * ------------------------------------------------------------------ */
  const boot = () => {
    const observer = new MutationObserver(scheduleSweep);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    scheduleSweep();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
`;
}
