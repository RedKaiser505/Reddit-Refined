import type {
  BuiltInPreset,
  KeybindMap,
  ModuleCategory,
  ModuleDefinition,
  ModuleId,
  UserConfig,
  UserParams,
} from '../types';

export const CATEGORY_META: Record<
  ModuleCategory,
  { label: string; shortLabel: string; description: string }
> = {
  speed: {
    label: 'Speed & De-Bloat',
    shortLabel: 'Speed',
    description:
      'Cut main-thread scripting, skip offscreen rendering, silence telemetry beacons, and free decoded video RAM on sh.reddit.com.',
  },
  media: {
    label: 'Media & Redgifs',
    shortLabel: 'Media',
    description:
      'Full replacement for Redgifs Embed Tweaks (RET) with scroll auto-pause, single-player locking, volume sync, and download controls.',
  },
  pagination: {
    label: 'Pagination & Scroll',
    shortLabel: 'Pagination',
    description:
      'Replaces runaway infinite scroll with deterministic pages and optional DOM pruning to stop tab memory creep.',
  },
  navigation: {
    label: 'Navigation & Keys',
    shortLabel: 'Keys',
    description:
      'Hover-scoped gallery arrow navigation with lightbox conflict protection, plus Vim/RES-style feed shortcuts and middle-click fixes.',
  },
  comments: {
    label: 'Comments & Friction',
    shortLabel: 'Comments',
    description:
      'Auto-collapse pinned AutoModerator walls, lift NSFW blur curtains, fold reply chains, and jump cleanly between root threads.',
  },
  clutter: {
    label: 'Clutter & Privacy',
    shortLabel: 'Clutter',
    description:
      'Hide promoted cards and sidebar noise, widen reading columns, strip tracking parameters, and remove forced auto-translation.',
  },
};

export const CATEGORY_ORDER: ModuleCategory[] = [
  'speed',
  'media',
  'pagination',
  'navigation',
  'comments',
  'clutter',
];

