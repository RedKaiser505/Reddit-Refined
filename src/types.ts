export type ModuleCategory =
  | 'speed'
  | 'media'
  | 'pagination'
  | 'navigation'
  | 'comments'
  | 'clutter';

export type ImpactTier = 'High' | 'Medium' | 'Low';

export type WorkspaceTab = 'configure' | 'simulator' | 'output' | 'install';

export interface ModuleParamDescriptor {
  key: keyof UserParams;
  label: string;
  description: string;
  type: 'number' | 'boolean' | 'select';
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: { value: string; label: string }[];
}

export interface ModuleDefinition {
  id: ModuleId;
  title: string;
  category: ModuleCategory;
  summary: string;
  problemSolved: string;
  impact: ImpactTier;
  replaces?: string;
  selectors: string[];
  defaultEnabled: boolean;
  params?: ModuleParamDescriptor[];
}

export type ModuleId =
  // Speed & De-bloat
  | 'contentVisibility'
  | 'blockTelemetry'
  | 'killAnimations'
  | 'lazyMediaPlaceholders'
  | 'blockAsyncWidgets'
  | 'stripAvatarsBanners'
  | 'releaseVideoMemory'
  // Media & Redgifs (RET)
  | 'pauseOnScroll'
  | 'singlePlayerLock'
  | 'preventRedgifsRedirect'
  | 'volumeSyncAndHover'
  | 'loopAndAutoplayControl'
  | 'videoDownloadMenu'
  | 'pruneRedgifsUi'
  // Pagination & Scroll
  | 'paginationReplaceScroll'
  | 'pruneOldPages'
  // Navigation & Keyboard
  | 'galleryArrowNav'
  | 'feedKeyNavigation'
  | 'fixMiddleClickNewTab'
  // Comments & Friction
  | 'collapseAutoMod'
  | 'bypassNsfwWalls'
  | 'commentFoldAndJump'
  | 'highlightOpAndChains'
  // Clutter & Privacy
  | 'hideAdsAndPromos'
  | 'hideRightRailAndNags'
  | 'expandReadingWidth'
  | 'stripShareTrackers'
  | 'stripTranslationParam'
  | 'compactDensity';

export interface UserParams {
  pauseThreshold: number; // 0.1 - 0.9
  defaultVolume: number; // 0 - 100
  startMuted: boolean;
  autoplayOnLoad: boolean;
  loopVideos: boolean;
  lazyLoadMode: 'click' | 'scroll';
  pageSize: number; // 15 | 25 | 50
  maxKeptPages: number; // 1 | 2 | 3
  feedMaxWidthPx: number; // 680 - 1280
  commentDepthAutoCollapse: number; // 0 (off) - 6
  defaultSort: 'none' | 'hot' | 'new' | 'top' | 'best';
  autoUnlockBlur: boolean;
  dismissAppNags: boolean;
}

export interface KeybindMap {
  nextPost: string;
  prevPost: string;
  galleryNext: string;
  galleryPrev: string;
  upvote: string;
  downvote: string;
  expandMedia: string;
  openComments: string;
  nextCommentThread: string;
  toggleMute: string;
  playPause: string;
}

export interface UserConfig {
  enabledModules: Record<ModuleId, boolean>;
  params: UserParams;
  keybinds: KeybindMap;
  activePresetId: string;
}

export interface SavedPreset {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  config: Omit<UserConfig, 'activePresetId'>;
}

export interface BuiltInPreset {
  id: string;
  name: string;
  description: string;
  enabledModules: ModuleId[];
  params?: Partial<UserParams>;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'ok' | 'warn' | 'info';
}
