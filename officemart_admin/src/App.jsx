import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from './api/axiosClient.js';
import ProductTable from './components/ProductTable.jsx';
import useProductSearch from './hooks/useProductSearch.js';

const isValidStatus = (value) => value === 'active' || value === 'inactive';

function makeSearchParams({ q, category, status, page }) {
  const params = new URLSearchParams();
  if (q !== '') params.set('q', q);
  if (category) params.set('category', category);
  if (status) params.set('status', status);
  params.set('page', String(page));
  return params;
}

export default function App() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [categoriesError, setCategoriesError] = useState(null);
  const [categoriesRetry, setCategoriesRetry] = useState(0);

  const q = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const requestedStatus = searchParams.get('status') ?? '';
  const status = isValidStatus(requestedStatus) ? requestedStatus : '';
  const requestedPage = searchParams.get('page');
  const parsedPage = Number(requestedPage);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const {
    data: products,
    total,
    loading,
    error,
    retry,
  } = useProductSearch({ q, category, status, page, limit: 10 });
  const totalPages = Math.ceil(total / 10);

  useEffect(() => {
    const controller = new AbortController();
    setCategoriesError(null);

    api.get('/categories', { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setCategories(response.data);
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setCategoriesError(
          requestError.response?.data?.message
          || requestError.message
          || 'Không thể tải danh mục',
        );
      });

    return () => controller.abort();
  }, [categoriesRetry]);

  useEffect(() => {
    const invalidPage = requestedPage !== null
      && (!Number.isInteger(parsedPage) || parsedPage < 1);
    const invalidStatus = requestedStatus !== '' && !isValidStatus(requestedStatus);
    if (!invalidPage && !invalidStatus) return;

    setSearchParams(
      makeSearchParams({ q, category, status, page: 1 }),
      { replace: true },
    );
  }, [
    category,
    parsedPage,
    q,
    requestedPage,
    requestedStatus,
    setSearchParams,
    status,
  ]);

  useEffect(() => {
    if (loading || page <= totalPages) return;
    setSearchParams(
      makeSearchParams({ q, category, status, page: Math.max(1, totalPages) }),
      { replace: true },
    );
  }, [category, loading, page, q, setSearchParams, status, totalPages]);

  const updateFilters = (next) => {
    setSearchParams(makeSearchParams({
      q: next.q ?? q,
      category: next.category ?? category,
      status: next.status ?? status,
      page: 1,
    }), { replace: next.q !== undefined });
  };

  const updatePage = (nextPage) => {
    setSearchParams(makeSearchParams({
      q,
      category,
      status,
      page: nextPage,
    }));
  };

  return (
    <div>
      <header>OfficeMart Admin</header>
      <main className="container">
        <div className="page-heading">
          <h1>Sản phẩm</h1>
        </div>

        <section className="filters" aria-label="Tìm kiếm và lọc sản phẩm">
          <label>
            Tìm kiếm
            <input
              type="search"
              data-testid="search-input"
              placeholder="Tên sản phẩm hoặc SKU"
              value={q}
              onChange={(event) => updateFilters({ q: event.target.value })}
            />
          </label>
          <label>
            Danh mục
            <select
              data-testid="category-filter"
              value={category}
              onChange={(event) => updateFilters({ category: event.target.value })}
            >
              <option value="">Tất cả</option>
              {category && !categories.some((item) => item.id === category) && (
                <option value={category}>{category}</option>
              )}
              {categories.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </label>
          <label>
            Trạng thái
            <select
              data-testid="status-filter"
              value={status}
              onChange={(event) => updateFilters({ status: event.target.value })}
            >
              <option value="">Tất cả</option>
              <option value="active">Đang bán</option>
              <option value="inactive">Ngừng bán</option>
            </select>
          </label>
        </section>

        {categoriesError && (
          <div className="error-message" role="alert">
            <span>{categoriesError}</span>
            <button type="button" onClick={() => setCategoriesRetry((count) => count + 1)}>
              Thử lại danh mục
            </button>
          </div>
        )}

        <section className="results" aria-label="Danh sách sản phẩm">
          {loading && <p role="status">Đang tải sản phẩm...</p>}
          {!loading && error && (
            <div className="error-message" role="alert">
              <span>{error}</span>
              <button type="button" onClick={retry}>Thử lại</button>
            </div>
          )}
          {!loading && !error && products.length === 0 && (
            <p role="status">Không tìm thấy sản phẩm phù hợp.</p>
          )}
          {!loading && !error && products.length > 0 && (
            <ProductTable products={products} categories={categories} />
          )}
        </section>

        <nav className="pagination" aria-label="Phân trang sản phẩm">
          <button
            type="button"
            data-testid="page-prev"
            disabled={page <= 1}
            onClick={() => updatePage(page - 1)}
          >
            Trang trước
          </button>
          <span data-testid="page-current">{page} / {totalPages}</span>
          <button
            type="button"
            data-testid="page-next"
            disabled={page >= totalPages}
            onClick={() => updatePage(page + 1)}
          >
            Trang sau
          </button>
        </nav>
      </main>
    </div>
  );
}
