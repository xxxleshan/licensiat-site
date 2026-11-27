import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { CALL_CENTER_PHONE, COMPANY_NAME } from '../config.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(form.username.trim(), form.password);
      navigate(user.is_staff ? '/admin/users' : '/', { replace: true });
    } catch (err) {
      setError(err.status === 400 || err.status === 401 ? 'Неверный логин или пароль' : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="layout">
      <header className="topbar"><div className="topbar__brand">{COMPANY_NAME}</div></header>
      <main className="center">
        <form className="card login" onSubmit={submit}>
          <div>
            <h1 className="h2">Вход для клиентов</h1>
            <p className="muted">Логин и пароль выдаёт администратор после регистрации через колл-центр.</p>
          </div>
          <label className="field">Логин
            <input className="input" type="text" autoComplete="username" required
              value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </label>
          <label className="field">Пароль
            <input className="input" type="password" autoComplete="current-password" required
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </label>
          {error && <div className="alert">{error}</div>}
          <button className="btn btn--primary" type="submit" disabled={busy}>{busy ? 'Вход…' : 'Войти'}</button>
          <p className="muted small center-text">Нет доступа? Позвоните в колл-центр: {CALL_CENTER_PHONE}</p>
        </form>
      </main>
      <footer className="footer">Только для юридических лиц. Продажа алкогольной продукции лицам до 18 лет запрещена.</footer>
    </div>
  );
}
