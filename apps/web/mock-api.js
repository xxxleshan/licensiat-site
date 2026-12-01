// Фейковый бэкенд для `npm run mock`: все эндпоинты из README, данные в памяти.
// Логин: любой; логин "admin" — администратор (is_staff). Перезапуск сбрасывает данные.

const categories = [
  { id: 1, name: 'Водка' },
  { id: 2, name: 'Коньяк' },
  { id: 3, name: 'Вино' },
  { id: 4, name: 'Виски' },
  { id: 5, name: 'Пиво' },
];
const cat = (id) => categories.find((c) => c.id === Number(id)) || null;

let products = [
  ['Водка «Северная»', 1, '40.0', '0.50', 240],
  ['Водка «Северная»', 1, '40.0', '1.00', 120],
  ['Водка «Кристалл Премиум»', 1, '40.0', '0.70', 0],
  ['Коньяк «Старый город» 5 лет', 2, '40.0', '0.50', 60],
  ['Коньяк «Арарат» 3 звезды', 2, '40.0', '0.25', 300],
  ['Вино красное сухое «Кубань»', 3, '12.0', '0.75', 180],
  ['Вино белое полусладкое «Алазани»', 3, '11.5', '0.75', 90],
  ['Виски «Highland Oak»', 4, '43.0', '0.70', 48],
  ['Пиво светлое «Жигулёвское»', 5, '4.5', '0.50', 1200],
  ['Пиво тёмное «Портер»', 5, '6.0', '0.45', 400],
].map(([name, c, abv, volume, stock], i) => ({ id: i + 1, name, category: cat(c), abv, volume, stock, image: null }));

let users = [
  { id: 1, company_name: 'ООО «Ромашка»', inn: '7701234567', email: 'romashka@example.com', phone: '+7 (900) 111-22-33', date_joined: '2026-10-01T10:00:00Z' },
  { id: 2, company_name: 'ИП Иванов И. И.', inn: '500100732259', email: 'ivanov@example.com', phone: '+7 (900) 444-55-66', date_joined: '2026-11-15T10:00:00Z' },
];
let nextId = { product: products.length + 1, user: users.length + 1, order: 1001 };

const me = (username) =>
  username === 'admin'
    ? { id: 100, email: 'admin@example.com', company_name: 'Администратор', inn: '', phone: '', is_staff: true }
    : { ...users[0], default_address: 'г. Москва, ул. Складская, д. 1', is_staff: false };

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks);
}

async function parse(req) {
  const buf = await readBody(req);
  const type = req.headers['content-type'] || '';
  if (type.includes('multipart/form-data')) {
    const fd = await new Request('http://mock', { method: 'POST', headers: { 'content-type': type }, body: buf }).formData();
    const out = {};
    for (const [k, v] of fd) {
      if (typeof v === 'string') out[k] = v;
      else if (v.size) out[k] = `data:${v.type};base64,${Buffer.from(await v.arrayBuffer()).toString('base64')}`;
    }
    return out;
  }
  return buf.length ? JSON.parse(buf.toString()) : {};
}

