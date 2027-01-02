# FemFlow — женская энергия

Статический контентно-интерактивный портал на Hugo Extended без Node.js и npm.

## Стек

- Hugo Extended `0.174.0` — генератор и встроенные шаблоны;
- чистый HTML5, CSS и Vanilla JS в `static/`;
- локальный htmx `2.0.11` в `static/js/htmx.min.js`;
- локальные шрифты Cormorant Garamond и Nunito Sans в `static/fonts/`;
- GitHub Pages + GitHub Actions.

## Локальный запуск

```bash
make dev   # то же, что hugo server -D
```

Production-сборка:

```bash
hugo --gc --minify
```

## GitHub Pages

1. Запушьте проект в репозиторий на GitHub (ветка `main`).
2. В настройках репозитория: **Settings → Pages → Build and deployment → Source** выберите **GitHub Actions**.
3. Workflow `.github/workflows/hugo.yaml` деплоит сайт при каждом пуше в `main` и доступен для ручного запуска через **Actions → Deploy Hugo site to GitHub Pages → Run workflow** (`workflow_dispatch`).

Production-домен — `https://femflow.ru/`. В CI `baseURL` подставляется автоматически через `actions/configure-pages`, поэтому проект работает и по адресу `https://username.github.io/repository/`, и на кастомном домене. В `hugo.toml` для локальных production-сборок указан `https://femflow.ru/`; при смене домена обновите его там же. Домен должен быть делегирован у регистратора на NS Selectel (`a.ns.selectel.ru`, `b.ns.selectel.ru`, `c.ns.selectel.ru`, `d.ns.selectel.ru`), а в панели Selectel нужны A-записи на четыре IP GitHub Pages и CNAME `www` → `tashirka1.github.io`. Без делегирования домен не откроется даже с заполненной зоной.

## Страницы и контент

- `layouts/index.html` — главная: hero с «Мантрой дня» и дыхательным орбом, выбор вайбика по настроению, блок тестов, редакционная подборка статей и сетка разделов.
- `layouts/_default/list.html` — списки разделов с карточками.
- `layouts/_default/single.html` — статьи, аудио, медитации, практики, аффирмации и подборки; FAQ из front matter выводится внизу страницы.
- `layouts/tests/single.html` — интерактивные тесты: вопросы, результаты и скрытые до финала карточки офферов.
- `layouts/guides/list.html` — подборки и витрина курсов из `data/offers.yaml` (офферы с `kind: course` или `kind: webinar`).
- `layouts/energy/list.html` и `layouts/energy/single.html` — хаб «Вайб-зарядки» и отдельные страницы вайбиков: выбор настроения, случайный вайбик или «вайб дня», трёхминутная сессия с дыханием, фоновая музыка и финальная фраза.
- `layouts/matkoy/single.html` — отдельная страница «Дыши маткой» с собственным дизайном: крупная типографика, стикеры, бегущая строка, сертификат подышавшей и тот же движок сессии.
- `layouts/partials/article-card.html`, `content-eyebrow.html`, `content-meta.html`, `offer-card.html`, `seo-schema.html`, `breadcrumbs-*.html` — переиспользуемые карточки, подписи, JSON-LD и хлебные крошки.

В `content/` уже есть каркас: индексы всех разделов, две аудиостраницы, медитация, практика, аффирмации, три статьи с FAQ и подборка книг. Тексты и офферы `demo-*` — заготовки для наполнения, а не финальный контент.

Демо-аудио лежит в `static/audio/demo-432-pad.wav` (32 секунды, мягкий пэд с настройкой A = 432 Гц). Это временная запись для проверки плеера и фоновой музыки «Вайб-зарядки»; замените её полноценными мантрами и медитациями.

## Тесты

Движок лежит в `static/js/tests.js`, подключается глобально через `baseof.html` и сам инициализируется после htmx-переходов. Тест полностью клиентский: ответы, дата рождения и результат никуда не отправляются, форм сбора email нет.

Определение теста хранится во front matter страницы в `content/tests/`:

