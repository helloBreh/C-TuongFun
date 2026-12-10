import { describe, expect, it } from 'vitest';
import { SlidingWindowRateLimiter } from './rate-limit';

describe('SlidingWindowRateLimiter', () => {
  it('cho phép tối đa 10 tin nhắn mỗi 60 giây trên mỗi IP và tự mở khóa sau cửa sổ thời gian', () => {
    const limiter = new SlidingWindowRateLimiter(10, 60_000);
    const t0 = 1_700_000_000_000;

    for (let i = 0; i < 10; i += 1) {
      const r = limiter.check('127.0.0.1', t0 + i * 100);
      expect(r.allowed).toBe(true);
      expect(r.remaining).toBe(9 - i);
    }

    const blocked = limiter.check('127.0.0.1', t0 + 5_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);

    // IP khác không bị ảnh hưởng
    expect(limiter.check('10.0.0.2', t0 + 5_000).allowed).toBe(true);

    // Sau 61 giây được mở lại
    expect(limiter.check('127.0.0.1', t0 + 61_000).allowed).toBe(true);
  });
});
