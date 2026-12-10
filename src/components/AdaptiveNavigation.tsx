'use client';

import React, { useEffect } from 'react';
import { VI } from '@/i18n/vi';
import { AppIcon, ScallopedCookieBadge, type AppIconName } from './ExpressiveShapes';
import { M3Button, useM3Ripple } from './M3Button';

export type ActiveDestination = 'play' | 'match' | 'assistant';

export interface AdaptiveNavigationProps {
  readonly activeDestination: ActiveDestination;
  readonly drawerOpen: boolean;
  readonly zenMode: boolean;
  readonly isDark: boolean;
  readonly moveCount: number;
  readonly onSelectDestination: (dest: ActiveDestination) => void;
  readonly onToggleDrawer: () => void;
  readonly onCloseDrawer: () => void;
  readonly onNewGame: () => void;
  readonly onOpenThemes: () => void;
  readonly onOpenRules: () => void;
  readonly onToggleDark: () => void;
}

interface NavItemConfig {
  readonly id: ActiveDestination;
  readonly label: string;
  readonly icon: AppIconName;
  readonly badge?: string;
}

function RailDestButton({
  item,
  active,
  expanded,
  onClick,
  testId,
}: {
  readonly item: NavItemConfig;
  readonly active: boolean;
  readonly expanded: boolean;
  readonly onClick: () => void;
  readonly testId: string;
}) {
  const { triggerRipple, rippleLayer } = useM3Ripple();
  return (
    <button
      type="button"
      data-testid={testId}
      onPointerDown={triggerRipple}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`group m3-press-morph flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary ${
        expanded
          ? `h-12 w-full justify-between rounded-full px-4 text-sm font-semibold ${
              active
                ? 'bg-secondary-container text-on-secondary-container'
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`
          : 'flex-col gap-1 rounded-2xl px-1 py-1'
      }`}
    >
      {rippleLayer}
      <span
        className={`relative z-10 flex items-center justify-center transition-all duration-200 ease-spring-fast ${
          expanded
            ? 'gap-3'
            : `h-8 w-14 rounded-full ${
                active
                  ? 'bg-secondary-container text-on-secondary-container scale-105'
                  : 'text-on-surface-variant group-hover:bg-surface-container-high'
              }`
        }`}
      >
        <AppIcon name={item.icon} className="h-5 w-5 shrink-0" />
        {expanded && <span className="truncate">{item.label}</span>}
        {!expanded && item.badge && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-tertiary px-1 text-[10px] font-bold tabular-nums text-on-tertiary">
            {item.badge}
          </span>
        )}
      </span>

      {!expanded && (
        <span
          className={`relative z-10 text-[11px] font-semibold ${
            active ? 'text-on-surface' : 'text-muted'
          }`}
        >
          {item.label}
        </span>
      )}

      {expanded && item.badge && (
        <span className="relative z-10 rounded-full bg-tertiary-container px-2 py-0.5 text-[11px] font-bold tabular-nums text-on-tertiary-container">
          {item.badge}
        </span>
      )}
    </button>
  );
}

/**
 * Hệ thống điều hướng thích ứng chuẩn Google Material 3 Large Screen (không gây giật reflow!):
 * - Compact (< 600px): Bottom Navigation Bar có Ink Ripple + pill trượt.
 * - Medium / Expanded / Large (600–1599px): Leading Rail cố định 84px + Modal Expressive Drawer trượt GPU khi bấm mở rộng.
 * - Extra-Large (>= 1600px): Expanded Rail 220px hiển thị sẵn nhãn đầy đủ.
 */
