import { useEffect, useRef, useState } from 'react';
import { api } from '../../api.js';
import { formatAbv, formatVolume, useApi } from '../../hooks.js';

const EMPTY = { id: null, name: '', category: '', abv: '', volume: '', stock: '', image: null };

export default function AdminProducts() {
  const categories = useApi(() => api.categories(), []);
  const products = useApi(() => api.adminProducts(), []);
  const [stock, setStock] = useState({}); // правки остатков: { id: value }
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const catalogFile = useRef(null);
  const stockFile = useRef(null);

  useEffect(() => { setStock({}); }, [products.data]);

  const dirty = Object.keys(stock).length > 0;
  const set = (k) => (e) => setForm({ ...form, [k]: k === 'image' ? e.target.files[0] : e.target.value });
  const err = (k) => errors[k] && <span className="field__error">{[].concat(errors[k]).join(' ')}</span>;

  const openNew = () => {
    setErrors({});
    setForm({ ...EMPTY, category: categories.data?.[0]?.id || '' });
  };
  const openEdit = (p) => {
    setErrors({});
    setForm({ id: p.id, name: p.name, category: p.category?.id || '', abv: p.abv, volume: p.volume, stock: p.stock, image: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    ['name', 'category', 'abv', 'volume', 'stock'].forEach((k) => fd.append(k, String(form[k]).replace(',', '.')));
    if (form.image) fd.append('image', form.image);
    setBusy(true);
    try {
      if (form.id) await api.adminUpdateProduct(form.id, fd);
      else await api.adminCreateProduct(fd);
      setNotice(form.id ? 'Товар обновлён' : 'Товар добавлен');
      setForm(null);
      products.reload();
    } catch (er) {
      setErrors(er.data && typeof er.data === 'object' ? er.data : { detail: er.message });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Удалить «${p.name}»? Действие необратимо.`)) return;
    try { await api.adminDeleteProduct(p.id); products.reload(); } catch (er) { setNotice(er.message); }
  };

  const saveStock = async () => {
    setBusy(true);
    try {
      await api.adminSaveStock(Object.entries(stock).map(([id, v]) => ({ id: Number(id), stock: Number(v) || 0 })));
      setNotice('Остатки сохранены');
      products.reload();
    } catch (er) { setNotice(er.message); } finally { setBusy(false); }
  };

  const importFile = (fn, label) => async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const res = await fn(file);
      setNotice(`${label}: ${res?.detail || 'готово'}`);
      products.reload();
    } catch (er) { setNotice(`${label}: ${er.message}`); } finally { setBusy(false); }
  };

  return (
    <div className="stack">
      <div className="toolbar">
        <h1 className="h1">Товары и остатки</h1>
        <div className="toolbar__controls">
          <input ref={catalogFile} type="file" accept=".xlsx,.csv" hidden onChange={importFile(api.adminImportCatalog, 'Импорт каталога')} />
          <input ref={stockFile} type="file" accept=".xlsx,.csv" hidden onChange={importFile(api.adminImportStock, 'Обновление остатков')} />
          <button type="button" className="btn btn--outline-gray" disabled={busy} onClick={() => catalogFile.current.click()}>Загрузить каталог (XLSX/CSV)</button>
          <button type="button" className="btn btn--outline-gray" disabled={busy} onClick={() => stockFile.current.click()}>Обновить остатки из файла</button>
          <button type="button" className="btn btn--primary" onClick={openNew}>+ Добавить товар</button>
        </div>
      </div>

      {notice && <div className="notice" onClick={() => setNotice('')}>{notice}</div>}

      {form && (
        <form className="card card--accent form-grid form-grid--5" onSubmit={save}>
          <label className="field span-2">Наименование
            <input className="input" required value={form.name} onChange={set('name')} />{err('name')}
          </label>
          <label className="field">Категория
            <select className="input" required value={form.category} onChange={set('category')}>
              {(categories.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>{err('category')}
          </label>
          <label className="field">Крепость, %
            <input className="input" required inputMode="decimal" placeholder="40" value={form.abv} onChange={set('abv')} />{err('abv')}
          </label>
          <label className="field">Объём, л
            <input className="input" required inputMode="decimal" placeholder="0,5" value={form.volume} onChange={set('volume')} />{err('volume')}
          </label>
          <label className="field">Остаток, бут.
            <input className="input" type="number" min="0" required value={form.stock} onChange={set('stock')} />{err('stock')}
          </label>
          <label className="field span-2">Фото
            <input type="file" accept="image/*" onChange={set('image')} />{err('image')}
          </label>
          {errors.detail && <div className="alert span-2">{errors.detail}</div>}
          <div className="span-2 actions actions--end">
            <button type="submit" className="btn btn--primary" disabled={busy}>Сохранить</button>
            <button type="button" className="btn btn--outline-gray" onClick={() => setForm(null)}>Отмена</button>
          </div>
        </form>
      )}

      {products.error && <div className="alert">{products.error.message}</div>}
      <div className="card table-wrap">
        <table className="table">
          <thead><tr><th>Наименование</th><th>Категория</th><th>Крепость</th><th>Объём</th><th>Остаток, бут.</th><th /></tr></thead>
          <tbody>
            {products.loading && <tr><td colSpan="6" className="muted">Загрузка…</td></tr>}
            {!products.loading && products.data?.length === 0 && <tr><td colSpan="6" className="muted">Товаров нет</td></tr>}
            {(products.data || []).map((p) => (
              <tr key={p.id}>
                <td className="strong">{p.name}</td>
                <td>{p.category?.name}</td>
                <td>{formatAbv(p.abv)}</td>
                <td>{formatVolume(p.volume)}</td>
                <td>
                  <input className="input input--sm" type="number" min="0" aria-label={`Остаток: ${p.name}`}
                    value={stock[p.id] ?? p.stock} onChange={(e) => setStock({ ...stock, [p.id]: e.target.value })} />
                </td>
                <td className="right nowrap">
                  <button type="button" className="link-btn" onClick={() => openEdit(p)}>Изменить</button>
                  <button type="button" className="link-btn link-btn--danger" onClick={() => remove(p)}>Удалить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="actions actions--end">
        <button type="button" className="btn btn--primary" disabled={!dirty || busy} onClick={saveStock}>Сохранить остатки</button>
      </div>
    </div>
  );
}
