'use client';

import React from 'react';
import { VI } from '@/i18n/vi';
import { AppIcon, ScallopedCookieBadge, type AppIconName } from './ExpressiveShapes';

export type ActiveDestination = 'play' | 'match' | 'assistant';

export interface AdaptiveNavigationProps {
  readonly activeDestination: ActiveDestination;
  readonly railExpanded: boolean;
  readonly isDark: boolean;
  readonly moveCount: number;
  readonly onSelectDestination: (dest: ActiveDestination) => void;
  readonly onToggleRailExpanded: () => void;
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

/**
 * Hệ thống điều hướng thích ứng chuẩn Google Material 3 Large Screen:
 * - Compact (< 600px): Bottom Navigation Bar cố định đáy màn hình (pill active indicator)
 * - Medium / Expanded / Large (600px - 1599px): Leading Navigation Rail 84px, mở rộng 224px khi bấm
 * - Extra-Large (>= 1600px): Expanded Navigation Rail 224px mặc định với nhãn đầy đủ
 */
export function AdaptiveNavigation({
  activeDestination,
  railExpanded,
  isDark,
  moveCount,
  onSelectDestination,
  onToggleRailExpanded,
  onNewGame,
  onOpenThemes,
  onOpenRules,
  onToggleDark,
}: AdaptiveNavigationProps) {
  const destinations: readonly NavItemConfig[] = [
    { id: 'play', label: VI.nav.play, icon: 'board' },
    {
      id: 'match',
      label: VI.nav.match,
      icon: 'match',
      badge: moveCount > 0 ? String(moveCount) : undefined,
    },
    { id: 'assistant', label: VI.nav.assistant, icon: 'chat' },
  ];

  return (
    <>
      {/* === MEDIUM / EXPANDED / LARGE / EXTRA-LARGE: LEADING NAVIGATION RAIL === */}
      <nav
        aria-label="Điều hướng chính"
        className={`hidden m3-medium:flex shrink-0 flex-col justify-between bg-surface-container-low py-4 transition-[width] duration-300 ease-spring-default ${
          railExpanded ? 'w-[224px] px-3' : 'w-[84px] items-center px-2'
        }`}
      >
        <div className={`flex flex-col gap-3 ${railExpanded ? 'w-full' : 'items-center'}`}>
          {/* Nút mở rộng / thu gọn Rail + Logo Scalloped Cookie */}
          <div
            className={`flex items-center ${
              railExpanded ? 'justify-between px-2' : 'flex-col gap-2.5'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <ScallopedCookieBadge className="h-10 w-10 shrink-0" fillClass="fill-primary">
                <span className="font-piece text-base font-bold text-on-primary">帥</span>
              </ScallopedCookieBadge>
              {railExpanded && (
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

            <button
              type="button"
              onClick={onToggleRailExpanded}
              aria-label={railExpanded ? VI.controls.collapseRail : VI.controls.expandRail}
              title={railExpanded ? VI.controls.collapseRail : VI.controls.expandRail}
              className="m3-press-morph flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-highest focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary"
            >
              <AppIcon name={railExpanded ? 'menuOpen' : 'menu'} className="h-5 w-5" />
            </button>
          </div>

          {/* M3 Expressive FAB trên đầu Rail: Ván mới */}
          <button
            type="button"
            onClick={onNewGame}
            title={VI.controls.newGame}
            className={`m3-press-morph mt-1 flex items-center justify-center gap-2.5 bg-primary-container font-semibold text-on-primary-container shadow-m3-fab hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary ${
              railExpanded
                ? 'h-14 w-full rounded-[18px] px-4 text-sm'
                : 'h-14 w-14 rounded-[18px]'
            }`}
          >
            <AppIcon name="plus" className="h-5 w-5 shrink-0" />
            {railExpanded && <span className="truncate">{VI.controls.newGame}</span>}
          </button>

          {/* Danh sách điểm đến chính (Active Pill Indicator) */}
          <div className={`mt-2 flex flex-col gap-1.5 ${railExpanded ? 'w-full' : 'items-center'}`}>
            {destinations.map((item) => {
              const active = activeDestination === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectDestination(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`group m3-press-morph flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary ${
                    railExpanded
                      ? `h-12 w-full justify-between rounded-full px-4 text-sm font-semibold ${
                          active
                            ? 'bg-secondary-container text-on-secondary-container'
                            : 'text-on-surface-variant hover:bg-surface-container-high'
                        }`
                      : 'flex-col gap-1 rounded-2xl py-1'
                  }`}
                >
                  <span
                    className={`relative flex items-center justify-center transition-all duration-200 ease-spring-fast ${
                      railExpanded
                        ? 'gap-3'
                        : `h-8 w-14 rounded-full ${
                            active
                              ? 'bg-secondary-container text-on-secondary-container'
                              : 'text-on-surface-variant group-hover:bg-surface-container-high'
                          }`
                    }`}
                  >
                    <AppIcon name={item.icon} className="h-5 w-5 shrink-0" />
                    {railExpanded && <span className="truncate">{item.label}</span>}
                    {!railExpanded && item.badge && (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-tertiary px-1 text-[10px] font-bold tabular-nums text-on-tertiary">
                        {item.badge}
                      </span>
                    )}
                  </span>

                  {!railExpanded && (
                    <span
                      className={`text-[11px] font-semibold ${
                        active ? 'text-on-surface' : 'text-muted'
                      }`}
                    >
                      {item.label}
                    </span>
                  )}

                  {railExpanded && item.badge && (
                    <span className="rounded-full bg-tertiary-container px-2 py-0.5 text-[11px] font-bold tabular-nums text-on-tertiary-container">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Nhóm công cụ phụ ở chân Navigation Rail (Giao diện, Luật chơi, Sáng/Tối) */}
        <div
          className={`flex flex-col gap-1.5 border-t border-outline-variant/40 pt-3 ${
            railExpanded ? 'w-full' : 'items-center'
          }`}
        >
          <button
            type="button"
            onClick={onOpenThemes}
            title={VI.nav.themes}
            className={`m3-press-morph flex items-center rounded-full text-on-surface-variant hover:bg-surface-container-high focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary ${
              railExpanded ? 'h-11 w-full gap-3 px-4 text-xs font-semibold' : 'h-11 w-11 justify-center'
            }`}
          >
            <AppIcon name="palette" className="h-5 w-5 shrink-0" />
            {railExpanded && <span>{VI.nav.themes}</span>}
          </button>

          <button
            type="button"
            onClick={onOpenRules}
            title={VI.nav.rules}
            className={`m3-press-morph flex items-center rounded-full text-on-surface-variant hover:bg-surface-container-high focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary ${
              railExpanded ? 'h-11 w-full gap-3 px-4 text-xs font-semibold' : 'h-11 w-11 justify-center'
            }`}
          >
            <AppIcon name="rules" className="h-5 w-5 shrink-0" />
            {railExpanded && <span>{VI.nav.rules}</span>}
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            data-testid="toggle-color-mode-btn"
            title={isDark ? VI.controls.lightMode : VI.controls.darkMode}
            className={`m3-press-morph flex items-center rounded-full bg-surface-container text-on-surface-variant hover:bg-surface-container-highest focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary ${
              railExpanded ? 'h-11 w-full gap-3 px-4 text-xs font-semibold' : 'h-11 w-11 justify-center'
            }`}
          >
            <AppIcon name={isDark ? 'sun' : 'moon'} className="h-5 w-5 shrink-0 text-tertiary" />
            {railExpanded && (
              <span>{isDark ? VI.controls.lightMode : VI.controls.darkMode}</span>
            )}
          </button>
        </div>
      </nav>

      {/* === COMPACT (< 600px): BOTTOM NAVIGATION BAR CHUẨN M3 === */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-40 flex h-[68px] items-center justify-around border-t border-outline-variant/40 bg-surface-container/95 px-2 backdrop-blur-md m3-medium:hidden"
      >
        {destinations.map((item) => {
          const active = activeDestination === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectDestination(item.id)}
              className="m3-press-morph flex min-w-[68px] flex-col items-center justify-center gap-1 py-1 focus:outline-none"
            >
              <span
                className={`relative flex h-8 w-16 items-center justify-center rounded-full transition-colors duration-200 ${
                  active
                    ? 'bg-secondary-container text-on-secondary-container'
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
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenThemes}
          className="m3-press-morph flex min-w-[68px] flex-col items-center justify-center gap-1 py-1 text-on-surface-variant focus:outline-none"
        >
          <span className="flex h-8 w-16 items-center justify-center rounded-full">
            <AppIcon name="palette" className="h-5 w-5" />
          </span>
          <span className="text-[11px] font-semibold text-muted">{VI.nav.themes}</span>
        </button>
      </nav>
    </>
  );
}