function productFrom(data, base = {}) {
  const p = { ...base };
  for (const k of ['name', 'abv', 'volume']) if (data[k] != null) p[k] = data[k];
  if (data.stock != null) p.stock = Number(data.stock) || 0;
  if (data.category != null) p.category = cat(data.category);
  if (data.image) p.image = data.image;
  return p;
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://mock');
  const path = url.pathname.replace(/^\/api/, '');
  const q = url.searchParams;
  const m = req.method;
  const send = (status, data) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.end(data === undefined ? '' : JSON.stringify(data));
  };
  const token = (req.headers.authorization || '').replace(/^Token /, '');
  const user = token.startsWith('mock-') ? me(token.slice(5)) : null;
  let match;

  await new Promise((r) => setTimeout(r, 200)); // немного «сети», чтобы видеть загрузки

  if (path === '/auth/login/' && m === 'POST') {
    const { username, password } = await parse(req);
    if (!username || !password) return send(400, { non_field_errors: ['Введите логин и пароль'] });
    return send(200, { token: `mock-${username}`, user: me(username) });
  }
  if (!user) return send(401, { detail: 'Учётные данные не были предоставлены.' });
  if (path === '/me/') return send(200, user);

  if (path === '/categories/') return send(200, categories);
  if (path === '/products/') {
    const s = (q.get('search') || '').toLowerCase();
    const c = q.get('category');
    return send(200, products.filter((p) => (!c || p.category?.id === Number(c)) && (!s || p.name.toLowerCase().includes(s))));
  }
  if (path === '/orders/' && m === 'POST') {
    const o = await parse(req);
    const errors = {};
    for (const k of ['phone', 'address', 'delivery_from', 'delivery_to']) if (!o[k]) errors[k] = ['Обязательное поле.'];
    if (!o.items?.length) errors.items = ['Корзина пуста.'];
    for (const it of o.items || []) {
      const p = products.find((x) => x.id === it.product);
      if (p && it.quantity > p.stock) errors.items = [`«${p.name}»: в наличии только ${p.stock} шт.`];
    }
    if (Object.keys(errors).length) return send(400, errors);
    console.log('[mock] новый заказ', JSON.stringify(o));
    return send(201, { id: nextId.order++ });
  }

  if (path.startsWith('/admin/') && !user.is_staff) return send(403, { detail: 'Недостаточно прав.' });

  if (path === '/admin/users/') {
    if (m === 'POST') {
      const d = await parse(req);
      if (!d.company_name || !d.inn || !d.email) return send(400, { email: d.email ? undefined : ['Обязательное поле.'], inn: d.inn ? undefined : ['Обязательное поле.'], company_name: d.company_name ? undefined : ['Обязательное поле.'] });
      const u = { id: nextId.user++, company_name: d.company_name, inn: d.inn, email: d.email, phone: d.phone || '', date_joined: new Date().toISOString() };
      users.push(u);
      return send(201, u);
    }
    const s = (q.get('search') || '').toLowerCase();
    return send(200, users.filter((u) => !s || [u.company_name, u.inn, u.email, u.phone].join(' ').toLowerCase().includes(s)));
  }
  if ((match = path.match(/^\/admin\/users\/(\d+)\/reset-password\/$/))) return send(200, { detail: 'Пароль отправлен' });
  if ((match = path.match(/^\/admin\/users\/(\d+)\/$/)) && m === 'DELETE') {
    users = users.filter((u) => u.id !== Number(match[1]));
    return send(204);
  }

  if (path === '/admin/products/') {
    if (m === 'POST') {
      const p = productFrom(await parse(req), { id: nextId.product++, image: null, stock: 0 });
      products.push(p);
      return send(201, p);
    }
    return send(200, products);
  }
  if (path === '/admin/products/stock/' && m === 'POST') {
    for (const { id, stock } of await parse(req)) {
      const p = products.find((x) => x.id === id);
      if (p) p.stock = stock;
    }
    return send(200, { detail: 'Сохранено' });
  }
  if (path === '/admin/products/import/' || path === '/admin/products/stock-import/') {
    await readBody(req);
    return send(200, { detail: 'mock: файл принят, данные не изменены' });
  }
  if ((match = path.match(/^\/admin\/products\/(\d+)\/$/))) {
    const i = products.findIndex((p) => p.id === Number(match[1]));
    if (i < 0) return send(404, { detail: 'Не найдено.' });
    if (m === 'DELETE') {
      products.splice(i, 1);
      return send(204);
    }
    if (m === 'PATCH') {
      products[i] = productFrom(await parse(req), products[i]);
      return send(200, products[i]);
    }
  }

  return send(404, { detail: `mock: нет обработчика для ${m} ${path}` });
}

export default function mockApi() {
  return {
    name: 'mock-api',
    configureServer(server) {
      server.middlewares.use('/api', (req, res, next) => {
        req.url = '/api' + req.url; // connect срезает префикс
        handle(req, res).catch((e) => {
          console.error('[mock]', e);
          res.statusCode = 500;
          res.end(JSON.stringify({ detail: String(e) }));
        });
      });
    },
  };
}
