// DOBLE DE API SOLO DEBUG. No cuentas reales, red, bridge, tokens persistidos o SQL.
(() => {
  const expense = '11111111-1111-4111-8111-111111111111', income = '22222222-2222-4222-8222-222222222222';
  const categories = [
    { id: expense, name: 'Alimentación', type: 'expense', active: true, is_global: true },
    { id: income, name: 'Trabajo', type: 'income', active: true, is_global: true },
  ];
  const rows = [], history = new Map();
  const probe = window.__ledgerProbe = { loseNext: false, writes: 0, replay: 0, rows: () => rows.length,
    failRead: false, delayRead: false, pages: 0,
    seedPages: () => {
      rows.length = 0; history.clear(); probe.writes = 0; probe.pages = 0;
      for (let n = 0; n < 65; n++) {
        const instant = new Date(Date.UTC(2026, 10, 26, 14, 30) - n * 60000).toISOString();
        rows.push({ id: crypto.randomUUID(), type: n % 2 ? 'income' : 'expense',
          category_id: n % 2 ? income : expense, amount: '1.01', description: `Ensayo página ${String(n + 1).padStart(2, '0')}`,
          occurred_at: instant, created_at: instant, updated_at: instant });
      }
    },
  };
  const response = (value, status = 200) => new Response(status === 204 ? null : JSON.stringify(value),
    { status, headers: { 'content-type': 'application/json' } });
  // Los ensayos anteriores conservan su doble; el recorrido opt-in usa diálogo Android.
  if (new URL(location.href).searchParams.get('review-controls') !== '1') window.confirm = () => true;
  window.fetch = async (url, options = {}) => {
    const parsed = new URL(url), path = parsed.pathname.replace(/^\/v1/, ''), method = options.method ?? 'GET';
    const body = options.body ? JSON.parse(options.body) : {};
    if (path === '/auth/login') {
      const until = minutes => new Date(Date.now() + minutes * 60000).toISOString();
      return response({ data: { access_token: 'a'.repeat(43), refresh_token: 'r'.repeat(43),
        access_expires_at: until(15), refresh_expires_at: until(60), session_expires_at: until(120) } });
    }
    if (path === '/me') return response({ data: { name: 'Ensayo Android', email: 'ledger@example.test', timezone: 'America/Guayaquil' } });
    if (path === '/auth/logout') return response(null, 204);
    const key = options.headers?.['Idempotency-Key'], fingerprint = JSON.stringify([method, path, body]);
    if (key && history.has(key)) {
      const saved = history.get(key);
      if (saved.fingerprint !== fingerprint) return response({ error: { code: 'IDEMPOTENCY_CONFLICT' } }, 409);
      probe.replay++;
      return response(saved.value, saved.status);
    }
    let value, status = 200;
    if (path === '/categories' && method === 'GET') return response({ data: categories, page: { next_cursor: null } });
    if (path === '/categories' && method === 'POST') {
      const row = { ...body, id: crypto.randomUUID(), active: true, is_global: false };
      categories.push(row); value = { data: row }; status = 201;
    } else if (/^\/categories\/[^/]+$/.test(path)) {
      const row = categories.find(row => path.endsWith(row.id));
      if (!row) return response({}, 404);
      if (row.is_global) return response({}, 403);
      if (method === 'PATCH') { Object.assign(row, body); value = { data: row }; }
      else if (method === 'DELETE') {
        if (rows.some(item => item.category_id === row.id)) return response({}, 409);
        categories.splice(categories.indexOf(row), 1); status = 204;
      }
    } else if (/\/categories\/[^/]+\/reassign$/.test(path)) {
      const source = path.split('/')[2], target = categories.find(row => row.id === body.replacement_category_id);
      const old = categories.find(row => row.id === source);
      if (!old || !target) return response({}, 404);
      if (old.is_global || target.is_global) return response({}, 403);
      if (old.type !== target.type || !target.active || old.id === target.id) return response({}, 422);
      rows.forEach(row => { if (row.category_id === source) row.category_id = target.id; });
      categories.splice(categories.indexOf(old), 1); status = 204;
    } else if (path === '/transactions' && method === 'GET') {
      if (probe.failRead) { probe.failRead = false; throw new TypeError('Synthetic read unavailable'); }
      if (probe.delayRead) { probe.delayRead = false; await new Promise(resolve => setTimeout(resolve, 700)); }
      const query = parsed.searchParams;
      // SOLO doble: fechas civiles en America/Guayaquil, extremo superior excluido.
      const boundary = key => query.get(key) ? Date.parse(`${query.get(key)}T00:00:00-05:00`) : null;
      const from = boundary('from'), to = boundary('to');
      const data = rows.filter(row => (!query.get('type') || row.type === query.get('type'))
        && (!query.get('category_id') || row.category_id === query.get('category_id'))
        && (from === null || Date.parse(row.occurred_at) >= from) && (to === null || Date.parse(row.occurred_at) < to)
        && (!query.get('q') || row.description.toLowerCase().includes(query.get('q').toLowerCase())))
        .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at) || b.id.localeCompare(a.id));
      const cursor = query.get('cursor'), offset = cursor ? Number(cursor.replace(/^fixture-page-/, '')) : 0;
      if (!Number.isSafeInteger(offset) || offset < 0 || cursor && !/^fixture-page-\d+$/.test(cursor)) return response({}, 400);
      const limit = Math.min(100, Math.max(1, Number(query.get('limit')) || 30));
      probe.pages++;
      return response({ data: data.slice(offset, offset + limit),
        page: { next_cursor: offset + limit < data.length ? `fixture-page-${offset + limit}` : null } });
    } else if (path === '/transactions' && method === 'POST') {
      const instant = new Date().toISOString();
      const row = { ...body, id: crypto.randomUUID(), created_at: instant, updated_at: instant };
      rows.push(row); value = { data: row }; status = 201;
    } else if (/^\/transactions\/[^/]+$/.test(path)) {
      const row = rows.find(row => path.endsWith(row.id));
      if (!row) return response({}, 404);
      if (method === 'PATCH') { Object.assign(row, body, { updated_at: new Date().toISOString() }); value = { data: row }; }
      else if (method === 'DELETE') { rows.splice(rows.indexOf(row), 1); status = 204; }
    } else return response({}, 404);
    probe.writes++;
    if (key) history.set(key, { fingerprint, value: structuredClone(value), status });
    if (key && probe.loseNext) { probe.loseNext = false; throw new TypeError('Synthetic response lost'); }
    return response(value, status);
  };
})();
