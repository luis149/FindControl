// API DOBLE EXCLUSIVA DEBUG. Datos sintéticos en RAM; no red/SQL/bridge/almacén.
(() => {
  const category = '11111111-1111-4111-8111-111111111111';
  const budgets = [], goals = [], entries = [], alerts = [], history = new Map();
  const preferences = { notification_enabled: true, ai_consent: false, receipt_consent: false, ai_available: false, receipt_available: false };
  const probe = window.__planningProbe = { loseNext: false, failRead: false, writes: 0, replay: 0,
    budgets: () => budgets.length, goals: () => goals.length, entries: () => entries.length };
  const response = (body, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const cents = value => BigInt(value.replace('.', ''));
  const decimal = value => `${value / 100n}.${(value % 100n).toString().padStart(2, '0')}`;
  const percent = (value, target) => decimal((value * 10000n + target / 2n) / target);
  const summarizeBudget = row => {
    const limit = cents(row.amount), spent = cents(row.spent);
    return { ...row, percentage: limit === 0n ? null : percent(spent, limit),
      status: spent > limit ? 'exceeded' : limit > 0n && spent === limit ? 'reached' : 'within_limit' };
  };
  const summarizeGoal = row => {
    const accumulated = entries.filter(entry => entry.goal_id === row.id)
      .reduce((sum, entry) => sum + (entry.type === 'contribution' ? 1n : -1n) * cents(entry.amount), 0n);
    return { ...row, accumulated: decimal(accumulated), percentage: percent(accumulated, cents(row.target_amount)) };
  };
  const page = (rows, query) => {
    const offset = Number(query.get('cursor') || '0'), limit = Number(query.get('limit') || '30');
    return response({ data: rows.slice(offset, offset + limit), page: { next_cursor: offset + limit < rows.length ? `${offset + limit}` : null } });
  };
  // El diálogo nativo se conserva con review-controls=1; nunca autoaprobarlo.
  window.fetch = async (url, options = {}) => {
    const parsed = new URL(url), path = parsed.pathname.replace(/^\/v1/, ''), method = options.method || 'GET';
    const body = options.body ? JSON.parse(options.body) : {};
    if (path === '/auth/login') {
      const until = minutes => new Date(Date.now() + minutes * 60000).toISOString();
      return response({ data: { access_token: 'a'.repeat(43), refresh_token: 'r'.repeat(43),
        access_expires_at: until(15), refresh_expires_at: until(60), session_expires_at: until(120) } });
    }
    if (path === '/auth/logout') return response(null, 204);
    if (path === '/me') return response({ data: { name: 'Ensayo planificación', email: 'planning@example.test', timezone: 'America/Guayaquil' } });
    if (path === '/categories') return page([{ id: category, name: 'Alimentación', type: 'expense', active: true, is_global: true }], parsed.searchParams);
    if (method === 'GET' && probe.failRead) { probe.failRead = false; throw new TypeError('Synthetic read failure'); }
    const key = options.headers?.['Idempotency-Key'], fingerprint = JSON.stringify([method, path, body]);
    if (key && history.has(key)) {
      const saved = history.get(key);
      if (saved.fingerprint !== fingerprint) return response({}, 409);
      probe.replay++; return response(saved.value, saved.status);
    }
    let value, status = 200;
    if (path === '/me/preferences') {
      if (method === 'PATCH') { preferences.notification_enabled = body.notification_enabled; probe.writes++; }
      return response({ data: { ...preferences } });
    }
    if (path === '/notifications' && method === 'GET') return page(alerts, parsed.searchParams);
    if (/^\/notifications\/[^/]+$/.test(path) && method === 'PATCH') {
      const row = alerts.find(row => row.id === path.split('/')[2]);
      if (!row) return response({}, 404);
      row.read_at ||= new Date().toISOString(); probe.writes++; return response({ data: row });
    }
    if (path === '/budgets' && method === 'GET') return page(budgets.filter(row => row.month === parsed.searchParams.get('month')).map(summarizeBudget), parsed.searchParams);
    if (path === '/budgets' && method === 'POST') {
      if (budgets.some(row => row.month === body.month && row.category_id === body.category_id)) return response({}, 409);
      const row = { ...body, id: crypto.randomUUID(), spent: '0.00' }; budgets.push(row);
      value = { data: summarizeBudget(row) }; status = 201;
    } else if (/^\/budgets\/[^/]+$/.test(path)) {
      const row = budgets.find(row => row.id === path.split('/')[2]); if (!row) return response({}, 404);
      if (method === 'PATCH') { row.amount = body.amount; value = { data: summarizeBudget(row) }; }
      else if (method === 'DELETE') { budgets.splice(budgets.indexOf(row), 1); status = 204; }
      else return response({ data: summarizeBudget(row) });
    } else if (path === '/goals' && method === 'GET') return page(goals.map(summarizeGoal), parsed.searchParams);
    else if (path === '/goals' && method === 'POST') {
      const row = { ...body, id: crypto.randomUUID(), status: 'active', created_at: new Date().toISOString() }; goals.push(row);
      value = { data: summarizeGoal(row) }; status = 201;
    } else if (/^\/goals\/[^/]+\/entries$/.test(path)) {
      const row = goals.find(row => row.id === path.split('/')[2]); if (!row) return response({}, 404);
      if (method === 'GET') return page(entries.filter(entry => entry.goal_id === row.id).slice().reverse(), parsed.searchParams);
      if (row.status !== 'active') return response({}, 409);
      const accumulated = cents(summarizeGoal(row).accumulated) + (body.type === 'contribution' ? 1n : -1n) * cents(body.amount);
      if (accumulated < 0n) return response({}, 409);
      const entry = { ...body, occurred_at: new Date(body.occurred_at).toISOString(), id: crypto.randomUUID(), goal_id: row.id, created_at: new Date().toISOString() };
      entries.push(entry); value = { data: { ...entry, accumulated: decimal(accumulated), percentage: percent(accumulated, cents(row.target_amount)) } }; status = 201;
    } else if (/^\/goals\/[^/]+$/.test(path)) {
      const row = goals.find(row => row.id === path.split('/')[2]); if (!row) return response({}, 404);
      if (method === 'PATCH') { Object.assign(row, body); value = { data: summarizeGoal(row) }; }
      else if (method === 'DELETE') { goals.splice(goals.indexOf(row), 1); for (let n = entries.length - 1; n >= 0; n--) if (entries[n].goal_id === row.id) entries.splice(n, 1); status = 204; }
      else return response({ data: summarizeGoal(row) });
    } else return response({}, 404);
    probe.writes++;
    if (key) history.set(key, { fingerprint, value: structuredClone(value), status });
    if (key && probe.loseNext) { probe.loseNext = false; throw new TypeError('Synthetic response lost'); }
    return response(value, status);
  };
})();
