window.supabase = {
  createClient: function(url, key) {
    const hdrs = { 'Content-Type': 'application/json', 'apikey': key, 'Authorization': 'Bearer ' + key };
    return {
      rpc: async function(fn, params) {
        try {
          const r = await fetch(url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: hdrs, body: JSON.stringify(params || {}) });
          const data = await r.json();
          if (!r.ok) return { data: null, error: data };
          return { data: data, error: null };
        } catch (e) { return { data: null, error: e }; }
      },
      from: function(table) {
        let filters = [], orderStr = '', limStr = '', single = false;
        const q = {
          select: function() { return q; },
          eq: function(col, val) { filters.push(encodeURIComponent(col) + '=eq.' + encodeURIComponent(val)); return q; },
          order: function(col, opts) { orderStr = 'order=' + col + '.' + (opts && opts.ascending === false ? 'desc' : 'asc'); return q; },
          limit: function(n) { limStr = 'limit=' + n; return q; },
          maybeSingle: function() { single = true; limStr = 'limit=1'; return q; },
          single: function() { single = true; limStr = 'limit=1'; return q; },
          insert: function(rows) {
            const p = fetch(url + '/rest/v1/' + table, {
              method: 'POST', headers: Object.assign({}, hdrs, { 'Prefer': 'return=representation' }),
              body: JSON.stringify(rows)
            }).then(r => r.json()).then(d => ({ data: Array.isArray(d) ? d[0] : d, error: null })).catch(e => ({ data: null, error: e }));
            p.select = () => ({ single: () => p });
            return p;
          },
          update: function(vals) {
            return {
              eq: async function(col, val) {
                try {
                  const r = await fetch(url + '/rest/v1/' + table + '?' + encodeURIComponent(col) + '=eq.' + encodeURIComponent(val), {
                    method: 'PATCH', headers: hdrs, body: JSON.stringify(vals)
                  });
                  return { data: null, error: r.ok ? null : await r.text() };
                } catch (e) { return { data: null, error: e }; }
              }
            };
          },
          then: function(resolve, reject) {
            const qs = [...filters, orderStr, limStr].filter(Boolean).join('&');
            return fetch(url + '/rest/v1/' + table + (qs ? '?' + qs : ''), { headers: hdrs })
              .then(r => r.json())
              .then(d => resolve({ data: single ? (Array.isArray(d) ? d[0] || null : d) : d, error: null }))
              .catch(e => reject ? reject(e) : resolve({ data: single ? null : [], error: e }));
          }
        };
        return q;
      },
      channel: function() {
        const ch = { on: function() { return ch; }, subscribe: function(cb) { if (cb) cb('SUBSCRIBED'); return ch; }, track: async function() {} };
        return ch;
      }
    };
  }
};
