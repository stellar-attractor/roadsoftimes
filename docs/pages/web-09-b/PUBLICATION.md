# WEB-09-B — публикация коллекции Panzermuseum Мюнстер

**Дата:** 2026-12-27  
**Сайт:** https://www.roadsoftimes.com/  
**Репозиторий:** `stellar-attractor/roadsoftimes`  
**Задача:** https://github.com/IncusLuminis/web/issues/25  
**Статус Git:** черновик Page HTML. Живой Blogger не менялся.

Слияние в `main` само по себе страницу не публикует. Нужна отдельная ручная публикация владельцем.

## Предлагаемые настройки Page

| Поле | Значение |
|---|---|
| Название | Коллекция: Panzermuseum Мюнстер |
| Предлагаемый путь | `/p/panzermuseum-munster-collection.html` — Blogger назначит фактический URL при создании Page |
| Search Description | Уже опубликованные материалы «Дорог Времён» о Deutsches Panzermuseum Munster: обзор визита, статьи об экспонатах и каталог. |
| HTML | `docs/pages/web-09-b/blogger-panzermuseum-munster-collection.html` |
| Локальный preview | `docs/pages/web-09-b/preview.html` |

Существующие URL статей не меняются.

## Ручная публикация

1. Открыть локальный preview и проверить ссылки, фокус с клавиатуры и узкий экран.
2. Blogger → Страницы → Создать страницу.
3. Вставить HTML из `blogger-panzermuseum-munster-collection.html` в режиме HTML, без правки URL.
4. Задать название и Search Description из таблицы выше.
5. Опубликовать только после отдельного согласия владельца.
6. Записать фактический URL новой Page.
7. Проверить, что четыре статьи и каталог открываются с новой Page, а обзор визита остаётся на прежнем URL.

Не загружать тему, не править Layout-виджеты, не трогать `museums.json`, media/CDN, consent, GA4, ads.txt и AdSense.

## Необязательная навигация

После публикации владелец может добавить обычную ссылку на новую Page:

- в список уже опубликованных материалов на `/p/museums.html`;
- или как отдельный пункт меню.

Этот PR навигацию и существующие Pages не меняет.

## Резервная копия и откат

До публикации отдельный XML-бэкап темы не нужен: тема не меняется.

После публикации:

1. Сохранить фактический URL и HTML Page.
2. Откат: снять Page с публикации или удалить её в Blogger.
3. Если позже будет добавлена ссылка в меню или на `/p/museums.html`, вернуть предыдущий HTML этой Page или Layout.

Существующие статьи и их URL откатывать не нужно.

## Проверка ссылок 2026-12-27

Все адреса ниже вернули HTTP 200, без смены канонического URL.

| URL | Заголовок / результат |
|---|---|
| https://www.roadsoftimes.com/2026/06/panzermuseum.html | Panzermuseum Мюнстер |
| https://www.roadsoftimes.com/2026/07/blog-post.html | ЖЕЛЕЗНЫЙ КАПУТ |
| https://www.roadsoftimes.com/2026/07/lkii.html | LKII |
| https://www.roadsoftimes.com/2026/06/panzer-i.html | Panzerkampfwagen I |
| https://www.roadsoftimes.com/p/catalog.html?museum=Deutsches%20Panzermuseum | Фильтр музея `Deutsches Panzermuseum`, «Найдено: 93 из 104» |
| https://www.roadsoftimes.com/p/museums.html | Каталог музеев, карточка `Deutsches Panzermuseum` |

Не использовать `?museum=Deutsches%20Panzermuseum%20Munster`: на 2026-12-27 этот фильтр дал «Найдено: 0 из 104».

Не включать в коллекцию:

- https://www.roadsoftimes.com/2026/06/panzer-ii.html
- https://www.roadsoftimes.com/2026/06/2026.html
- https://www.roadsoftimes.com/p/panzer-i.html
