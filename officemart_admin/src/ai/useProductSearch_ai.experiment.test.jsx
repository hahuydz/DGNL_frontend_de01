// Chạy riêng khi API ở --mode cham: npm run api:cham, sau đó chạy file test này.
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import api from '../api/axiosClient.js';
import useProductSearchAI from './useProductSearch_ai.js';

describe('thực nghiệm hook AI với API chậm', () => {
  const previousBaseURL = api.defaults.baseURL;

  afterEach(() => {
    api.defaults.baseURL = previousBaseURL;
  });

  it('cho thấy response tìm kiếm cũ ghi đè response mới', async () => {
    api.defaults.baseURL = 'http://127.0.0.1:3001/api';
    const { result, rerender } = renderHook(
      ({ q }) => useProductSearchAI({ q, page: 1, limit: 10 }),
      { initialProps: { q: 'ban' } },
    );

    rerender({ q: 'chuot' });
    await waitFor(() => {
      expect(result.current.data.length).toBeGreaterThan(0);
      expect(result.current.data[0].name).toContain('Chuột');
    }, { timeout: 1500 });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 2700));
    });

    expect(result.current.data.length).toBeGreaterThan(0);
    expect(result.current.data[0].name).toContain('Bàn');
  }, 10000);
});
