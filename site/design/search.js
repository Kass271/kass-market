/* Search rules FR-005 to FR-013. No DOM access, so the logic can be reused and tested alone. */
(() => {
  const FILLER = new Set('a an and are be can could do find for from get give have help how i in is it like looking me my need of on or please should show some that the this to use want we what when which with would you your'.split(' '));
  const TYPES = { plugin: 'plugin', plugins: 'plugin', skill: 'skill', skills: 'skill', agent: 'agent', agents: 'agent', subagent: 'agent', subagents: 'agent', command: 'command', commands: 'command', hook: 'hook', hooks: 'hook', mcp: 'mcp' };
  // A name match beats any description match, which beats any body match; a synonym loses to all of them.
  const WEIGHT = { name: 100, info: 10, body: 1 };
  const QUALITY = { exact: 1, prefix: 0.8, typo: 0.5, synonym: 0.004 };

  const words = (text) => String(text ?? '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().match(/[a-z0-9]+/g) ?? [];

  function oneEdit(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  function quality(term, word, synonyms) {
    if (word === term) return QUALITY.exact;
    if (term.length >= 3 && word.startsWith(term)) return QUALITY.prefix;
    if (term.length >= 5 && oneEdit(term, word)) return QUALITY.typo;
    if (Object.hasOwn(synonyms, term) && synonyms[term].includes(word)) return QUALITY.synonym;
    return 0;
  }
  function parse(query) {
    let list = words(query.slice(0, 200)).filter((w) => !FILLER.has(w));
    if (list.includes('mcp')) list = list.filter((w) => w !== 'server' && w !== 'servers');
    return {
      types: new Set(list.filter((w) => Object.hasOwn(TYPES, w)).map((w) => TYPES[w])),
      terms: [...new Set(list.filter((w) => !Object.hasOwn(TYPES, w)))],
    };
  }
  function search(items, query, synonyms = {}) {
    const { types, terms } = parse(query);
    if (!terms.length) return types.size ? items.filter((i) => types.has(i.type)) : items;
    return items
      .map((item) => {
        const fields = {
          name: words(item.name),
          info: words([item.description, item.category, item.plugin, ...(item.tags ?? [])].join(' ')),
          body: words((item.body ?? '').slice(0, 20000)),
        };
        let score = 0;
        for (const term of terms) {
          let best = 0;
          for (const field in fields) {
            for (const word of fields[field]) best = Math.max(best, WEIGHT[field] * quality(term, word, synonyms));
          }
          score += best;
        }
        return { item, score: types.has(item.type) ? score * 1.2 : score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.item);
  }
  const matches = (word, terms, synonyms = {}) => words(word).some((w) => terms.some((t) => quality(t, w, synonyms) > 0));
  globalThis.SEARCH = { search, parse, matches };
})();
