import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="admin">
      <nav className="admin__side">
        <div className="admin__title">Админ-панель</div>
        <NavLink to="/admin/users">Пользователи</NavLink>
        <NavLink to="/admin/products">Товары и остатки</NavLink>
        <button type="button" className="admin__logout" onClick={() => { logout(); navigate('/login'); }}>Выйти</button>
      </nav>
      <main className="admin__main">
        <Outlet />
      </main>
    </div>
  );
}
