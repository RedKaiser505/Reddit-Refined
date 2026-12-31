export const SIM_IMAGES = {
  alpineRidge: '/src/assets/images/gallery_alpine_ridge_1798711793136.jpg',
  brutalistArch: '/src/assets/images/gallery_brutalist_arch_1798711793932.jpg',
  analogDesk: '/src/assets/images/gallery_analog_desk_1798711794151.jpg',
  coastalStorm: '/src/assets/images/video_coastal_storm_1798711794696.jpg',
  nightStreet: '/src/assets/images/sensitive_night_street_1798711794650.jpg',
};

export interface SimComment {
  id: string;
  author: string;
  isAutoMod?: boolean;
  isOp?: boolean;
  isPinned?: boolean;
  score: number;
  timeAgo: string;
  body: string;
  depth: number;
  replies?: SimComment[];
}

export interface SimPost {
  id: string;
  subreddit: string;
  author: string;
  timeAgo: string;
  title: string;
  domain: string;
  score: number;
  commentsCount: number;
  kind: 'gallery' | 'redgifs' | 'video' | 'sensitive' | 'ad' | 'text';
  body?: string;
  mediaSlides?: { src: string; caption: string }[];
  poster?: string;
  durationSec?: number;
  shareUrl: string;
  cleanUrl: string;
  hasTranslationParam?: boolean;
  flair?: string;
}

