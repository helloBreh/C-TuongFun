'use client';

import React, { useId } from 'react';
import { PIECE_HANZI, type Color, type PieceType } from '@/engine';
import { PIECE_THEMES, type PieceThemeId } from '@/styles/themes';

export interface PieceSvgProps {
  readonly color: Color;
  readonly pieceType: PieceType;
  readonly isRevealed: boolean;
  readonly themeId: PieceThemeId;
  readonly isSelected?: boolean;
  readonly isInCheck?: boolean;
  readonly className?: string;
}

/** 24 góc xoay 15° tạo vòng Hồi văn (回文 / key-fret) khép kín 360° theo Ảnh 1 & 3 */
const MEANDER_ANGLES = Array.from({ length: 24 }, (_, idx) => idx * 15);

/** 8 cánh hoa ấn triện cho mặt sau của Quân Úp */
const SEAL_PETAL_ANGLES = Array.from({ length: 8 }, (_, idx) => idx * 45);

/**
 * SVG quân cờ chuẩn viewBox vuông 100x100 (tâm hình học khớp tuyệt đối 50%, 50% với giao điểm bàn cờ).
 */
export const PieceSvg = React.memo(function PieceSvg({
  color,
  pieceType,
  isRevealed,
  themeId,
  isSelected = false,
  isInCheck = false,
  className = '',
}: PieceSvgProps) {
  const uid = useId().replace(/:/g, '');
  const theme = PIECE_THEMES[themeId];
  const isRed = color === 'red';

  const faceMain = isRed ? theme.redFace : theme.blackFace;
  const faceDark = isRed ? theme.redFaceDark : theme.blackFaceDark;
  const bevelColor = isRed ? theme.redBevel : theme.blackBevel;
  const inkColor = isRed ? theme.redInk : theme.blackInk;
  const ringColor = isRed ? theme.ringColorRed : theme.ringColorBlack;

  const hanzi = PIECE_HANZI[color][pieceType];
  const faceGradId = `face-${uid}`;
  const rimGradId = `rim-${uid}`;
  const shadowId = `sh-${uid}`;

  const centerY = themeId === 'lacquer3d' ? 48 : themeId === 'jadeWood' ? 48.8 : 50;

  return (
    <svg
      viewBox="0 0 100 100"
      className={`select-none ${isInCheck ? 'rounded-full animate-check-pulse' : ''} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={faceGradId} cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor={faceMain} />
          <stop offset="100%" stopColor={faceDark} />
        </radialGradient>

        {themeId === 'jadeWood' && (
          <linearGradient id={rimGradId} x1="15%" y1="10%" x2="85%" y2="92%">
            <stop offset="0%" stopColor={theme.rimLight ?? '#DEB37B'} />
            <stop offset="55%" stopColor="#B68049" />
            <stop offset="100%" stopColor={theme.rimDark ?? '#774B22'} />
          </linearGradient>
        )}

        <radialGradient id={shadowId} cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor="rgba(0,0,0,0)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.22)" />
        </radialGradient>
      </defs>

      {/* Bóng đổ tĩnh gọn trong khung 100x100 (không lệch tâm, không dùng CSS filter nặng) */}
      <ellipse
        cx="50"
        cy={isSelected ? '54.2' : '52.8'}
        rx="45.2"
        ry={isSelected ? '44.5' : '45'}
        fill={isSelected ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.22)'}
      />

      {/* === 1. CỔ ĐIỂN TRUNG QUỐC — VIỀN HỒI VĂN (Ảnh 1 & 3) === */}
      {themeId === 'classicChinese' && (
        <g>
          <circle cx="50" cy={centerY} r="46.5" fill={faceMain} />
          <circle cx="50" cy={centerY} r="45.1" fill={ringColor} />
          <g fill="none" stroke={faceMain} strokeWidth="1.22" strokeLinecap="square">
            <circle cx="50" cy={centerY} r="44.7" strokeWidth="1.12" />
            <circle cx="50" cy={centerY} r="39" strokeWidth="1.12" />
            {MEANDER_ANGLES.map((angle) => (
              <path
                key={angle}
                d={`M 44.4 ${centerY - 39.8} H 54.6 V ${centerY - 44.4} H 46.3 V ${centerY - 41.4} H 52.2 V ${centerY - 43} H 48.2`}
                transform={`rotate(${angle} 50 ${centerY})`}
              />
            ))}
          </g>
          <circle cx="50" cy={centerY} r="37.5" fill={`url(#${faceGradId})`} />
        </g>
      )}

      {/* === 2. SƠN MÀI HIỆN ĐẠI 3D — VIỀN TRẮNG ĐƠN SẮC (Ảnh 5) === */}
      {themeId === 'lacquer3d' && (
        <g>
          <circle cx="50" cy="52.2" r="44.8" fill={bevelColor} />
          <circle cx="50" cy={centerY} r="44.8" fill={`url(#${faceGradId})`} />
          <circle
            cx="50"
            cy={centerY}
            r="44.1"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.2"
          />
          <g opacity="0.06" stroke="#FFFFFF" strokeWidth="0.9">
            <line x1="25" y1="14" x2="25" y2="80" />
            <line x1="36" y1="9" x2="36" y2="85" />
            <line x1="48" y1="8" x2="48" y2="86" />
            <line x1="60" y1="10" x2="60" y2="84" />
            <line x1="72" y1="15" x2="72" y2="79" />
          </g>
          <circle
            cx="50"
            cy={centerY}
            r="37.4"
            fill="none"
            stroke={ringColor}
            strokeWidth="2.7"
          />
        </g>
      )}

      {/* === 3. NGỌC BÍCH GỖ VIỀN 3D (Ảnh 4) === */}
      {themeId === 'jadeWood' && (
        <g>
          <circle cx="50" cy="51.8" r="45.2" fill={bevelColor} />
          <circle cx="50" cy={centerY} r="45.2" fill={`url(#${rimGradId})`} />
          <circle
            cx="50"
            cy={centerY}
            r="38.6"
            fill="none"
            stroke={ringColor}
            strokeWidth="1.8"
          />
          <circle cx="50" cy={centerY} r="37" fill={`url(#${faceGradId})`} />
          <circle cx="50" cy={centerY} r="37" fill={`url(#${shadowId})`} />
        </g>
      )}

      {/* === 4. GIẤY DÓ MỰC SON (DESIGN.md) === */}
      {themeId === 'paperInk' && (
        <g>
          <circle cx="50" cy="51.5" r="45.2" fill={bevelColor} />
          <circle cx="50" cy={centerY} r="45.2" fill={`url(#${faceGradId})`} />
          <circle cx="50" cy={centerY} r="41" fill="none" stroke={ringColor} strokeWidth="2.5" />
          <circle cx="50" cy={centerY} r="36.8" fill="none" stroke={ringColor} strokeWidth="1.1" />
        </g>
      )}

      {/* === NỘI DUNG MẶT QUÂN === */}
      {isRevealed ? (
        <text
          x="50"
          y={centerY + 1.5}
          textAnchor="middle"
          dominantBaseline="central"
          fill={inkColor}
          fontSize="47"
          fontWeight="700"
          className="font-piece"
        >
          {hanzi}
        </text>
      ) : (
        <g>
          <circle
            cx="50"
            cy={centerY}
            r="27.8"
            fill="none"
            stroke={inkColor}
            strokeWidth="1.4"
            strokeDasharray="4 3"
            opacity="0.55"
          />
          <g fill="none" stroke={inkColor} strokeWidth="1.3" opacity="0.45">
            {SEAL_PETAL_ANGLES.map((angle) => (
              <path
                key={angle}
                d={`M 50 ${centerY - 23.5} Q 54 ${centerY - 14.5} 50 ${centerY - 9.5} Q 46 ${centerY - 14.5} 50 ${centerY - 23.5} Z`}
                transform={`rotate(${angle} 50 ${centerY})`}
              />
            ))}
          </g>
          <circle
            cx="50"
            cy={centerY}
            r="14.2"
            fill={faceDark}
            stroke={inkColor}
            strokeWidth="1.6"
            opacity="0.92"
          />
          <text
            x="50"
            y={centerY + 1}
            textAnchor="middle"
            dominantBaseline="central"
            fill={inkColor}
            fontSize="20.5"
            fontWeight="700"
            className="font-display"
            opacity="0.95"
          >
            ?
          </text>
        </g>
      )}
    </svg>
  );
});