export const MODULES: ModuleDefinition[] = [
  // SPEED & DE-BLOAT
  {
    id: 'contentVisibility',
    title: 'Skip offscreen rendering',
    category: 'speed',
    summary: 'Applies CSS content-visibility: auto to posts and comment trees outside the viewport.',
    problemSolved:
      'Stops Chrome/Firefox from laying out and painting hundreds of offscreen sh.reddit.com web components on every scroll tick.',
    impact: 'High',
    selectors: ['shreddit-post', 'shreddit-comment', 'article'],
    defaultEnabled: true,
  },
  {
    id: 'blockTelemetry',
    title: 'Silence telemetry & beacons',
    category: 'speed',
    summary: 'No-ops navigator.sendBeacon and analytics logging endpoints without blocking votes or comments.',
    problemSolved:
      'Stops Reddit’s constant stream of /events, metrics, error-reporting, and ad-tracking beacons burning CPU and network bandwidth.',
    impact: 'High',
    selectors: ['navigator.sendBeacon', 'events.redditmedia.com', '/svc/shreddit/events'],
    defaultEnabled: true,
  },
  {
    id: 'killAnimations',
    title: 'Disable blurs, shadows & shimmers',
    category: 'speed',
    summary: 'Strips GPU-heavy backdrop-filter blurs, pulsing loading skeletons, and needless transition loops.',
    problemSolved:
      'Prevents continuous GPU compositing and laptop fan spin on long feeds and translucent overlays.',
    impact: 'High',
    selectors: ['[class*="blur"]', 'faceplate-loader', 'shreddit-loading'],
    defaultEnabled: true,
  },
  {
    id: 'lazyMediaPlaceholders',
    title: 'Lazy-load video & Redgifs stubs',
    category: 'speed',
    summary: 'Replaces heavy iframes with zero-cost poster stubs and enforces preload="none" until needed.',
    problemSolved:
      'Prevents 10+ simultaneous Redgifs/video iframes from downloading megabytes and claiming 500MB+ RAM on page open.',
    impact: 'High',
    replaces: 'Redgifs Embed Tweaks',
    selectors: ['iframe[src*="redgifs.com"]', 'shreddit-player', 'video', 'img'],
    defaultEnabled: true,
    params: [
      {
        key: 'lazyLoadMode',
        label: 'Embed hydration mode',
        description: 'Choose whether video/Redgifs stubs load on click (fastest) or when scrolled near.',
        type: 'select',
        options: [
          { value: 'click', label: 'Click to load (fastest)' },
          { value: 'scroll', label: 'Auto-load when visible' },
        ],
      },
    ],
  },
  {
    id: 'blockAsyncWidgets',
    title: 'Block heavy async sidebar widgets',
    category: 'speed',
    summary: 'Stops non-essential live presence, chat, trending games, and recommendation loaders from hydrating.',
    problemSolved:
      'Prevents background polling loops and dozens of wasted partial HTML fetches while browsing.',
    impact: 'High',
    selectors: ['shreddit-async-loader[bundlename*="games"]', 'reddit-chat-button', 'faceplate-tracker'],
    defaultEnabled: true,
  },
  {
    id: 'releaseVideoMemory',
    title: 'Release offscreen video buffers',
    category: 'speed',
    summary: 'Explicitly detaches video src buffers when posts are pruned or left far outside the viewport.',
    problemSolved:
      'Stops long browsing sessions from silently climbing past 2 GB of decoded hardware video memory.',
    impact: 'Medium',
    selectors: ['shreddit-player video', 'video[src]'],
    defaultEnabled: true,
  },
  {
    id: 'stripAvatarsBanners',
    title: 'Hide animated avatars & banners',
    category: 'speed',
    summary: 'Hides heavy Snoovatar SVGs, animated flair icons, and subreddit background textures.',
    problemSolved:
      'Eliminates costly vector repaints in dense comment threads and gives a cleaner reading surface.',
    impact: 'Medium',
    selectors: ['[slot="authorAvatar"]', 'shreddit-comment-author-modifier-icon', 'shreddit-subreddit-header'],
    defaultEnabled: false,
  },

  // MEDIA & REDGIFS (RET)
  {
    id: 'pauseOnScroll',
    title: 'Auto-pause videos & GIFs on scroll',
    category: 'media',
    summary: 'Uses one shared IntersectionObserver to pause native videos and Redgifs embeds when scrolled past.',
    problemSolved:
      'Stops offscreen videos and Redgifs iframes from silently playing audio and chewing CPU behind you.',
    impact: 'High',
    replaces: 'Redgifs Embed Tweaks',
    selectors: ['shreddit-player', 'video', 'iframe[src*="redgifs.com/ifr/"]'],
    defaultEnabled: true,
    params: [
      {
        key: 'pauseThreshold',
        label: 'Visible threshold',
        description: 'Pause player when less than this share of the video remains inside the viewport.',
        type: 'number',
        min: 10,
        max: 90,
        step: 5,
        unit: '%',
      },
    ],
  },
  {
    id: 'singlePlayerLock',
    title: 'Play one video at a time',
    category: 'media',
    summary: 'Coordinates native players and cross-origin Redgifs iframes so starting one pauses all others.',
    problemSolved:
      'Eliminates overlapping audio when quickly clicking between embedded clips in a feed.',
    impact: 'Medium',
    replaces: 'Redgifs Embed Tweaks',
    selectors: ['window.postMessage', 'video', 'shreddit-player'],
    defaultEnabled: true,
  },
  {
    id: 'preventRedgifsRedirect',
    title: 'Block accidental Redgifs tab opens',
    category: 'media',
    summary: 'Cancels anchor redirects when clicking the video frame to play, pause, or scrub.',
    problemSolved:
      'Prevents Redgifs embeds from hijacking clicks and launching unwanted external browser tabs.',
    impact: 'Medium',
    replaces: 'Redgifs Embed Tweaks',
    selectors: ['iframe[src*="redgifs.com/ifr/"]', 'a.videoLink'],
    defaultEnabled: true,
  },
  {
    id: 'volumeSyncAndHover',
    title: 'Sync volume & hover slider',
    category: 'media',
    summary: 'Remembers mute state and volume via GM storage and synchronizes across every embed on the page.',
    problemSolved:
      'Stops Reddit and Redgifs from resetting your volume to loud or muted on every single post.',
    impact: 'Low',
    replaces: 'Redgifs Embed Tweaks',
    selectors: ['GM_setValue', 'GM_getValue', 'video.volume'],
    defaultEnabled: true,
    params: [
      {
        key: 'startMuted',
        label: 'Start videos muted',
        description: 'Always begin newly loaded clips muted until toggled.',
        type: 'boolean',
      },
      {
        key: 'defaultVolume',
        label: 'Default volume',
        description: 'Applied whenever unmuted across Reddit and Redgifs embeds.',
        type: 'number',
        min: 0,
        max: 100,
        step: 5,
        unit: '%',
      },
    ],
  },
  {
    id: 'loopAndAutoplayControl',
    title: 'Autoplay & loop control',
    category: 'media',
    summary: 'Explicitly overrides endless video looping and unwanted autoplay behavior.',
    problemSolved:
      'Stops short GIFs and clips from looping infinitely while you read comments below them.',
    impact: 'Low',
    replaces: 'Redgifs Embed Tweaks',
    selectors: ['video[loop]', 'video[autoplay]', 'shreddit-player'],
    defaultEnabled: true,
    params: [
      {
        key: 'autoplayOnLoad',
        label: 'Autoplay visible media',
        description: 'Keep off for calm browsing and lowest bandwidth usage.',
        type: 'boolean',
      },
      {
        key: 'loopVideos',
        label: 'Loop videos automatically',
        description: 'Turn off to stop clips after a single playthrough.',
        type: 'boolean',
      },
    ],
  },
  {
    id: 'videoDownloadMenu',
    title: 'Direct download & URL copy',
    category: 'media',
    summary: 'Adds a clean overlay button on Redgifs embeds to grab HD/SD video or copy the direct media link.',
    problemSolved:
      'Bypasses Reddit’s clunky share sheet and lets you save clean media files in one click.',
    impact: 'Low',
    replaces: 'Redgifs Embed Tweaks',
    selectors: ['iframe[src*="redgifs.com/ifr/"]', 'video'],
    defaultEnabled: true,
  },
  {
    id: 'pruneRedgifsUi',
    title: 'Hide Redgifs watermark & overlays',
    category: 'media',
    summary: 'Removes floating creator badges, branding logos, and share buttons cluttering embedded clips.',
    problemSolved:
      'Keeps small embedded frames unobstructed and easier to pause or scrub.',
    impact: 'Low',
    replaces: 'Redgifs Embed Tweaks',
    selectors: ['.player-meta', '.share-button', '.logo-link'],
    defaultEnabled: true,
  },

  // PAGINATION & SCROLL
  {
    id: 'paginationReplaceScroll',
    title: 'Replace infinite scroll with pages',
    category: 'pagination',
    summary: 'Intercepts feed auto-append and renders crisp Previous / Next pagination bars with page counters.',
    problemSolved:
      'Stops runaway feed length, restores a natural stopping point, and keeps scrollbars accurate.',
    impact: 'High',
    replaces: 'Reddit Remove Infinite Scroll',
    selectors: ['faceplate-partial[loading="lazy"]', 'shreddit-feed', 'shreddit-post'],
    defaultEnabled: true,
    params: [
      {
        key: 'pageSize',
        label: 'Posts per page',
        description: 'Lower values keep DOM size and RAM usage tiny.',
        type: 'select',
        options: [
          { value: '15', label: '15 posts (fastest)' },
          { value: '25', label: '25 posts (classic)' },
          { value: '50', label: '50 posts (dense)' },
        ],
      },
    ],
  },
  {
    id: 'pruneOldPages',
    title: 'Prune previous page DOM nodes',
    category: 'pagination',
    summary: 'Detaches earlier pages and media players when advancing so the browser stays responsive.',
    problemSolved:
      'Eliminates the gradual lag spike when browsing past 100+ posts in a single tab.',
    impact: 'High',
    replaces: 'Reddit Remove Infinite Scroll',
    selectors: ['shreddit-feed > article', 'shreddit-post'],
    defaultEnabled: true,
    params: [
      {
        key: 'maxKeptPages',
        label: 'Pages kept in memory',
        description: 'Keep 1 page for maximum speed or 2–3 for instant Back paging.',
        type: 'select',
        options: [
          { value: '1', label: '1 page (leanest)' },
          { value: '2', label: '2 pages (balanced)' },
          { value: '3', label: '3 pages' },
        ],
      },
    ],
  },

  // NAVIGATION & KEYS
  {
    id: 'galleryArrowNav',
    title: 'Gallery arrow navigation (hover-safe)',
    category: 'navigation',
    summary: 'Flips multi-image carousel slides with Left/Right arrows on hovered feed posts without double-skipping.',
    problemSolved:
      'Fixes Reddit’s native lightbox vs. feed conflict so pressing an arrow always advances exactly one image.',
    impact: 'Low',
    replaces: 'Reddit Image Gallery Arrow Navigation',
    selectors: ['gallery-carousel', 'shreddit-media-lightbox-listener'],
    defaultEnabled: true,
  },
  {
    id: 'feedKeyNavigation',
    title: 'Feed keyboard shortcuts (J/K/A/Z)',
    category: 'navigation',
    summary: 'Vim/RES-style focus jumping, voting, media toggling, and opening comments without touching the mouse.',
    problemSolved:
      'Makes scanning feeds fast and predictable; automatically pauses while typing in inputs or textareas.',
    impact: 'Low',
    selectors: ['shreddit-post', 'button[upvote]', 'button[downvote]'],
    defaultEnabled: true,
  },
  {
    id: 'fixMiddleClickNewTab',
    title: 'Fix middle-click & new-tab hijacking',
    category: 'navigation',
    summary: 'Restores native browser tab behavior on post titles and prevents SPA click interception.',
    problemSolved:
      'Stops sh.reddit.com from opening posts in the same tab or breaking scroll position when returning.',
    impact: 'Low',
    selectors: ['shreddit-post a[slot="full-post-link"]', 'shreddit-post a[slot="title"]'],
    defaultEnabled: true,
  },

  // COMMENTS & FRICTION
  {
    id: 'collapseAutoMod',
    title: 'Auto-collapse pinned AutoModerator',
    category: 'comments',
    summary: 'Folds repetitive pinned AutoMod sticky blocks into a quiet one-line expand strip.',
    problemSolved:
      'Puts actual human replies immediately at the top of every thread instead of screens of rules boilerplate.',
    impact: 'Low',
    selectors: ['shreddit-comment[author="AutoModerator"]', 'shreddit-comment[is-sticky]'],
    defaultEnabled: true,
  },
  {
    id: 'bypassNsfwWalls',
    title: 'Bypass NSFW blur & app nag gates',
    category: 'comments',
    summary: 'Removes inline mature-content blur overlays and auto-dismisses "View in App" prompts.',
    problemSolved:
      'Removes extra confirmation clicks when browsing tagged media and reading threads cleanly.',
    impact: 'Low',
    selectors: ['shreddit-blurred-container', 'xpromo-app-selector', 'shreddit-async-loader[bundlename*="xpromo"]'],
    defaultEnabled: true,
    params: [
      {
        key: 'autoUnlockBlur',
        label: 'Auto-unblur media cards',
        description: 'Unblur tagged thumbnails directly inside the feed.',
        type: 'boolean',
      },
      {
        key: 'dismissAppNags',
        label: 'Dismiss app promo banners',
        description: 'Auto-close bottom sheets and login nag overlays.',
        type: 'boolean',
      },
    ],
  },
  {
    id: 'commentFoldAndJump',
    title: 'Comment folding & next-thread jump',
    category: 'comments',
    summary: 'Adds a clean floating button and shortcut to jump cleanly between root comment threads.',
    problemSolved:
      'Eliminates tedious scrolling past 80-reply tangents to reach the next top-level comment.',
    impact: 'Medium',
    selectors: ['shreddit-comment[depth="0"]', 'shreddit-comment-tree'],
    defaultEnabled: true,
  },
  {
    id: 'highlightOpAndChains',
    title: 'Collapse deep comment chains',
    category: 'comments',
    summary: 'Optionally auto-folds deeply nested replies beyond a chosen depth and marks OP replies clearly.',
    problemSolved:
      'Keeps massive threads scannable and drastically reduces initial paint cost on 1,000+ comment posts.',
    impact: 'Medium',
    selectors: ['shreddit-comment[depth]', 'shreddit-comment[is-op]'],
    defaultEnabled: false,
    params: [
      {
        key: 'commentDepthAutoCollapse',
        label: 'Auto-collapse depth',
        description: 'Set 0 to keep all nested levels expanded.',
        type: 'number',
        min: 0,
        max: 6,
        step: 1,
        unit: ' lvl',
      },
    ],
  },

  // CLUTTER & PRIVACY
  {
    id: 'hideAdsAndPromos',
    title: 'Hide promoted posts & ad slots',
    category: 'clutter',
    summary: 'Removes native shreddit-ad-post cards and inline promoted surveys before first paint.',
    problemSolved:
      'Eliminates disguised sponsored cards embedded between genuine feed posts.',
    impact: 'Medium',
    selectors: ['shreddit-ad-post', 'shreddit-dynamic-ad-link', 'shreddit-comment-tree-ad'],
    defaultEnabled: true,
  },
  {
    id: 'hideRightRailAndNags',
    title: 'Hide right-rail clutter & footer noise',
    category: 'clutter',
    summary: 'Hides redundant trending widgets, games promo cards, and legal footer bloat.',
    problemSolved:
      'Frees horizontal space and stops secondary widgets from distracting or fetching extra scripts.',
    impact: 'Medium',
    selectors: ['#right-sidebar-container', 'reddit-recent-pages', 'shreddit-async-loader[bundlename*="recent"]'],
    defaultEnabled: false,
  },
  {
    id: 'expandReadingWidth',
    title: 'Widen center reading column',
    category: 'clutter',
    summary: 'Expands sh.reddit.com’s narrow feed container for comfortable desktop and ultrawide reading.',
    problemSolved:
      'Reclaims wasted empty margins on 1440p and 4K displays.',
    impact: 'Low',
    selectors: ['main.main', '.main-container', 'shreddit-feed'],
    defaultEnabled: false,
    params: [
      {
        key: 'feedMaxWidthPx',
        label: 'Max column width',
        description: 'Classic Reddit feels balanced around 780–960px.',
        type: 'number',
        min: 680,
        max: 1280,
        step: 20,
        unit: 'px',
      },
    ],
  },
  {
    id: 'stripShareTrackers',
    title: 'Strip /s/ share-link trackers',
    category: 'clutter',
    summary: 'Rewrites copied post links to clean canonical URLs without utm_, share_id, or /s/ redirects.',
    problemSolved:
      'Protects privacy and gives readable links that still work outside Reddit’s tracking redirector.',
    impact: 'Low',
    selectors: ['navigator.clipboard.writeText', 'shreddit-post[permalink]'],
    defaultEnabled: true,
  },
  {
    id: 'stripTranslationParam',
    title: 'Remove forced ?tl= auto-translation',
    category: 'clutter',
    summary: 'Drops ?tl= URL parameters automatically so original English/source threads load intact.',
    problemSolved:
      'Fixes search-engine Reddit links that silently machine-translate comments and titles.',
    impact: 'Low',
    selectors: ['window.location.search'],
    defaultEnabled: false,
  },
  {
    id: 'compactDensity',
    title: 'Compact classic reading density',
    category: 'clutter',
    summary: 'Tightens post padding and displays clear external domain hints alongside titles.',
    problemSolved:
      'Shows more posts per screen without endless vertical scrolling.',
    impact: 'Low',
    selectors: ['shreddit-post', 'article'],
    defaultEnabled: false,
    params: [
      {
        key: 'defaultSort',
        label: 'Preferred feed sort',
        description: 'Optionally normalize subreddit links to your favorite sort order.',
        type: 'select',
        options: [
          { value: 'none', label: 'Keep Reddit default' },
          { value: 'hot', label: 'Hot' },
          { value: 'new', label: 'New' },
          { value: 'top', label: 'Top' },
          { value: 'best', label: 'Best' },
        ],
      },
    ],
  },
];