export const SIM_POSTS: SimPost[] = [
  {
    id: 'p-gallery-1',
    subreddit: 'r/AnalogPhotography',
    author: 'u/maren_k',
    timeAgo: '3h ago',
    title: 'Three frames from a single weekend — Dolomites, concrete courtyards, and my desk setup',
    domain: 'reddit.com/gallery',
    score: 2841,
    commentsCount: 164,
    kind: 'gallery',
    flair: 'Medium Format',
    mediaSlides: [
      { src: SIM_IMAGES.alpineRidge, caption: '1/3 · Alpine ridge at dusk, 35mm f/2.8' },
      { src: SIM_IMAGES.brutalistArch, caption: '2/3 · Brutalist courtyard shadow study' },
      { src: SIM_IMAGES.analogDesk, caption: '3/3 · Darkroom editing & mechanical keyboard desk' },
    ],
    shareUrl:
      'https://www.reddit.com/r/AnalogPhotography/s/xK9m2pQz8A?utm_source=share&utm_medium=web3x&tl=en',
    cleanUrl: 'https://www.reddit.com/r/AnalogPhotography/comments/1h8f2k9/three_frames_weekend/',
    hasTranslationParam: true,
  },
  {
    id: 'p-redgifs-1',
    subreddit: 'r/cinemagraphs',
    author: 'u/tidewatch',
    timeAgo: '5h ago',
    title: 'Blue-hour lighthouse swells hitting basalt cliffs (Redgifs embed — test scroll auto-pause)',
    domain: 'redgifs.com/ifr',
    score: 1924,
    commentsCount: 92,
    kind: 'redgifs',
    poster: SIM_IMAGES.coastalStorm,
    durationSec: 18,
    flair: 'Loop 60fps',
    shareUrl:
      'https://www.reddit.com/r/cinemagraphs/s/qW7z8Rt1vB?utm_source=share&utm_medium=web3x',
    cleanUrl: 'https://www.reddit.com/r/cinemagraphs/comments/1h8e1a4/blue_hour_lighthouse_swells/',
  },
  {
    id: 'p-ad-1',
    subreddit: 'u/CloudOps_Promoted',
    author: 'u/CloudOps_Promoted',
    timeAgo: 'Promoted',
    title: 'Ship enterprise analytics pipelines 10x faster with zero boilerplate SQL migrations',
    domain: 'cloudops.example.com',
    score: 0,
    commentsCount: 0,
    kind: 'ad',
    body: 'Sponsored placement injected inside shreddit-feed as a shreddit-ad-post web component.',
    shareUrl: 'https://www.reddit.com/ad/click?utm_source=reddit',
    cleanUrl: 'https://www.reddit.com/',
  },
  {
    id: 'p-sensitive-1',
    subreddit: 'r/StreetPhotography',
    author: 'u/kyoto_rain',
    timeAgo: '6h ago',
    title: 'Late-night lantern alley in Kyoto rain — tagged sensitive / blur-gated in feeds',
    domain: 'i.redd.it',
    score: 3412,
    commentsCount: 218,
    kind: 'sensitive',
    poster: SIM_IMAGES.nightStreet,
    flair: 'Night Street',
    shareUrl:
      'https://www.reddit.com/r/StreetPhotography/s/mL4v9Xp2nQ?utm_source=share&utm_medium=web3x',
    cleanUrl: 'https://www.reddit.com/r/StreetPhotography/comments/1h8d7m2/kyoto_rain_lantern_alley/',
  },
  {
    id: 'p-video-2',
    subreddit: 'r/MechanicalKeyboards',
    author: 'u/tactile_ops',
    timeAgo: '8h ago',
    title: 'Sound test: damped gasket-mount TKL on desk mat (click play to test single-player lock)',
    domain: 'v.redd.it',
    score: 1208,
    commentsCount: 147,
    kind: 'video',
    poster: SIM_IMAGES.analogDesk,
    durationSec: 26,
    flair: 'Sound Test',
    shareUrl:
      'https://www.reddit.com/r/MechanicalKeyboards/s/bN3k5Yj8dR?utm_source=share&utm_medium=web3x',
    cleanUrl: 'https://www.reddit.com/r/MechanicalKeyboards/comments/1h8c9p1/gasket_mount_tkl_test/',
  },
  {
    id: 'p-text-1',
    subreddit: 'r/webperf',
    author: 'u/frame_budget',
    timeAgo: '9h ago',
    title: 'Why sh.reddit.com eats 1.8 GB RAM after 20 minutes — and how content-visibility fixes scroll jank',
    domain: 'self.webperf',
    score: 4610,
    commentsCount: 382,
    kind: 'text',
    body: 'Modern Reddit wraps every feed item, avatar SVG, tracker, and async partial in deeply nested Custom Elements. Once 150+ posts stay mounted, layout and paint time spikes past 40ms per scroll tick. Applying content-visibility: auto, silencing /events beacons, lazy-stubbing iframes, and pruning earlier pages brings frame times back under 8ms.',
    flair: 'Deep Dive',
    shareUrl:
      'https://www.reddit.com/r/webperf/s/zT2p4Lk9cM?utm_source=share&utm_medium=web3x&tl=en',
    cleanUrl: 'https://www.reddit.com/r/webperf/comments/1h8b3v0/why_shreddit_eats_ram/',
    hasTranslationParam: true,
  },
  {
    id: 'p-ad-2',
    subreddit: 'u/DevSuite_Sponsor',
    author: 'u/DevSuite_Sponsor',
    timeAgo: 'Promoted',
    title: 'Automate your pull request reviews with instant security scanning in 2 minutes',
    domain: 'devsuite.example.com',
    score: 0,
    commentsCount: 0,
    kind: 'ad',
    body: 'Another inline promoted card injected between real discussions.',
    shareUrl: 'https://www.reddit.com/ad/click?utm_source=reddit',
    cleanUrl: 'https://www.reddit.com/',
  },
  {
    id: 'p-text-2',
    subreddit: 'r/userscripts',
    author: 'u/script_craft',
    timeAgo: '11h ago',
    title: 'Stop running 3 separate MutationObservers on Reddit — consolidate into one rAF-batched observer',
    domain: 'self.userscripts',
    score: 985,
    commentsCount: 74,
    kind: 'text',
    body: 'Each observer firing independently on every added node amplifies CPU cost during feed hydration. One shared WeakSet-tracked observer with document-start CSS removes flash-of-bloat and stops keyboard handlers from double-firing on image carousels.',
    flair: 'Guide',
    shareUrl: 'https://www.reddit.com/r/userscripts/s/hP8q1Wn4vZ?utm_source=share',
    cleanUrl: 'https://www.reddit.com/r/userscripts/comments/1h8a0k7/single_observer_pattern/',
  },
  {
    id: 'p-gallery-2',
    subreddit: 'r/brutalism',
    author: 'u/slab_and_sun',
    timeAgo: '14h ago',
    title: 'Afternoon light cutting across raw concrete stairs (hover + Left/Right arrows)',
    domain: 'reddit.com/gallery',
    score: 1640,
    commentsCount: 83,
    kind: 'gallery',
    flair: 'OC Photo',
    mediaSlides: [
      { src: SIM_IMAGES.brutalistArch, caption: '1/2 · Main courtyard stairwell at 4:15 PM' },
      { src: SIM_IMAGES.alpineRidge, caption: '2/2 · High-pass mountain concrete shelter comparison' },
    ],
    shareUrl: 'https://www.reddit.com/r/brutalism/s/pD9x3Qr6tN?utm_source=share',
    cleanUrl: 'https://www.reddit.com/r/brutalism/comments/1h7y8p3/afternoon_concrete_light/',
  },
  {
    id: 'p-text-3',
    subreddit: 'r/browsers',
    author: 'u/tab_minimalist',
    timeAgo: '15h ago',
    title: 'Anyone else furious that middle-clicking Reddit posts sometimes kills scroll position?',
    domain: 'self.browsers',
    score: 1412,
    commentsCount: 196,
    kind: 'text',
    body: 'SPA click handlers attach listeners on parent card containers rather than clean anchor hrefs. Stopping propagation on non-primary clicks and title anchors brings back rock-solid browser tab behavior.',
    shareUrl: 'https://www.reddit.com/r/browsers/s/kJ2m7Bn5sX?utm_source=share',
    cleanUrl: 'https://www.reddit.com/r/browsers/comments/1h7x2n8/middle_click_fix/',
  },
  {
    id: 'p-text-4',
    subreddit: 'r/privacy',
    author: 'u/clean_urls',
    timeAgo: '17h ago',
    title: 'Reminder: Reddit /s/ share links wrap tracking IDs and ?tl= rewrites Google results',
    domain: 'self.privacy',
    score: 2150,
    commentsCount: 141,
    kind: 'text',
    body: 'Intercepting clipboard writes and canonicalizing permalinks fixes both issues silently. You get short, durable links that work for everyone without machine-translated comment threads.',
    shareUrl: 'https://www.reddit.com/r/privacy/s/vR6t8Lm3qK?utm_source=share&tl=en',
    cleanUrl: 'https://www.reddit.com/r/privacy/comments/1h7w9m4/reddit_share_links_tracking/',
    hasTranslationParam: true,
  },
  {
    id: 'p-text-5',
    subreddit: 'r/linux',
    author: 'u/waybar_dev',
    timeAgo: '19h ago',
    title: 'Page 2 check: keeping only 1 active feed page cuts memory growth during marathon sessions',
    domain: 'self.linux',
    score: 744,
    commentsCount: 58,
    kind: 'text',
    body: 'Detaching old video elements and calling video.load() after clearing src forces the browser to release hardware-decoded video surfaces immediately.',
    shareUrl: 'https://www.reddit.com/r/linux/s/nF4j2Kp9wT?utm_source=share',
    cleanUrl: 'https://www.reddit.com/r/linux/comments/1h7v6j2/video_memory_release/',
  },
];

