# Фронтенд сайта заказов (React + Vite)

## Запуск

```bash
npm install
npm run dev        # http://localhost:5173, /api проксируется на Django :8000
npm run build      # сборка в dist/
```

Переменные окружения (`.env`, по желанию):

```
VITE_API_URL=/api
VITE_COMPANY_NAME=ООО «Ваша компания»
VITE_CALL_CENTER_PHONE=+7 (000) 000-00-00
```

## Маршруты

| Путь | Экран | Доступ |
|---|---|---|
| `/login` | Вход | все |
| `/` | Каталог | клиент |
| `/cart` | Корзина | клиент |
| `/checkout` | Оформление заказа | клиент |
| `/order/:id` | Заказ отправлен | клиент |
| `/admin/users` | Пользователи | `is_staff` |
| `/admin/products` | Товары и остатки | `is_staff` |

Корзина хранится в `localStorage`, авторизация через DRF TokenAuthentication (`Authorization: Token <token>`).

## API, которое ждёт фронт

Пагинация DRF (`{results: [...]}`) поддерживается, но можно отдавать и просто массив.

### Авторизация
- `POST /api/auth/login/` `{username, password}` → `{token, user}`
- `GET /api/me/` → `user`

`user`: `{id, email, company_name, inn, phone, default_address?, is_staff}`

### Каталог
- `GET /api/categories/` → `[{id, name}]`
- `GET /api/products/?category=<id>&search=<str>` → `[product]`

`product`: `{id, name, category: {id, name}, abv: "40.0", volume: "0.50", stock: 240, image: "/media/..." | null}`

### Заказ
- `POST /api/orders/` → `{id}`

```json
{
  "phone": "+7...", "address": "...",
  "delivery_from": "2026-12-01", "delivery_to": "2026-12-03",
  "comment": "...",
  "items": [{"product": 1, "quantity": 60}]
}
```
Юрлицо и ИНН бэкенд берёт из профиля пользователя и вместе с заказом отправляет письмо администратору.
Ошибки валидации отдаются в формате DRF (`{"field": ["..."]}`), фронт показывает их под полями.

### Админка (только `is_staff`)
- `GET /api/admin/users/?search=` → `[{id, company_name, inn, email, phone, date_joined}]`
- `POST /api/admin/users/` `{company_name, inn, email, phone}` (пароль генерирует бэк и отправляет на email)
- `DELETE /api/admin/users/:id/`
- `POST /api/admin/users/:id/reset-password/`
- `GET /api/admin/products/` → `[product]`
- `POST /api/admin/products/` и `PATCH /api/admin/products/:id/` — multipart: `name, category, abv, volume, stock, image?`
- `DELETE /api/admin/products/:id/`
- `POST /api/admin/products/stock/` `[{id, stock}]` — массовое сохранение остатков
- `POST /api/admin/products/import/` — multipart `file` (XLSX/CSV), обновление каталога → `{detail}`
- `POST /api/admin/products/stock-import/` — multipart `file`, обновление остатков → `{detail}`
