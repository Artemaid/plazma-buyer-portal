# AverDoc buyer portal

[![CI](https://github.com/Artemaid/plazma-buyer-portal/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Artemaid/plazma-buyer-portal/actions/workflows/ci.yml) [![Deploy to GitHub Pages](https://github.com/Artemaid/plazma-buyer-portal/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/Artemaid/plazma-buyer-portal/actions/workflows/deploy.yml)

| Desktop 1440 px                                                                | Mobile 390 px                                                                |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| <img src="docs/desktop.png" alt="AverDoc buyer portal on desktop" width="720"> | <img src="docs/mobile.png" alt="AverDoc buyer portal on mobile" width="390"> |

Учебный кабинет покупателя для заявки №853933. Прототип показывает, как снабженец видит частично подобранную заявку, предварительный счёт и следующий шаг.

## Демо

- Живое демо: https://artemaid.github.io/plazma-buyer-portal/
- Репозиторий: https://github.com/Artemaid/plazma-buyer-portal

Откройте панель «Демо-режим прототипа», чтобы проверить пять этапов и отдельный сценарий доплаты. По умолчанию загружаются исходные данные из `src/data/order.json`: 9 из 10 позиций подобраны, итог равен 131 786 ₽, десятая позиция имеет статус «Ожидает подбора».

## Локальный запуск

```bash
npm install
npm run dev
npm test
npm run test:server
npm run test:e2e
npm run format:check
npm run build
npm run preview
```

## Fullstack режим v3

В репозитории есть минимальный серверный контур на Node.js 22+ и встроенном `node:sqlite`. Сервер поднимает REST API, применяет `server/schema.sql`, идемпотентно загружает учебную заявку и пишет согласование в `order_events`.

```bash
npm run build:server
npm run test:server
npm run start:server
```

После запуска доступны следующие маршруты

- `GET /health`
- `GET /api/orders/:number`
- `GET /api/orders/:number/events`
- `GET /api/orders/:number/invoice`
- `POST /api/orders/:number/approve`

Контракт находится в `openapi.yaml`. Клиент сначала проверяет `/health`. При доступном сервере в шапке показывается `Live REST API + SQLite`, иначе приложение без задержки возвращается к `src/data/order.json` и показывает `Static JSON`. В Docker API также раздаёт собранный `dist`, поэтому весь стек работает на одном порту.

```bash
docker compose up --build
```

## Проверка v4

Playwright smoke поднимает production-сборку и проверяет основной deep-link, сценарий доплаты, сверку счёта, печатный счёт v2, исходный PDF и отсутствие ошибок в консоли.

```bash
npm run test:e2e
```

Для ручной проверки сценарии можно открыть напрямую:

- `/?scenario=partial_paid&wave=2-3` для доплаты по 10-й позиции
- `/?scenario=ready_for_approval` для полного счёта v2 на 10 позиций

Для CI добавлен отдельный workflow. Он проверяет форматирование, тесты фронтенда и API, обе сборки и Docker-образ. Workflow GitHub Pages по-прежнему публикует только `main`.

Для публикации на GitHub Pages нужен Node.js 22+ и авторизованный GitHub CLI.

```bash
gh repo create Artemaid/plazma-buyer-portal --public --source . --remote origin --push
gh workflow run deploy.yml
```

Деплой запускается также автоматически на каждый push в `main`. Vite использует `/plazma-buyer-portal/` в GitHub Actions, а локально оставляет `/`. PDF лежит в `public/invoice-demo.pdf`, поэтому после публикации доступен по адресу `https://artemaid.github.io/plazma-buyer-portal/invoice-demo.pdf`.

## Почему такой стек

React и TypeScript подходят для интерактивного прототипа, где один экран должен честно отражать несколько связанных состояний. Vite даёт быстрый локальный цикл и предсказуемую статическую сборку. Расчёты и статусная машина вынесены в чистые функции, а UI-компоненты отвечают за отдельные смысловые блоки.

## Система статусов и переходов

Обработка заявки и оплата показаны отдельными контурами.

1. **Заявка принята**. 0 из 10 подобрано, счёт ещё не сформирован.
2. **Подбор позиций**. Исходное состояние 9 из 10, предварительный счёт DEMO-853933 не оплачен. Покупатель может скачать его или дождаться десятой позиции.
3. **Готово к согласованию и оплате**. В демо-режиме десятая позиция получает учебную оценку. Итог пересчитывается, а интерфейс просит проверить сопоставление и оплатить счёт.
4. **Оплачена · комплектация и отгрузка**. Оплата подтверждена, показаны волны 2–3 и 5–7 рабочих дней.
5. **Выполнена**. Позиции отгружены, заявка закрыта документами.
6. **Оплачено 9/10 · требуется доплата**. Предварительный счёт v1 на 131 786 ₽ уже оплачен. После подбора десятой позиции показываются итог 152 586 ₽ и доплата 20 800 ₽ по счёту v2.

Частичный подбор остаётся валидным состоянием. Неподобранная позиция не попадает в сумму и не получает цену 0 ₽. Если после оплаты появляется новая позиция или меняется цена, production-система должна создать новую версию счёта и отразить доплату отдельным событием, сохранив предыдущий PDF и историю согласования.

```mermaid
flowchart LR
  received[Заявка принята] --> matching[Подбор позиций]
  matching --> ready[Готово к согласованию]
  matching --> partial[Оплата 9/10]
  partial --> topup[Доплата v2]
  ready --> delivery[Оплата и отгрузка]
  topup --> delivery
  delivery --> completed[Выполнена]
```

```mermaid
flowchart TB
  browser[React + TypeScript] --> adapter[API adapter]
  adapter -->|health ok| rest[Node REST API]
  adapter -->|fallback| json[src/data/order.json]
  rest --> sqlite[(SQLite)]
  rest --> pdf[Учебный PDF]
  ci[GitHub Actions] --> tests[Tests + build + Docker build]
  tests --> pages[GitHub Pages static deploy]
```

## Безопасность (ИБ)

- Для production вход выполняется по подписанной ссылке с коротким TTL или через RBAC-сессию.
- Сервер ищет заказ по номеру из разрешённого контекста и не принимает произвольный `order_id`, что снижает риск IDOR.
- SQL-запросы параметризованы через `node:sqlite` prepared statements.
- Переход согласования проверяется сервером. Неподходящее состояние получает `409`.
- Runtime Docker работает от non-root пользователя и имеет `HEALTHCHECK`.
- Учебный сервер по умолчанию отвечает с `Access-Control-Allow-Origin: *`. В production задаётся `CORS_ORIGIN` с явным allowlist доверенных доменов.
- Секреты и реальные реквизиты в репозитории отсутствуют. Все данные и PDF помечены как учебные.

## Production-архитектура бэкенда

PostgreSQL хранит `orders`, `order_items`, `supplier_offers`, `invoices` и `order_events`. `order_items` связывает запрос покупателя с выбранным предложением поставщика. `invoices` версионирует PDF, валюту, сумму в копейках, статус и причину перевыставления. `order_events` хранит переходы статусной машины и кто их инициировал.

REST API может включать `GET /orders/:id`, `GET /orders/:id/items`, `GET /orders/:id/invoices/:version`, `POST /orders/:id/approve`, `POST /orders/:id/payment-intent` и `GET /orders/:id/events`. Для покупателя используется подписанная ссылка с коротким TTL или RBAC-сессия. Сервис подбора публикует событие в outbox, интеграционный воркер отправляет его в учётную систему через webhook с идемпотентным ключом. Появление десятой позиции создаёт новую версию счёта, а не изменяет уже скачанный документ.

## Ограничения прототипа и использование AI

Это статический прототип без реальной оплаты, поставщиков, авторизации и синхронизации с учётной системой. Реквизиты и PDF учебные и не предназначены для платежей. Демо-оценка десятой позиции придумана только для показа переходов «Готово к согласованию и оплате» и «Оплачено 9/10 · требуется доплата». Она не является данными исходной заявки.

AI использовался как помощник при проектировании структуры и написании кода. Суммы, статусы, формат CSV, доступность PDF и адаптивное поведение проверены локальными тестами и браузерным прогоном. Перед production-использованием понадобятся серверная валидация, права доступа, аудит событий, реальные интеграционные тесты и проверка на физических устройствах.