- `engine: "quiz"` + `scoring: "range"` — сумма баллов, результат выбирается по `range.min` / `range.max` (например, «Уровень энергии»).
- `engine: "quiz"` + `scoring: "top"` — побеждает измерение с максимальной суммой; у результата указывается `dimension` (например, «Четыре стихии»).
- `engine: "matrix"` — калькулятор по дате рождения; вопросы не нужны, результат выбирается по числу «Опоры» из `range`.

У каждого результата есть `title`, `description` и `offers` со списком ID из `data/offers.yaml`. Hugo заранее рендерит карточки офферов для всех результатов и прячет их; после ответа JS показывает только карточки выбранного результата. Поэтому партнёрские ссылки остаются обычными HTML-ссылками с `rel="nofollow sponsored"` и `target="_blank"`.

Сейчас в разделе три теста: «Уровень энергии», «Четыре стихии» и «Матрица энергии». Перед публикацией проверьте тексты, пороговые значения и привязку офферов.

## Аффирмации

Аффирмации входят в раздел «Практики»: страница `/practices/prinyatie-sebya/`, старый адрес `/affirmations/prinyatie-sebya/` ведёт на новый через alias. Список фраз хранится во front matter страницы в поле `items`, а в тексте используется шорткод:

```go-html-template
{{< affirmations >}}
```

Шорткод выводит карточки с кнопками «Скопировать» и «Карточка для соцсетей». Скрипт `static/js/affirmations.js` копирует текст в буфер обмена (с fallback для старых браузеров) и рисует PNG 1080×1350 на Canvas: фон, ауры, знак бренда, фразу и домен сайта. Библиотек и серверных запросов нет, картинка скачивается как `prinyatie-sebya-1.png`.

## Курсы и фильтры

Курсы и вебинары выводятся в разделе `/guides/` («Подборки») блоком «Курсы и вебинары» и собираются из офферов с `kind: course` или `kind: webinar`. Старый адрес `/courses/` ведёт на `/guides/` через alias. Темы фильтров задаются в `content/guides/_index.md` полем `courseTopics`; на карточки офферов темы попадают из `topics` в `data/offers.yaml`. Фильтрация клиентская, скрипт `static/js/courses.js` обновляет `aria-pressed`, счётчик и пустое состояние. При возврате через htmx-историю фильтры инициализируются заново.

## Вайб-зарядка

Страница `/energy/` — хаб: сценарии хранятся во front matter [content/energy/_index.md](content/energy/_index.md) в поле `vibes` (название, эмодзи, акцентный цвет, дыхательный паттерн, четыре этапа по 30/60/60/30 секунд, финальная фраза и ссылка на материал). Сейчас вручную подобраны восемь вайбиков; поле `note` выводит короткое предупреждение в сессии и результате. `Вайб дня` вычисляется по дате по Москве.

У каждого вайбика есть полноценная страница `/energy/<id>/` (например, `/energy/na-nule/`): карточки хаба ведут на неё, а режимы «Вайб дня» и «Случайно» открывают соответствующую страницу. Страницы вайбиков лежат в `content/energy/`, получают уникальные title/description, хлебные крошки и попадают в sitemap.

«Дыхание маткой» вынесено из списка вайбиков в отдельную страницу `/dyhanie-matkoy/` ([content/dyhanie-matkoy.md](content/dyhanie-matkoy.md)). У неё свой шаблон, яркий дизайн, бегущая строка, сертификат подышавшей и короткая справка про третье лёгкое. Старый адрес `/energy/dyhanie-matkoy/` ведёт на новый URL. На странице `/energy/` ссылки на неё нет.

Скрипт `static/js/energy.js` работает без библиотек и сервера: таймер на 3 минуты с паузой, анимация дыхания (отключается при `prefers-reduced-motion`), фоновая музыка, результат и повтор. Инициализация происходит и после htmx-переходов, страница возвращается в состояние «Начать» при возврате через историю.

Фоновая музыка — `/audio/demo-432-pad.wav` (демо-трек, зациклен, громкость 0.35). Она запускается вместе с сессией по кнопке «Начать», останавливается на паузе/результате и отключается кнопкой «Музыка»; выбор запоминается в `localStorage`. При старте музыки глобальный аудиоплеер ставится на паузу, чтобы не было двух дорожек одновременно. Кнопка «Скопировать ссылку» копирует полный URL страницы вайбика.