export interface FlippingPieceProps {
  readonly color: Color;
  readonly pieceType: PieceType;
  readonly isRevealed: boolean;
  readonly themeId: PieceThemeId;
  readonly isSelected: boolean;
  readonly isInCheck: boolean;
  readonly justRevealed: boolean;
  readonly shakeSeq?: number;
}

/**
 * Quân cờ tối ưu GPU 1-SVG (giảm 50% node DOM so với 2-mặt preserve-3d, không bị nhòe chữ hay xuyên mặt sau trên Android WebView):
 * - Khi quân đang úp: truyền pieceType="P" cố định nên actualType tuyệt đối không xuất hiện trong DOM.
 * - Khi vừa lật (justRevealed): chạy keyframe lật 3D mượt mà + tỏa hào quang vàng.
 * - Khi người chơi bấm thử nước phạm luật (shakeSeq): rung nhẹ báo hiệu trực quan.
 */
export const FlippingPiece = React.memo(function FlippingPiece({
  color,
  pieceType,
  isRevealed,
  themeId,
  isSelected,
  isInCheck,
  justRevealed,
  shakeSeq = 0,
}: FlippingPieceProps) {
  return (
    <div
      key={shakeSeq > 0 ? `shake-${shakeSeq}` : undefined}
      className={`relative h-full w-full transition-transform duration-200 ease-spring-fast ${
        isSelected ? '-translate-y-[4%] scale-[1.09]' : ''
      } ${shakeSeq > 0 ? 'animate-illegal-shake' : ''}`}
    >
      {justRevealed && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[-6%] rounded-full border-[3px] border-tertiary animate-reveal-shimmer"
        />
      )}

      {isSelected && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[-3px] rounded-full ring-[3px] ring-tertiary"
        />
      )}

      <div className={`h-full w-full ${justRevealed ? 'animate-piece-flip-3d' : ''}`}>
        <PieceSvg
          color={color}
          pieceType={isRevealed ? pieceType : 'P'}
          isRevealed={isRevealed}
          themeId={themeId}
          isSelected={isSelected}
          isInCheck={isInCheck}
          className="h-full w-full"
        />
      </div>
    </div>
  );
});
