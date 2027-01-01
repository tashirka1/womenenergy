# Женская энергия

Статический контентно-интерактивный портал на Hugo Extended без Node.js и npm.

## Стек

- Hugo Extended `0.174.0` — генератор и встроенные шаблоны;
- чистый HTML5, CSS и Vanilla JS в `static/`;
- локальный htmx `2.0.11` в `static/js/htmx.min.js`;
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

## Сторонние файлы

- `static/js/htmx.min.js` — htmx `2.0.11`, лицензия 0BSD (текст рядом: `static/js/htmx.LICENSE.txt`).
