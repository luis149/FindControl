// DOBLE API solo APK reportsReview; sin fallback fetch/red/SQL y sin cuenta del propietario.
(() => {
  const category = '11111111-1111-4111-8111-111111111111';
  const incomeCategory = '22222222-2222-4222-8222-222222222222';
  const rows = [
    { id: '33333333-3333-4333-8333-333333333333', occurred_at: '2026-12-01T15:00:00.123456Z',
      type: 'income', amount: '100.10', category_id: incomeCategory, category_name: 'Trabajo', description: 'Ingreso ficticio' },
    { id: '44444444-4444-4444-8444-444444444444', occurred_at: '2026-12-02T15:00:00.123456Z',
      type: 'expense', amount: '20.05', category_id: category, category_name: 'Educación',
      description: '=1+1, "ficticio"\r\nEducación 🌿' },
  ];
  const probe = window.__reportsProbe = { failRead: false, csvQueries: [], checks: {}, state: 'PENDIENTE',
    loginCount: 0, logoutCount: 0 };
  const response = (body, status = 200) => new Response(status === 204 ? null : JSON.stringify(body),
    { status, headers: { 'content-type': 'application/json' } });
  const filtered = query => rows.filter(row => (!query.get('type') || row.type === query.get('type'))
    && (!query.get('category_id') || row.category_id === query.get('category_id'))
    && row.occurred_at.slice(0, 10) >= (query.get('from') || '0001-01-01')
    && row.occurred_at.slice(0, 10) < (query.get('to') || '9999-12-31'));
  const summary = query => {
    const selected = filtered(query), income = selected.some(row => row.type === 'income') ? '100.10' : '0.00';
    const expense = selected.some(row => row.type === 'expense') ? '20.05' : '0.00';
    return { period: { from: query.get('from'), to: query.get('to'), timezone: 'America/Guayaquil' },
      filters: { type: query.get('type'), category_id: query.get('category_id') },
      totals: { income, expense, net: income === '100.10' ? expense === '20.05' ? '80.05' : '100.10' : expense === '20.05' ? '-20.05' : '0.00', currency: 'USD' },
      expense_distribution: expense === '0.00' ? [] : [{ category_id: category, name: 'Educación', amount: expense, percentage: '100.00' }] };
  };
  const cell = value => `"${(/^[\s\uFEFF]*[=+\-@]/u.test(value) ? "'" : '') + value.replaceAll('"', '""')}"`;
  window.fetch = async (url, options = {}) => {
    const parsed = new URL(url), path = parsed.pathname.replace(/^\/v1/, ''), query = parsed.searchParams;
    if (path === '/auth/login' || path === '/auth/refresh') {
      if (path === '/auth/login') probe.loginCount++;
      const until = minutes => new Date(Date.now() + minutes * 60000).toISOString();
      return response({ data: { access_token: 'a'.repeat(43), refresh_token: 'r'.repeat(43),
        access_expires_at: until(15), refresh_expires_at: until(60), session_expires_at: until(120) } });
    }
    if (path === '/auth/logout') { probe.logoutCount++; return response(null, 204); }
    if (path === '/me') return response({ data: { name: 'Prueba ficticia', email: 'reports@example.test', timezone: 'America/Guayaquil' } });
    if (probe.failRead) { probe.failRead = false; throw new TypeError('Synthetic network error'); }
    if (path === '/categories') return response({ data: [
      { id: category, name: 'Educación', type: 'expense', active: true, is_global: true },
      { id: incomeCategory, name: 'Trabajo', type: 'income', active: true, is_global: true },
    ], page: { next_cursor: null } });
    if (path === '/me/preferences') return response({ data: { notification_enabled: false, ai_consent: false, receipt_consent: false, ai_available: false, receipt_available: false } });
    if (path === '/notifications') return response({ data: [], page: { next_cursor: null } });
    if (path === '/reports/summary') return response({ data: summary(query) });
    if (path === '/dashboard') {
      const month = query.get('month'), index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1;
      const monthAt = n => `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2, '0')}`;
      const range = new URLSearchParams({ from: month + '-01', to: monthAt(index + 1) + '-01' });
      const data = summary(range);
      return response({ data: { ...data, period: { ...data.period, month },
        balance: { amount: '130.05', currency: 'USD', scope: 'all_time' },
        trend: Array.from({ length: 6 }, (_, n) => {
          const item = monthAt(index - 5 + n);
          return { month: item, ...(item === '2026-12' ? summary(new URLSearchParams({ from: '2026-12-01', to: '2027-01-01' })).totals
            : { income: '0.00', expense: '0.00', net: '0.00', currency: 'USD' }) };
        }), recent_transactions: filtered(range).slice().reverse().map(({ category_id, ...row }) => row) } });
    }
    if (path === '/reports/transactions.csv') {
      probe.csvQueries.push(Object.fromEntries(query));
      const csv = '"ID","Fecha y hora (ISO 8601)","Tipo","Categoría","Descripción","Monto","Moneda"\r\n'
        + filtered(query).map(row => [row.id, row.occurred_at, row.type === 'income' ? 'Ingreso' : 'Gasto',
          row.category_name, row.description, row.amount, 'USD'].map(cell).join(',') + '\r\n').join('');
      probe.lastCsv = csv;
      return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8' } });
    }
    return response({ error: { code: 'SYNTHETIC_ROUTE_UNAVAILABLE' } }, 503);
  };
})();
