/**
 * Định nghĩa hệ thống giao diện Bàn cờ (3 kiểu) & Quân cờ (4 bộ)
 * phân tích trực tiếp từ 4 ảnh tham chiếu và docs/design-system/DESIGN.md.
 * Mọi mã màu chuẩn được quản lý tập trung tại đây và qua CSS variables trong globals.css.
 */

export type BoardThemeId = 'lacquerWood' | 'classicPaper' | 'traditionalWood';
export type PieceThemeId = 'classicChinese' | 'lacquer3d' | 'jadeWood' | 'paperInk';

export interface BoardThemeTokens {
  readonly id: BoardThemeId;
  readonly bg: string;
  readonly grainPrimary: string;
  readonly grainSecondary: string;
  readonly grainHighlight: string;
  readonly hasWoodGrain: boolean;
  readonly outerFrameStroke: string;
  readonly outerFrameRadius: number;
  readonly lineStroke: string;
  readonly lineWidth: number;
  readonly markerStroke: string;
  readonly riverWatermarkFill: string;
  readonly riverAccentFill: string;
  readonly riverTextFill: string;
}

export interface PieceThemeTokens {
  readonly id: PieceThemeId;
  readonly redFace: string;
  readonly redFaceDark: string;
  readonly redBevel: string;
  readonly redInk: string;
  readonly blackFace: string;
  readonly blackFaceDark: string;
  readonly blackBevel: string;
  readonly blackInk: string;
  readonly ringColorRed: string;
  readonly ringColorBlack: string;
  readonly rimLight?: string;
  readonly rimDark?: string;
}

export const BOARD_THEMES: Readonly<Record<BoardThemeId, BoardThemeTokens>> = {
  lacquerWood: {
    id: 'lacquerWood',
    bg: '#F2D8B0',
    grainPrimary: '#E4C493',
    grainSecondary: '#DCB882',
    grainHighlight: '#F9E6C7',
    hasWoodGrain: true,
    outerFrameStroke: '#B59875',
    outerFrameRadius: 12,
    lineStroke: '#A78A68',
    lineWidth: 1.6,
    markerStroke: '#A78A68',
    riverWatermarkFill: '#8C7458',
    riverAccentFill: '#8C7458',
    riverTextFill: '#8A6F50',
  },
  classicPaper: {
    id: 'classicPaper',
    bg: '#F7F6F1',
    grainPrimary: '#F7F6F1',
    grainSecondary: '#F7F6F1',
    grainHighlight: '#FFFFFF',
    hasWoodGrain: false,
    outerFrameStroke: '#D57354',
    outerFrameRadius: 2,
    lineStroke: '#222222',
    lineWidth: 1.5,
    markerStroke: '#222222',
    riverWatermarkFill: '#2E2D2B',
    riverAccentFill: '#D96B4B',
    riverTextFill: '#3B3732',
  },
  traditionalWood: {
    id: 'traditionalWood',
    bg: '#E8C88E',
    grainPrimary: '#DBB778',
    grainSecondary: '#CEAA6A',
    grainHighlight: '#F2D8A6',
    hasWoodGrain: true,
    outerFrameStroke: '#5A3E1B',
    outerFrameRadius: 6,
    lineStroke: '#5A3E1B',
    lineWidth: 1.6,
    markerStroke: '#5A3E1B',
    riverWatermarkFill: '#5A3E1B',
    riverAccentFill: '#B3261E',
    riverTextFill: '#5A3E1B',
  },
};

export const PIECE_THEMES: Readonly<Record<PieceThemeId, PieceThemeTokens>> = {
  classicChinese: {
    id: 'classicChinese',
    redFace: '#D96B4B',
    redFaceDark: '#C45839',
    redBevel: '#A9462A',
    redInk: '#F8F4E8',
    blackFace: '#2E2D2B',
    blackFaceDark: '#232220',
    blackBevel: '#151413',
    blackInk: '#F6F2E6',
    ringColorRed: '#F7F3E6',
    ringColorBlack: '#EFECE2',
  },
  lacquer3d: {
    id: 'lacquer3d',
    redFace: '#DF6F4A',
    redFaceDark: '#CB5936',
    redBevel: '#B54B2A',
    redInk: '#FFFFFF',
    blackFace: '#1E1E1E',
    blackFaceDark: '#121212',
    blackBevel: '#0A0A0A',
    blackInk: '#FFFFFF',
    ringColorRed: '#FFFFFF',
    ringColorBlack: '#FFFFFF',
  },
  jadeWood: {
    id: 'jadeWood',
    redFace: '#A64126',
    redFaceDark: '#86301A',
    redBevel: '#6E431B',
    redInk: '#F8F3E6',
    blackFace: '#2C4B38',
    blackFaceDark: '#1F3829',
    blackBevel: '#6E431B',
    blackInk: '#F8F3E6',
    ringColorRed: '#EED6AD',
    ringColorBlack: '#EED6AD',
    rimLight: '#DEB37B',
    rimDark: '#855326',
  },
  paperInk: {
    id: 'paperInk',
    redFace: '#FFF8E7',
    redFaceDark: '#F2E5C7',
    redBevel: '#C9B794',
    redInk: '#B3261E',
    blackFace: '#FFF8E7',
    blackFaceDark: '#F2E5C7',
    blackBevel: '#C9B794',
    blackInk: '#1F2A2E',
    ringColorRed: '#B3261E',
    ringColorBlack: '#1F2A2E',
  },
};

export const BOARD_THEME_ORDER: readonly BoardThemeId[] = [
  'lacquerWood',
  'classicPaper',
  'traditionalWood',
];

export const PIECE_THEME_ORDER: readonly PieceThemeId[] = [
  'classicChinese',
  'lacquer3d',
  'jadeWood',
  'paperInk',
];
