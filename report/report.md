# ОТЧЁТ

## о разработке веб-приложения интернет-магазина ножей «KStore»

**ФИО**: Епифанов Игорь
**Группа**: ЭФБО-10-24

---

### СОДЕРЖАНИЕ

1. Введение
2. Постановка задачи
3. Выбор стека технологий
4. Архитектура приложения
5. Реализация серверной части
6. Реализация клиентской части
7. Развёртывание
8. Тестирование
9. Заключение

---

## 1. ВВЕДЕНИЕ

Целью работы являлась разработка полнофункционального веб-приложения интернет-магазина ножей «KStore», обеспечивающего регистрацию пользователей, просмотр каталога товаров, оформление заказов с корзиной, а также администрирование пользователей и заказов.

Актуальность работы обусловлена необходимостью отработки навыков построения клиент-серверных приложений с разделением ответственности между слоями, контейнеризацией и работой с реляционной базой данных.

---

## 2. ПОСТАНОВКА ЗАДАЧИ

В ходе работы требовалось реализовать следующие функциональные возможности:

- регистрация и авторизация пользователей;
- просмотр каталога ножей;
- корзина покупателя;
- оформление заказа с оплатой наличными или картой в магазине;
- просмотр пользователем собственных заказов и их статусов;
- административная учётная запись `admin` / `admin`, имеющая возможность совершать покупки как обычный пользователь;
- создание и удаление учётных записей (как пользовательских, так и административных) из админ-панели;
- отдельное окно отслеживания заказов с возможностью изменения статуса;
- жизненный цикл заказа: `Оформлен → Отменён / Собирается → Собран → Выкуплен`;
- визуальное оформление в японском чёрно-бело-красном стиле.

---

## 3. ВЫБОР СТЕКА ТЕХНОЛОГИЙ

Стек технологий выбран исходя из требований к разделению фронтенда и бэкенда, а также к контейнеризации.

**Таблица 1 — Используемый стек**

| Слой | Технология | Назначение |
|---|---|---|
| Фронтенд | HTML5, CSS3, Vanilla JavaScript | SPA-подобный интерфейс без фреймворков |
| Бэкенд | .NET 8 (ASP.NET Core Web API) | REST API |
| СУБД | PostgreSQL 16 | Хранение данных |
| ORM | Entity Framework Core + Npgsql | Работа с БД |
| Аутентификация | JWT (Microsoft.AspNetCore.Authentication.JwtBearer) | Токенная авторизация |
| Хэширование | BCrypt.Net-Next | Хранение паролей |
| Контейнеризация | Docker + Docker Compose | Развёртывание |
| Веб-сервер фронта | nginx:alpine | Раздача статики |

Отказ от фронтенд-фреймворков обусловлен целью создать максимально устойчивую независимую клиентскую сторону.

---

## 4. АРХИТЕКТУРА ПРИЛОЖЕНИЯ

Приложение разбито на три контейнера: `db` (PostgreSQL), `api` (.NET 8) и `web` (nginx со статикой). Взаимодействие фронтенда и бэкенда осуществляется по HTTP через REST API.

**Листинг 1 — `docker-compose.yml`**

```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_DB: kstore
      POSTGRES_USER: kstore
      POSTGRES_PASSWORD: kstore
    volumes: [ "pgdata:/var/lib/postgresql/data" ]

  api:
    build: ./api
    ports: ["5000:8080"]
    environment:
      - ConnectionStrings__Default=Host=db;Database=kstore;Username=kstore;Password=kstore
      - Jwt__Key=SuperSecretKeyForJWTTokenThatIsAtLeast32CharactersLong
    depends_on: [ db ]

  web:
    image: nginx:alpine
    ports: ["8080:80"]
    volumes: [ "./web:/usr/share/nginx/html:ro" ]
    depends_on: [ api ]

volumes:
  pgdata:
```

Структура проекта организована по слоям: `Models` (доменные сущности), `Data` (контекст БД и сиды), `DTOs` (контракты API), `Services` (вспомогательные сервисы), `Controllers` (REST-контроллеры).