export function AdaptiveNavigation({
  activeDestination,
  drawerOpen,
  zenMode,
  isDark,
  moveCount,
  onSelectDestination,
  onToggleDrawer,
  onCloseDrawer,
  onNewGame,
  onOpenThemes,
  onOpenRules,
  onToggleDark,
}: AdaptiveNavigationProps) {
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, onCloseDrawer]);

  const destinations: readonly NavItemConfig[] = [
    {
      id: 'play',
      label: zenMode ? VI.controls.zenFocusOff : VI.nav.play,
      icon: zenMode ? 'focus' : 'board',
    },
    {
      id: 'match',
      label: VI.nav.match,
      icon: 'match',
      badge: moveCount > 0 ? String(moveCount) : undefined,
    },
    { id: 'assistant', label: VI.nav.assistant, icon: 'chat' },
  ];

  const renderRailContent = (expanded: boolean, isModalDrawer = false) => (
    <div
      className={`flex h-full flex-col justify-between py-4 ${
        expanded ? 'w-full px-3' : 'w-full items-center px-2'
      }`}
    >
      <div className={`flex flex-col gap-3 ${expanded ? 'w-full' : 'items-center'}`}>
        {/* Header Rail */}
        <div
          className={`flex items-center ${
            expanded ? 'justify-between px-2' : 'flex-col gap-2.5'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <ScallopedCookieBadge className="h-10 w-10 shrink-0" fillClass="fill-primary">
              <span className="font-piece text-base font-bold text-on-primary">帥</span>
            </ScallopedCookieBadge>
            {expanded && (
              <div className="min-w-0">
                <div className="truncate font-display text-base font-bold leading-tight text-on-surface">
                  {VI.app.title}
                </div>
                <div className="truncate text-[11px] font-medium text-muted">
                  CoTuongUp
                </div>
              </div>
            )}
          </div>

          {!expanded ? (
            <M3Button
              variant="ghost"
              onClick={onToggleDrawer}
              aria-label={VI.controls.expandRail}
              title={VI.controls.expandRail}
              data-testid="rail-expand-btn"
              className="h-10 w-10 rounded-full"
            >
              <AppIcon name="menu" className="h-5 w-5" />
            </M3Button>
          ) : isModalDrawer ? (
            <M3Button
              variant="ghost"
              onClick={onCloseDrawer}
              aria-label={VI.controls.collapseRail}
              title={VI.controls.collapseRail}
              className="h-10 w-10 rounded-full"
            >
              <AppIcon name="menuOpen" className="h-5 w-5" />
            </M3Button>
          ) : null}
        </div>

        {/* M3 Expressive FAB: Ván mới */}
        <M3Button
          variant="tonal"
          onClick={() => {
            onNewGame();
            if (isModalDrawer) onCloseDrawer();
          }}
          title={VI.controls.newGame}
          className={`mt-1 gap-2.5 font-bold shadow-m3-fab ${
            expanded ? 'h-14 w-full rounded-[18px] px-4 text-sm' : 'h-14 w-14 rounded-[18px]'
          }`}
        >
          <AppIcon name="plus" className="h-5 w-5 shrink-0" />
          {expanded && <span className="truncate">{VI.controls.newGame}</span>}
        </M3Button>

        {/* Danh sách điểm đến */}
        <div className={`mt-2 flex flex-col gap-1.5 ${expanded ? 'w-full' : 'items-center'}`}>
          {destinations.map((item) => (
            <RailDestButton
              key={item.id}
              item={item}
              active={
                item.id === 'play'
                  ? zenMode || activeDestination === 'play'
                  : !zenMode && activeDestination === item.id
              }
              expanded={expanded}
              testId={isModalDrawer ? `drawer-nav-${item.id}` : `rail-nav-${item.id}`}
              onClick={() => {
                onSelectDestination(item.id);
                if (isModalDrawer) onCloseDrawer();
              }}
            />
          ))}
        </div>
      </div>

      {/* Chân Rail */}
      <div
        className={`flex flex-col gap-1.5 border-t border-outline-variant/40 pt-3 ${
          expanded ? 'w-full' : 'items-center'
        }`}
      >
        <M3Button
          variant="ghost"
          onClick={() => {
            onOpenThemes();
            if (isModalDrawer) onCloseDrawer();
          }}
          title={VI.nav.themes}
          className={`rounded-full ${
            expanded ? 'h-11 w-full justify-start gap-3 px-4 text-xs font-semibold' : 'h-11 w-11'
          }`}
        >
          <AppIcon name="palette" className="h-5 w-5 shrink-0" />
          {expanded && <span>{VI.nav.themes}</span>}
        </M3Button>

        <M3Button
          variant="ghost"
          onClick={() => {
            onOpenRules();
            if (isModalDrawer) onCloseDrawer();
          }}
          title={VI.nav.rules}
          className={`rounded-full ${
            expanded ? 'h-11 w-full justify-start gap-3 px-4 text-xs font-semibold' : 'h-11 w-11'
          }`}
        >
          <AppIcon name="rules" className="h-5 w-5 shrink-0" />
          {expanded && <span>{VI.nav.rules}</span>}
        </M3Button>

        <M3Button
          variant="surface"
          onClick={onToggleDark}
          data-testid={isModalDrawer ? 'drawer-color-mode-btn' : 'toggle-color-mode-btn'}
          title={isDark ? VI.controls.lightMode : VI.controls.darkMode}
          className={`rounded-full ${
            expanded ? 'h-11 w-full justify-start gap-3 px-4 text-xs font-semibold' : 'h-11 w-11'
          }`}
        >
          <span className="inline-flex transition-transform duration-300 ease-spring-fast">
            <AppIcon name={isDark ? 'sun' : 'moon'} className="h-5 w-5 shrink-0 text-tertiary" />
          </span>
          {expanded && <span>{isDark ? VI.controls.lightMode : VI.controls.darkMode}</span>}
        </M3Button>
      </div>
    </div>
  );

  return (
    <>
      {/* === MEDIUM -> LARGE (600–1599px): Leading Rail 84px cố định (không bao giờ giật reflow!) === */}
      <nav
        aria-label="Điều hướng chính"
        className="hidden h-dvh w-[84px] shrink-0 flex-col bg-surface-container-low m3-medium:flex m3-xlarge:hidden"
      >
        {renderRailContent(false)}
      </nav>

      {/* === EXTRA-LARGE (>= 1600px): Expanded Rail 220px cố định === */}
      <nav
        aria-label="Điều hướng chính mở rộng"
        className="hidden h-dvh w-[220px] shrink-0 flex-col bg-surface-container-low m3-xlarge:flex"
      >
        {renderRailContent(true)}
      </nav>

      {/* === MODAL EXPRESSIVE DRAWER trượt mượt trên GPU (khi bấm mở rộng Rail ở 600–1599px) === */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex m3-xlarge:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng mở rộng"
        >
          <div
            onClick={onCloseDrawer}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px] animate-backdrop-in"
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-[256px] rounded-r-[28px] bg-surface-container-high shadow-m3-toolbar animate-drawer-in">
            {renderRailContent(true, true)}
          </div>
        </div>
      )}

      {/* === COMPACT (< 600px): BOTTOM NAVIGATION BAR === */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-40 flex h-[68px] items-center justify-around border-t border-outline-variant/40 bg-surface-container/95 px-2 backdrop-blur-md m3-medium:hidden"
      >
        {destinations.map((item) => {
          const active = activeDestination === item.id;
          return (
            <M3Button
              key={item.id}
              variant="ghost"
              onClick={() => onSelectDestination(item.id)}
              className="min-w-[68px] flex-col gap-1 rounded-2xl py-1"
            >
              <span
                className={`relative flex h-8 w-16 items-center justify-center rounded-full transition-all duration-200 ease-spring-fast ${
                  active
                    ? 'scale-105 bg-secondary-container text-on-secondary-container'
                    : 'text-on-surface-variant'
                }`}
              >
                <AppIcon name={item.icon} className="h-5 w-5" />
                {item.badge && (
                  <span className="absolute right-2.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-tertiary px-1 text-[10px] font-bold tabular-nums text-on-tertiary">
                    {item.badge}
                  </span>
                )}
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  active ? 'text-on-surface' : 'text-muted'
                }`}
              >
                {item.label}
              </span>
            </M3Button>
          );
        })}

        <M3Button
          variant="ghost"
          onClick={onOpenThemes}
          className="min-w-[68px] flex-col gap-1 rounded-2xl py-1 text-on-surface-variant"
        >
          <span className="flex h-8 w-16 items-center justify-center rounded-full">
            <AppIcon name="palette" className="h-5 w-5" />
          </span>
          <span className="text-[11px] font-semibold text-muted">{VI.nav.themes}</span>
        </M3Button>
      </nav>
    </>
  );
}
