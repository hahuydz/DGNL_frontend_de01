import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from './api/axiosClient.js';
import App from './App.jsx';

vi.mock('./api/axiosClient.js', () => ({
  default: { get: vi.fn() },
}));

const categories = [
  { id: 'mouse', name: 'Chuột' },
  { id: 'keyboard', name: 'Bàn phím' },
];

function TestLocation() {
  const { search } = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid="current-url">{search}</output>
      <button type="button" onClick={() => navigate(-1)}>Back</button>
      <button type="button" onClick={() => navigate(1)}>Forward</button>
    </>
  );
}

function renderApp(initialEntries, initialIndex) {
  return render(
    <MemoryRouter initialEntries={initialEntries} initialIndex={initialIndex}>
      <TestLocation />
      <App />
    </MemoryRouter>,
  );
}

describe('product search page', () => {
  beforeEach(() => {
    api.get.mockReset();
    api.get.mockImplementation((url) => {
      if (url === '/categories') return Promise.resolve({ data: categories });
      return Promise.resolve({
        data: {
          data: [{
            id: 22,
            name: 'Chuột không dây M220',
            sku: 'MOU-0022',
            category: 'mouse',
            price: 170000,
            stock: 12,
            status: 'active',
          }],
          total: 23,
        },
      });
    });
  });

  it('loads URL filters and pagination, and responds to Back navigation', async () => {
    renderApp([
      '/products?q=ban&category=keyboard&page=1',
      '/products?q=chuot&category=mouse&status=active&page=2',
    ], 1);

    expect(await screen.findByText('Chuột không dây M220')).toBeInTheDocument();
    expect(screen.getByTestId('search-input')).toHaveValue('chuot');
    expect(screen.getByTestId('category-filter')).toHaveValue('mouse');
    expect(screen.getByTestId('status-filter')).toHaveValue('active');
    expect(screen.getByTestId('page-current')).toHaveTextContent('2 / 3');
    expect(api.get).toHaveBeenCalledWith('/products', expect.objectContaining({
      params: { page: 2, limit: 10, q: 'chuot', category: 'mouse', status: 'active' },
    }));

    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }));
    await waitFor(() => {
      expect(screen.getByTestId('page-current')).toHaveTextContent('3 / 3');
      expect(new URLSearchParams(screen.getByTestId('current-url').textContent).get('page')).toBe('3');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => {
      expect(screen.getByTestId('page-current')).toHaveTextContent('2 / 3');
      expect(new URLSearchParams(screen.getByTestId('current-url').textContent).get('page')).toBe('2');
    });
    fireEvent.click(screen.getByRole('button', { name: 'Forward' }));
    await waitFor(() => {
      expect(screen.getByTestId('page-current')).toHaveTextContent('3 / 3');
      expect(screen.getByTestId('page-next')).toBeDisabled();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Trang trước' }));
    fireEvent.click(screen.getByRole('button', { name: 'Trang trước' }));
    await waitFor(() => {
      expect(screen.getByTestId('page-current')).toHaveTextContent('1 / 3');
      expect(screen.getByTestId('page-prev')).toBeDisabled();
    });
  });

  it('resets to page one on search, updates the URL, and waits 400 ms to request', async () => {
    renderApp(['/products?q=chuot&category=mouse&status=active&page=2']);
    await screen.findByText('Chuột không dây M220');
    const productRequests = () => api.get.mock.calls.filter(([url]) => url === '/products');
    const initialRequestCount = productRequests().length;

    fireEvent.change(screen.getByTestId('search-input'), {
      target: { value: 'ban' },
    });

    expect(screen.getByTestId('current-url')).toHaveTextContent(
      '?q=ban&category=mouse&status=active&page=1',
    );
    expect(productRequests()).toHaveLength(initialRequestCount);

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 450));
    });
    await waitFor(() => {
      expect(productRequests().at(-1)[1].params).toEqual({
        page: 1,
        limit: 10,
        q: 'ban',
        category: 'mouse',
        status: 'active',
      });
    });
  });

  it('resets to page one and requests category and status filters immediately', async () => {
    renderApp(['/products?page=2']);
    await screen.findByText('Chuột không dây M220');
    await screen.findByRole('option', { name: 'Bàn phím' });

    fireEvent.change(screen.getByTestId('category-filter'), {
      target: { value: 'keyboard' },
    });
    await waitFor(() => {
      expect(new URLSearchParams(screen.getByTestId('current-url').textContent).get('page')).toBe('1');
      expect(api.get.mock.calls.filter(([url]) => url === '/products').at(-1)[1].params)
        .toEqual({ page: 1, limit: 10, category: 'keyboard' });
    });

    fireEvent.change(screen.getByTestId('status-filter'), {
      target: { value: 'active' },
    });
    await waitFor(() => {
      expect(api.get.mock.calls.filter(([url]) => url === '/products').at(-1)[1].params)
        .toEqual({ page: 1, limit: 10, category: 'keyboard', status: 'active' });
    });
  });

  it('normalizes invalid pages and clamps pages beyond the result range', async () => {
    const invalidPageRender = renderApp(['/products?page=abc']);
    await screen.findByText('Chuột không dây M220');
    await waitFor(() => {
      expect(new URLSearchParams(screen.getByTestId('current-url').textContent).get('page')).toBe('1');
    });
    expect(api.get.mock.calls.filter(([url]) => url === '/products')[0][1].params.page).toBe(1);

    invalidPageRender.unmount();
    api.get.mockClear();
    renderApp(['/products?page=999']);
    await waitFor(() => {
      expect(screen.getByTestId('page-current')).toHaveTextContent('3 / 3');
      expect(new URLSearchParams(screen.getByTestId('current-url').textContent).get('page')).toBe('3');
    });
    expect(api.get.mock.calls.filter(([url]) => url === '/products')
      .some(([, config]) => config.params.page === 999)).toBe(true);
  });

  it('shows the empty state and allows retry after an API error', async () => {
    let fail = true;
    api.get.mockImplementation((url) => {
      if (url === '/categories') return Promise.resolve({ data: categories });
      if (fail) return Promise.reject(new Error('API test error'));
      return Promise.resolve({ data: { data: [], total: 0 } });
    });

    renderApp(['/products']);
    expect(await screen.findByText('API test error')).toBeInTheDocument();

    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Không tìm thấy sản phẩm phù hợp.')).toBeInTheDocument();
    expect(screen.queryAllByTestId('product-row')).toHaveLength(0);
  });

  it('omits a whitespace-only search term from API parameters', async () => {
    renderApp(['/products?q=%20%20']);
    await screen.findByText('Chuột không dây M220');
    const request = api.get.mock.calls.find(([url]) => url === '/products');
    expect(request[1].params).toEqual({ page: 1, limit: 10 });
    expect(screen.getByTestId('search-input')).toHaveValue('  ');
  });
});
