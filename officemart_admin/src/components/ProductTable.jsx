const currency = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

export default function ProductTable({ products, categories = [] }) {
  const categoryNames = Object.fromEntries(
    categories.map(({ id, name }) => [id, name]),
  );

  return (
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr className="table-header">
            <th>Tên</th>
            <th>SKU</th>
            <th>Danh mục</th>
            <th>Giá</th>
            <th>Tồn kho</th>
            <th>Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id} data-testid="product-row">
              <td>{product.name}</td>
              <td>{product.sku}</td>
              <td>{categoryNames[product.category] ?? product.category}</td>
              <td>{currency.format(product.price)}</td>
              <td className={product.stock === 0 ? 'stock out-of-stock' : 'stock'}>
                {product.stock > 0 ? product.stock : 'Hết hàng'}
              </td>
              <td
                className={`status ${product.status}`}
                data-testid="product-status"
              >
                {product.status === 'active' ? 'Đang bán' : 'Ngừng bán'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
