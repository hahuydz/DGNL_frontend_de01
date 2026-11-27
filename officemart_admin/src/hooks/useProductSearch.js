import { useEffect, useState } from 'react';
import api from '../api/axiosClient.js';

export default function useProductSearch({
  q = '',
  category = '',
  status = '',
  page = 1,
  limit = 10,
}) {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [debouncedQ, setDebouncedQ] = useState(q);

  useEffect(() => {
    if (q === debouncedQ) return undefined;

    setLoading(true);
    const timer = setTimeout(() => setDebouncedQ(q), 400);
    return () => clearTimeout(timer);
  }, [q, debouncedQ]);

  useEffect(() => {
    if (q !== debouncedQ) return undefined;

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const requestParams = { page, limit };
    const trimmedQuery = q.trim();
    if (trimmedQuery) requestParams.q = trimmedQuery;
    if (category) requestParams.category = category;
    if (status) requestParams.status = status;

    api.get('/products', {
      params: requestParams,
      signal: controller.signal,
    })
      .then((response) => {
        if (controller.signal.aborted) return;
        setData(response.data.data);
        setTotal(response.data.total);
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setError(
          requestError.response?.data?.message
          || requestError.message
          || 'Không thể tải danh sách sản phẩm',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [q, debouncedQ, category, status, page, limit, retryCount]);

  return {
    data,
    total,
    loading,
    error,
    retry: () => setRetryCount((count) => count + 1),
  };
}