export const DEFAULT_PARAMS: UserParams = {
  pauseThreshold: 40,
  defaultVolume: 35,
  startMuted: true,
  autoplayOnLoad: false,
  loopVideos: false,
  lazyLoadMode: 'click',
  pageSize: 25,
  maxKeptPages: 1,
  feedMaxWidthPx: 840,
  commentDepthAutoCollapse: 3,
  defaultSort: 'none',
  autoUnlockBlur: true,
  dismissAppNags: true,
};

export const DEFAULT_KEYBINDS: KeybindMap = {
  nextPost: 'j',
  prevPost: 'k',
  galleryNext: 'ArrowRight',
  galleryPrev: 'ArrowLeft',
  upvote: 'a',
  downvote: 'z',
  expandMedia: 'x',
  openComments: 'Enter',
  nextCommentThread: 'n',
  toggleMute: 'm',
  playPause: ' ',
};

export const BUILT_IN_PRESETS: BuiltInPreset[] = [
  {
    id: 'my-setup-plus',
    name: 'My Setup+',
    description:
      'Your 3 replaced scripts plus Speed & De-Bloat, AutoMod collapse, NSFW bypass, and comment jump.',
    enabledModules: MODULES.filter((m) => m.defaultEnabled).map((m) => m.id),
    params: {
      pageSize: 25,
      maxKeptPages: 1,
      lazyLoadMode: 'click',
      pauseThreshold: 40,
      startMuted: true,
      loopVideos: false,
    },
  },
  {
    id: 'ultra-fast-lite',
    name: 'Ultra-Fast Lite',
    description:
      'Maximum sh.reddit.com speed: strips animations, avatars, sidebar widgets, ads, and caps DOM to 15 posts.',
    enabledModules: [
      'contentVisibility',
      'blockTelemetry',
      'killAnimations',
      'lazyMediaPlaceholders',
      'blockAsyncWidgets',
      'releaseVideoMemory',
      'stripAvatarsBanners',
      'pauseOnScroll',
      'singlePlayerLock',
      'preventRedgifsRedirect',
      'loopAndAutoplayControl',
      'paginationReplaceScroll',
      'pruneOldPages',
      'galleryArrowNav',
      'fixMiddleClickNewTab',
      'collapseAutoMod',
      'bypassNsfwWalls',
      'commentFoldAndJump',
      'highlightOpAndChains',
      'hideAdsAndPromos',
      'hideRightRailAndNags',
      'stripShareTrackers',
      'stripTranslationParam',
      'compactDensity',
    ],
    params: {
      pageSize: 15,
      maxKeptPages: 1,
      lazyLoadMode: 'click',
      autoplayOnLoad: false,
      loopVideos: false,
      commentDepthAutoCollapse: 2,
    },
  },
  {
    id: 'full-power',
    name: 'Full Power User',
    description:
      'Enables every navigation, privacy, speed, and media refinement with widened reading width.',
    enabledModules: MODULES.map((m) => m.id),
    params: {
      pageSize: 25,
      maxKeptPages: 2,
      feedMaxWidthPx: 920,
      lazyLoadMode: 'scroll',
      commentDepthAutoCollapse: 3,
    },
  },
  {
    id: 'low-bandwidth',
    name: 'Low-Bandwidth',
    description:
      'Click-to-load media only, zero autoplay, muted defaults, stripped avatars, and aggressive pruning.',
    enabledModules: [
      'contentVisibility',
      'blockTelemetry',
      'killAnimations',
      'lazyMediaPlaceholders',
      'blockAsyncWidgets',
      'stripAvatarsBanners',
      'releaseVideoMemory',
      'pauseOnScroll',
      'singlePlayerLock',
      'loopAndAutoplayControl',
      'paginationReplaceScroll',
      'pruneOldPages',
      'galleryArrowNav',
      'hideAdsAndPromos',
      'hideRightRailAndNags',
      'stripShareTrackers',
    ],
    params: {
      pageSize: 15,
      maxKeptPages: 1,
      lazyLoadMode: 'click',
      autoplayOnLoad: false,
      startMuted: true,
      loopVideos: false,
    },
  },
];

