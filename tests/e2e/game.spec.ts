import { expect, test } from '@playwright/test';

test.describe('Cờ Tướng Úp — luồng chơi chính & tùy chỉnh giao diện', () => {
  test('hiển thị bàn cờ úp, lật quân ở nước đầu tiên và bật gợi ý mũi tên', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByTestId('xiangqi-board-container')).toBeVisible();
    await expect(page.getByTestId('game-status-banner')).toContainText('Lượt bên Đỏ');

    // Chuyển sang chế độ 2 Người chơi để kiểm soát tuần tự nước đi trong test
    await page.getByTestId('mode-local').click();

    // Chọn quân úp tại ô Tốt Đỏ e3 (col 4, row 6)
    await page.getByTestId('square-e3').click();
    await expect(page.getByTestId('hidden-piece-slot-hint')).toContainText('Quân úp');

    // Đi tiến 1 ô lên e4 -> lật ngửa quân úp và chuyển lượt sang Đen
    await page.getByTestId('square-e4').click();
    await expect(page.getByTestId('reveal-toast')).toContainText('vừa lật quân');
    await expect(page.getByTestId('game-status-banner')).toContainText('Lượt bên Đen');

    // Bấm Gợi ý để vẽ mũi tên cam trên bàn cờ
    await page.getByTestId('hint-btn').click();
    await expect(page.getByTestId('hint-move-label')).toContainText('Gợi ý nước đi');
  });

  test('mở modal Giao diện và chuyển đổi các bộ bàn cờ & quân cờ từ 4 ảnh mẫu', async ({ page }) => {
    await page.goto('/');

    await page.getByTestId('open-theme-modal-btn').click();
    await expect(page.getByTestId('theme-modal')).toBeVisible();

    await page.getByTestId('piece-theme-lacquer3d').click();
    await page.getByTestId('board-theme-classicPaper').click();
    await page.getByTestId('piece-theme-jadeWood').click();

    await page.getByRole('button', { name: 'Đóng' }).click();
    await expect(page.getByTestId('theme-modal')).toBeHidden();
  });
});