## SEO

- `layouts/partials/seo-schema.html` собирает JSON-LD: `Organization`, `WebSite`, `Article`, `AudioObject`, `FAQPage`, `BreadcrumbList`, `ItemList`, `Quiz`, `CollectionPage` и `WebPage` по типу страницы.
- Хлебные крошки выводятся в `baseof.html` для всех страниц, кроме главной, и строятся из того же partial, что и `BreadcrumbList`.
- У статей блога с полем `faq` выводится видимый блок «Частые вопросы» и `FAQPage`.
- `sitemap.xml` генерирует Hugo; `layouts/robots.txt` добавляет корректную строку `Sitemap` с учётом `baseURL`.
- У аудиостраниц должны быть заполнены `audio`/`audio_url`, `audio_type`, `duration_iso`; у подборок с офферами — поле `offers`.
- Иконки: `static/favicon.ico` (16/32/48), `favicon.svg`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png` (180×180). Манифест — `static/manifest.json` с иконками 192/512 в `static/icons/`; теги иконок и манифеста выводятся в `baseof.html`. `twitter:site` появится после заполнения `[params.seo] twitterHandle`.

## Правовые страницы, 404 и OG

- `/privacy/`, `/cookies/` и `/advertising/` — шаблоны юридических документов. Владелец и контактный email подставляются из `[params.legal]` в `hugo.toml`. Контактный email уже заполнен (`tashirka1@gmail.com`), владелец указан как редакция; перед публикацией укажите юрлицо/ИП и проверьте тексты у юриста.
- `layouts/404.html` — брендированная страница «Страница не найдена» с `noindex, follow` и ссылками на главную, тесты и аудио.
- `static/images/og-default.jpg` — baseline JPEG 1200×630; мета-теги `og:image`, `og:image:secure_url`, `og:image:type`, `og:image:alt` и `twitter:image` выводятся в `baseof.html`.
- В workflow после сборки добавлена проверка: если в `/blog/` появится внешняя ссылка `<a href="http…">`, сборка завершится ошибкой.
- Оставшиеся задачи и порядок запуска — в [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md).

## Аналитика

Подключена «Яндекс Метрика» с ID `116878510`. ID хранится в `[params.analytics] yandexMetrika` в `hugo.toml`, код счётчика — в `layouts/partials/metrika.html`, noscript-пиксель — в `layouts/partials/metrika-noscript.html`. Если ID пустой, оба partial ничего не выводят.

Включены `webvisor` и `clickmap`, а для htmx-переходов после `htmx:afterSettle` отправляется `ym(..., 'hit', ...)`, чтобы смена страниц без перезагрузки тоже попадала в статистику. Уведомление о cookies выводится через `partials/cookie-banner.html` и `static/js/cookies.js` (согласие хранится в `localStorage` как `femflowCookieConsent`); перед публикацией текст и необходимость согласия стоит проверить у юриста. Блок интерактивных тестов помечен `ym-hide-content` и `ym-disable-clickmap`, а поля тестов — `ym-disable-keys`: ответы и дата рождения не должны попадать в Вебвизор и карту кликов. Тексты `/privacy/` и `/cookies/` обновлены под Метрику; перед публикацией их всё ещё стоит проверить у юриста.

## Соцсети

Для превью в мессенджерах и соцсетях на всех страницах выводятся `og:image`, `og:image:width/height`, `og:image:alt`, `twitter:card=summary_large_image`, `twitter:image`, `twitter:title` и `twitter:description`. Картинка — `static/images/og-default.jpg`.

В `hugo.toml` включён `minify.tdewolff.html.keepQuotes = true`: без него `--minify` убирает кавычки у атрибутов (`property=og:image`), и часть соцсетей не находит картинку.

Соцсети кешируют превью по URL страницы. Если ссылку делили до появления `og:image` или картинка менялась, старый кеш может показывать превью без изображения. После деплоя обновите кеш: Telegram — бот `@WebpageBot`, VK/OK — повторная публикация ссылки или кнопка обновления превью, Facebook — Sharing Debugger, X — Card Validator. Для быстрой проверки можно открыть страницу с параметром `?v=2`.

## Шорткоды

### `audio` — запуск трека в сквозном плеере

Трек можно взять со страницы `/audio/<id>/` или `/meditations/<id>/` по её slug:

```go-html-template
{{< audio id="adi-shakti" >}}
```

Для этого во front matter страницы трека должны быть поля:

```yaml
title: "Ади Шакти"
subtitle: "Мантра"
audio: "/audio/adi-shakti.mp3"   # или audio_url: "https://cdn.example.com/..."
```

Путь в `audio`/`audio_url` может быть корневым от сайта (`/audio/...`) или полным URL. Префикс подпапки GitHub Pages добавляется автоматически. На самой странице трека ссылка «Текст и описание» не дублируется.

Прямой запуск без страницы:

```go-html-template
{{< audio
  src="/audio/demo.mp3"
  title="Демо-трек"
  subtitle="Практика"
  link="/audio/adi-shakti/"
>}}
```

`id` можно передать позиционно (`{{< audio "adi-shakti" >}}`), остальные параметры — именованно. Если страница по `id` не найдена либо не указан источник, сборка завершается ошибкой.

### `offer` — партнёрская карточка Admitad

```go-html-template
{{< offer id="demo-litres-book" >}}
```

Карточка берётся из `data/offers.yaml` по ключу. Кнопка CTA всегда получает `rel="nofollow sponsored"` и `target="_blank"`. В разделах `/blog/` карточка запрещена: сборка выдаст ошибку, чтобы информационные статьи не содержали прямых партнёрских ссылок. Для блога используйте внутренние виджеты и ведите пользователя на `/guides/`.

Обязательные поля оффера: `title`, `url`. Поля `kind`, `partner`, `badge`, `subtitle`, `description`, `image`, `image_alt`, `cta`, `advertiser`, `erid`, `topics` — необязательные. `kind: course` или `kind: webinar` выводит оффер в блок курсов на `/guides/`; `book` и `product` используются в подборках. Записи `demo-*` в `data/offers.yaml` являются демонстрационными: замените ссылки и тексты на реальные офферы.

### `rsy` — контейнер под блок РСЯ

```go-html-template
{{< rsy id="R-A-123456-7" height="280" >}}
```

`id` — идентификатор рекламного блока, `height` — желаемая минимальная высота в пикселях (по умолчанию `280`). Шорткод резервирует место до загрузки рекламы, чтобы не было скачков вёрстки (CLS), и выводит контейнер с уникальным DOM-идентификатором, `data-rsy-id` и `data-rsy-container`.

### РСЯ: статус TODO

Инициализация РСЯ пока намеренно не подключена: внешний загрузчик `https://yandex.ru/ads/system/context.js` и вызов `Ya.Context.AdvManager.render` не загружаются. В коде оставлены TODO-комментарии в `layouts/shortcodes/rsy.html` и `layouts/_default/baseof.html`. Когда появятся реальные `blockId`, нужно добавить загрузчик, модуль инициализации блоков и повторный рендер после htmx-переходов. Сейчас шорткод можно использовать только как контейнер с зарезервированной высотой.

## Аудиоплеер

`static/js/player.js` обслуживает один закреплённый плеер из `baseof.html`. Трек запускается кнопками из шорткода `audio`, плеер остаётся на месте при htmx-переходах благодаря `hx-preserve="true"`. Поддерживаются play/pause, перемотка, mute, время, синхронизация кнопок «Слушать/Пауза» после перехода и Media Session API. Название трека в плеере намеренно не является ссылкой: переход на страницу трека выполняется ссылкой «Текст и описание» внутри аудио-виджета, чтобы случайная полная перезагрузка не прерывала воспроизведение.

## Сторонние файлы и лицензии

- `static/js/htmx.min.js` — htmx `2.0.11`, лицензия 0BSD (текст рядом: `static/js/htmx.LICENSE.txt`).
- `static/fonts/cormorant-garamond/` — Cormorant Garamond, SIL Open Font License 1.1 (`OFL.txt`).
- `static/fonts/nunito-sans/` — Nunito Sans, SIL Open Font License 1.1 (`OFL.txt`).
