(() => {
  'use strict';
  const room = document.body.dataset.room;
  const $ = id => document.getElementById(id);
  const menu = document.querySelector('.room-menu');
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    $('room-nav').classList.toggle('is-open', open);
  });
  document.querySelector(`[data-nav="${room}"]`)?.setAttribute('aria-current', 'page');
  if (room === 'entrance') return;
  let tracks = [], selected = null, tag = '';
  const search = $('record-search');
  const normalize = text => text.normalize('NFKC').toLocaleLowerCase().trim();
  const safeCover = value => {
    try { const u = new URL(value); return u.protocol === 'https:' && u.hostname.endsWith('.music.126.net') ? u.href : ''; } catch { return ''; }
  };
  const image = (url, alt) => {
    const img = document.createElement('img');
    img.src = safeCover(url); img.alt = alt; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => img.remove());
    return img;
  };
  const excerptSection = document.querySelector('.excerpt-section');
  let excerptLines = [], excerptIndex = 0, excerptTimer = null, excerptVisible = true;
  function stopExcerptTimer() {
    if (excerptTimer) clearInterval(excerptTimer);
    excerptTimer = null;
  }
  function showExcerpt(index) {
    excerptIndex = (index + excerptLines.length) % excerptLines.length;
    const line = $('track-excerpt');
    line.classList.remove('lyric-enter');
    const selectedLine = excerptLines[excerptIndex];
    $('excerpt-original').textContent = selectedLine.text;
    $('excerpt-translation').textContent = selectedLine.translation;
    $('excerpt-translation').hidden = !selectedLine.translation;
    void line.offsetWidth;
    line.classList.add('lyric-enter');
    const count = excerptLines.length;
    $('excerpt-progress').textContent = String(excerptIndex + 1).padStart(2, '0') + ' / ' + String(count).padStart(2, '0');
    $('excerpt-progress').setAttribute('aria-label', '摘录第 ' + (excerptIndex + 1) + ' 句，共 ' + count + ' 句');
    $('excerpt-prev').disabled = $('excerpt-next').disabled = count < 2;
  }
  function startExcerptTimer() {
    stopExcerptTimer();
    if (excerptLines.length < 2 || !excerptVisible || document.hidden ||
        matchMedia('(prefers-reduced-motion: reduce)').matches ||
        excerptSection.matches(':hover') || excerptSection.contains(document.activeElement)) return;
    excerptTimer = setInterval(() => showExcerpt(excerptIndex + 1), 6500);
  }
  function setExcerpt(track) {
    stopExcerptTimer();
    const lines = Array.isArray(track.excerptLines) ? track.excerptLines :
      String(track.excerpt || '').split(/\r?\n/).map(text => ({text, translation: ''}));
    excerptLines = lines.filter(line => line && typeof line.text === 'string' && line.text.trim())
      .map(line => ({text: line.text.trim(), translation: typeof line.translation === 'string' ? line.translation.trim() : ''}));
    excerptSection.hidden = !excerptLines.length;
    if (!excerptLines.length) {
      excerptIndex = 0;
      $('excerpt-original').textContent = '';
      $('excerpt-translation').textContent = '';
      $('excerpt-translation').hidden = true;
      return;
    }
    showExcerpt(0);
    startExcerptTimer();
  }
  $('excerpt-prev').addEventListener('click', () => showExcerpt(excerptIndex - 1));
  $('excerpt-next').addEventListener('click', () => showExcerpt(excerptIndex + 1));
  excerptSection.addEventListener('mouseenter', stopExcerptTimer);
  excerptSection.addEventListener('mouseleave', startExcerptTimer);
  excerptSection.addEventListener('focusin', stopExcerptTimer);
  excerptSection.addEventListener('focusout', () => setTimeout(startExcerptTimer, 0));
  document.addEventListener('visibilitychange', startExcerptTimer);
  new IntersectionObserver(entries => {
    excerptVisible = entries[0].isIntersecting;
    startExcerptTimer();
  }).observe(excerptSection);
  const player = $('netease-player');
  const openPlayer = $('open-player');
  openPlayer?.addEventListener('click', () => {
    player.src = openPlayer.dataset.source;
    player.hidden = false;
    openPlayer.hidden = true;
    player.focus();
  });
  function select(track, scroll = false) {
    selected = track;
    $('selection-label').textContent = track.featured ? 'SELECTED BY INWT' : 'FROM THE COLLECTION';
    $('track-title').textContent = track.title;
    $('track-credits').textContent = [track.artist, track.album].filter(Boolean).join('\n');
    const info = document.createElement('dl');
    const fields = [['作曲', track.composer], ['作品', track.work], ['演奏', track.performers], ['时长', track.duration ? `${Math.floor(track.duration / 60)}:${String(track.duration % 60).padStart(2, '0')}` : ''], ['聆听', track.date]];
    for (const [name, value] of fields) {
      if (!value) continue;
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = name; dd.textContent = value; info.append(dt, dd);
    }
    $('track-information').replaceChildren(info);
    $('track-note').textContent = track.note || '这张唱片的听后记，留待下一次落笔。';
    const essayLink = $('note-essay-link');
    essayLink.hidden = true;
    essayLink.removeAttribute('href');
    if (typeof track.noteUrl === 'string' && /^\/post\/[^/?#]+\/$/.test(track.noteUrl) &&
        !track.noteUrl.includes(String.fromCharCode(92)) && !track.noteUrl.split('/').some(part => part === '.' || part === '..')) {
      essayLink.href = track.noteUrl;
      essayLink.hidden = false;
    }
    setExcerpt(track);
    $('track-information').hidden = !info.children.length;
    document.querySelector('.record-reading').scrollTop = 0;
    const cover = safeCover(track.cover);
    const label = document.querySelector('.record-cover');
    label.hidden = !cover;
    document.querySelector('.record-brand').hidden = !!cover;
    label.referrerPolicy = 'no-referrer';
    label.onerror = () => {
      label.hidden = true;
      document.querySelector('.record-brand').hidden = false;
      document.querySelector('.sleeve-art').style.backgroundImage = '';
      document.querySelector('.sleeve-name').hidden = false;
    };
    if (cover) label.src = cover; else label.removeAttribute('src');
    document.querySelector('.sleeve-art').style.backgroundImage = cover ? `url("${cover.replaceAll('"', '%22')}")` : '';
    document.querySelector('.sleeve-name').hidden = !!cover;
    const link = $('listen-link'), shell = $('embedded-player');
    link.hidden = true; link.removeAttribute('href'); shell.hidden = true;
    link.textContent = '无法播放或需要会员？在网易云打开 ↗';
    let originalId = /^[1-9][0-9]{0,15}$/.test(String(track.sourceId || '')) ? String(track.sourceId) : '';
    try {
      const url = new URL(track.url);
      if (url.protocol === 'https:' && ['music.163.com', 'y.music.163.com'].includes(url.hostname)) {
        if (!originalId && /^[1-9][0-9]{0,15}$/.test(url.searchParams.get('id') || '')) originalId = url.searchParams.get('id');
        link.href = url.href; link.hidden = false; shell.hidden = false;
      }
    } catch { /* Manually entered records may have no music link. */ }
    const alternateId = /^[1-9][0-9]{0,15}$/.test(String(track.playbackSourceId || '')) ? String(track.playbackSourceId) : '';
    const songId = alternateId || originalId;
    if (songId) {
      const source = 'https://music.163.com/outchain/player?type=2&id=' + songId + '&auto=0&height=66';
      shell.hidden = false;
      if (openPlayer) {
        if (player.getAttribute('src') !== source) player.removeAttribute('src');
        player.hidden = !player.hasAttribute('src');
        openPlayer.hidden = !player.hidden;
        openPlayer.dataset.source = source;
      } else {
        player.hidden = false;
        if (player.src !== source) player.src = source;
      }
      link.href = 'https://music.163.com/song?id=' + (originalId || songId);
      if (alternateId && originalId && alternateId !== originalId) link.textContent = '内嵌播放为同曲另一发行版 · 查看原收藏 ↗';
      link.hidden = false;
    } else {
      player.hidden = true;
      if (openPlayer) {
        openPlayer.hidden = true;
        delete openPlayer.dataset.source;
      }
      player.removeAttribute('src'); // Stop the previous song when this record has no embeddable source.
    }
    document.querySelector('.quiet-note').hidden = !shell.hidden;
    document.querySelectorAll('.record-card').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === track.id)));
    const address = new URL(location.href);
    address.searchParams.set('track', track.id);
    history.replaceState(null, '', address);
    if (scroll) {
      $('track-title').tabIndex = -1;
      $('track-title').focus({preventScroll: true});
      const destination = matchMedia('(max-width: 760px)').matches ? '.record-story' : '.listening-scene';
      document.querySelector(destination).scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    }
  }
  function renderRecords() {
    $('records').replaceChildren();
    const terms = normalize(search?.value || '').split(/\s+/).filter(Boolean);
    const visible = tracks.filter(track => {
      if (tag && !track.tags?.includes(tag)) return false;
      const description = normalize([track.title, track.artist, track.album, track.composer, track.performers].filter(Boolean).join(' '));
      return terms.every(term => description.includes(term));
    });
    $('track-count').textContent = !tracks.length ? '等待第一张收藏' :
      terms.length || tag ? `找到 ${visible.length} / ${tracks.length} 张` : `${tracks.length} 张收藏`;
    for (const track of visible) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'record-card'; button.dataset.id = track.id;
      button.setAttribute('aria-pressed', String(selected?.id === track.id));
      const art = document.createElement('div'); art.className = 'album-art';
      const label = document.createElement('span');
      label.textContent = 'INWT / RECORDS'; label.setAttribute('aria-hidden', 'true');
      art.append(label);
      if (safeCover(track.cover)) art.append(image(track.cover, ''));
      const title = document.createElement('strong'); title.textContent = track.title;
      const credits = document.createElement('small'); credits.textContent = track.artist || track.album || '私人收藏';
      button.append(art, title, credits);
      button.addEventListener('click', () => select(track, true));
      $('records').append(button);
    }
    $('collection-state').hidden = visible.length > 0;
    $('collection-state').textContent = tracks.length ? '没有找到唱片，可以换个关键词或标签。' : '唱片柜还空着。下一段余音，会从这里开始。';
  }
  search?.addEventListener('input', renderRecords);
  function filters() {
    const tags = [...new Set(tracks.flatMap(t => t.tags || []))];
    const container = $('tag-filters'); container.replaceChildren(); container.hidden = tags.length === 0;
    for (const value of ['', ...tags]) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = value || '全部';
      b.setAttribute('aria-pressed', String(tag === value));
      b.addEventListener('click', () => {
        tag = value;
        for (const choice of container.children) choice.setAttribute('aria-pressed', String(choice === b));
        renderRecords();
      });
      container.append(b);
    }
  }
  async function load() {
    $('collection-state').hidden = false; $('collection-state').textContent = '正在打开唱片柜…';
    try {
      const embedded = $('room-records');
      if (embedded) {
        tracks = JSON.parse(embedded.textContent);
      } else {
        const response = await fetch('/music/collection.json');
        if (!response.ok) throw new Error('load');
        tracks = (await response.json()).tracks.filter(t => t.room === room);
      }
      if (!Array.isArray(tracks)) throw new Error('format');
      if (search) search.closest('label').hidden = !tracks.length;
      if (tracks.length) {
        const requested = new URL(location.href).searchParams.get('track');
        select(tracks.find(t => t.id === requested) || tracks.find(t => t.featured) || tracks[0]);
      }
      filters(); renderRecords();
    } catch {
      $('collection-state').textContent = '唱片柜暂时没有打开。';
      const retry = document.createElement('button'); retry.type = 'button'; retry.textContent = '再试一次'; retry.addEventListener('click', load);
      $('collection-state').append(retry);
    }
  }
  load();
})();
