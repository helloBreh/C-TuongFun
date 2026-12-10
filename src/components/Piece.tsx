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
  readonly justRevealed?: boolean;
  readonly className?: string;
}

/** 24 góc xoay 15° tạo vòng Hồi văn (回文 / key-fret) khép kín 360° theo Ảnh 1 & 3 */
const MEANDER_ANGLES = Array.from({ length: 24 }, (_, idx) => idx * 15);

/** 8 cánh hoa ấn triện cho mặt sau của Quân Úp */
const SEAL_PETAL_ANGLES = Array.from({ length: 8 }, (_, idx) => idx * 45);

export const PieceSvg = React.memo(function PieceSvg({
  color,
  pieceType,
  isRevealed,
  themeId,
  isSelected = false,
  isInCheck = false,
  justRevealed = false,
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

  // Tâm đĩa mặt trên: lệch nhẹ lên trên ở bộ 3D (Sơn mài & Ngọc bích) để tạo độ dày khối nổi
  const centerY = themeId === 'lacquer3d' ? 48 : themeId === 'jadeWood' ? 49 : 50;

  return (
    <svg
      viewBox="0 0 100 100"
      className={`select-none transition-transform duration-150 ${
        isSelected ? 'scale-105 drop-shadow-[0_10px_14px_rgba(0,0,0,0.48)]' : 'drop-shadow-[0_3px_4px_rgba(0,0,0,0.34)]'
      } ${justRevealed ? 'animate-piece-flip' : ''} ${
        isInCheck ? 'rounded-full animate-check-pulse' : ''
      } ${className}`}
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

      {/* === 1. CỔ ĐIỂN TRUNG QUỐC — VIỀN HỒI VĂN (Ảnh 1 & 3) === */}
      {themeId === 'classicChinese' && (
        <g>
          {/* Viền ngoài cùng mảnh theo màu phe */}
          <circle cx="50" cy="50" r="47.5" fill={faceMain} />
          {/* Nền kem ngà cho dải Hồi văn */}
          <circle cx="50" cy="50" r="46.2" fill={ringColor} />
          {/* 24 đoạn Hồi văn (回文) xoay đều 360° */}
          <g fill="none" stroke={faceMain} strokeWidth="1.25" strokeLinecap="square">
            <circle cx="50" cy="50" r="45.8" strokeWidth="1.15" />
            <circle cx="50" cy="50" r="39.8" strokeWidth="1.15" />
            {MEANDER_ANGLES.map((angle) => (
              <path
                key={angle}
                d="M 44.3 9.7 H 54.7 V 4.8 H 46.2 V 8.0 H 52.3 V 6.3 H 48.2"
                transform={`rotate(${angle} 50 50)`}
              />
            ))}
          </g>
          {/* Mặt đĩa sơn mài trung tâm */}
          <circle cx="50" cy="50" r="38.2" fill={`url(#${faceGradId})`} />
        </g>
      )}

      {/* === 2. SƠN MÀI HIỆN ĐẠI 3D — VIỀN TRẮNG ĐƠN SẮC (Ảnh 5) === */}
      {themeId === 'lacquer3d' && (
        <g>
          {/* Đế nổi 3D tạo độ dày đĩa quân */}
          <circle cx="50" cy="53.5" r="45.5" fill={bevelColor} />
          {/* Mặt đĩa sơn mài chính */}
          <circle cx="50" cy={centerY} r="45.5" fill={`url(#${faceGradId})`} />
          {/* Viền sáng bắt ánh sáng nhẹ phía trên */}
          <circle
            cx="50"
            cy={centerY}
            r="44.8"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.2"
          />
          {/* Vân xước sơn mài siêu nhẹ */}
          <g opacity="0.06" stroke="#FFFFFF" strokeWidth="0.9">
            <line x1="25" y1="14" x2="25" y2="82" />
            <line x1="36" y1="9" x2="36" y2="87" />
            <line x1="48" y1="8" x2="48" y2="88" />
            <line x1="60" y1="10" x2="60" y2="86" />
            <line x1="72" y1="15" x2="72" y2="81" />
          </g>
          {/* Vòng trắng đơn sắc sắc nét */}
          <circle
            cx="50"
            cy={centerY}
            r="38"
            fill="none"
            stroke={ringColor}
            strokeWidth="2.8"
          />
        </g>
      )}

      {/* === 3. NGỌC BÍCH GỖ VIỀN 3D (Ảnh 4) === */}
      {themeId === 'jadeWood' && (
        <g>
          {/* Cạnh gỗ đổ khối 3D phía dưới */}
          <circle cx="50" cy="52.8" r="46" fill={bevelColor} />
          {/* Viền gỗ chạm nổi */}
          <circle cx="50" cy={centerY} r="46" fill={`url(#${rimGradId})`} />
          {/* Gờ sáng trong lòng viền gỗ */}
          <circle
            cx="50"
            cy={centerY}
            r="39.2"
            fill="none"
            stroke={ringColor}
            strokeWidth="1.8"
          />
          {/* Lòng quân xanh ngọc / đỏ gạch chìm nhẹ */}
          <circle cx="50" cy={centerY} r="37.6" fill={`url(#${faceGradId})`} />
          <circle cx="50" cy={centerY} r="37.6" fill={`url(#${shadowId})`} />
        </g>
      )}

      {/* === 4. GIẤY DÓ MỰC SON (DESIGN.md) === */}
      {themeId === 'paperInk' && (
        <g>
          <circle cx="50" cy="52" r="46" fill={bevelColor} />
          <circle cx="50" cy="50" r="46" fill={`url(#${faceGradId})`} />
          <circle cx="50" cy="50" r="41.8" fill="none" stroke={ringColor} strokeWidth="2.6" />
          <circle cx="50" cy="50" r="37.5" fill="none" stroke={ringColor} strokeWidth="1.1" />
        </g>
      )}

      {/* === NỘI DUNG MẶT QUÂN: CHỮ HÁN (NGỬA) HOẶC ẤN TRIỆN QUÂN ÚP === */}
      {isRevealed ? (
        <text
          x="50"
          y={centerY + 2}
          textAnchor="middle"
          dominantBaseline="central"
          fill={inkColor}
          fontSize="49"
          fontWeight="700"
          className="font-piece"
          style={{
            paintOrder: 'stroke',
          }}
        >
          {hanzi}
        </text>
      ) : (
        <g>
          {/* Vòng hoa văn mờ báo hiệu quân chưa lật */}
          <circle
            cx="50"
            cy={centerY}
            r="28.5"
            fill="none"
            stroke={inkColor}
            strokeWidth="1.4"
            strokeDasharray="4 3"
            opacity="0.55"
          />
          {/* Ấn triện 8 cánh cổ điển tượng trưng cho quân úp */}
          <g fill="none" stroke={inkColor} strokeWidth="1.3" opacity="0.45">
            {SEAL_PETAL_ANGLES.map((angle) => (
              <path
                key={angle}
                d={`M 50 ${centerY - 24} Q 54 ${centerY - 15} 50 ${centerY - 10} Q 46 ${centerY - 15} 50 ${centerY - 24} Z`}
                transform={`rotate(${angle} 50 ${centerY})`}
              />
            ))}
          </g>
          {/* Vòng trung tâm ấn triện + ký hiệu bí ẩn sắc nét */}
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