export const SIM_COMMENTS: SimComment[] = [
  {
    id: 'c-automod',
    author: 'AutoModerator',
    isAutoMod: true,
    isPinned: true,
    score: 1,
    timeAgo: '9h ago',
    depth: 0,
    body: 'Welcome to r/webperf! Please remember to read the sidebar rules before commenting. Posts must include reproducible measurements, browser version, and hardware specs. Do not post referral links or unverified benchmarks. If you believe this action was performed in error, please contact the moderators via modmail.',
  },
  {
    id: 'c-root-1',
    author: 'u/rendering_eng',
    score: 642,
    timeAgo: '8h ago',
    depth: 0,
    body: 'Adding content-visibility: auto with a sane contain-intrinsic-size on shreddit-post was night and day on my 120Hz laptop. Scrolling stopped dropping frames immediately.',
    replies: [
      {
        id: 'c-1-1',
        author: 'u/frame_budget',
        isOp: true,
        score: 218,
        timeAgo: '8h ago',
        depth: 1,
        body: 'Agreed. Pairing it with preload="none" and lazy iframe stubs is the single biggest win — otherwise decoding video frames still eats GPU memory.',
        replies: [
          {
            id: 'c-1-1-1',
            author: 'u/firefox_power',
            score: 89,
            timeAgo: '7h ago',
            depth: 2,
            body: 'Also silencing navigator.sendBeacon stops dozens of tiny background requests every minute when scrolling past cards.',
            replies: [
              {
                id: 'c-1-1-1-1',
                author: 'u/css_nerd',
                score: 41,
                timeAgo: '6h ago',
                depth: 3,
                body: 'One tip: avoid blocking generic /svc/shreddit/ endpoints or you can accidentally break voting or pagination partials. Match only /events and telemetry hosts.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'c-root-2',
    author: 'u/redgifs_refugee',
    score: 419,
    timeAgo: '7h ago',
    depth: 0,
    body: 'My biggest annoyance was scrolling 5 posts down and still hearing a Redgifs embed looping in the background while clicking it accidentally opened a new tab.',
    replies: [
      {
        id: 'c-2-1',
        author: 'u/single_script',
        score: 154,
        timeAgo: '6h ago',
        depth: 1,
        body: 'Handling both reddit.com and redgifs.com/ifr/* inside a single userscript with postMessage solves the cross-origin lock cleanly.',
      },
    ],
  },
  {
    id: 'c-root-3',
    author: 'u/keyboard_only',
    score: 287,
    timeAgo: '5h ago',
    depth: 0,
    body: 'The native lightbox update broke old gallery arrow scripts so pressing Right skipped two images at once. Checking whether a lightbox dialog is open before firing fixes it completely.',
  },
  {
    id: 'c-root-4',
    author: 'u/pagination_fan',
    score: 196,
    timeAgo: '4h ago',
    depth: 0,
    body: 'Honestly replacing infinite scroll with 15 or 25 posts per page is better for both RAM and my own attention span. A clean stopping point makes Reddit usable again.',
  },
];
