(function () {
    'use strict';

    var entries = document.getElementById('entries');
    var essays = [];
    var pages = [];
    var pageIndex = 0;
    var bookIndex = 0;
    var lastFocus = null;
    var reader = document.getElementById('book-reader');
    var readerBook = document.getElementById('reader-book');
    var leftPage = readerBook.querySelector('.reader-page:first-child');
    var rightPage = readerBook.querySelector('.reader-page:last-child');
    var touchStart = 0;
    var touchY = 0;
    var loadVersion = 0;
    var markdownPromise;
    var currentRoot = null;
    var resizeTimer;
    var scrollPosition = 0;
    var mobile = window.matchMedia('(max-width:960px)');
    var activeTurn = null;
    var shelfMotion;
    var extraction = null;
    var readerSlot = null;
    var returning = false;
    var inspection = document.createElement('div');
    inspection.className = 'book-inspection';
    inspection.hidden = true;
    inspection.setAttribute('aria-hidden', 'true');
    document.body.appendChild(inspection);
    leftPage.classList.add('page-left');
    rightPage.classList.add('page-right');
    var tabs = document.createElement('nav');
    tabs.className = 'reader-tabs';
    tabs.setAttribute('aria-label', '书内书签');
    tabs.innerHTML = '<button type="button" data-section="cover">扉页</button><button type="button" data-section="body">正文</button><button type="button" data-section="end">末页</button>';
    readerBook.parentNode.appendChild(tabs);
    var announcement = document.createElement('span');
    announcement.setAttribute('role', 'status');
    announcement.id = 'reader-status';
    announcement.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
    reader.appendChild(announcement);
    var hint = document.createElement('span');
    hint.className = 'reader-hint';
    hint.textContent = '← → 翻页 / Esc 放回书架';
    document.querySelector('.reader-bottom').appendChild(hint);

    function safeUrl(value) {
        try {
            var url = new URL(value, location.href);
            return /^(https?:)$/.test(url.protocol) ? url.href : '';
        } catch (_) { return ''; }
    }

    function loadMarkdown() {
        if (window.marked && window.marked.parse) return Promise.resolve();
        if (!markdownPromise) {
            markdownPromise = new Promise(function (resolve, reject) {
                var script = document.createElement('script');
                script.src = 'assets/vendor/marked.min.js';
                script.onload = resolve;
                script.onerror = function () {
                    markdownPromise = null;
                    script.remove();
                    reject(new Error('markdown'));
                };
                document.head.appendChild(script);
            });
        }
        return markdownPromise;
    }

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
            return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
        });
    }

    function hash(text) {
        var n = 0;
        for (var i = 0; i < text.length; i++) n = ((n << 5) - n + text.charCodeAt(i)) | 0;
        return Math.abs(n);
    }

    var palettes = [
        ['#335b58', '#c9b994'], ['#a65c43', '#e3bc96'], ['#4b6074', '#b8c4bf'],
        ['#6d6048', '#d7c792'], ['#66576e', '#cbb9c8'], ['#64735c', '#c8c69f'],
        ['#8a584b', '#d9b6a2'], ['#4f6271', '#b9c9cd']
    ];

    function motifFor(post) {
        if (post.motif) return post.motif;
        var text = (post.title || '') + (post.summary || '');
        if (/行星|星球|宇宙|流浪/.test(text)) return 'orbit';
        if (/金门|旅游|旅行|洱海/.test(text)) return 'ticket';
        if (/长江|白鹤梁|石鱼|石头/.test(text)) return 'river';
        if (/日记|从前|记忆|回忆|自己/.test(text)) return 'journal';
        if (/山|云|海|彩云|金门|长江|石头|洱海/.test(text)) return 'mountain';
        if (/车|火车|铁路|列车|远方|离乡|票/.test(text)) return 'train';
        if (/十八|高考|年岁|生日|小孩|未来/.test(text)) return 'calendar';
        if (/家|日记|从前|记忆|初雪|自己/.test(text)) return 'window';
        return ['mountain', 'train', 'calendar', 'window'][hash(text) % 4];
    }

    function paletteFor(post, index) {
        if (/^#[0-9a-f]{6}$/i.test(post.accent || '')) return [post.accent, '#ded2b9'];
        return palettes[index % palettes.length];
    }

    function motifSvg(motif, detail, palette, post) {
        var ink = detail ? '#594a3e' : palette[1];
        var warm = detail ? '#b77359' : 'rgba(247,225,187,.78)';
        var wash = detail ? '#e5d8c4' : '#f3dfb5';
        var id = 'essay-art-' + hash(post.title || '');
        var sky = '<defs><linearGradient id="' + id + '-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' + wash + '" stop-opacity=".58"/><stop offset="1" stop-color="' + ink + '" stop-opacity=".12"/></linearGradient><clipPath id="' + id + '-scene"><path d="M38 24h244v184H38z"/></clipPath></defs>';
        var scene = '<path d="M28 145c4-44 34-82 74-99 37-16 88-16 126 3 42 21 66 58 64 98-2 31-27 53-70 61H98c-43-8-68-31-70-63Z" fill="url(#' + id + '-sky)" opacity=".68"/>';

        if (motif === 'orbit') return '<svg viewBox="0 0 320 232" fill="none" aria-hidden="true">' + sky + scene + '<circle cx="223" cy="73" r="29" fill="' + warm + '" opacity=".65"/><circle cx="216" cy="66" r="25" fill="' + ink + '" opacity=".32"/><path d="M25 153c47-76 112-113 195-93 38 9 62 30 84 53-48 78-119 105-198 79-33-11-59-24-81-39Z" stroke="' + ink + '" stroke-width="2" opacity=".84"/><path d="M36 158c47-65 103-93 170-77 28 7 53 20 72 36-49 61-105 84-170 69-28-7-52-17-72-28Z" stroke="' + warm + '" stroke-width="1.5" stroke-dasharray="3 6"/><circle cx="66" cy="137" r="6" fill="' + warm + '"/><circle cx="271" cy="116" r="8" fill="' + ink + '"/><path d="M80 49v15m-7-8h15m139 119v12m-6-6h12M151 30v8m-4-4h8" stroke="' + ink + '" stroke-width="1.5" opacity=".78"/></svg>';

        if (motif === 'ticket') return '<svg viewBox="0 0 320 232" fill="none" aria-hidden="true">' + sky + '<path d="M36 46h248v20c-13 0-21 8-21 19s8 19 21 19v65H36v-65c13 0 21-8 21-19s-8-19-21-19V46Z" fill="' + wash + '" fill-opacity=".22" stroke="' + ink + '" stroke-width="1.5"/><path d="M70 64h67m-67 11h45m119 80h-53" stroke="' + ink + '" stroke-width="1.5" opacity=".72"/><path d="M161 62v23m0 40v31" stroke="' + ink + '" stroke-width="1.5" stroke-dasharray="2 5"/><path d="M81 129c12-7 18-21 32-20 11 0 15 10 25 8 9-2 14-13 23-12 10 1 13 12 23 13 12 1 17-13 32-12 11 1 16 8 25 10" fill="' + warm + '" fill-opacity=".35" stroke="' + ink + '" stroke-width="1.5"/><path d="M79 137c20-7 35-5 50 2 15 7 29 8 46 0 16-8 31-9 49-1 12 5 20 6 34 1" stroke="' + warm + '" stroke-width="1.4" stroke-dasharray="2 4"/><circle cx="81" cy="129" r="4" fill="' + ink + '"/><circle cx="253" cy="118" r="4" fill="' + ink + '"/><path d="M47 181h226" stroke="' + ink + '" stroke-width="1" opacity=".5"/></svg>';

        if (motif === 'river') return '<svg viewBox="0 0 320 232" fill="none" aria-hidden="true">' + sky + scene + '<path d="M32 164 81 71l38 44 37-80 48 61 28-34 61 102H32Z" fill="' + ink + '" fill-opacity=".18"/><path d="m69 96 12-25 21 24m40-13 14-47 23 33m31 12 15-17 16 19" stroke="' + warm + '" stroke-width="1.5"/><path d="M32 164c43-17 75-17 105-1 27 14 55 13 82-2 23-13 42-13 69-1" stroke="' + ink + '" stroke-width="1.5"/><path d="M37 174c31-8 54-7 80 4 27 11 56 9 82-3 27-13 52-12 84-1M41 185c31-8 55-6 81 5 24 10 51 8 77-3 27-11 52-10 80 0" stroke="' + warm + '" stroke-width="1.4" opacity=".88"/><path d="M57 199c24-10 44-9 63 3 18 11 36 10 54-3 19-13 39-12 62 1" stroke="' + ink + '" stroke-width="1.5" stroke-dasharray="3 5"/></svg>';

        if (motif === 'journal') return '<svg viewBox="0 0 320 232" fill="none" aria-hidden="true"><path d="M160 45c-39-20-76-18-111 4v139c37-21 74-23 111-5 37-18 74-16 111 5V49c-35-22-72-24-111-4Z" fill="' + wash + '" fill-opacity=".16" stroke="' + ink + '" stroke-width="1.5"/><path d="M160 47v136m-88-112c24-9 48-8 72 1m-72 12c24-9 48-8 72 1m-72 12c24-9 48-8 72 1m88-26c-24-9-48-8-72 1m72 12c-24-9-48-8-72 1m72 12c-24-9-48-8-72 1" stroke="' + ink + '" stroke-width="1.2" opacity=".48"/><path d="M101 158c18-23 37-34 61-34-7 22-23 34-61 34Zm0 0c-7-22-18-34-36-41 1 21 13 35 36 41Zm58-2c13-14 28-22 46-24-4 16-18 25-46 24Z" fill="' + warm + '" fill-opacity=".28" stroke="' + ink + '" stroke-width="1.3"/><path d="M159 155c-8-17-20-28-36-35m36 35c10-16 22-27 39-34" stroke="' + ink + '" stroke-width="1.2"/><path d="m253 149 7 7-7 7-7-7z" fill="' + warm + '" opacity=".72"/></svg>';

        if (motif === 'calendar') {
            var mark = /十八|18/.test(post.title || '') ? '18' : (post.date || '').slice(-2);
            return '<svg viewBox="0 0 320 232" fill="none" aria-hidden="true">' + sky + '<path d="M60 39h200v158H60z" fill="' + wash + '" fill-opacity=".2" stroke="' + ink + '" stroke-width="1.5"/><path d="M60 73h200M103 28v23m114-23v23" stroke="' + ink + '" stroke-width="1.5"/><path d="M80 92h15m14 0h15m14 0h15m14 0h15m14 0h15m14 0h15m-136 17h15m14 0h15m14 0h15m14 0h15m14 0h15m14 0h15m-136 17h15m14 0h15m14 0h15m14 0h15" stroke="' + ink + '" stroke-width="1.2" opacity=".4"/><circle cx="205" cy="157" r="27" fill="' + warm + '" fill-opacity=".24" stroke="' + warm + '" stroke-width="1.5"/><text x="205" y="167" text-anchor="middle" fill="' + ink + '" font-family="Noto Serif SC,serif" font-size="28">' + mark + '</text><path d="M80 164c14-10 25-10 36 0m-36 9h41" stroke="' + ink + '" stroke-width="1.3" opacity=".64"/></svg>';
        }

        if (motif === 'train') return '<svg viewBox="0 0 320 232" fill="none" aria-hidden="true">' + sky + scene + '<path d="M42 145c32-19 67-25 104-16 32 8 64 8 99-4 15-5 25-4 39 1v34H42z" fill="' + ink + '" fill-opacity=".13"/><path d="M67 121c0-10 8-18 18-18h127c18 0 32 8 42 22l12 15v20H62v-18c0-8 2-14 5-21Z" fill="' + wash + '" fill-opacity=".28" stroke="' + ink + '" stroke-width="1.6"/><path d="M91 109h46v35H82v-24c0-6 4-11 9-11Zm58 0h58c12 0 23 6 31 17l7 10h-96z" fill="' + warm + '" fill-opacity=".24" stroke="' + ink + '" stroke-width="1.3"/><path d="M76 145h179M52 174h218m-202 9h187m-163-9-19 9m165-9 19 9" stroke="' + ink + '" stroke-width="1.5"/><circle cx="105" cy="156" r="11" fill="' + wash + '" stroke="' + ink + '" stroke-width="1.5"/><circle cx="220" cy="156" r="11" fill="' + wash + '" stroke="' + ink + '" stroke-width="1.5"/><path d="M126 102V83h25v19m-12-19V70m-8 0h16M54 132h13m196 0h14" stroke="' + ink + '" stroke-width="1.4"/><path d="m84 97 17-18 19 18m93-5 15-16 17 18" stroke="' + ink + '" stroke-width="1.2" opacity=".6"/></svg>';

        if (motif === 'window') return '<svg viewBox="0 0 320 232" fill="none" aria-hidden="true">' + sky + '<g clip-path="url(#' + id + '-scene)"><path d="M61 211V100c0-55 38-82 99-82s99 27 99 82v111z" fill="url(#' + id + '-sky)"/><circle cx="218" cy="67" r="17" fill="' + warm + '" opacity=".74"/><path d="M61 164h198v47H61z" fill="' + ink + '" fill-opacity=".13"/><path d="m61 161 33-39 27 23 26-53 38 44 24-25 50 47v53H61z" fill="' + ink + '" fill-opacity=".2"/><path d="M61 166c32-11 62-9 91 2 31 12 66 11 107-3m-198 16c35-10 66-7 94 3s61 9 104-2" stroke="' + warm + '" stroke-width="1.4"/><path d="M160 20v190" stroke="' + ink + '" stroke-width="1.7" opacity=".84"/><path d="M35 211V97c0-72 51-99 125-99s125 27 125 99v114M47 211V99c0-64 45-87 113-87s113 23 113 87v112" stroke="' + ink + '" stroke-width="1.7"/><path d="M28 211h264M38 203h244M45 42c9 13 14 28 14 44m216-44c-9 13-14 28-14 44" stroke="' + ink + '" stroke-width="1.5"/><path d="M38 125c-11 26-13 48-6 66 9-13 14-30 14-51m236-15c11 24 12 46 5 64-8-14-12-31-11-51" fill="' + warm + '" fill-opacity=".22" stroke="' + ink + '" stroke-width="1.2"/></g></svg>';

        return '<svg viewBox="0 0 320 232" fill="none" aria-hidden="true">' + sky + scene + '<circle cx="230" cy="65" r="25" fill="' + warm + '" opacity=".74"/><path d="M20 174 75 104l31 35 53-91 55 75 31-36 57 87H20Z" fill="' + ink + '" fill-opacity=".22"/><path d="m48 139 27-35 19 22m49-30 16-48 24 34m44 34 25-28 24 36" stroke="' + warm + '" stroke-width="1.4"/><path d="M21 178c43-20 81-17 112 0 27 15 55 14 82-1 25-14 55-12 84 2" stroke="' + ink + '" stroke-width="1.3"/><path d="M24 187c43-19 78-16 110 1 29 15 55 15 83 0 28-14 55-12 81 2m-269 8c42-18 77-15 109 1 30 15 56 15 84 0 28-13 53-11 78 2" stroke="' + warm + '" stroke-width="1.3" opacity=".84"/><path d="M49 164c31-16 61-20 90-11m34 8c30-14 58-15 86-4" stroke="' + ink + '" stroke-width="1.2" stroke-dasharray="2 5"/></svg>';
    }

    function coverArt(post, detail, index) {
        if (post.cover_image && safeUrl(post.cover_image)) return '<img src="' + esc(safeUrl(post.cover_image)) + '" alt="" loading="lazy">';
        var palette = paletteFor(post, index == null ? essays.indexOf(post) : index);
        return motifSvg(motifFor(post), detail, palette, post);
    }

    function hrefFor(post) {
        return post.url || ('article.html?file=' + encodeURIComponent(post.file) + '&title=' + encodeURIComponent(post.title) + '&date=' + encodeURIComponent(post.date || ''));
    }

    function makeBook(post, index) {
        var year = (post.date || '').slice(0, 4) || '—';
        var palette = paletteFor(post, index);
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'book';
        button.setAttribute('aria-label', '打开《' + post.title + '》');
        button.dataset.search = [year, post.title, post.summary || ''].join(' ').toLocaleLowerCase();
        var sizes = [56, 50, 61, 53, 58, 49, 56, 48, 56];
        var heights = [1, .94, 1.07, .97, .91, .99, 1.035, .93, .97];
        button.style.setProperty('--accent', palette[0]);
        button.style.setProperty('--binding-width', sizes[index % sizes.length] + 'px');
        button.style.setProperty('--binding-height', heights[index % heights.length]);
        button.innerHTML = '<span class="book-spine"><svg class="spine-emblem" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M8 1.5 14.5 8 8 14.5 1.5 8Z"/><circle cx="8" cy="8" r="1.25" fill="currentColor"/></svg><span class="spine-title">' + esc(post.title) + '</span><span class="spine-number">' + String(index + 1).padStart(2, '0') + '</span></span>';
        button.addEventListener('click', function () { takeBook(index, button); });
        button.addEventListener('pointerenter', function (event) { if (event.pointerType === 'mouse') showInspection(button, post); });
        button.addEventListener('pointerleave', hideInspection);
        button.addEventListener('focus', function () { if (button.matches(':focus-visible')) showInspection(button, post); });
        button.addEventListener('blur', hideInspection);
        return button;
    }

    function renderShelf() {
        var groups = {};
        essays.forEach(function (post, index) {
            var year = (post.date || '').slice(0, 4) || '未分类';
            (groups[year] || (groups[year] = [])).push({post: post, index: index});
        });
        var cabinet = document.createElement('div');
        cabinet.className = 'cabinet';
        Object.keys(groups).sort(function (a, b) { return b.localeCompare(a); }).forEach(function (year) {
            var heading = document.createElement('h2');
            heading.className = 'shelf-year';
            heading.textContent = year;
            var section = document.createElement('section');
            section.className = 'year-section';
            section.setAttribute('aria-label', year + ' 年随笔');
            var shelves = document.createElement('div');
            shelves.className = 'year-shelves';
            shelves.style.setProperty('--book-count', groups[year].length);
            groups[year].forEach(function (item) { shelves.appendChild(makeBook(item.post, item.index)); });
            section.appendChild(heading);
            section.appendChild(shelves);
            cabinet.appendChild(section);
        });
        ['banker-lamp.svg', 'globe.webp'].forEach(function (asset, index) {
            var section = cabinet.children[index];
            if (!section) return;
            var prop = document.createElement('img');
            prop.className = 'shelf-prop shelf-' + (index === 0 ? 'lamp' : 'globe');
            prop.alt = '';
            prop.src = 'assets/library/' + asset;
            section.appendChild(prop);
        });
        if (cabinet.children[2] && cabinet.children[2].querySelectorAll('.book').length === 1) {
            cabinet.children[2].insertAdjacentHTML('beforeend', '<span class="shelf-prop shelf-support" aria-hidden="true"></span>');
        } else if (cabinet.children[2]) {
            cabinet.children[2].classList.add('is-full');
        }
        entries.replaceChildren(cabinet);
        document.getElementById('essay-count').textContent = essays.length + ' 册藏书';
        document.querySelector('.shelf-search').hidden = false;
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) shelfMotion = import('./library/extraction.mjs').catch(function () { return null; });
    }

    document.getElementById('essay-search').addEventListener('input', function (event) {
        var query = event.target.value.trim().toLocaleLowerCase();
        hideInspection();
        var cabinet = entries.querySelector('.cabinet');
        if (!cabinet) return;
        cabinet.classList.toggle('is-filtered', Boolean(query));
        var visible = 0;
        entries.querySelectorAll('.year-section').forEach(function (section) {
            var sectionVisible = 0;
            section.querySelectorAll('.book').forEach(function (book) {
                var matches = !query || book.dataset.search.indexOf(query) !== -1;
                book.hidden = !matches;
                if (matches) { visible++; sectionVisible++; }
            });
            section.hidden = sectionVisible === 0;
            section.querySelector('.year-shelves').style.setProperty('--book-count', Math.max(1, sectionVisible));
        });
        cabinet.hidden = visible === 0;
        document.getElementById('search-empty').hidden = !query || visible > 0;
        document.getElementById('essay-count').textContent = query
            ? '找到 ' + visible + ' 册随笔'
            : essays.length + ' 册藏书';
    });

    function showInspection(button, post) {
        if (extraction || returning || !reader.hidden) return;
        var rect = button.getBoundingClientRect();
        inspection.innerHTML = '<time>' + esc(post.date || '') + '</time><strong>' + esc(post.title) + '</strong>' + (post.summary ? '<p>' + esc(post.summary) + '</p>' : '');
        inspection.hidden = false;
        var left = Math.max(12, Math.min(innerWidth - inspection.offsetWidth - 12, rect.left + (rect.width - inspection.offsetWidth) / 2));
        var top = rect.top - inspection.offsetHeight - 13;
        inspection.style.left = left + 'px';
        inspection.style.top = (top >= 60 ? top : Math.min(innerHeight - inspection.offsetHeight - 12, rect.bottom + 12)) + 'px';
    }

    function hideInspection() {
        inspection.hidden = true;
    }

    async function takeBook(index, button) {
        if (extraction || returning || !reader.hidden) return;
        hideInspection();
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            openBook(index, button);
            return;
        }
        var slot = {button: button, motion: null};
        extraction = slot;
        shelfMotion = shelfMotion || import('./library/extraction.mjs').catch(function () { return null; });
        var motion = await shelfMotion;
        if (extraction !== slot) return;
        if (!motion || !button.getClientRects().length) {
            extraction = null;
            openBook(index, button);
            return;
        }
        slot.motion = motion;
        var post = essays[index];
        slot.binding = {
            title: post.title, date: post.date || '',
            color: paletteFor(post, index)[0], number: index + 1,
            art: coverArt(post, false, index)
        };
        var rect = button.getBoundingClientRect();
        button.classList.add('is-out');
        await motion.moveBook(rect, slot.binding, false).catch(function () {});
        if (extraction !== slot) return;
        extraction = null;
        readerSlot = slot;
        openBook(index, button);
    }

    function pageMarkup(page) {
        if (!page) return '<div class="page-inner"></div>';
        return '<div class="page-inner">' + page.html + '</div>';
    }

    function setPage(el, page, number, visible) {
        el.innerHTML = pageMarkup(page);
        el.dataset.page = String(number + 1).padStart(2, '0');
        el.classList.toggle('is-visible', visible);
        el.classList.toggle('page-empty', !page);
        el.inert = !visible;
        el.setAttribute('aria-hidden', String(!visible));
        var scroller = el.querySelector('.page-inner');
        if (scroller) scroller.scrollTop = 0;
    }

    function cancelTurn() {
        if (!activeTurn) return;
        clearTimeout(activeTurn.timer);
        activeTurn.leaf.remove();
        activeTurn.underlay.remove();
        readerBook.classList.remove('is-turning-forward', 'is-turning-back', 'is-turning-single');
        activeTurn = null;
    }

    function renderSpread() {
        cancelTurn();
        setPage(leftPage, pages[pageIndex], pageIndex, true);
        setPage(rightPage, pages[pageIndex + 1], pageIndex + 1, !mobile.matches && pageIndex + 1 < pages.length);
        document.getElementById('reader-prev').disabled = pageIndex <= 0;
        document.getElementById('reader-next').disabled = pageIndex + (mobile.matches ? 1 : 2) >= pages.length;
        document.getElementById('reader-progress').textContent = String(Math.min(pageIndex + 1, pages.length)).padStart(2, '0') + ' / ' + String(pages.length).padStart(2, '0');
        announcement.textContent = essays[bookIndex].title + '，第 ' + (pageIndex + 1) + ' 页，共 ' + pages.length + ' 页';
        var kind = pages[pageIndex] && pages[pageIndex].kind;
        tabs.querySelectorAll('button').forEach(function (button) {
            button.setAttribute('aria-current', String(button.dataset.section === (kind === 'note' ? 'cover' : kind)));
        });
    }

    function splitContent(root) {
        var measure = document.createElement('article');
        measure.className = 'reader-page page-measure';
        var pageSize = getComputedStyle(leftPage);
        measure.style.width = pageSize.width;
        measure.style.height = pageSize.height;
        measure.innerHTML = '<div class="page-inner"><div class="running-head">' + esc(essays[bookIndex].date) + ' / ' + esc(essays[bookIndex].title) + '</div><div class="body-content measure-content"></div></div>';
        reader.appendChild(measure);
        var target = measure.querySelector('.measure-content');
        var inner = measure.querySelector('.page-inner');
        var chunks = [], current = '';
        function fits(html) { target.innerHTML = html; return inner.scrollHeight <= inner.clientHeight + 1; }
        function flush() { if (current) { chunks.push({kind:'body', html:'<div class="running-head">' + esc(essays[bookIndex].date) + ' / ' + esc(essays[bookIndex].title) + '</div><div class="body-content">' + current + '</div>'}); current = ''; } }
        function fragment(node, start, end) {
            var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
            var texts = [], text, total = 0;
            while ((text = walker.nextNode())) { texts.push({node:text, start:total}); total += text.length; }
            var range = document.createRange();
            range.selectNodeContents(node);
            for (var i = 0; i < texts.length; i++) {
                var item = texts[i];
                if (start >= item.start && start <= item.start + item.node.length) range.setStart(item.node, start - item.start);
                if (end >= item.start && end <= item.start + item.node.length) { range.setEnd(item.node, end - item.start); break; }
            }
            var clone = node.cloneNode(false);
            if (start > 0 && node.tagName === 'P') clone.classList.add('paragraph-continuation');
            clone.appendChild(range.cloneContents());
            return clone.outerHTML;
        }
        Array.from(root.children).forEach(function (node) {
            var html = node.outerHTML;
            if (fits(current + html)) { current += html; return; }
            // Prose flows into the space left on this page before continuing on the next.
            // Keep media and structural blocks together when they fit on a fresh page.
            var length = node.textContent.length;
            var canSplit = length && !node.querySelector('img,table,pre') && !/^(TABLE|PRE|FIGURE)$/.test(node.tagName);
            if (canSplit && (node.tagName === 'P' || !fits(html))) {
                var offset = 0;
                while (offset < length) {
                    var lo = 1, hi = length - offset, best = 0;
                    while (lo <= hi) {
                        var mid = Math.floor((lo + hi) / 2);
                        if (fits(current + fragment(node, offset, offset + mid))) { best = mid; lo = mid + 1; } else hi = mid - 1;
                    }
                    if (!best && current) { flush(); continue; }
                    best = Math.max(1, best);
                    // Avoid cutting a Unicode surrogate pair at the page boundary.
                    if (best > 1 && /[\uD800-\uDBFF]/.test(node.textContent.charAt(offset + best - 1))) best--;
                    current += fragment(node, offset, offset + best);
                    offset += best;
                    if (offset < length) flush();
                }
            } else {
                // A tall image/table/code block stays intact and can scroll within its page.
                flush();
                current = html;
                if (!fits(html)) flush();
            }
        });
        flush();
        measure.remove();
        return chunks;
    }

    function buildPages(post, contentRoot) {
        var motif = motifFor(post);
        var palette = paletteFor(post, bookIndex);
        var art = coverArt(post, true, bookIndex);
        var number = String(bookIndex + 1).padStart(2, '0');
        var note = post.note || post.summary || (contentRoot.querySelector('p') || contentRoot).textContent.trim().slice(0, 180);
        var result = [
            {kind:'cover', html:'<section class="cover-page" style="--cover-accent:' + esc(palette[0]) + '"><span class="cover-kicker">INWT PRIVATE LIBRARY / VOL. ' + number + '</span><div class="cover-art-large">' + art + '</div><h1>' + esc(post.title) + '</h1><span class="cover-date">' + esc(post.date || '') + ' · INWT</span></section>'},
            {kind:'note', html:'<section class="note-page"><span class="note-mark">“</span><p class="note-text">' + esc(note) + '</p></section>'}
        ];
        result = result.concat(splitContent(contentRoot));
        var links = '';
        if (bookIndex > 0) links += '<button type="button" data-book="' + (bookIndex - 1) + '">← 上一册 · ' + esc(essays[bookIndex - 1].title) + '</button>';
        if (bookIndex + 1 < essays.length) links += '<button type="button" data-book="' + (bookIndex + 1) + '">下一册 · ' + esc(essays[bookIndex + 1].title) + ' →</button>';
        result.push({kind:'end', html:'<section class="end-page"><span class="cover-kicker">FIN / INWT</span><h2>完</h2><p>' + esc(post.date || '') + '</p><div class="end-links">' + links + '</div></section>'});
        return result;
    }

    function openBook(index, source) {
        var version = ++loadVersion;
        bookIndex = index;
        if (!reader.classList.contains('is-open')) {
            lastFocus = source || document.activeElement;
            scrollPosition = window.scrollY;
        }
        currentRoot = null;
        var post = essays[index];
        var label = document.getElementById('reader-label');
        label.textContent = 'INWT / ' + String(index + 1).padStart(2, '0') + ' / ' + essays.length + ' · ' + post.title;
        document.getElementById('reader-full-link').href = hrefFor(post);
        pages = [{kind:'loading', html:'<section class="note-page"><p class="note-text">正在翻开这本书……</p></section>'}];
        pageIndex = 0;
        reader.hidden = false;
        reader.classList.add('is-open');
        document.body.classList.add('reader-open');
        document.querySelector('.library-shell').inert = true;
        document.querySelector('.page-nav').inert = true;
        renderSpread();
        document.getElementById('reader-close').focus();
        var url = post.url || ('posts/' + encodeURIComponent(post.file));
        fetch(url).then(function (response) { if (!response.ok) throw new Error('load'); return response.text(); }).then(async function (html) {
            if (!post.url) {
                await loadMarkdown();
                html = '<div class="markdown-body">' + window.marked.parse(html.replace(/^---[\s\S]*?---\s*/, '')) + '</div>';
            }
            var doc = new DOMParser().parseFromString(html, 'text/html');
            var content = doc.querySelector('.markdown-body') || doc.querySelector('#content');
            if (!content) throw new Error('content');
            content.querySelectorAll('script,style,iframe,object,embed,form,link,meta').forEach(function (el) { el.remove(); });
            content.querySelectorAll('*').forEach(function (el) {
                Array.from(el.attributes).forEach(function (attr) {
                    if (/^on/i.test(attr.name) || /^(srcdoc|srcset)$/i.test(attr.name)) el.removeAttribute(attr.name);
                });
                ['src','href'].forEach(function (attr) {
                    if (!el.hasAttribute(attr)) return;
                    var raw = el.getAttribute(attr);
                    if (attr === 'href' && raw.charAt(0) === '#') {
                        el.setAttribute(attr, hrefFor(post) + raw); return;
                    }
                    try {
                        var resolved = new URL(raw, new URL(url, location.href));
                        if (!/^https?:$/.test(resolved.protocol)) el.removeAttribute(attr);
                        else el.setAttribute(attr, resolved.href.replace(/^http:\/\/inwt233.cn\//, 'https://inwt233.cn/'));
                    } catch (_) { el.removeAttribute(attr); }
                });
            });
            if (version !== loadVersion || reader.hidden) return;
            // Decode available images before measuring; broken legacy images retain alt text.
            var images = Array.from(content.querySelectorAll('img'));
            images.forEach(function (img) { if (!img.alt) img.alt = '文章配图'; });
            var ready = images.map(function (img) { return img.decode().catch(function () {}); });
            if (document.fonts) {
                var prose = (content.textContent || '') + post.title;
                ['400 18px "Noto Serif SC"', '600 18px "Noto Serif SC"', '400 10px "Space Mono"'].forEach(function (font) {
                    ready.push(document.fonts.load(font, prose).catch(function () {}));
                });
            }
            await Promise.race([Promise.all(ready), new Promise(function (resolve) { setTimeout(resolve, 2400); })]);
            if (version !== loadVersion || reader.hidden) return;
            currentRoot = content;
            pages = buildPages(post, content);
            pageIndex = 0;
            renderSpread();
        }).catch(function () {
            if (version !== loadVersion || reader.hidden) return;
            pages = [{kind:'note', html:'<section class="note-page"><span class="note-mark">!</span><p class="note-text">这本书暂时打不开。</p><p class="note-meta">可从下方查看原文。</p></section>'}];
            renderSpread();
        });
    }

    function closeReader() {
        cancelTurn();
        ++loadVersion;
        currentRoot = null;
        reader.classList.remove('is-open');
        reader.hidden = true;
        document.body.classList.remove('reader-open');
        document.querySelector('.library-shell').inert = false;
        document.querySelector('.page-nav').inert = false;
        window.scrollTo({top:scrollPosition, behavior:'instant'});
        var slot = readerSlot;
        readerSlot = null;
        if (slot) {
            returning = true;
            var rect = slot.button.getBoundingClientRect();
            var motion = !matchMedia('(prefers-reduced-motion: reduce)').matches && rect.width && rect.bottom > 0 && rect.top < innerHeight
                ? slot.motion.moveBook(rect, slot.binding, true)
                : Promise.resolve();
            motion.catch(function () {}).finally(function () {
                slot.button.classList.remove('is-out');
                returning = false;
            });
        }
        if (lastFocus && lastFocus.focus) lastFocus.focus({preventScroll:true});
    }

    function turn(direction) {
        if (activeTurn || reader.hidden) return;
        var step = mobile.matches ? 1 : 2;
        var target = pageIndex + direction * step;
        if (target < 0 || target >= pages.length) return;
        if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
            pageIndex = target; renderSpread(); return;
        }
        var single = mobile.matches;
        var movingPage = single || direction < 0 ? leftPage : rightPage;
        var front = movingPage.cloneNode(true);
        var back = movingPage.cloneNode(false);
        var underlay = movingPage.cloneNode(false);
        setPage(back, pages[target + (direction > 0 || single ? 0 : 1)], target + (direction > 0 || single ? 0 : 1), true);
        setPage(underlay, pages[target + (single || direction < 0 ? 0 : 1)], target + (single || direction < 0 ? 0 : 1), true);
        front.className = 'reader-page leaf-front';
        back.className = 'reader-page leaf-back';
        underlay.className = 'reader-page turn-underlay ' + (single ? 'underlay-single' : direction > 0 ? 'underlay-right' : 'underlay-left');
        var leaf = document.createElement('div');
        leaf.className = 'flipping-leaf ' + (single ? 'flip-single ' : '') + (direction > 0 ? 'flip-forward' : 'flip-back');
        leaf.inert = true;
        underlay.inert = true;
        leaf.setAttribute('aria-hidden', 'true');
        underlay.setAttribute('aria-hidden', 'true');
        leaf.append(front, back);
        readerBook.append(underlay, leaf);
        readerBook.classList.add(single ? 'is-turning-single' : direction > 0 ? 'is-turning-forward' : 'is-turning-back');
        var turnState = {leaf:leaf, underlay:underlay};
        activeTurn = turnState;
        function complete() {
            if (activeTurn !== turnState) return;
            var shouldReflow = turnState.repaginate;
            pageIndex = target;
            renderSpread();
            if (shouldReflow) repaginate();
        }
        leaf.addEventListener('animationend', function (event) { if (event.target === leaf) complete(); });
        // Keep the reader usable if a tab is hidden or the browser cancels an animation.
        turnState.timer = setTimeout(complete, 850);
    }

    document.getElementById('reader-close').addEventListener('click', closeReader);
    document.querySelector('[data-close-reader]').addEventListener('click', closeReader);
    document.getElementById('reader-prev').addEventListener('click', function () { turn(-1); });
    document.getElementById('reader-next').addEventListener('click', function () { turn(1); });
    tabs.addEventListener('click', function (event) {
        var button = event.target.closest('[data-section]');
        if (!button) return;
        var index = pages.findIndex(function (page) { return page.kind === button.dataset.section; });
        if (index < 0) return;
        pageIndex = mobile.matches ? index : index - index % 2;
        renderSpread();
    });
    readerBook.addEventListener('click', function (event) {
        var nextBook = event.target.closest('[data-book]');
        if (nextBook) { openBook(Number(nextBook.dataset.book)); return; }
        if (event.target.closest('a,button,pre,code') || window.getSelection().toString()) return;
        var rect = readerBook.getBoundingClientRect();
        if (event.clientX < rect.left + rect.width * .16) turn(-1);
        else if (event.clientX > rect.right - rect.width * .16) turn(1);
    });
    function repaginate() {
        if (!currentRoot || reader.hidden) return;
        var kind = pages[pageIndex].kind;
        var bodyBefore = pages.slice(0, pageIndex).filter(function (p) { return p.kind === 'body'; }).reduce(function (n, p) {
            var el = document.createElement('div'); el.innerHTML = p.html;
            var head = el.querySelector('.running-head'); if (head) head.remove();
            return n + el.textContent.length;
        }, 0);
        pages = buildPages(essays[bookIndex], currentRoot);
        var target = kind === 'note' ? 1 : pages.findIndex(function (p) { return p.kind === kind; });
        if (kind === 'body') {
            var count = 0;
            pages.some(function (p, i) {
                if (p.kind !== 'body') return false;
                var el = document.createElement('div'); el.innerHTML = p.html;
                var head = el.querySelector('.running-head'); if (head) head.remove();
                count += el.textContent.length;
                target = i;
                return count > bodyBefore;
            });
        }
        pageIndex = Math.max(0, target);
        if (!mobile.matches) pageIndex -= pageIndex % 2;
        renderSpread();
    }
    window.addEventListener('resize', function () {
        hideInspection();
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(repaginate, 160);
    });
    window.addEventListener('scroll', hideInspection, {passive:true});
    if (document.fonts) document.fonts.addEventListener('loadingdone', function () {
        if (activeTurn) activeTurn.repaginate = true;
        else repaginate();
    });
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && extraction) {
            extraction.button.classList.remove('is-out');
            if (extraction.motion) extraction.motion.cancelMove();
            extraction = null;
            return;
        }
        if (!reader.classList.contains('is-open')) return;
        if (event.key === 'Escape') closeReader();
        if (event.key === 'ArrowLeft') { event.preventDefault(); turn(-1); }
        if (event.key === 'ArrowRight') { event.preventDefault(); turn(1); }
        if (event.key === 'Tab') {
            var focusables = Array.from(reader.querySelectorAll('button:not(:disabled),a[href]')).filter(function (el) { return !el.closest('[inert]') && el.getClientRects().length; });
            if (focusables.length && (event.shiftKey ? document.activeElement === focusables[0] : document.activeElement === focusables[focusables.length - 1])) { event.preventDefault(); focusables[event.shiftKey ? focusables.length - 1 : 0].focus(); }
        }
    });
    readerBook.addEventListener('touchstart', function (event) { touchStart = event.changedTouches[0].clientX; touchY = event.changedTouches[0].clientY; }, {passive:true});
    readerBook.addEventListener('touchend', function (event) {
        var delta = event.changedTouches[0].clientX - touchStart;
        var dy = event.changedTouches[0].clientY - touchY;
        if (Math.abs(delta) > 55 && Math.abs(delta) > Math.abs(dy) * 1.5 && !window.getSelection().toString()) turn(delta < 0 ? 1 : -1);
    }, {passive:true});

    fetch('posts.json').then(function (r) { if (!r.ok) throw new Error('index'); return r.json(); }).then(function (list) {
        essays = list.filter(function (p) { return p.category === 'essay'; });
        if (!essays.length) {
            entries.innerHTML = '<div class="state">暂无随笔。</div>';
            document.getElementById('essay-count').textContent = '故事待续';
            return;
        }
        renderShelf();
    }).catch(function () {
        var message = document.createElement('div');
        message.className = 'state';
        message.setAttribute('role', 'status');
        message.innerHTML = '书架加载失败。<button type="button">重新加载</button>';
        message.querySelector('button').addEventListener('click', function () { location.reload(); });
        entries.prepend(message);
        document.getElementById('essay-count').textContent = '随笔目录';
    });
})();
