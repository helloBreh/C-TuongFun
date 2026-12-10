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
 * SVG quân cờ tối ưu hiệu năng 60fps:
 * - Bóng đổ được vẽ trực tiếp bằng <ellipse> nhẹ bên trong SVG thay vì CSS filter drop-shadow đắt đỏ.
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

  const centerY = themeId === 'lacquer3d' ? 47.5 : themeId === 'jadeWood' ? 48.5 : 49.5;

  return (
    <svg
      viewBox="0 0 100 104"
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

      {/* Bóng đổ tĩnh siêu nhẹ dựng trong SVG (không gây giật GPU khi có 32 quân trên bàn) */}
      <ellipse
        cx="50"
        cy={isSelected ? '58.5' : '55'}
        rx={isSelected ? '45' : '45.5'}
        ry={isSelected ? '43' : '44'}
        fill={isSelected ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.22)'}
      />

      {/* === 1. CỔ ĐIỂN TRUNG QUỐC — VIỀN HỒI VĂN (Ảnh 1 & 3) === */}
      {themeId === 'classicChinese' && (
        <g>
          <circle cx="50" cy={centerY} r="47.2" fill={faceMain} />
          <circle cx="50" cy={centerY} r="45.8" fill={ringColor} />
          <g fill="none" stroke={faceMain} strokeWidth="1.25" strokeLinecap="square">
            <circle cx="50" cy={centerY} r="45.4" strokeWidth="1.15" />
            <circle cx="50" cy={centerY} r="39.5" strokeWidth="1.15" />
            {MEANDER_ANGLES.map((angle) => (
              <path
                key={angle}
                d={`M 44.3 ${centerY - 40.3} H 54.7 V ${centerY - 45.1} H 46.2 V ${centerY - 42} H 52.3 V ${centerY - 43.6} H 48.2`}
                transform={`rotate(${angle} 50 ${centerY})`}
              />
            ))}
          </g>
          <circle cx="50" cy={centerY} r="38" fill={`url(#${faceGradId})`} />
        </g>
      )}

      {/* === 2. SƠN MÀI HIỆN ĐẠI 3D — VIỀN TRẮNG ĐƠN SẮC (Ảnh 5) === */}
      {themeId === 'lacquer3d' && (
        <g>
          <circle cx="50" cy="53" r="45.2" fill={bevelColor} />
          <circle cx="50" cy={centerY} r="45.2" fill={`url(#${faceGradId})`} />
          <circle
            cx="50"
            cy={centerY}
            r="44.5"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.2"
          />
          <g opacity="0.06" stroke="#FFFFFF" strokeWidth="0.9">
            <line x1="25" y1="14" x2="25" y2="81" />
            <line x1="36" y1="9" x2="36" y2="86" />
            <line x1="48" y1="8" x2="48" y2="87" />
            <line x1="60" y1="10" x2="60" y2="85" />
            <line x1="72" y1="15" x2="72" y2="80" />
          </g>
          <circle
            cx="50"
            cy={centerY}
            r="37.8"
            fill="none"
            stroke={ringColor}
            strokeWidth="2.8"
          />
        </g>
      )}

      {/* === 3. NGỌC BÍCH GỖ VIỀN 3D (Ảnh 4) === */}
      {themeId === 'jadeWood' && (
        <g>
          <circle cx="50" cy="52.4" r="45.8" fill={bevelColor} />
          <circle cx="50" cy={centerY} r="45.8" fill={`url(#${rimGradId})`} />
          <circle
            cx="50"
            cy={centerY}
            r="39"
            fill="none"
            stroke={ringColor}
            strokeWidth="1.8"
          />
          <circle cx="50" cy={centerY} r="37.4" fill={`url(#${faceGradId})`} />
          <circle cx="50" cy={centerY} r="37.4" fill={`url(#${shadowId})`} />
        </g>
      )}

      {/* === 4. GIẤY DÓ MỰC SON (DESIGN.md) === */}
      {themeId === 'paperInk' && (
        <g>
          <circle cx="50" cy="51.8" r="45.8" fill={bevelColor} />
          <circle cx="50" cy={centerY} r="45.8" fill={`url(#${faceGradId})`} />
          <circle cx="50" cy={centerY} r="41.5" fill="none" stroke={ringColor} strokeWidth="2.6" />
          <circle cx="50" cy={centerY} r="37.3" fill="none" stroke={ringColor} strokeWidth="1.1" />
        </g>
      )}

      {/* === NỘI DUNG MẶT QUÂN === */}
      {isRevealed ? (
        <text
          x="50"
          y={centerY + 2}
          textAnchor="middle"
          dominantBaseline="central"
          fill={inkColor}
          fontSize="48"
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
            r="28.2"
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
                d={`M 50 ${centerY - 24} Q 54 ${centerY - 15} 50 ${centerY - 10} Q 46 ${centerY - 15} 50 ${centerY - 24} Z`}
                transform={`rotate(${angle} 50 ${centerY})`}
              />
            ))}
          </g>
          <circle
            cx="50"
            cy={centerY}
            r="14.5"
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
            fontSize="21"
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
}

/**
 * Thẻ quân cờ 3D 2 mặt thực thụ (transform-style: preserve-3d):
 * - Khi quân đang úp: xoay 180° chỉ hiển thị mặt sau (không đưa chữ Hán thật vào DOM -> chống lộ bài).
 * - Ngay khi quân di chuyển lần đầu: xoay mượt 180° -> 0° theo spring + tỏa vầng sáng vàng lật quân!
 */
export const FlippingPiece = React.memo(function FlippingPiece({
  color,
  pieceType,
  isRevealed,
  themeId,
  isSelected,
  isInCheck,
  justRevealed,
}: FlippingPieceProps) {
  return (
    <div
      className={`piece-3d-scene relative h-full w-full transition-transform duration-200 ease-spring-fast ${
        isSelected ? '-translate-y-[4%] scale-[1.09]' : ''
      }`}
    >
      {/* Vầng sáng vàng tỏa khi quân úp vừa lật */}
      {justRevealed && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[-6%] rounded-full border-[3px] border-tertiary animate-reveal-shimmer"
        />
      )}

      {/* Vòng highlight quân đang chọn */}
      {isSelected && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[-3px] rounded-full ring-[3px] ring-tertiary"
        />
      )}

      <div
        className="piece-3d-card"
        style={{
          transform: isRevealed ? 'rotateY(0deg)' : 'rotateY(180deg)',
        }}
      >
        {/* Mặt ngửa (chỉ render chữ Hán thật khi isRevealed === true) */}
        <div className="piece-3d-face">
          {isRevealed && (
            <PieceSvg
              color={color}
              pieceType={pieceType}
              isRevealed={true}
              themeId={themeId}
              isSelected={isSelected}
              isInCheck={isInCheck}
              className="h-full w-full"
            />
          )}
        </div>

        {/* Mặt úp (luôn ở 180°) */}
        <div className="piece-3d-face piece-3d-back">
          <PieceSvg
            color={color}
            pieceType="P"
            isRevealed={false}
            themeId={themeId}
            isSelected={isSelected}
            isInCheck={false}
            className="h-full w-full"
          />
        </div>
      </div>
    </div>
  );
});
