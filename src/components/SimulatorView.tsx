import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Link2,
  Maximize2,
  MessageSquare,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatKeyLabel } from '../data/modules';
import { SIM_COMMENTS, SIM_POSTS, type SimComment, type SimPost } from '../data/simulatorFeed';
import type { ModuleId, UserConfig } from '../types';

interface SimulatorViewProps {
  config: UserConfig;
  onToggleModule: (id: ModuleId) => void;
  onNotify: (text: string, tone?: 'ok' | 'warn' | 'info') => void;
}

export function SimulatorView({ config, onToggleModule, onNotify }: SimulatorViewProps) {
  const e = config.enabledModules;
  const p = config.params;
  const k = config.keybinds;

  const [viewMode, setViewMode] = useState<'feed' | 'comments'>('feed');
  const [simPageSize, setSimPageSize] = useState<number>(4);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [prunedCount, setPrunedCount] = useState<number>(0);

  // Media player runtime state
  const [hydratedMedia, setHydratedMedia] = useState<Record<string, boolean>>({});
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playingSet, setPlayingSet] = useState<Set<string>>(() => new Set());
  const [pauseReason, setPauseReason] = useState<Record<string, string>>({});
  const [muted, setMuted] = useState<boolean>(p.startMuted);
  const [volume, setVolume] = useState<number>(p.defaultVolume);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});

  // Interactive feed state
  const [galleryIndex, setGalleryIndex] = useState<Record<string, number>>({});
  const [hoveredPostId, setHoveredPostId] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [votes, setVotes] = useState<Record<string, 1 | -1 | 0>>({});
  const [manualUnblur, setManualUnblur] = useState<Record<string, boolean>>({});
  const [lightboxPost, setLightboxPost] = useState<SimPost | null>(null);
  const [lastCopied, setLastCopied] = useState<{ url: string; stripped: boolean } | null>(null);
  const [lastAction, setLastAction] = useState<string>('Ready — hover gallery or press J / K');
  const [telemetryCount, setTelemetryCount] = useState<number>(0);

  // Comment thread state
  const [autoModExpanded, setAutoModExpanded] = useState<boolean>(false);
  const [collapsedComments, setCollapsedComments] = useState<Set<string>>(() => new Set());

  const scrollRootRef = useRef<HTMLDivElement | null>(null);
  const mediaRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const postRefs = useRef<Map<string, HTMLElement>>(new Map());
  const rootCommentRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // Sync mute & volume defaults when config changes
  useEffect(() => {
    setMuted(p.startMuted);
    setVolume(p.defaultVolume);
  }, [p.startMuted, p.defaultVolume]);

  // Simulate background telemetry beacon counter when scrolling/interacting
  useEffect(() => {
    const id = window.setInterval(() => {
      if (e.blockTelemetry) {
        setTelemetryCount((c) => c + 1);
      }
    }, 3500);
    return () => window.clearInterval(id);
  }, [e.blockTelemetry]);

  // Advance simulated playback progress bars
  useEffect(() => {
    if (playingSet.size === 0) return;
    const id = window.setInterval(() => {
      setProgressMap((prev) => {
        const next = { ...prev };
        playingSet.forEach((postId) => {
          const post = SIM_POSTS.find((sp) => sp.id === postId);
          const cur = next[postId] || 0;
          const inc = post?.durationSec ? 100 / (post.durationSec * 4) : 2;
          if (cur + inc >= 100) {
            if (e.loopAndAutoplayControl && !p.loopVideos) {
              next[postId] = 100;
              setPlayingSet((old) => {
                const s = new Set(old);
                s.delete(postId);
                return s;
              });
              setPauseReason((r) => ({ ...r, [postId]: 'Ended (loop disabled)' }));
            } else {
              next[postId] = 0;
            }
          } else {
            next[postId] = cur + inc;
          }
        });
        return next;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [playingSet, e.loopAndAutoplayControl, p.loopVideos]);

  // Filtered visible posts (ads removed if hideAdsAndPromos is on)
  const allFilteredPosts = useMemo(() => {
    return SIM_POSTS.filter((post) => !(e.hideAdsAndPromos && post.kind === 'ad'));
  }, [e.hideAdsAndPromos]);

  const totalPages = useMemo(
    () => (e.paginationReplaceScroll ? Math.max(1, Math.ceil(allFilteredPosts.length / simPageSize)) : 1),
    [allFilteredPosts.length, e.paginationReplaceScroll, simPageSize]
  );

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const visiblePosts = useMemo(() => {
    if (!e.paginationReplaceScroll) return allFilteredPosts;
    const start = (currentPage - 1) * simPageSize;
    return allFilteredPosts.slice(start, start + simPageSize);
  }, [allFilteredPosts, currentPage, e.paginationReplaceScroll, simPageSize]);

  const adsHiddenCount = useMemo(
    () => (e.hideAdsAndPromos ? SIM_POSTS.filter((sp) => sp.kind === 'ad').length : 0),
    [e.hideAdsAndPromos]
  );

  const mediaPostsInView = useMemo(
    () => visiblePosts.filter((sp) => sp.kind === 'redgifs' || sp.kind === 'video'),
    [visiblePosts]
  );

  const hydratedCount = useMemo(() => {
    if (!e.lazyMediaPlaceholders || p.lazyLoadMode === 'scroll') return mediaPostsInView.length;
    return mediaPostsInView.filter((sp) => hydratedMedia[sp.id]).length;
  }, [mediaPostsInView, e.lazyMediaPlaceholders, p.lazyLoadMode, hydratedMedia]);

  // Real IntersectionObserver pausing scrolled-out videos/Redgifs
  useEffect(() => {
    if (viewMode !== 'feed') return;
    const root = scrollRootRef.current;
    if (!root) return;

    const thresholdRatio = Math.max(0.1, Math.min(0.95, p.pauseThreshold / 100));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const postId = (entry.target as HTMLElement).dataset.mediaId;
          if (!postId) continue;

          if (e.lazyMediaPlaceholders && p.lazyLoadMode === 'scroll' && entry.isIntersecting) {
            setHydratedMedia((prev) => (prev[postId] ? prev : { ...prev, [postId]: true }));
          }

          if (e.pauseOnScroll && entry.intersectionRatio < thresholdRatio) {
            setPlayingSet((prev) => {
              if (!prev.has(postId)) return prev;
              const next = new Set(prev);
              next.delete(postId);
              setPauseReason((r) => ({
                ...r,
                [postId]: `Paused · scrolled below ${p.pauseThreshold}%`,
              }));
              setLastAction(`Auto-paused ${postId === 'p-redgifs-1' ? 'Redgifs embed' : 'video'} (out of view)`);
              return next;
            });
          }
        }
      },
      { root, threshold: [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1] }
    );

    mediaRefs.current.forEach((node) => io.observe(node));
    return () => io.disconnect();
  }, [viewMode, visiblePosts, e.pauseOnScroll, e.lazyMediaPlaceholders, p.pauseThreshold, p.lazyLoadMode]);

  const togglePlay = useCallback(
    (postId: string) => {
      setHydratedMedia((prev) => ({ ...prev, [postId]: true }));
      setPlayingSet((prev) => {
        const isCurrentlyPlaying = prev.has(postId);
        if (isCurrentlyPlaying) {
          const next = new Set(prev);
          next.delete(postId);
          setPauseReason((r) => ({ ...r, [postId]: 'Paused' }));
          setLastAction('Paused clip');
          return next;
        }
        const next = e.singlePlayerLock ? new Set<string>([postId]) : new Set(prev).add(postId);
        if (e.singlePlayerLock && prev.size > 0) {
          const pausedOthers: Record<string, string> = {};
          prev.forEach((otherId) => {
            if (otherId !== postId) pausedOthers[otherId] = 'Paused · single-player lock';
          });
          setPauseReason((r) => ({ ...r, ...pausedOthers, [postId]: '' }));
          setLastAction('Single-player lock paused previous clip');
        } else {
          setPauseReason((r) => ({ ...r, [postId]: '' }));
          setLastAction('Playing clip');
        }
        setPlayingId(postId);
        return next;
      });
    },
    [e.singlePlayerLock]
  );

  const stepGallery = useCallback((post: SimPost, delta: number) => {
    if (!post.mediaSlides) return;
    const total = post.mediaSlides.length;
    setGalleryIndex((prev) => {
      const cur = prev[post.id] || 0;
      const next = (cur + delta + total) % total;
      setLastAction(`Gallery slide ${next + 1}/${total} (single step, zero double-skip)`);
      return { ...prev, [post.id]: next };
    });
  }, []);

  const handleJumpNextRootComment = useCallback(() => {
    const root = scrollRootRef.current;
    if (!root) return;
    const topY = root.scrollTop + 40;
    const ids = SIM_COMMENTS.map((c) => c.id);
    for (const id of ids) {
      const el = rootCommentRefs.current.get(id);
      if (el && el.offsetTop > topY) {
        root.scrollTo({ top: el.offsetTop - 16, behavior: e.killAnimations ? 'auto' : 'smooth' });
        setLastAction(`Jumped to ${id === 'c-automod' ? 'AutoModerator' : 'next root comment'}`);
        return;
      }
    }
    const first = rootCommentRefs.current.get(ids[0]);
    if (first) {
      root.scrollTo({ top: 0, behavior: e.killAnimations ? 'auto' : 'smooth' });
      setLastAction('Wrapped to top of thread');
    }
  }, [e.killAnimations]);

  // Unified keyboard handler matching generated script behavior
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      // Lightbox conflict guard: only advance lightbox, never feed card behind it
      if (lightboxPost) {
        if (ev.key === 'Escape') {
          setLightboxPost(null);
          return;
        }
        if (ev.key === k.galleryNext || ev.key === k.galleryPrev) {
          ev.preventDefault();
          stepGallery(lightboxPost, ev.key === k.galleryNext ? 1 : -1);
        }
        return;
      }

      if (viewMode === 'feed') {
        if (e.galleryArrowNav && hoveredPostId) {
          const hovered = visiblePosts.find((sp) => sp.id === hoveredPostId);
          if (hovered?.kind === 'gallery') {
            if (ev.key === k.galleryNext || ev.key === k.galleryPrev) {
              ev.preventDefault();
              stepGallery(hovered, ev.key === k.galleryNext ? 1 : -1);
              return;
            }
          }
        }

        if (e.feedKeyNavigation && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
          if (ev.key === k.nextPost || ev.key === k.prevPost) {
            ev.preventDefault();
            const delta = ev.key === k.nextPost ? 1 : -1;
            setFocusedIndex((cur) => {
              const next = Math.max(0, Math.min(visiblePosts.length - 1, cur + delta));
              const post = visiblePosts[next];
              if (post) {
                const el = postRefs.current.get(post.id);
                el?.scrollIntoView({ behavior: e.killAnimations ? 'auto' : 'smooth', block: 'center' });
                setLastAction(`Focused post ${next + 1}/${visiblePosts.length} (${formatKeyLabel(ev.key)})`);
              }
              return next;
            });
          } else if (ev.key === k.upvote || ev.key === k.downvote) {
            const post = visiblePosts[focusedIndex];
            if (!post) return;
            const target = ev.key === k.upvote ? 1 : -1;
            setVotes((prev) => ({ ...prev, [post.id]: prev[post.id] === target ? 0 : target }));
            setLastAction(`${target === 1 ? 'Upvoted' : 'Downvoted'} focused post`);
          } else if (ev.key === k.toggleMute) {
            ev.preventDefault();
            setMuted((m) => !m);
            setLastAction('Toggled global mute sync');
          } else if (ev.key === k.playPause && playingId) {
            ev.preventDefault();
            togglePlay(playingId);
          } else if (ev.key === k.openComments) {
            setViewMode('comments');
            setLastAction('Opened comments view');
          }
        }
      } else if (viewMode === 'comments' && e.commentFoldAndJump && ev.key === k.nextCommentThread) {
        ev.preventDefault();
        handleJumpNextRootComment();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    lightboxPost,
    viewMode,
    hoveredPostId,
    visiblePosts,
    focusedIndex,
    playingId,
    e.galleryArrowNav,
    e.feedKeyNavigation,
    e.killAnimations,
    e.commentFoldAndJump,
    k,
    stepGallery,
    togglePlay,
    handleJumpNextRootComment,
  ]);

  const handleCopyPostLink = async (post: SimPost) => {
    const outUrl = e.stripShareTrackers
      ? post.cleanUrl
      : e.stripTranslationParam
      ? post.shareUrl.replace(/&?tl=en/g, '')
      : post.shareUrl;
    try {
      await navigator.clipboard.writeText(outUrl);
    } catch {
      // Fallback silently inside sandboxed frames
    }
    setLastCopied({ url: outUrl, stripped: e.stripShareTrackers });
    setLastAction(
      e.stripShareTrackers
        ? 'Copied sanitized canonical URL (stripped /s/ & utm_)'
        : 'Copied raw share URL with tracking parameters'
    );
    onNotify(
      e.stripShareTrackers ? 'Copied clean link (trackers stripped)' : 'Copied raw share link',
      'ok'
    );
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage > currentPage && e.pruneOldPages) {
      setPrunedCount((c) => c + visiblePosts.length);
      if (e.releaseVideoMemory) {
        setPlayingSet(new Set());
        setHydratedMedia({});
      }
    }
    setCurrentPage(nextPage);
    setFocusedIndex(0);
    scrollRootRef.current?.scrollTo({ top: 0, behavior: e.killAnimations ? 'auto' : 'smooth' });
    setLastAction(`Moved to page ${nextPage} of ${totalPages}`);
  };

  const renderComment = (comment: SimComment): React.ReactNode => {
    const isAutoModCollapsed =
      comment.isAutoMod && e.collapseAutoMod && !autoModExpanded;
    const isDepthCollapsed =
      e.highlightOpAndChains &&
      p.commentDepthAutoCollapse > 0 &&
      comment.depth >= p.commentDepthAutoCollapse &&
      !collapsedComments.has(`open-${comment.id}`);
    const isManuallyCollapsed = collapsedComments.has(comment.id);

    const toggleFold = () => {
      if (comment.isAutoMod && e.collapseAutoMod) {
        setAutoModExpanded((s) => !s);
        return;
      }
      setCollapsedComments((prev) => {
        const next = new Set(prev);
        if (isDepthCollapsed) {
          next.add(`open-${comment.id}`);
        } else if (next.has(comment.id)) {
          next.delete(comment.id);
        } else {
          next.add(comment.id);
        }
        return next;
      });
    };

    const hidden = isAutoModCollapsed || isDepthCollapsed || isManuallyCollapsed;

    return (
      <div
        key={comment.id}
        ref={(el) => {
          if (comment.depth === 0) {
            if (el) rootCommentRefs.current.set(comment.id, el);
            else rootCommentRefs.current.delete(comment.id);
          }
        }}
        className={comment.depth > 0 ? 'pl-4 mt-3 border-l border-hairline' : 'py-4 border-b border-hairline'}
      >
        <button
          type="button"
          onClick={toggleFold}
          className="w-full flex items-center justify-between gap-3 text-left group"
        >
          <div className="flex items-center gap-2 text-xs min-w-0">
            {!e.stripAvatarsBanners && (
              <span className="w-5 h-5 rounded-full bg-raised border border-hairline-strong shrink-0 inline-flex items-center justify-center font-mono text-[10px] text-ink-secondary">
                {comment.author.slice(2, 3).toUpperCase() || 'A'}
              </span>
            )}
            <span className={`font-medium ${comment.isAutoMod ? 'text-warn' : 'text-ink'}`}>
              {comment.author}
            </span>
            {comment.isOp && (
              <span className="font-mono text-[11px] text-accent">OP</span>
            )}
            {comment.isPinned && (
              <span className="text-ink-muted">· Pinned</span>
            )}
            <span className="text-ink-muted tabular-nums">· {comment.score} pts</span>
            <span className="text-ink-muted">· {comment.timeAgo}</span>
          </div>
          <span className="text-[11px] font-mono text-ink-muted group-hover:text-ink whitespace-nowrap shrink-0">
            {hidden ? '[+ expand]' : '[– fold]'}
          </span>
        </button>

        {!hidden ? (
          <div className="mt-2">
            <p className="text-sm text-ink-secondary leading-relaxed max-w-[70ch]">
              {comment.body}
            </p>
            {comment.replies && comment.replies.length > 0 && (
              <div className="mt-2">
                {comment.replies.map((reply) => renderComment(reply))}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-1 text-xs text-ink-muted italic">
            {comment.isAutoMod
              ? 'AutoModerator sticky collapsed — click to inspect rules.'
              : isDepthCollapsed
              ? `Deep thread folded (depth ≥ ${p.commentDepthAutoCollapse}) — click to expand.`
              : 'Comment thread folded.'}
          </p>
        )}
      </div>
    );
  };

  const quickToggleItems: { id: ModuleId; label: string; group: string }[] = [
    { id: 'contentVisibility', label: 'Offscreen render skip', group: 'Speed' },
    { id: 'blockTelemetry', label: 'Silence telemetry', group: 'Speed' },
    { id: 'killAnimations', label: 'Kill blurs & animations', group: 'Speed' },
    { id: 'lazyMediaPlaceholders', label: 'Lazy Redgifs stubs', group: 'Speed' },
    { id: 'stripAvatarsBanners', label: 'Strip avatars & banners', group: 'Speed' },
    { id: 'pauseOnScroll', label: 'Pause on scroll past', group: 'Media' },
    { id: 'singlePlayerLock', label: 'Single-player lock', group: 'Media' },
    { id: 'preventRedgifsRedirect', label: 'Block Redgifs redirects', group: 'Media' },
    { id: 'paginationReplaceScroll', label: 'Pagination (no infinite)', group: 'Feed' },
    { id: 'galleryArrowNav', label: 'Gallery ← / → arrows', group: 'Keys' },
    { id: 'feedKeyNavigation', label: 'Feed keys (J/K/A/Z)', group: 'Keys' },
    { id: 'collapseAutoMod', label: 'Collapse AutoMod', group: 'Friction' },
    { id: 'bypassNsfwWalls', label: 'Bypass NSFW blur walls', group: 'Friction' },
    { id: 'commentFoldAndJump', label: 'Next-thread jump btn', group: 'Friction' },
    { id: 'hideAdsAndPromos', label: 'Hide promoted ads', group: 'Clutter' },
    { id: 'hideRightRailAndNags', label: 'Hide right sidebar', group: 'Clutter' },
    { id: 'expandReadingWidth', label: 'Widen reading column', group: 'Clutter' },
    { id: 'stripShareTrackers', label: 'Strip /s/ share trackers', group: 'Clutter' },
    { id: 'compactDensity', label: 'Compact density', group: 'Clutter' },
  ];

  const feedColumnStyle = e.expandReadingWidth
    ? { maxWidth: `${p.feedMaxWidthPx}px` }
    : { maxWidth: '680px' };

  return (
    <div className="flex flex-col h-[calc(100vh-57px)]">
      {/* Live Footprint Summary Strip */}
      <div className="shrink-0 border-b border-hairline bg-surface px-5 py-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 rounded-md bg-canvas border border-hairline">
            <button
              type="button"
              onClick={() => setViewMode('feed')}
              className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'feed' ? 'bg-raised text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Feed
            </button>
            <button
              type="button"
              onClick={() => setViewMode('comments')}
              className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'comments' ? 'bg-raised text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Comments & AutoMod
            </button>
          </div>
          <span className="hidden md:inline text-xs text-ink-muted font-mono truncate max-w-[300px]">
            {lastAction}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-ink-secondary">
          <span>
            DOM posts: <strong className="text-ink">{visiblePosts.length}</strong>
            {prunedCount > 0 && <span className="text-ok"> ({prunedCount} pruned)</span>}
          </span>
          <span aria-hidden="true" className="text-hairline-strong">·</span>
          <span>
            Players:{' '}
            <strong className={hydratedCount === 0 ? 'text-ok' : 'text-ink'}>
              {hydratedCount}/{mediaPostsInView.length}
            </strong>{' '}
            hydrated
          </span>
          <span aria-hidden="true" className="text-hairline-strong">·</span>
          <span>
            Ads hidden: <strong className="text-ink">{adsHiddenCount}</strong>
          </span>
          <span aria-hidden="true" className="text-hairline-strong">·</span>
          <span>
            Telemetry:{' '}
            <strong className={e.blockTelemetry ? 'text-ok' : 'text-warn'}>
              {e.blockTelemetry ? `${telemetryCount} dropped` : 'live'}
            </strong>
          </span>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex flex-col xl:flex-row">
        {/* Scrollable Sandboxed sh.reddit.com Feed */}
        <div
          ref={scrollRootRef}
          className="flex-1 min-w-0 overflow-y-auto bg-canvas relative px-4 sm:px-6 py-5"
        >
          {/* App promo nag banner when bypass is off */}
          {(!e.bypassNsfwWalls || !p.dismissAppNags) && (
            <div className="mx-auto mb-4 px-4 py-2.5 rounded-lg border border-warn/40 bg-warn/10 text-xs text-warn flex items-center justify-between gap-4" style={feedColumnStyle}>
              <span>“Open in the Reddit app for the best experience!” (nag banner active)</span>
              <span className="font-mono text-[11px] shrink-0">xpromo-app-selector</span>
            </div>
          )}

          {/* Sanitized URL feedback bar */}
          {lastCopied && (
            <div
              className="mx-auto mb-4 px-4 py-2 rounded-lg border border-hairline bg-surface flex items-center justify-between gap-3 text-xs"
              style={feedColumnStyle}
            >
              <div className="truncate font-mono text-ink-secondary">
                <span className={lastCopied.stripped ? 'text-ok mr-2' : 'text-warn mr-2'}>
                  {lastCopied.stripped ? 'Cleaned:' : 'Raw:'}
                </span>
                {lastCopied.url}
              </div>
              <button
                type="button"
                onClick={() => setLastCopied(null)}
                aria-label="Dismiss copied link preview"
                className="text-ink-muted hover:text-ink"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {viewMode === 'feed' ? (
            <div className="mx-auto flex gap-6 items-start justify-center">
              <div className="w-full min-w-0" style={feedColumnStyle}>
                {e.paginationReplaceScroll && (
                  <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-hairline text-xs text-ink-muted">
                    <span className="font-mono tabular-nums">
                      Page {currentPage} of {totalPages} · Pagination active (config: {p.pageSize}/page)
                    </span>
                    <div className="flex items-center gap-2">
                      <span>Demo slice:</span>
                      <select
                        value={simPageSize}
                        onChange={(ev) => {
                          setSimPageSize(Number(ev.target.value));
                          setCurrentPage(1);
                        }}
                        className="h-7 px-2 rounded bg-surface border border-hairline text-ink font-mono text-xs"
                      >
                        <option value={3}>3 / page</option>
                        <option value={4}>4 / page</option>
                        <option value={6}>6 / page</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className={e.compactDensity ? 'flex flex-col gap-2' : 'flex flex-col gap-4'}>
                  {visiblePosts.map((post, idx) => {
                    const isFocused = e.feedKeyNavigation && focusedIndex === idx;
                    const voteVal = votes[post.id] || 0;
                    const slideIdx = galleryIndex[post.id] || 0;
                    const isLazyStub =
                      (post.kind === 'redgifs' || post.kind === 'video') &&
                      e.lazyMediaPlaceholders &&
                      p.lazyLoadMode === 'click' &&
                      !hydratedMedia[post.id];
                    const isPlaying = playingSet.has(post.id);
                    const isSensitiveBlurred =
                      post.kind === 'sensitive' &&
                      !(e.bypassNsfwWalls && p.autoUnlockBlur) &&
                      !manualUnblur[post.id];

                    return (
                      <article
                        key={post.id}
                        ref={(el) => {
                          if (el) postRefs.current.set(post.id, el);
                          else postRefs.current.delete(post.id);
                        }}
                        onMouseEnter={() => setHoveredPostId(post.id)}
                        onClick={() => setFocusedIndex(idx)}
                        className={`rounded-lg border bg-surface ${
                          e.compactDensity ? 'p-3' : 'p-4'
                        } ${e.killAnimations ? '' : 'transition-colors'} ${
                          isFocused ? 'border-accent' : 'border-hairline hover:border-hairline-strong'
                        } ${post.kind === 'ad' ? 'bg-raised/40 border-dashed' : ''}`}
                      >
                        {/* Meta Header */}
                        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted mb-1.5">
                          <div className="flex items-center gap-1.5 min-w-0 truncate">
                            {!e.stripAvatarsBanners && (
                              <span className="w-4 h-4 rounded-full bg-raised border border-hairline-strong shrink-0" />
                            )}
                            <span className="font-medium text-ink-secondary">{post.subreddit}</span>
                            <span aria-hidden="true">·</span>
                            <span>{post.author}</span>
                            <span aria-hidden="true">·</span>
                            <span>{post.timeAgo}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[11px]">{post.domain}</span>
                          </div>
                          {post.kind === 'ad' && (
                            <span className="font-mono text-[11px] text-warn shrink-0">Promoted ad</span>
                          )}
                          {post.hasTranslationParam && !e.stripTranslationParam && (
                            <span className="font-mono text-[11px] text-warn shrink-0">?tl=en active</span>
                          )}
                        </div>

                        {/* Title */}
                        <h3
                          className={`font-semibold text-ink leading-snug ${
                            e.compactDensity ? 'text-sm' : 'text-base'
                          }`}
                        >
                          {post.title}
                        </h3>

                        {post.body && (
                          <p className="text-xs sm:text-sm text-ink-secondary mt-2 leading-relaxed max-w-[70ch]">
                            {post.body}
                          </p>
                        )}

                        {/* Multi-Image Gallery */}
                        {post.kind === 'gallery' && post.mediaSlides && (
                          <div className="mt-3 relative rounded-md overflow-hidden border border-hairline bg-canvas">
                            <img
                              src={post.mediaSlides[slideIdx].src}
                              alt={post.mediaSlides[slideIdx].caption}
                              referrerPolicy="no-referrer"
                              className="w-full aspect-video object-cover block"
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 py-2.5 flex items-center justify-between gap-2 text-xs text-white">
                              <span className="truncate font-mono text-[11px]">
                                {post.mediaSlides[slideIdx].caption}
                              </span>
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  setLightboxPost(post);
                                  setLastAction('Lightbox opened — arrow keys guarded against double-skip');
                                }}
                                className="flex items-center gap-1 px-2 py-1 rounded bg-black/60 border border-white/20 text-[11px] hover:border-accent whitespace-nowrap shrink-0"
                              >
                                <Maximize2 className="w-3 h-3" />
                                Lightbox
                              </button>
                            </div>
                            <button
                              type="button"
                              aria-label="Previous slide"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                stepGallery(post, -1);
                              }}
                              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/70 border border-white/20 text-white flex items-center justify-center hover:border-accent"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label="Next slide"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                stepGallery(post, 1);
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/70 border border-white/20 text-white flex items-center justify-center hover:border-accent"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {/* Redgifs / Native Video Player */}
                        {(post.kind === 'redgifs' || post.kind === 'video') && post.poster && (
                          <div
                            data-media-id={post.id}
                            ref={(el) => {
                              if (el) mediaRefs.current.set(post.id, el);
                              else mediaRefs.current.delete(post.id);
                            }}
                            className="mt-3 relative rounded-md overflow-hidden border border-hairline bg-canvas"
                          >
                            {isLazyStub ? (
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  togglePlay(post.id);
                                }}
                                className="w-full aspect-video relative flex flex-col items-center justify-center gap-2 bg-canvas hover:bg-raised/60 text-center p-6"
                              >
                                <Play className="w-8 h-8 text-accent" />
                                <div className="text-sm font-semibold text-ink">
                                  {post.kind === 'redgifs' ? 'Redgifs embed deferred (lazy stub)' : 'Video deferred (preload="none")'}
                                </div>
                                <div className="text-xs text-ink-muted">
                                  Zero iframe RAM or network bytes used · Click to load & play
                                </div>
                              </button>
                            ) : (
                              <>
                                <div
                                  className="relative cursor-pointer"
                                  onClick={(ev) => {
                                    ev.stopPropagation();
                                    if (post.kind === 'redgifs' && !e.preventRedgifsRedirect) {
                                      setLastAction('Redirect NOT blocked — would have opened redgifs.com tab');
                                      onNotify('Redirect would open redgifs.com tab (enable blocker)', 'warn');
                                    } else {
                                      togglePlay(post.id);
                                    }
                                  }}
                                >
                                  <img
                                    src={post.poster}
                                    alt={post.title}
                                    referrerPolicy="no-referrer"
                                    className={`w-full aspect-video object-cover block ${
                                      isPlaying ? 'brightness-100' : 'brightness-75'
                                    }`}
                                  />
                                  {/* Simulated watermark if pruneRedgifsUi is off */}
                                  {post.kind === 'redgifs' && !e.pruneRedgifsUi && (
                                    <div className="absolute top-2.5 left-2.5 px-2 py-1 rounded bg-black/75 text-[11px] text-white/90 font-mono">
                                      REDGIFS · @creator · Share
                                    </div>
                                  )}
                                  {post.kind === 'redgifs' && e.videoDownloadMenu && (
                                    <button
                                      type="button"
                                      onClick={(ev) => {
                                        ev.stopPropagation();
                                        onNotify('Download HD MP4 link ready (simulated)', 'ok');
                                        setLastAction('Triggered direct Redgifs HD download menu');
                                      }}
                                      className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded bg-black/75 border border-white/20 text-[11px] text-white flex items-center gap-1 hover:border-accent"
                                    >
                                      <Download className="w-3 h-3" />
                                      HD
                                    </button>
                                  )}
                                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-3 flex flex-col gap-2">
                                    <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-accent"
                                        style={{ width: `${progressMap[post.id] || 0}%` }}
                                      />
                                    </div>
                                    <div className="flex items-center justify-between gap-2 text-xs text-white">
                                      <div className="flex items-center gap-2.5">
                                        {isPlaying ? (
                                          <Pause className="w-4 h-4 text-ok" />
                                        ) : (
                                          <Play className="w-4 h-4 text-white" />
                                        )}
                                        <span className="font-mono text-[11px]">
                                          {isPlaying
                                            ? 'Playing'
                                            : pauseReason[post.id] || 'Paused'}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={(ev) => {
                                            ev.stopPropagation();
                                            setMuted((m) => !m);
                                          }}
                                          aria-label={muted ? 'Unmute' : 'Mute'}
                                          className="p-1 hover:text-accent"
                                        >
                                          {muted ? (
                                            <VolumeX className="w-4 h-4" />
                                          ) : (
                                            <Volume2 className="w-4 h-4" />
                                          )}
                                        </button>
                                        <input
                                          type="range"
                                          min={0}
                                          max={100}
                                          value={muted ? 0 : volume}
                                          onClick={(ev) => ev.stopPropagation()}
                                          onChange={(ev) => {
                                            const v = Number(ev.target.value);
                                            setVolume(v);
                                            setMuted(v === 0);
                                          }}
                                          className="w-16 accent-[#FF5E2B] cursor-pointer"
                                        />
                                        <span className="font-mono text-[11px] tabular-nums w-8 text-right">
                                          {muted ? '0%' : `${volume}%`}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        )}

                        {/* Sensitive Blur-Gate Post */}
                        {post.kind === 'sensitive' && post.poster && (
                          <div className="mt-3 relative rounded-md overflow-hidden border border-hairline bg-canvas">
                            <img
                              src={post.poster}
                              alt={post.title}
                              referrerPolicy="no-referrer"
                              className={`w-full aspect-video object-cover block ${
                                isSensitiveBlurred ? 'blur-xl scale-105 brightness-50' : ''
                              }`}
                            />
                            {isSensitiveBlurred && (
                              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 text-center">
                                <EyeOff className="w-6 h-6 text-warn" />
                                <div className="text-sm font-medium text-white">
                                  Mature / spoiler blur gate active
                                </div>
                                <button
                                  type="button"
                                  onClick={(ev) => {
                                    ev.stopPropagation();
                                    setManualUnblur((prev) => ({ ...prev, [post.id]: true }));
                                  }}
                                  className="px-3.5 py-1.5 rounded-md bg-white/15 border border-white/25 text-xs font-medium text-white hover:border-accent flex items-center gap-1.5"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  Reveal image
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Post Action Row */}
                        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label="Upvote"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                setVotes((prev) => ({
                                  ...prev,
                                  [post.id]: prev[post.id] === 1 ? 0 : 1,
                                }));
                              }}
                              className={`p-1 rounded hover:bg-raised ${voteVal === 1 ? 'text-accent' : ''}`}
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono tabular-nums text-ink-secondary">
                              {post.score + voteVal}
                            </span>
                            <button
                              type="button"
                              aria-label="Downvote"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                setVotes((prev) => ({
                                  ...prev,
                                  [post.id]: prev[post.id] === -1 ? 0 : -1,
                                }));
                              }}
                              className={`p-1 rounded hover:bg-raised ${voteVal === -1 ? 'text-warn' : ''}`}
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setViewMode('comments');
                            }}
                            className="flex items-center gap-1.5 hover:text-ink transition-colors"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span className="font-mono tabular-nums">{post.commentsCount}</span>
                            <span>comments</span>
                          </button>

                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              handleCopyPostLink(post);
                            }}
                            className="flex items-center gap-1.5 hover:text-ink transition-colors"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                            <span>Copy link</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Pagination Bar */}
                {e.paginationReplaceScroll && (
                  <div className="mt-6 flex items-center justify-between gap-3 p-4 rounded-lg border border-hairline bg-surface">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                      className="px-4 py-2 rounded-md bg-raised border border-hairline-strong text-xs font-medium text-ink disabled:opacity-40 hover:border-accent whitespace-nowrap"
                    >
                      Previous page
                    </button>
                    <span className="font-mono text-xs tabular-nums text-ink-secondary">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                      className="px-4 py-2 rounded-md bg-raised border border-hairline-strong text-xs font-medium text-ink disabled:opacity-40 hover:border-accent whitespace-nowrap"
                    >
                      Next page
                    </button>
                  </div>
                )}
              </div>

              {/* Optional Right-Rail Noise */}
              {!e.hideRightRailAndNags && (
                <aside className="hidden lg:block w-[220px] shrink-0 rounded-lg border border-hairline bg-surface p-4 text-xs text-ink-secondary space-y-3">
                  <div className="font-semibold text-ink">Sidebar widgets</div>
                  <p className="text-ink-muted leading-relaxed">
                    Trending games, recent communities, and promotional cards normally live here and trigger extra async fetches.
                  </p>
                  <div className="pt-2 border-t border-hairline text-ink-muted font-mono text-[11px]">
                    #right-sidebar-container
                  </div>
                </aside>
              )}
            </div>
          ) : (
            /* Comments View */
            <div className="mx-auto pb-16" style={feedColumnStyle}>
              <div className="mb-4 pb-4 border-b border-hairline">
                <div className="text-xs text-ink-muted mb-1">
                  r/webperf · u/frame_budget · 9h ago
                </div>
                <h2 className="text-xl font-bold text-ink">
                  Why sh.reddit.com eats 1.8 GB RAM after 20 minutes — and how content-visibility fixes scroll jank
                </h2>
              </div>

              <div>{SIM_COMMENTS.map((c) => renderComment(c))}</div>

              {e.commentFoldAndJump && (
                <button
                  type="button"
                  onClick={handleJumpNextRootComment}
                  className="sticky bottom-4 float-right mt-4 px-4 py-2.5 rounded-md bg-raised border border-accent text-xs font-semibold text-ink hover:bg-accent hover:text-white transition-colors whitespace-nowrap"
                >
                  Next Thread ↓ ({formatKeyLabel(k.nextCommentThread)})
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Quick-Toggle Sidebar */}
        <aside className="w-full xl:w-[290px] shrink-0 border-t xl:border-t-0 xl:border-l border-hairline bg-surface p-4 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold text-ink-secondary">Live toggle panel</h2>
            <span className="text-[11px] font-mono text-ink-muted">instant preview</span>
          </div>
          <div className="divide-y divide-hairline">
            {quickToggleItems.map((item) => {
              const on = e[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleModule(item.id)}
                  className="w-full flex items-center justify-between gap-2 py-2.5 text-left hover:bg-raised/40 px-1.5 rounded transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-ink truncate">{item.label}</div>
                    <div className="text-[11px] text-ink-muted">{item.group}</div>
                  </div>
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                      on ? 'bg-accent border-accent' : 'bg-canvas border-hairline-strong'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                        on ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Simulated Fullscreen Lightbox Modal (tests native conflict guard) */}
      {lightboxPost && lightboxPost.mediaSlides && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
          onClick={() => setLightboxPost(null)}
        >
          <div
            className="relative max-w-4xl w-full rounded-lg overflow-hidden border border-hairline-strong bg-canvas"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-hairline bg-surface">
              <span className="text-xs font-mono text-ink-secondary">
                Fullscreen Lightbox · Native arrow guard active (Esc to close)
              </span>
              <button
                type="button"
                onClick={() => setLightboxPost(null)}
                aria-label="Close lightbox"
                className="text-ink-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={lightboxPost.mediaSlides[galleryIndex[lightboxPost.id] || 0].src}
              alt={lightboxPost.mediaSlides[galleryIndex[lightboxPost.id] || 0].caption}
              referrerPolicy="no-referrer"
              className="w-full max-h-[70vh] object-contain bg-black"
            />
            <div className="px-4 py-3 flex items-center justify-between border-t border-hairline bg-surface text-xs text-ink-secondary">
              <span className="font-mono">
                {lightboxPost.mediaSlides[galleryIndex[lightboxPost.id] || 0].caption}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => stepGallery(lightboxPost, -1)}
                  className="px-3 py-1.5 rounded bg-raised border border-hairline-strong text-ink hover:border-accent"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => stepGallery(lightboxPost, 1)}
                  className="px-3 py-1.5 rounded bg-raised border border-hairline-strong text-ink hover:border-accent"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