export function buildEnabledMap(ids: ModuleId[]): Record<ModuleId, boolean> {
  const map = {} as Record<ModuleId, boolean>;
  for (const mod of MODULES) {
    map[mod.id] = ids.includes(mod.id);
  }
  return map;
}

export function getDefaultConfig(): UserConfig {
  const starter = BUILT_IN_PRESETS[0];
  return {
    enabledModules: buildEnabledMap(starter.enabledModules),
    params: { ...DEFAULT_PARAMS, ...starter.params },
    keybinds: { ...DEFAULT_KEYBINDS },
    activePresetId: starter.id,
  };
}

export function formatKeyLabel(key: string): string {
  if (key === ' ') return 'Space';
  if (key === 'ArrowLeft') return '←';
  if (key === 'ArrowRight') return '→';
  if (key === 'ArrowUp') return '↑';
  if (key === 'ArrowDown') return '↓';
  if (key === 'Enter') return 'Enter';
  return key.length === 1 ? key.toUpperCase() : key;
}

export const KEYBIND_LABELS: Record<keyof KeybindMap, { label: string; hint: string }> = {
  nextPost: { label: 'Next post', hint: 'Jump focus down the feed' },
  prevPost: { label: 'Previous post', hint: 'Jump focus up the feed' },
  galleryNext: { label: 'Gallery next slide', hint: 'Works on hovered post gallery' },
  galleryPrev: { label: 'Gallery previous slide', hint: 'Works on hovered post gallery' },
  upvote: { label: 'Upvote focused post', hint: 'Toggles upvote state' },
  downvote: { label: 'Downvote focused post', hint: 'Toggles downvote state' },
  expandMedia: { label: 'Toggle media / lazy load', hint: 'Loads or collapses focused media' },
  openComments: { label: 'Open comments view', hint: 'Opens post thread details' },
  nextCommentThread: { label: 'Next root comment', hint: 'Skips straight past reply chains' },
  toggleMute: { label: 'Mute / unmute video', hint: 'Synced across Redgifs & Reddit' },
  playPause: { label: 'Play / pause video', hint: 'Applies to active player' },
};
