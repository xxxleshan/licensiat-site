import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { COMPANY_NAME } from '../config.js';

export default function ClientLayout() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  return (
    <div className="layout">
      <header className="topbar">
        <div className="topbar__brand">{COMPANY_NAME}</div>
        <nav className="topbar__nav">
          <NavLink to="/" end>Каталог</NavLink>
          <NavLink to="/cart">Корзина ({count})</NavLink>
          <span className="topbar__user">{user?.company_name}</span>
          <button type="button" className="link-btn link-btn--light" onClick={() => { logout(); navigate('/login'); }}>
            Выйти
          </button>
        </nav>
      </header>
      <Outlet />
      <footer className="footer">Только для юридических лиц. Продажа алкогольной продукции лицам до 18 лет запрещена.</footer>
    </div>
  );
}
