import { expect, test } from '@playwright/test';

test.describe('Trợ lý Cờ Tướng Úp — E2E với mock /api/chat', () => {
  test('chuyển sang tab Trợ lý AI từ Supporting Pane, nhận SSE streaming và mở lại ô nhập', async ({
    page,
  }) => {
    await page.route('**/api/chat', async (route) => {
      const sseBody = [
        'data: {"type":"tool","name":"get_board_state"}\n\n',
        'data: {"type":"text","text":"Sĩ sau khi lật trong Cờ Tướng Úp "}\n\n',
        'data: {"type":"text","text":"được phép đi chéo 1 ô trên toàn bàn cờ."}\n\n',
        'data: {"type":"done","usage":{"inputTokens":10,"outputTokens":18,"cacheReadInputTokens":8,"cacheCreationInputTokens":0}}\n\n',
      ].join('');

      await route.fulfill({
        status: 200,
        contentType: 'text/event-stream; charset=utf-8',
        body: sseBody,
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // Ở màn hình Large (1280px), bấm tab Trợ lý AI trên Supporting Pane (hoặc Rail)
    await page.getByTestId('supporting-tab-assistant').click();

    const input = page.getByTestId('chat-input');
    const sendBtn = page.getByTestId('chat-send-btn');

    await input.fill('Sĩ sau khi lật đi thế nào?');
    await sendBtn.click();

    await expect(page.getByTestId('chat-messages')).toContainText(
      'Sĩ sau khi lật trong Cờ Tướng Úp được phép đi chéo 1 ô trên toàn bàn cờ.',
    );
    await expect(input).toBeEnabled();
  });
});
