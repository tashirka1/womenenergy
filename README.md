# Женская энергия

Статический контентно-интерактивный портал на Hugo Extended без Node.js и npm.

## Стек

- Hugo Extended `0.174.0` — генератор и встроенные шаблоны;
- чистый HTML5, CSS и Vanilla JS в `static/`;
- локальный htmx `2.0.11` в `static/js/htmx.min.js`;
- локальные шрифты Cormorant Garamond и Nunito Sans в `static/fonts/`;
- GitHub Pages + GitHub Actions.

## Локальный запуск

```bash
hugo server -D
```

Production-сборка:

```bash
hugo --gc --minify
```

## GitHub Pages

1. Запушьте проект в репозиторий на GitHub (ветка `main`).
2. В настройках репозитория: **Settings → Pages → Build and deployment → Source** выберите **GitHub Actions**.
3. При каждом пуше в `main` workflow `.github/workflows/hugo.yaml` соберёт сайт и опубликует каталог `public/`.

`baseURL` для production-сборки определяется автоматически через `actions/configure-pages`, поэтому проект работает и по адресу `https://username.github.io/repository/`, и на кастомном домене. Для локальной production-сборки замените `baseURL` в `hugo.toml`.

## Страницы и контент

- `layouts/index.html` — главная: hero с «Мантрой дня», быстрый вход в тесты, сетка разделов и популярные статьи.
- `layouts/_default/list.html` — списки разделов с карточками.
- `layouts/_default/single.html` — статьи, аудио, медитации, практики, аффирмации и подборки; FAQ из front matter выводится внизу страницы.
- `layouts/courses/list.html` — витрина курсов из `data/offers.yaml` (офферы с `kind: course` или `kind: webinar`).
- `layouts/partials/article-card.html`, `content-eyebrow.html`, `content-meta.html`, `offer-card.html` — переиспользуемые карточки и подписи.

В `content/` уже есть каркас: индексы всех разделов, две аудиостраницы, медитация, практика, аффирмации, три статьи с FAQ и подборка книг. Тексты и офферы `demo-*` — заготовки для наполнения, а не финальный контент.

Демо-аудио лежит в `static/audio/demo-432-pad.wav` (32 секунды, мягкий пэд с настройкой A = 432 Гц). Это временная запись для проверки плеера; замените её полноценными мантрами и медитациями. В `content/tests/` пока только индекс раздела: движок интерактивных тестов — следующий этап.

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

Обязательные поля оффера: `title`, `url`. Поля `kind`, `partner`, `badge`, `subtitle`, `description`, `image`, `image_alt`, `cta`, `advertiser`, `erid`, `topics` — необязательные. `kind: course` или `kind: webinar` выводит оффер в витрину `/courses/`; `book` и `product` используются в подборках. Записи `demo-*` в `data/offers.yaml` являются демонстрационными: замените ссылки и тексты на реальные офферы.

### `rsy` — контейнер под блок РСЯ

```go-html-template
{{< rsy id="R-A-123456-7" height="280" >}}
```

`id` — идентификатор рекламного блока, `height` — желаемая минимальная высота в пикселях (по умолчанию `280`). Шорткод резервирует место до загрузки рекламы, чтобы не было скачков вёрстки (CLS), и выводит контейнер с уникальным DOM-идентификатором, `data-rsy-id` и `data-rsy-container`. Загрузчик Яндекса и вызов `Ya.Context.AdvManager.render` подключаются отдельным модулем, чтобы не тянуть внешний рекламный скрипт на страницы без рекламы.

## Аудиоплеер

`static/js/player.js` обслуживает один закреплённый плеер из `baseof.html`. Трек запускается кнопками из шорткода `audio`, плеер остаётся на месте при htmx-переходах благодаря `hx-preserve="true"`. Поддерживаются play/pause, перемотка, mute, время, синхронизация кнопок «Слушать/Пауза» после перехода и Media Session API. Название трека в плеере намеренно не является ссылкой: переход на страницу трека выполняется ссылкой «Текст и описание» внутри аудио-виджета, чтобы случайная полная перезагрузка не прерывала воспроизведение.

## Сторонние файлы и лицензии

- `static/js/htmx.min.js` — htmx `2.0.11`, лицензия 0BSD (текст рядом: `static/js/htmx.LICENSE.txt`).
- `static/fonts/cormorant-garamond/` — Cormorant Garamond, SIL Open Font License 1.1 (`OFL.txt`).
- `static/fonts/nunito-sans/` — Nunito Sans, SIL Open Font License 1.1 (`OFL.txt`).