---

## 5. РЕАЛИЗАЦИЯ СЕРВЕРНОЙ ЧАСТИ

### 5.1. Модель данных

Определены пять сущностей: `User`, `Product`, `CartItem`, `Order`, `OrderItem`. Связи: пользователь → заказы (1:N), пользователь → корзина (1:N), заказ → позиции заказа (1:N), позиция → товар (N:1).

**Листинг 2 — `Models/Order.cs`**

```csharp
public class Order
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string Status { get; set; } = "Created";
    public string PaymentMethod { get; set; } = "Cash";
    public decimal Total { get; set; }
    public List<OrderItem> Items { get; set; } = new();
}
```

### 5.2. Инициализация БД и учётная запись администратора

При первом запуске создаётся учётная запись `admin` с паролем `admin` и заполняется каталог товаров.

**Листинг 3 — фрагмент `Data/SeedData.cs`**

```csharp
if (!db.Users.Any(u => u.Username == "admin"))
{
    db.Users.Add(new User
    {
        Username = "admin",
        PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin"),
        IsAdmin = true
    });
}
```

### 5.3. Аутентификация

Пароли хэшируются алгоритмом BCrypt. После входа формируется JWT-токен с клеймами `NameIdentifier`, `Name` и `Role`. Роль `Admin` присваивается всем административным учётным записям, что позволяет использовать стандартный атрибут `[Authorize(Roles = "Admin")]`.

**Листинг 4 — фрагмент `Services/TokenService.cs`**

```csharp
var claims = new List<Claim>
{
    new(ClaimTypes.NameIdentifier, user.Id.ToString()),
    new(ClaimTypes.Name, user.Username),
    new(ClaimTypes.Role, user.IsAdmin ? "Admin" : "User")
};
var token = new JwtSecurityToken(
    issuer: _config["Jwt:Issuer"],
    audience: _config["Jwt:Audience"],
    claims: claims,
    expires: DateTime.UtcNow.AddDays(7),
    signingCredentials: creds);
```

### 5.4. Корзина

Корзина хранится в таблице `CartItems` и привязана к пользователю. API корзины включает операции получения, добавления, изменения количества и удаления позиции. При повторном добавлении товара количество инкрементируется.

### 5.5. Оформление заказа

При оформлении заказа выполняется перенос всех позиций из корзины в новую сущность `Order`, рассчитывается итоговая сумма, корзина очищается.

**Листинг 5 — фрагмент `OrdersController.Checkout`**

```csharp
if (dto.PaymentMethod != "Cash" && dto.PaymentMethod != "Card")
    return BadRequest(new { error = "Недопустимый способ оплаты" });

var cart = await _db.CartItems.Include(c => c.Product)
    .Where(c => c.UserId == UserId).ToListAsync();
if (!cart.Any()) return BadRequest(new { error = "Корзина пуста" });

var order = new Order
{
    UserId = UserId,
    PaymentMethod = dto.PaymentMethod,
    Status = "Created",
    Total = cart.Sum(c => c.Product.Price * c.Quantity),
    Items = cart.Select(c => new OrderItem { ... }).ToList()
};
_db.Orders.Add(order);
_db.CartItems.RemoveRange(cart);
await _db.SaveChangesAsync();
```

### 5.6. Админ-панель

Администратор имеет доступ к управлению пользователями и к списку всех заказов. Удаление собственной учётной записи заблокировано на уровне контроллера. Допустимые статусы заказа проверяются по белому списку.

**Листинг 6 — фрагмент `AdminController.UpdateStatus`**

```csharp
var valid = new[] { "Created", "Cancelled", "Collecting", "Collected", "Purchased" };
if (!valid.Contains(dto.Status)) return BadRequest(new { error = "Неверный статус" });
var order = await _db.Orders.FindAsync(id);
if (order == null) return NotFound();
order.Status = dto.Status;
await _db.SaveChangesAsync();
```

---

## 6. РЕАЛИЗАЦИЯ КЛИЕНТСКОЙ ЧАСТИ

