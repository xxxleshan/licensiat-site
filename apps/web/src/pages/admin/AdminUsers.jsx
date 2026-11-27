import { useState } from 'react';
import { api } from '../../api.js';
import { useApi, useDebounced } from '../../hooks.js';

const EMPTY = { company_name: '', inn: '', email: '', phone: '' };

export default function AdminUsers() {
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const users = useApi(() => api.adminUsers({ search: q }), [q]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const err = (k) => errors[k] && <span className="field__error">{[].concat(errors[k]).join(' ')}</span>;

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await api.adminCreateUser(form);
      setNotice(`Пользователь создан, логин и пароль отправлены на ${form.email}`);
      setForm(EMPTY);
      setShowForm(false);
      users.reload();
    } catch (er) {
      setErrors(er.data && typeof er.data === 'object' ? er.data : { detail: er.message });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (u) => {
    if (!window.confirm(`Удалить пользователя ${u.company_name}? Действие необратимо.`)) return;
    try { await api.adminDeleteUser(u.id); users.reload(); } catch (er) { setNotice(er.message); }
  };

  const reset = async (u) => {
    if (!window.confirm(`Сгенерировать новый пароль для ${u.company_name} и отправить на ${u.email}?`)) return;
    try { await api.adminResetPassword(u.id); setNotice(`Новый пароль отправлен на ${u.email}`); } catch (er) { setNotice(er.message); }
  };

  return (
    <div className="stack">
      <div className="toolbar">
        <h1 className="h1">Пользователи</h1>
        <div className="toolbar__controls">
          <input className="input input--search" type="search" placeholder="Поиск по названию или ИНН"
            value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="button" className="btn btn--primary" onClick={() => setShowForm((v) => !v)}>+ Создать пользователя</button>
        </div>
      </div>

      {notice && <div className="notice" onClick={() => setNotice('')}>{notice}</div>}

      {showForm && (
        <form className="card card--accent form-grid form-grid--3" onSubmit={create}>
          <label className="field span-2">Полное наименование юрлица
            <input className="input" required placeholder="ООО «…»" value={form.company_name} onChange={set('company_name')} />{err('company_name')}
          </label>
          <label className="field">ИНН
            <input className="input" required pattern="\d{10}|\d{12}" title="10 или 12 цифр" placeholder="10 или 12 цифр" value={form.inn} onChange={set('inn')} />{err('inn')}
          </label>
          <label className="field">Email (логин)
            <input className="input" type="email" required placeholder="client@company.ru" value={form.email} onChange={set('email')} />{err('email')}
          </label>
          <label className="field">Телефон
            <input className="input" type="tel" placeholder="+7 (___) ___-__-__" value={form.phone} onChange={set('phone')} />{err('phone')}
          </label>
          <label className="field">Пароль
            <input className="input" readOnly value="сгенерируется автоматически" />
          </label>
          {errors.detail && <div className="alert span-3">{errors.detail}</div>}
          <div className="span-3 actions">
            <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Создание…' : 'Создать и отправить доступ на почту'}</button>
            <button type="button" className="btn btn--outline-gray" onClick={() => setShowForm(false)}>Отмена</button>
          </div>
        </form>
      )}

      {users.error && <div className="alert">{users.error.message}</div>}
      <div className="card table-wrap">
        <table className="table">
          <thead><tr><th>Юрлицо</th><th>ИНН</th><th>Логин</th><th>Телефон</th><th>Создан</th><th /></tr></thead>
          <tbody>
            {users.loading && <tr><td colSpan="6" className="muted">Загрузка…</td></tr>}
            {!users.loading && users.data?.length === 0 && <tr><td colSpan="6" className="muted">Пользователей нет</td></tr>}
            {(users.data || []).map((u) => (
              <tr key={u.id}>
                <td className="strong">{u.company_name}</td>
                <td>{u.inn}</td>
                <td>{u.email}</td>
                <td>{u.phone}</td>
                <td className="muted">{u.date_joined ? new Date(u.date_joined).toLocaleDateString('ru-RU') : ''}</td>
                <td className="right nowrap">
                  <button type="button" className="link-btn" onClick={() => reset(u)}>Сбросить пароль</button>
                  <button type="button" className="link-btn link-btn--danger" onClick={() => remove(u)}>Удалить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
