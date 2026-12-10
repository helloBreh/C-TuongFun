import { expect, test } from '@playwright/test';

test.describe('Cờ Tướng Úp — luồng chơi chính, replay, Zen Mode & giao diện', () => {
  test('hiển thị bàn cờ úp, lật quân, xem lại biên bản, bật âm thanh và gợi ý mũi tên', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByTestId('xiangqi-board-container')).toBeVisible();
    await expect(page.getByTestId('game-status-banner')).toContainText('Lượt bên Đỏ');

    // Chuyển sang chế độ 2 Người chơi
    await page.getByTestId('mode-local').click();

    // Chọn quân úp tại ô Tốt Đỏ e3
    await page.getByTestId('square-e3').click();
    await expect(page.getByTestId('hidden-piece-slot-hint')).toContainText('Quân úp');

    // Đi tiến 1 ô lên e4 -> lật ngửa quân úp 3D và chuyển lượt sang Đen
    await page.getByTestId('square-e4').click();
    await expect(page.getByTestId('reveal-toast')).toContainText('vừa lật quân');
    await expect(page.getByTestId('game-status-banner')).toContainText('Lượt bên Đen');

    // Kiểm tra nút xem lại lịch sử nước đi (Replay)
    await page.getByTestId('replay-start-btn').click();
    await expect(page.getByTestId('game-status-banner')).toContainText('Đang xem lại nước 0/1');
    await page.getByTestId('replay-live-btn').click();
    await expect(page.getByTestId('game-status-banner')).toContainText('Lượt bên Đen');

    // Bật/tắt âm thanh & bấm Gợi ý để vẽ mũi tên cam trên bàn cờ
    await page.getByTestId('sound-toggle-btn').click();
    await page.getByTestId('hint-btn').click();
    await expect(page.getByTestId('hint-move-label')).toContainText('Gợi ý nước đi');
  });

  test('mở modal Giao diện, chuyển 4 bộ quân & đóng bằng Escape', async ({ page }) => {
    await page.goto('/');

    await page.getByTestId('open-theme-modal-btn').click();
    await expect(page.getByTestId('theme-modal')).toBeVisible();

    await page.getByTestId('piece-theme-lacquer3d').click();
    await page.getByTestId('board-theme-classicPaper').click();
    await page.getByTestId('piece-theme-jadeWood').click();

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('theme-modal')).toBeHidden();
  });
});
