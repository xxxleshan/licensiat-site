import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import QuantityInput from '../components/QuantityInput.jsx';
import { formatAbv, formatVolume } from '../hooks.js';

export default function Cart() {
  const cart = useCart();

  if (cart.count === 0) {
    return (
      <main className="container stack">
        <h1 className="h1">Корзина</h1>
        <div className="empty">Корзина пуста. <Link to="/">Перейти в каталог</Link></div>
      </main>
    );
  }

  return (
    <main className="container split">
      <section className="split__main stack">
        <h1 className="h1">Корзина</h1>
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Наименование</th><th>Категория</th><th>Крепость</th><th>Количество, бут.</th><th /></tr></thead>
            <tbody>
              {cart.items.map(({ product: p, quantity }) => (
                <tr key={p.id}>
                  <td className="strong">{p.name} · {formatVolume(p.volume)}</td>
                  <td>{p.category?.name}</td>
                  <td>{formatAbv(p.abv)}</td>
                  <td><QuantityInput value={quantity} max={p.stock} onChange={(n) => cart.setQuantity(p.id, n)} /></td>
                  <td className="right"><button type="button" className="link-btn link-btn--danger" onClick={() => cart.remove(p.id)}>Удалить</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Link to="/">← Вернуться в каталог</Link>
      </section>
      <aside className="card summary">
        <h2 className="h3">Итого</h2>
        <div className="row-between"><span className="muted">Позиций</span><b>{cart.count}</b></div>
        <div className="row-between"><span className="muted">Бутылок</span><b>{cart.totalBottles}</b></div>
        <Link to="/checkout" className="btn btn--primary btn--lg">Перейти к оформлению</Link>
      </aside>
    </main>
  );
}
