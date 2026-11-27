import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api/axiosClient.js';
import useProductSearch from './useProductSearch.js';

vi.mock('../api/axiosClient.js', () => ({
  default: { get: vi.fn() },
}));

describe('useProductSearch', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    api.get.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debounces changing search terms for 400 ms', async () => {
    api.get.mockResolvedValue({ data: { data: [], total: 0 } });
    const { rerender } = renderHook(({ q }) => useProductSearch({ q }), {
      initialProps: { q: '' },
    });

    expect(api.get).toHaveBeenCalledTimes(1);
    rerender({ q: 'b' });
    rerender({ q: 'ba' });
    rerender({ q: 'ban' });
    expect(api.get).toHaveBeenCalledTimes(1);

    await act(async () => {
      vi.advanceTimersByTime(399);
    });
    expect(api.get).toHaveBeenCalledTimes(1);

    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(api.get).toHaveBeenCalledTimes(2);
    expect(api.get.mock.calls[1][1].params.q).toBe('ban');
  });

  it('aborts an old page request and ignores its late response', async () => {
    const requests = [];
    api.get.mockImplementation((_url, config) => new Promise((resolve) => {
      requests.push({ config, resolve });
    }));

    const { result, rerender } = renderHook(
      ({ page }) => useProductSearch({ page }),
      { initialProps: { page: 1 } },
    );
    rerender({ page: 2 });

    expect(requests[0].config.signal.aborted).toBe(true);

    await act(async () => {
      requests[1].resolve({ data: { data: [{ id: 2 }], total: 20 } });
      await Promise.resolve();
    });
    await act(async () => {
      requests[0].resolve({ data: { data: [{ id: 1 }], total: 20 } });
      await Promise.resolve();
    });

    expect(result.current.data).toEqual([{ id: 2 }]);
  });
});
