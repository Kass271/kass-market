/* Prototype behaviour. Each function that returns markup is one component; README.md maps them to the spec. */
{
  const { items: ALL, removed, synonyms, marketplace, repo, site, commit, built } = CATALOG;
  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const main = $('#main');
  const byId = (id) => ALL.find((i) => i.id === id);
  const plugins = ALL.filter((i) => i.type === 'plugin');
  const TYPES = { plugin: 'Plugin', skill: 'Skill', agent: 'Agent', command: 'Command', hook: 'Hook', mcp: 'MCP server' };
  const PLURAL = { plugin: 'Plugins', skill: 'Skills', agent: 'Agents', command: 'Commands', hook: 'Hooks', mcp: 'MCP servers' };
  const order = Object.keys(TYPES);
  const DAY = 864e5;
  const NONE = 'uncategorised';

  // ---------- state ----------
  const load = (store, key, fallback) => { try { return JSON.parse(store().getItem(key)) ?? fallback; } catch { return fallback; } };
  const save = (store, key, value) => { try { store().setItem(key, JSON.stringify(value)); } catch {} };
  const session = () => sessionStorage;
  const names = (list) => (Array.isArray(list) ? list.filter((n) => plugins.some((p) => p.name === n)) : []);
  const state = {
    q: '', on: { type: new Set(), plugin: new Set(), category: new Set() },
    set: names(load(session, 'km-set', [])), search: 'ready', empty: false, filtersOpen: false, scroll: 0,
  };

  // ---------- small helpers ----------
  const icons = {
    plugin: 'M4 9h16l-1.5-5h-13zM5 9v11h14V9M10 20v-6h4v6', skill: 'M5 4h10l4 4v12H5zM9 12h6M9 16h6', agent: 'M12 3v3M6 6h12v10H6zM9.5 11h.01M14.5 11h.01M9 20h6',
    command: 'M4 6l6 6-6 6M12 18h8', hook: 'M12 4v9a4 4 0 1 1-8 0M12 4h.01M4 13l-2 2M4 13l2 2', mcp: 'M4 5h16v6H4zM4 13h16v6H4zM8 8h.01M8 16h.01',
    runs: 'M13 3L5 14h6l-1 7 8-11h-6z', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
  };
  const icon = (name, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
  const date = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  const say = (text) => { $('#live').textContent = ''; setTimeout(() => { $('#live').textContent = text; }, 50); };
  const source = (i) => i.external ?? `https://github.com/${repo}/tree/${commit}/plugins/${i.plugin}`;
  const pageUrl = (i) => `${site}/plugins/${i.plugin}/${i.type === 'plugin' ? '' : `${i.type}/${i.name}/`}`;
  const issue = (title, body, label) => `https://github.com/${repo}/issues/new?${new URLSearchParams({ title, body, labels: label })}`;
  const out = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;
  const addCommand = `/plugin marketplace add ${repo}`;
  const install = (plugin) => `/plugin install ${plugin}@${marketplace}`;
  const fresh = (i) => ((Date.now() - i.updated) / DAY < 30 ? (i.change === 'added' ? 'New' : 'Updated') : '');
  const highlight = (text, terms) => esc(text).replace(/&#\d+;|[A-Za-z0-9]+/g, (w) => (w[0] !== '&' && terms.length && SEARCH.matches(w, terms, synonyms) ? `<mark>${w}</mark>` : w));
  const plain = (md) => (md ?? '').replace(/```/g, ' ').replace(/[#|`]/g, ' ').replace(/^- /gm, '').replace(/\s+/g, ' ').trim();

  // Escapes first, then adds a fixed set of tags, so artifact text can never become markup (FR-028).
  function markdown(source) {
    const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
    return (source ?? '').split(/\n\n(?=(?:[^`]|`(?!``))*(?:```(?:[^`]|`(?!``))*```(?:[^`]|`(?!``))*)*$)/).map((block) => {
      const lines = block.split('\n');
      if (block.startsWith('```')) return `<pre tabindex="0"><code>${esc(lines.slice(1, -1).join('\n'))}</code></pre>`;
      if (block.startsWith('## ')) return `<h3>${inline(block.slice(3))}</h3>`;
      if (block.startsWith('- ')) return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
      if (block.startsWith('|')) {
        const [head, ...rows] = lines.map((l) => l.slice(1, -1).split('|').map((c) => inline(c.trim())));
        return `<div class="scroll"><table><thead><tr>${head.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      }
      return `<p>${inline(block)}</p>`;
    }).join('');
  }

  // ---------- components ----------
  const typeTag = (i) => `<span class="type">${icon(i.type)}${TYPES[i.type]}</span>`;
  const runsBadge = (i) => (i.runs?.length ? `<span class="runs" title="This plugin includes hooks, servers or executables that can run on your computer.">${icon('runs', 16)}Runs code</span>` : '');
  const freshTag = (i) => (fresh(i) ? `<span class="fresh">${fresh(i)}</span>` : '');
  const setButton = (plugin) => {
    const inSet = state.set.includes(plugin);
    return `<button class="btn" type="button" data-set="${esc(plugin)}" aria-pressed="${inSet}" aria-label="${inSet ? 'Remove' : 'Add'} ${esc(plugin)} ${inSet ? 'from' : 'to'} my set">${inSet ? 'In my set' : 'Add to set'}</button>`;
  };
  const command = (text, label, block = false) => `<div class="command${block ? ' block' : ''}">${label ? `<p class="quiet">${label}</p>` : ''}<div><pre tabindex="0"><code>${esc(text)}</code></pre><button class="btn" type="button" data-copy aria-label="Copy: ${esc(clip(text.split('\n')[0], 80))}">Copy</button></div></div>`;

  function card(i, terms) {
    const text = clip(i.description, 200);
    const inBody = terms.length && !SEARCH.matches(`${i.name} ${text}`, terms, synonyms) && excerpt(i, terms);
    const component = i.type !== 'plugin';
    return `<li class="card"><div class="tags">${typeTag(i)}${runsBadge(i)}${freshTag(i)}</div>
      <h2><a href="#${esc(i.id)}">${highlight(i.name, terms)}</a></h2>
      <p>${highlight(text, terms)}</p>${inBody ? `<p class="excerpt">${inBody}</p>` : ''}
      <p class="quiet">${[component ? `Part of ${esc(i.plugin)}` : '', i.external ? 'Hosted in another repository' : '', esc(i.category ?? '')].filter(Boolean).join(' · ')}</p>
      <div class="actions"><button class="btn" type="button" data-copy-text="${esc(install(i.plugin))}" aria-label="Copy install command for ${component ? `the whole ${esc(i.plugin)} plugin` : esc(i.plugin)}">${component ? 'Copy plugin install' : 'Copy install'}</button>${component ? '' : setButton(i.plugin)}</div></li>`;
  }
  function excerpt(i, terms) {
    const list = plain(i.body).split(' ');
    const at = list.findIndex((w) => SEARCH.matches(w, terms, synonyms));
    if (at < 0) return '';
    const from = Math.max(0, at - 8);
    return `${from ? '… ' : ''}${highlight(list.slice(from, at + 14).join(' '), terms)}${at + 14 < list.length ? ' …' : ''}`;
  }
  const rows = (list, note) => `<ul class="rows">${list.map((i) => `<li><a href="#${esc(i.id)}">${esc(i.name)}</a><span class="quiet">${note(i)}</span></li>`).join('')}</ul>`;

  // ---------- S-1 catalog ----------
  const category = (i) => i.category ?? NONE;
  const visible = () => (state.empty ? [] : ALL);
  function results() {
    const base = [...visible()].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || a.name.localeCompare(b.name));
    const found = state.search === 'ready' ? SEARCH.search(base, state.q, synonyms) : base;
    const { type, plugin, category: cat } = state.on;
    return found.filter((i) => (!type.size || type.has(i.type)) && (!plugin.size || plugin.has(i.plugin)) && (!cat.size || cat.has(category(i))));
  }
  const filterCount = () => Object.values(state.on).reduce((n, s) => n + s.size, 0);
  function filterGroup(key, title, values, label = (v) => v) {
    return `<fieldset><legend>${title}</legend>${values.map((v) => `<label><input type="checkbox" id="f-${key}-${esc(v)}" data-filter="${key}" value="${esc(v)}"${state.on[key].has(v) ? ' checked' : ''}><span>${esc(label(v))}</span><span aria-hidden="true">${ALL.filter((i) => (key === 'category' ? category(i) : i[key]) === v).length}</span></label>`).join('')}</fieldset>`;
  }
  const categories = () => [...new Set(ALL.map(category))].sort((a, b) => (a === NONE) - (b === NONE) || a.localeCompare(b));
  const requestLink = (cls = 'btn') => `<a class="${cls}" data-request target="_blank" rel="noopener" href="${esc(issue(state.q ? `Skill request: ${state.q}` : 'Skill request', `I was looking for: ${state.q || '(describe the task)'}\n\nWhat it should do:\n`, 'skill-request'))}">Request a skill</a>`;

  function catalogPage() {
    return `<div class="awning tall" aria-hidden="true"></div>
      <div class="wrap"><div class="search-area"><h1 tabindex="-1">What do you need Claude to do?</h1>
        <form class="search" role="search" id="search-form">${icon('search', 22)}<label class="sr" for="q">Search plugins, skills, agents, commands, hooks and MCP servers</label>
          <input id="q" type="search" maxlength="200" autocomplete="off" placeholder="Describe a task" value="${esc(state.q)}"><button class="btn" type="button" id="clear-q"${state.q ? '' : ' hidden'}>Clear</button></form>
        <div class="examples"><span class="quiet">Try</span>${['I need a skill for testing React', 'database migrations', 'agents'].map((e) => `<button type="button" data-example="${e}">${e}</button>`).join('')}</div>
      </div>
      <div class="catalog">
        <button class="btn toggle-filters" type="button" id="toggle-filters" aria-controls="filters" aria-expanded="${state.filtersOpen}"></button>
        <div class="filters${state.filtersOpen ? ' open' : ''}" id="filters" role="group" aria-label="Filters">
          ${filterGroup('type', 'Type', order, (v) => PLURAL[v])}${filterGroup('category', 'Category', categories(), (v) => (v === NONE ? 'No category' : v))}${filterGroup('plugin', 'Plugin', plugins.map((p) => p.name).sort())}
        </div>
        <div id="results"></div>
      </div></div>`;
  }
  function updateResults(announce) {
    const box = $('#results');
    if (!box) return;
    const list = results();
    const terms = state.search === 'ready' ? SEARCH.parse(state.q).terms : [];
    const count = `${list.length} ${list.length === 1 ? 'result' : 'results'}`;
    const active = filterCount();
    const clear = active ? '<button class="btn" type="button" data-clear-filters>Clear filters</button>' : '';
    let html = '';
    if (state.search === 'failed') html += '<div class="message warn"><p>Search is unavailable. You can still browse the catalog.</p><button class="btn" type="button" data-retry>Try again</button></div>';
    if (state.empty) {
      html += `<div class="message"><h2>No plugins published yet</h2><p>New plugins will appear here as soon as they are merged.</p>${out(`https://github.com/${repo}`, 'View the repository on GitHub')}</div>`;
    } else if (!list.length) {
      html += `<div class="message"><h2>Nothing matches${state.q ? ` “${esc(state.q)}”` : ''}</h2><p>Try fewer or more general words, or browse a category.</p>
        <div class="actions">${clear}${categories().filter((c) => c !== NONE).map((c) => `<button class="btn" type="button" data-category="${esc(c)}">${esc(c)}</button>`).join('')}</div>
        <p>Is something missing from the marketplace?</p>${requestLink('btn primary')}</div>`;
    } else {
      html += `<div class="status"><p>${state.search === 'loading' && state.q ? 'Preparing search…' : count}</p><div class="actions">${clear}${requestLink()}</div></div><ul class="cards">${list.map((i) => card(i, terms)).join('')}</ul>`;
    }
    box.innerHTML = html;
    $('#toggle-filters').textContent = active ? `Filters (${active})` : 'Filters';
    $('#clear-q').hidden = !state.q;
    if (announce) say(list.length ? count : 'No results');
  }

  // ---------- S-2 plugin and S-3 component ----------
  function related(i) {
    const seen = new Map();
    const add = (item, reason) => { if (item && item.id !== i.id && !seen.has(item.id)) seen.set(item.id, { item, reason }); };
    const uses = (a) => (a.skills ?? []).map((s) => ALL.find((x) => x.type === 'skill' && x.name === s && x.plugin === a.plugin));
    uses(i).forEach((x) => add(x, 'Uses'));
    ALL.filter((a) => uses(a).includes(i)).forEach((a) => add(a, 'Used by'));
    ALL.filter((x) => x.plugin !== i.plugin && x.type === i.type).forEach((x) => {
      const tag = (x.tags ?? []).find((t) => i.tags?.includes(t));
      if (tag || (x.category && x.category === i.category)) add(x, `Also about ${tag ?? x.category}`);
    });
    return [...seen.values()].slice(0, 6);
  }
  function quality(i) {
    const e = i.evaluation;
    const bar = (label, value, cls = '') => `<div class="meter ${cls}"><span>${label}</span><i style="width:${value * 100}%"></i><b>${value.toFixed(2)}</b></div>`;
    const score = i.type !== 'plugin' ? '' : e
      ? `<div>${bar('With plugin', e.scoreWith, 'with')}${e.scoreWithout == null ? '' : bar('Without', e.scoreWithout)}</div><p class="quiet">${e.cases} test cases, ${date(e.date)}${e.version === i.version ? '' : `. For version ${esc(e.version)}`}</p>`
      : '<p class="quiet">No evaluation published</p>';
    return `<section class="panel"><h2>Quality</h2>${score}<dl class="facts"><dt>Licence</dt><dd>${esc(i.license ?? 'Not stated')}</dd><dt>Origin</dt><dd>${i.origin ? out(i.origin, 'Adapted from another project') : 'Not stated'}</dd></dl></section>`;
  }
  function detailPage(i) {
    const component = i.type !== 'plugin';
    const parts = ALL.filter((x) => x.plugin === i.plugin && x.type !== 'plugin');
    const code = parts.filter((x) => x.command);
    const rel = related(i);
    const version = component ? i.parentVersion : i.version;
    const facts = [['Version', version], ['Author', i.author], ['Tools', i.tools?.join(', ')], ['Model', i.model], ['Runs on', i.matcher && `${i.name}, for ${i.matcher}`], ['Changed', date(i.updated)]].filter(([, v]) => v);
    const report = issue(`Problem with ${i.plugin}: ${i.name}`, `Artifact: ${i.name} (${TYPES[i.type]})\nPlugin: ${i.plugin} ${version ?? ''}\nPage: ${pageUrl(i)}\nCommit: ${commit}\n\nWhat happened:\n`, 'problem');
    return `<div class="wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#catalog">Catalog</a><span aria-hidden="true">/</span>${component ? `<a href="#${esc(i.plugin)}">${esc(i.plugin)}</a><span aria-hidden="true">/</span>` : ''}<span aria-current="page">${esc(i.name)}</span></nav>
      <article class="detail"><header class="intro"><div class="tags">${typeTag(i)}${runsBadge(i)}${freshTag(i)}${i.category ? `<span class="quiet">${esc(i.category)}</span>` : ''}</div><h1 tabindex="-1">${esc(i.name)}</h1><p>${esc(i.description)}</p>
        ${i.type === 'skill' || i.type === 'command' ? command(`/${i.plugin}:${i.name}`, 'Run it yourself, or let Claude choose it when it fits') : ''}</header>
      <section class="panel install"><h2>Install ${component ? esc(i.plugin) : ''}</h2>${component ? `<p>This ${TYPES[i.type].replace(/^[A-Z](?![A-Z])/, (c) => c.toLowerCase())} comes with the whole <a href="#${esc(i.plugin)}">${esc(i.plugin)}</a> plugin.</p>` : ''}
        ${command(addCommand, 'Once per computer, in Claude Code')}${command(install(i.plugin), 'Then install the plugin')}${setButton(i.plugin)}</section>
      <div class="sections">
        ${i.runs?.length ? `<section class="runs-list"><h2>What ${component ? 'this plugin' : 'it'} runs on your computer</h2><p>These start with your user permissions. Read them before you install.</p>${code.map((c) => command(c.command, `${TYPES[c.type]}: ${esc(c.name)}`)).join('')}</section>` : ''}
        ${i.external ? `<section><h2>Hosted in another repository</h2><p>Its skills and agents are not listed here. ${out(i.external, 'See the plugin’s repository')} for its contents.</p></section>` : ''}
        ${!component && parts.length ? `<section><h2>What's inside</h2>${rows(parts, (x) => `${TYPES[x.type]}. ${esc(clip(x.description, 110))}`)}</section>` : ''}
        ${i.body ? `<section><h2>${component ? 'Instructions' : 'About'}</h2><div class="prose">${markdown(i.body)}</div></section>` : ''}
        ${rel.length ? `<section><h2>Related</h2><ul class="rows">${rel.map(({ item, reason }) => `<li><a href="#${esc(item.id)}">${esc(item.name)}</a><span class="quiet">${esc(reason)}. ${TYPES[item.type]}${item.type === 'plugin' ? '' : ` in ${esc(item.plugin)}`}</span></li>`).join('')}</ul></section>` : ''}
      </div>
      <div class="meta">${quality(i)}<section class="panel"><h2>Details</h2><dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl><div class="links">${out(source(i), 'View source')}${out(report, 'Report a problem')}</div></section></div></article></div>`;
  }

  // ---------- S-4 plugin set ----------
  const snippet = (set) => JSON.stringify({
    extraKnownMarketplaces: { [marketplace]: { source: { source: 'github', repo } } },
    enabledPlugins: Object.fromEntries([...set].sort().map((n) => [`${n}@${marketplace}`, true])),
  }, null, 2);
  function setPage(shared) {
    const set = shared ? shared.set : state.set;
    const intro = `<header><h1 tabindex="-1">${shared ? 'A shared plugin set' : 'My plugin set'}</h1></header>`;
    if (!set.length) return `<div class="wrap page">${intro}<div class="message"><h2>Your set is empty</h2><p>Add plugins from the catalog to get one configuration for your whole team.</p><a class="btn primary" href="#catalog">Browse the catalog</a></div></div>`;
    const missing = shared?.missing.length ? `<div class="message warn"><p>Not in this marketplace any more: <strong>${shared.missing.map(esc).join(', ')}</strong></p></div>` : '';
    return `<div class="wrap page">${intro}${missing}
      ${shared ? `<div class="message"><p>${state.set.length ? `You already have a set of ${state.set.length}. Using this one replaces it.` : 'Use this set to change it or share it again.'}</p><button class="btn primary" type="button" data-use-shared>Use this set</button></div>` : ''}
      <section><h2>${set.length} ${set.length === 1 ? 'plugin' : 'plugins'}</h2><ul class="rows">${set.map(byId).map((p) => `<li class="set-row"><div><a href="#${esc(p.id)}">${esc(p.name)}</a><div class="tags">${runsBadge(p)}<span class="quiet">${esc(p.description)}</span></div></div>${shared ? '' : `<button class="btn" type="button" data-remove="${esc(p.name)}" aria-label="Remove ${esc(p.name)}">Remove</button>`}</li>`).join('')}</ul></section>
      <section><h2>1. Add the settings to your project</h2><p>Merge this into <code>.claude/settings.json</code> and commit it. Do not replace the file, or you lose the settings already in it.</p>${command(snippet(set), '', true)}</section>
      <section><h2>2. Each person installs the plugins</h2><p>The settings alone do not install anything. After trusting the project folder in Claude Code, each person runs this in a terminal:</p>${command([...set].sort().map((n) => `claude plugin install ${n}@${marketplace} --scope project`).join('\n'), '', true)}</section>
      ${shared ? '' : `<section><h2>Share this set</h2>${command(`${site}/set/?plugins=${[...set].sort().join(',')}`)}<div><button class="btn" type="button" data-clear-set>Clear set</button></div></section>`}</div>`;
  }

  // ---------- S-5, S-6, S-7 ----------
  function newsPage() {
    const label = { added: 'Added', updated: 'Updated', removed: 'Removed' };
    const list = (state.empty ? [] : [...ALL, ...removed]).sort((a, b) => b.updated - a.updated).slice(0, 100);
    const days = Map.groupBy ? Map.groupBy(list, (i) => date(i.updated)) : list.reduce((m, i) => m.set(date(i.updated), [...(m.get(date(i.updated)) ?? []), i]), new Map());
    return `<div class="wrap page"><header><h1 tabindex="-1">What's new</h1></header>${list.length ? [...days].map(([day, entries]) => `<section><h2>${day}</h2><ul class="rows">${entries.map((i) => `<li><span><strong>${label[i.change]}</strong> ${i.change === 'removed' ? esc(i.name) : `<a href="#${esc(i.id)}">${esc(i.name)}</a>`}${i.from ? ` ${esc(i.from)} → ${esc(i.version)}` : ''}</span><span class="quiet">${TYPES[i.type]}${i.type === 'plugin' ? '' : ` in ${esc(i.plugin)}`} · ${out(`https://github.com/${repo}/commit/${commit}`, 'View commit')}</span></li>`).join('')}</ul></section>`).join('') : '<div class="message"><h2>No changes yet</h2></div>'}</div>`;
  }
  const step = (title, text, ...commands) => `<section><h2>${title}</h2><p>${text}</p>${commands.map((c) => command(c)).join('')}</section>`;
  const startPage = () => `<div class="wrap page"><header><h1 tabindex="-1">Get started</h1></header><div class="steps">
    ${step('Add the marketplace', 'Do this once per computer. Type it in a Claude Code session.', addCommand)}
    ${step('Install a plugin', 'Every plugin page has this command ready to copy. For example:', install('react-kit'))}
    ${step('Update', 'Get the latest list first, then update a plugin from your terminal.', `/plugin marketplace update ${marketplace}`, `claude plugin update react-kit@${marketplace}`)}
    ${step('Turn on auto-update', `It is off by default. In Claude Code, open <code>/plugin</code>, choose <strong>Marketplaces</strong>, select <strong>${marketplace}</strong> and turn on auto-update.`)}
    ${step('Remove a plugin', 'Run this in your terminal.', `claude plugin uninstall react-kit@${marketplace}`)}
    <section><h2>Before you install</h2><p>Plugins marked ${runsBadge({ runs: ['hook'] })} contain hooks, servers or executables that can run on your computer with your permissions. Their pages list every command.</p></section></div></div>`;
  const missingPage = () => `<div class="wrap page"><header><h1 tabindex="-1">Page not found</h1></header><p>This plugin or page may have been renamed or removed.</p><div class="actions"><a class="btn primary" href="#catalog">Search the catalog</a><a class="btn" href="#whats-new">See what changed</a></div></div>`;

  // ---------- routing ----------
  // The prototype uses #names. Production uses the paths in IF-3, IF-4 and IF-9.
  let shared = null;
  let current = null;
  function render({ focus = true } = {}) {
    const route = decodeURIComponent(location.hash.slice(1)) || 'catalog';
    if (current === 'catalog' && route !== 'catalog') state.scroll = state.lastY ?? 0;
    const item = !state.empty && byId(route);
    const pages = { catalog: catalogPage, 'plugin-set': () => setPage(null), 'shared-set': () => setPage(shared ??= { set: ['react-kit', 'review-kit'], missing: ['gone-kit'] }), 'whats-new': newsPage, 'getting-started': startPage };
    main.innerHTML = item ? detailPage(item) : Object.hasOwn(pages, route) ? pages[route]() : missingPage();
    $('#awning').hidden = route === 'catalog';
    if (route === 'catalog') updateResults();
    document.querySelectorAll('header nav a').forEach((a) => (a.hash === `#${route}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    const title = $('h1', main).textContent;
    document.title = route === 'catalog' ? 'kass-market catalog' : `${title} – kass-market`;
    if (focus && current !== null && current !== route) {
      $('h1', main).focus({ preventScroll: true });
      scrollTo(0, route === 'catalog' ? state.scroll : 0);
    }
    current = route;
  }
  function updateSet(next, message) {
    state.set = names(next);
    save(session, 'km-set', state.set);
    const badge = $('#set-count');
    badge.hidden = !state.set.length;
    badge.textContent = state.set.length;
    document.querySelectorAll('[data-set]').forEach((b) => { b.outerHTML = setButton(b.dataset.set); });
    if (message) say(message);
  }
  const themeButton = () => { $('#theme').textContent = document.documentElement.dataset.scheme === 'light' ? 'Dark theme' : 'Light theme'; };

  async function copy(button) {
    const code = button.dataset.copyText ? null : $('code', button.parentElement);
    const text = button.dataset.copyText ?? code.textContent;
    const label = (button.dataset.label ??= button.textContent);
    try {
      if (state.copyBlocked) throw new Error('blocked');
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copied';
      say('Copied');
      clearTimeout(button.timer);
      button.timer = setTimeout(() => { button.textContent = label; }, 2500);
    } catch {
      let target = code;
      if (!target) {
        button.closest('.actions').insertAdjacentHTML('beforebegin', command(text));
        target = $('.command code', button.closest('.card'));
        button.hidden = true;
      }
      getSelection().selectAllChildren(target);
      const box = target.closest('.command');
      if (!$('.copy-note', box)) box.insertAdjacentHTML('beforeend', '<p class="copy-note">Press Ctrl/Cmd+C to copy</p>');
      say('Press Control or Command C to copy');
    }
  }

  // ---------- events ----------
  const setQuery = (q) => { state.q = q; updateResults(true); };
  const clearFilters = () => { Object.values(state.on).forEach((s) => s.clear()); document.querySelectorAll('[data-filter]').forEach((c) => { c.checked = false; }); };
  document.addEventListener('input', (e) => { if (e.target.id === 'q') setQuery(e.target.value); });
  document.addEventListener('submit', (e) => e.preventDefault());
  document.addEventListener('change', (e) => {
    const { filter } = e.target.dataset;
    if (!filter) return;
    state.on[filter][e.target.checked ? 'add' : 'delete'](e.target.value);
    updateResults(true);
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, a.skip');
    if (!b) return;
    const d = b.dataset;
    if (b.matches('.skip')) { e.preventDefault(); main.focus(); }
    else if ('copy' in d || d.copyText) copy(b);
    else if (d.set) {
      const inSet = state.set.includes(d.set);
      updateSet(inSet ? state.set.filter((n) => n !== d.set) : [...state.set, d.set], `${d.set} ${inSet ? 'removed from' : 'added to'} your set`);
      $(`[data-set="${CSS.escape(d.set)}"]`)?.focus();
    } else if (d.remove) { updateSet(state.set.filter((n) => n !== d.remove), `${d.remove} removed`); render({ focus: false }); $('h1', main).focus(); }
    else if ('clearSet' in d) { updateSet([], 'Set cleared'); render({ focus: false }); $('h1', main).focus(); }
    else if ('useShared' in d) { updateSet(shared.set, 'This is now your set'); location.hash = 'plugin-set'; }
    else if (d.example) { $('#q').value = d.example; setQuery(d.example); }
    else if (b.id === 'clear-q') { $('#q').value = ''; setQuery(''); $('#q').focus(); }
    else if ('clearFilters' in d) { clearFilters(); updateResults(true); $('#q').focus(); }
    else if (d.category) { clearFilters(); state.on.category.add(d.category); $('#q').value = ''; $(`#f-category-${CSS.escape(d.category)}`).checked = true; setQuery(''); $('#q').focus(); }
    else if ('retry' in d) preview.loading();
    else if (b.id === 'toggle-filters') { state.filtersOpen = !state.filtersOpen; $('#filters').classList.toggle('open', state.filtersOpen); b.setAttribute('aria-expanded', state.filtersOpen); }
    else if (b.id === 'theme') {
      const light = document.documentElement.dataset.scheme !== 'light';
      if (light) document.documentElement.dataset.scheme = 'light'; else delete document.documentElement.dataset.scheme;
      try { localStorage.setItem('km-theme', light ? 'light' : 'dark'); } catch {}
      themeButton();
    } else if (d.preview) preview[d.preview]();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, select')) return;
    e.preventDefault();
    if (current !== 'catalog') location.hash = 'catalog';
    setTimeout(() => $('#q')?.focus(), 30);
  });
  addEventListener('scroll', () => { if (current === 'catalog' && (location.hash.slice(1) || 'catalog') === 'catalog') state.lastY = scrollY; }, { passive: true });
  addEventListener('hashchange', () => render());

  // ---------- prototype only ----------
  const go = (route) => { if ((location.hash.slice(1) || 'catalog') === route) render(); else location.hash = route; scrollTo(0, 0); };
  const reset = () => { state.search = 'ready'; state.empty = false; state.copyBlocked = false; state.q = ''; clearFilters(); };
  const preview = {
    normal() { reset(); go('catalog'); },
    none() { reset(); state.q = 'terraform modules'; go('catalog'); },
    loading() { state.search = 'loading'; state.empty = false; go('catalog'); setTimeout(() => { if (state.search === 'loading') { state.search = 'ready'; updateResults(true); } }, 1800); },
    slow() { reset(); state.q = 'react'; preview.loading(); },
    failed() { reset(); state.search = 'failed'; go('catalog'); },
    empty() { reset(); state.empty = true; go('catalog'); },
    shared() { reset(); go('shared-set'); },
    missing() { reset(); go('no-such-page'); },
    blocked() { reset(); state.copyBlocked = true; go('react-kit'); },
  };
  $('#proto').innerHTML = [['normal', 'Normal'], ['none', 'No results'], ['slow', 'Search loading'], ['failed', 'Search unavailable'], ['empty', 'Empty catalog'], ['shared', 'Shared set'], ['missing', 'Page not found'], ['blocked', 'Copy refused']].map(([k, t]) => `<button class="btn" type="button" data-preview="${k}">${t}</button>`).join('');
  $('#foot').innerHTML = `<span>Built from ${out(`https://github.com/${repo}/commit/${commit}`, commit)} on ${date(built)}</span>${out(`https://github.com/${repo}`, 'GitHub')}${out(`${site}/catalog.json`, 'catalog.json')}`;
  themeButton();
  updateSet(state.set);
  render();
}