Фронтенд представлен набором статических HTML-страниц (`index.html`, `login.html`, `register.html`, `profile.html`, `admin.html`), общих скриптов (`api.js`, `common.js`) и страничных модулей. Взаимодействие с API построено на `fetch` с автоматическим добавлением заголовка `Authorization: Bearer <token>`.

**Листинг 7 — `js/api.js`**

```js
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (getToken()) headers['Authorization'] = 'Bearer ' + getToken();
  const res = await fetch(API_URL + path, { ...options, headers });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    if (res.status === 401) { clearAuth(); }
    throw new Error((data && data.error) || `Ошибка ${res.status}`);
  }
  return data;
}
```

Визуальный стиль реализован через CSS-переменные и оформлен в виде японской палитры. Основной фон — почти чёрный, акцент — насыщенный красный `#c8102e`, текст — белый. В hero-блоке используется декоративный иероглиф «刀» («меч») с низкой прозрачностью.

**Листинг 8 — фрагмент `css/style.css`**

```css
:root {
  --bg: #0a0a0a;
  --panel: #141414;
  --border: #2a2a2a;
  --text: #f0f0f0;
  --red: #c8102e;
  --red-2: #e63946;
  --red-dark: #8b0a1f;
}
.hero::before {
  content: '刀';
  font-size: 22rem;
  color: rgba(200,16,46,0.06);
  font-family: serif;
}
```

Админ-панель вынесена в отдельную страницу `admin.html`. Отслеживание заказов реализовано в модальном окне с таблицей, каждая строка которой содержит выпадающий список для смены статуса.

---

## 7. РАЗВЁРТЫВАНИЕ

Развёртывание выполняется одной командой:

```
docker compose up --build
```

- API доступен по адресу `http://localhost:5000`;
- статический фронтенд — по адресу `http://localhost:8080`;
- PostgreSQL — на порту `5432`.

Инициализация схемы БД осуществляется через `EnsureCreated()` с повторными попытками на случай, если контейнер `db` ещё не готов принимать соединения.

---

## 8. ТЕСТИРОВАНИЕ

Проверены следующие сценарии:

**Таблица 2 — Результаты функционального тестирования**

| № | Сценарий | Ожидаемый результат | Факт |
|---|---|---|---|
| 1 | Регистрация нового пользователя | Создан, выдаётся JWT | Соответствует |
| 2 | Вход под `admin` / `admin` | Успех, доступна админ-панель | Соответствует |
| 3 | Добавление товара в корзину | Позиция появляется, счётчик растёт | Соответствует |
| 4 | Оформление заказа | Заказ создан, корзина пуста | Соответствует |
| 5 | Просмотр своих заказов | Отображаются со статусом | Соответствует |
| 6 | Смена статуса админом | Статус обновляется в БД | Соответствует |
| 7 | Удаление админом пользователя | Удалён из списка | Соответствует |
| 8 | Попытка удалить себя | Заблокирована | Соответствует |
| 9 | Попытка покупки гостем | Редирект на вход | Соответствует |

В ходе тестирования была выявлена и устранена ошибка несоответствия регистра свойств JSON (`Product.price` → `product.price`) — стандартная проблема при работе ASP.NET Core с camelCase-сериализацией.

---

## 9. ЗАКЛЮЧЕНИЕ

В результате работы разработано веб-приложение интернет-магазина ножей «KStore», реализующее весь заявленный функционал: регистрацию и авторизацию, каталог, корзину, оформление заказов с оплатой наличными или картой в магазине, просмотр заказов пользователем, а также админ-панель с управлением пользователями и отслеживанием заказов.

Приложение полностью контейнеризировано, развёртывается одной командой, легко масштабируется по слоям и может быть расширено дополнительными разделами (например, редактированием каталога из админ-панели) без изменения архитектуры.

В ходе работы были закреплены навыки построения REST API на ASP.NET Core, работы с PostgreSQL через EF Core, JWT-авторизации, а также реализации адаптивного SPA-подобного интерфейса на чистом JavaScript без использования сторонних фреймворков.