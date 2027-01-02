HUGO ?= hugo
HUGO_FLAGS ?=

.PHONY: build check check-blog

build:
	$(HUGO) --gc --minify $(HUGO_FLAGS)

check-blog:
	@if grep -RInE '<a[^>]+href=(")?https?://' public/blog --include='*.html'; then \
		echo "Ошибка: найдены внешние ссылки в /blog/." >&2; \
		exit 1; \
	fi
	@echo "Проверка блога пройдена: внешних ссылок нет."

check: build check-blog
