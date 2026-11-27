import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatAbv, formatVolume } from '../hooks.js';

const today = () => new Date().toISOString().slice(0, 10);

export default function Checkout() {
  const { user } = useAuth();
  const cart = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    phone: user?.phone || '',
    address: user?.default_address || '',
    delivery_from: '',
    delivery_to: '',
    comment: '',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (cart.count === 0) return <Navigate to="/cart" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.delivery_to && form.delivery_from && form.delivery_to < form.delivery_from) {
      setErrors({ delivery_to: 'Дата окончания раньше даты начала' });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const order = await api.createOrder({
        ...form,
        items: cart.items.map((i) => ({ product: i.product.id, quantity: i.quantity })),
      });
      cart.clear();
      navigate(`/order/${order.id}`, { replace: true });
    } catch (err) {
      setErrors(err.data && typeof err.data === 'object' ? err.data : { detail: err.message });
    } finally {
      setBusy(false);
    }
  };

  const err = (k) => errors[k] && <span className="field__error">{[].concat(errors[k]).join(' ')}</span>;

  return (
    <form className="container split" onSubmit={submit}>
      <section className="split__main stack">
        <h1 className="h1">Оформление заказа</h1>

        <fieldset className="card fieldset form-grid">
          <legend>Юридическое лицо</legend>
          <label className="field span-2">Полное наименование
            <input className="input" value={user?.company_name || ''} readOnly />
          </label>
          <label className="field">ИНН
            <input className="input" value={user?.inn || ''} readOnly />
          </label>
          <label className="field">Контактный телефон
            <input className="input" type="tel" required placeholder="+7 (___) ___-__-__" value={form.phone} onChange={set('phone')} />
            {err('phone')}
          </label>
        </fieldset>

        <fieldset className="card fieldset form-grid">
          <legend>Доставка</legend>
          <label className="field span-2">Адрес доставки
            <input className="input" required placeholder="Город, улица, дом, склад/магазин" value={form.address} onChange={set('address')} />
            {err('address')}
          </label>
          <label className="field">Доставить с
            <input className="input" type="date" required min={today()} value={form.delivery_from} onChange={set('delivery_from')} />
            {err('delivery_from')}
          </label>
          <label className="field">по
            <input className="input" type="date" required min={form.delivery_from || today()} value={form.delivery_to} onChange={set('delivery_to')} />
            {err('delivery_to')}
          </label>
          <label className="field span-2">Комментарий
            <textarea className="input textarea" rows="3" placeholder="Время приёмки, въезд, контакт на месте" value={form.comment} onChange={set('comment')} />
          </label>
        </fieldset>
      </section>

      <aside className="card summary summary--offset">
        <h2 className="h3">Ваш заказ</h2>
        {cart.items.map(({ product: p, quantity }) => (
          <div key={p.id} className="summary__row">
            <span>
              <span className="strong block">{p.name} {formatVolume(p.volume)}</span>
              <span className="muted small">{p.category?.name} · {formatAbv(p.abv)}</span>
            </span>
            <b className="nowrap">{quantity} бут.</b>
          </div>
        ))}
        <div className="row-between strong"><span>Всего бутылок</span><span>{cart.totalBottles}</span></div>
        {(errors.detail || errors.items || errors.non_field_errors) && (
          <div className="alert">{[].concat(errors.detail || errors.items || errors.non_field_errors).join(' ')}</div>
        )}
        <button type="submit" className="btn btn--primary btn--lg" disabled={busy}>{busy ? 'Отправка…' : 'Создать заказ'}</button>
        <Link to="/cart" className="center-text small">Изменить корзину</Link>
      </aside>
    </form>
  );
}
