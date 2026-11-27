import { useMemo, useState } from 'react';
import { api } from '../api.js';
import { formatAbv, formatVolume, useApi, useDebounced } from '../hooks.js';
import { useCart } from '../context/CartContext.jsx';

export default function Catalog() {
  const cart = useCart();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [abv, setAbv] = useState('');
  const q = useDebounced(search);

  // категории и товары приходят из БД
  const categories = useApi(() => api.categories(), []);
  const products = useApi(() => api.products({ category, search: q }), [category, q]);

  // варианты крепости — из реально существующих товаров
  const abvOptions = useMemo(
    () => [...new Set((products.data || []).map((p) => Number(p.abv)))].sort((a, b) => a - b),
    [products.data]
  );
  const list = (products.data || []).filter((p) => !abv || Number(p.abv) === Number(abv));

  return (
    <main className="container stack">
      <div className="toolbar">
        <h1 className="h1">Каталог продукции</h1>
        <div className="toolbar__controls">
          <input className="input input--search" type="search" placeholder="Поиск по названию"
            value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Категория">
            <option value="">Все категории</option>
            {(categories.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="input" value={abv} onChange={(e) => setAbv(e.target.value)} aria-label="Крепость">
            <option value="">Любая крепость</option>
            {abvOptions.map((a) => <option key={a} value={a}>{formatAbv(a)}</option>)}
          </select>
        </div>
      </div>

      {products.error && <div className="alert">Не удалось загрузить каталог: {products.error.message}</div>}
      {products.loading && <div className="muted">Загрузка…</div>}
      {!products.loading && !products.error && list.length === 0 && <div className="empty">Ничего не найдено</div>}

      <div className="grid">
        {list.map((p) => {
          const inCart = cart.has(p.id);
          const out = p.stock <= 0;
          return (
            <article key={p.id} className="card product">
              <div className="product__img">
                {p.image ? <img src={p.image} alt={p.name} loading="lazy" /> : <span>Нет фото</span>}
              </div>
              <div className="product__info">
                <span className="product__cat">{p.category?.name}</span>
                <span className="product__name">{p.name}</span>
                <span className="muted small">
                  Крепость {formatAbv(p.abv)} · {formatVolume(p.volume)} · {out ? 'нет в наличии' : `в наличии ${p.stock} шт.`}
                </span>
              </div>
              <button type="button" className={inCart ? 'btn btn--primary' : 'btn btn--outline'}
                disabled={out} onClick={() => cart.add(p, 1)}>
                {inCart ? 'Добавить ещё' : 'В корзину'}
              </button>
            </article>
          );
        })}
      </div>
    </main>
  );
}
