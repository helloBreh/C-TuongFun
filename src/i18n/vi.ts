import type { Color, GameStatus, GameVariant, MoveIllegalReason, PieceType } from '@/engine';
import type { AiDifficulty } from '@/ai';

export const VI = {
  app: {
    title: 'Cờ Tướng Úp',
    subtitle: 'Tinh hoa Cờ Úp & Cờ Tướng truyền thống',
    badgeMystery: 'Cờ Tướng Úp',
    badgeStandard: 'Cờ Tướng Cổ Điển',
  },
  colors: {
    red: 'Đỏ',
    black: 'Đen',
  } satisfies Record<Color, string>,
  pieces: {
    K: 'Tướng',
    A: 'Sĩ',
    B: 'Tượng',
    N: 'Mã',
    R: 'Xe',
    C: 'Pháo',
    P: 'Tốt',
  } satisfies Record<PieceType, string>,
  variants: {
    mystery: 'Cờ Tướng Úp',
    standard: 'Cờ Tướng Thường',
  } satisfies Record<GameVariant, string>,
  difficulty: {
    easy: 'Dễ',
    medium: 'Trung bình',
    hard: 'Khó',
  } satisfies Record<AiDifficulty, string>,
  modes: {
    ai: 'Đấu với Máy',
    local: '2 Người chơi',
  },
  status: {
    playing: 'Đang thi đấu',
    check: 'Đang bị chiếu!',
    checkmate: 'Chiếu bí!',
    stalemate: 'Khốn bí (Hết nước đi)!',
    draw_sixty_move: 'Hòa cờ (luật 60 nước)',
    draw_repetition: 'Hòa cờ (lặp thế cờ 3 lần)',
  } satisfies Record<GameStatus, string>,
  controls: {
    newGame: 'Ván mới',
    undo: 'Đi lại',
    hint: 'Gợi ý',
    flipBoard: 'Xoay bàn',
    customize: 'Giao diện',
    rules: 'Luật chơi',
    darkMode: 'Chế độ tối',
    lightMode: 'Chế độ sáng',
    showRiverText: 'Chữ Sở Hà Hán Giới',
    revealCapturedHidden: 'Lật quân úp bị ăn',
    aiThinking: 'Máy đang suy nghĩ…',
    yourTurn: 'Lượt của bạn',
    turnPrefix: 'Lượt bên',
    winnerPrefix: 'Bên thắng:',
    hiddenPieceHint: (slotName: string) => `Quân úp • đi nước đầu như ${slotName}`,
    revealedToast: (colorName: string, pieceName: string, hanzi: string) =>
      `Bên ${colorName} vừa lật quân: ${pieceName} (${hanzi})`,
    hintLabel: (ucci: string, score: number) =>
      `Gợi ý nước đi: ${ucci.toUpperCase()} (điểm ${score >= 0 ? '+' : ''}${(score / 100).toFixed(1)})`,
    newGameMystery: 'Ván mới • Cờ Tướng Úp',
    newGameStandard: 'Ván mới • Cờ Tướng Thường',
    expandRail: 'Mở rộng thanh điều hướng',
    collapseRail: 'Thu gọn thanh điều hướng',
  },
  nav: {
    play: 'Bàn cờ',
    match: 'Trận đấu',
    assistant: 'Trợ lý AI',
    themes: 'Giao diện',
    rules: 'Luật chơi',
    supportingPaneLabel: 'Bảng phụ',
  },
  panels: {
    moveHistory: 'Biên bản nước đi',
    noMoves: 'Chưa có nước đi nào. Chọn một quân úp hoặc Tướng bên Đỏ để bắt đầu.',
    capturedByRed: 'Đỏ đã ăn',
    capturedByBlack: 'Đen đã ăn',
    hiddenPoolTitle: 'Xác suất quân úp còn lại',
    hiddenPoolSubtitle: 'Thống kê công khai các quân chưa lộ trên bàn',
    hiddenCount: (count: number) => `${count} quân úp`,
    revealedTag: 'Lật',
    moveNumber: 'Nước',
    controlsSection: 'Thiết lập ván đấu',
    difficultyLabel: 'Độ khó AI',
  },
  themes: {
    modalTitle: 'Tùy chỉnh Bàn cờ & Quân cờ',
    modalSubtitle: 'Chọn phong cách bàn cờ và bộ quân theo sở thích của bạn',
    boardSection: 'Bàn cờ',
    pieceSection: 'Bộ quân cờ',
    close: 'Đóng',
    boards: {
      lacquerWood: {
        name: 'Gỗ sơn mài',
        description: 'Gỗ mật ong vân tự nhiên, khung bo mềm dịu mắt',
      },
      classicPaper: {
        name: 'Giấy dó cổ điển',
        description: 'Nền kem sáng tương phản cao, khung đôi viền son',
      },
      traditionalWood: {
        name: 'Gỗ truyền thống',
        description: 'Gỗ vàng ấm cổ điển chuẩn C-TuongFun',
      },
    },
    pieces: {
      classicChinese: {
        name: 'Cổ điển Trung Quốc',
        description: 'Sơn đỏ gốm & mực than, viền Hồi văn (回文) tinh xảo',
      },
      lacquer3d: {
        name: 'Sơn mài hiện đại',
        description: 'Quân 3D nổi khối, viền trắng đơn sắc sắc nét',
      },
      jadeWood: {
        name: 'Ngọc bích gỗ viền',
        description: 'Viền gỗ chạm nổi 3D, lòng xanh ngọc & đỏ gạch',
      },
      paperInk: {
        name: 'Giấy dó mực son',
        description: 'Mặt ngà truyền thống, viền đôi son mực',
      },
    },
  },
  rulesModal: {
    title: 'Luật chơi Cờ Tướng Úp (Cờ Úp)',
    close: 'Đã hiểu',
    sections: [
      {
        heading: '1. Xếp quân ban đầu',
        body: 'Chỉ 2 quân Tướng (帥 / 将) được đặt ngửa ở vị trí chuẩn. 15 quân còn lại của mỗi bên được xáo trộn ngẫu nhiên và đặt úp lên 15 vị trí xuất phát thông thường.',
      },
      {
        heading: '2. Nước đi đầu tiên & Lật quân',
        body: 'Quân đang úp đi nước đầu tiên theo đúng luật của ô mà nó đang đứng (ví dụ úp ở góc Xe đi như Xe, ở ô Mã đi như Mã có cản chân, ở ô Sĩ đi vào tâm cung). Ngay khi chạm ô đích, quân sẽ lật ngửa để lộ bản chất thật.',
      },
      {
        heading: '3. Đặc quyền của Sĩ & Tượng sau khi lật',
        body: 'Khác với Cờ Tướng thường: sau khi lật ngửa, Sĩ được phép đi chéo 1 ô ra khỏi cung trên khắp bàn cờ, và Tượng được phép đi chéo 2 ô vượt sông (vẫn bị cản mắt Tượng). Nhờ đó cả Sĩ và Tượng đều có thể tham gia chiếu Tướng đối phương!',
      },
      {
        heading: '4. Ăn quân úp & Phân định thắng thua',
        body: 'Khi ăn quân đang úp của đối phương, người ăn sẽ biết mình vừa ăn được quân gì trong khay quân ăn, còn đối thủ không biết mình mất quân nào (trừ khi bật chế độ Lật quân úp bị ăn). Luật Lộ mặt Tướng, Chiếu bí và Khốn bí (hết nước đi = thua) áp dụng như Cờ Tướng chuẩn.',
      },
    ],
  },
  illegalReasons: {
    INVALID_FORMAT: 'Định dạng tọa độ UCCI không hợp lệ (ví dụ hợp lệ: h2e2).',
    NO_PIECE: 'Ô xuất phát không có quân cờ nào.',
    WRONG_TURN: 'Chưa đến lượt đi của phe này.',
    SAME_SQUARE: 'Ô xuất phát và ô đích trùng nhau.',
    OWN_PIECE_TARGET: 'Không thể ăn quân cùng phe của mình.',
    OUT_OF_PALACE: 'Quân này không được phép rời khỏi Cửu Cung.',
    CANNOT_CROSS_RIVER: 'Tượng chưa được phép vượt sông trong chế độ này hoặc khi đang úp.',
    BLOCKED_HORSE_LEG: 'Bị cản chân Mã! Có quân đang chắn ngay sát chân Mã.',
    BLOCKED_ELEPHANT_EYE: 'Bị cản mắt Tượng! Ô chéo giữa đường đi của Tượng đang có quân chắn.',
    INVALID_PATTERN: 'Quân cờ không được di chuyển theo hướng/khoảng cách này hoặc bị chắn đường.',
    CANNON_NEEDS_SCREEN: 'Pháo muốn ăn quân phải nhảy qua đúng 1 quân làm ngòi.',
    CANNON_BLOCKED: 'Pháo di chuyển không ăn quân thì không được nhảy qua quân khác.',
    PAWN_BACKWARD: 'Tốt không bao giờ được đi lùi.',
    PAWN_SIDEWAYS_BEFORE_RIVER: 'Tốt chưa qua sông chỉ được đi thẳng, chưa được đi ngang.',
    FLYING_GENERAL: 'Phạm luật Lộ mặt Tướng! Hai quân Tướng không được nhìn thẳng nhau trên cùng cột.',
    LEAVES_KING_IN_CHECK: 'Nước đi này khiến Tướng của bạn đang bị chiếu hoặc tự rơi vào thế bị chiếu.',
  } satisfies Record<MoveIllegalReason, string>,
  chat: {
    title: 'Trợ lý Cờ Tướng Úp',
    subtitle: 'Hỏi luật chơi, phân tích ván cờ & hướng dẫn',
    openButton: 'Hỏi Trợ lý AI',
    placeholder: 'Hỏi về luật cờ úp, nước đi hoặc mẹo dùng web…',
    send: 'Gửi',
    thinking: 'Đang trả lời…',
    truncatedSuffix: ' (câu trả lời bị cắt)',
    refusalMessage:
      'Xin lỗi, tôi chỉ có thể hỗ trợ các câu hỏi về luật Cờ Tướng Úp, Cờ Tướng cổ điển, phân tích thế cờ hiện tại và hướng dẫn sử dụng web này.',
    busyError: 'Trợ lý đang bận hoặc chưa kết nối được Claude API, vui lòng thử lại sau.',
    rateLimitError: 'Bạn gửi tin nhắn quá nhanh (tối đa 10 tin/phút). Vui lòng đợi một chút nhé.',
    missingKeyNotice:
      'Chưa cấu hình ANTHROPIC_API_KEY ở server. Hãy thêm key vào file .env.local để bật Trợ lý Claude AI (nút Gợi ý nước đi vẫn chạy offline bằng AI cục bộ!).',
    welcome:
      'Xin chào! Tôi là Trợ lý Cờ Tướng Úp. Bạn có thể hỏi tôi về luật đi quân úp, kiểm tra vì sao một nước không đi được, hoặc nhờ gợi ý nước đi tiếp theo!',
    quickPrompts: [
      'Luật Cờ Tướng Úp khác gì Cờ Thường?',
      'Sĩ và Tượng sau khi lật đi thế nào?',
      'Gợi ý nước đi tốt nhất lúc này',
      'Phân tích thế cờ hiện tại',
    ],
  },
} as const;
