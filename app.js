/* 明账 · 应用层
 * 纯 localStorage + 原生 DOM，无框架：单页 1.5 秒内可交互，离线可用。
 */
(function () {
  'use strict';

  // ─────────────────────────── 数据字典
  const CATS = [
    { id: 'food', name: '餐饮', icon: 'cup' },
    { id: 'shopping', name: '购物', icon: 'bag' },
    { id: 'transport', name: '交通', icon: 'tram' },
    { id: 'home', name: '居家', icon: 'house' },
    { id: 'fun', name: '娱乐', icon: 'play' },
    { id: 'health', name: '医疗', icon: 'cross' },
    { id: 'study', name: '学习', icon: 'book' },
    { id: 'other', name: '其他', icon: 'dots' }
  ];
  const CAT_MAP = Object.fromEntries(CATS.map(c => [c.id, c]));

  const CHANNELS = {
    alipay:   { name: '支付宝', short: '支付宝', color: '#1677FF', mark: '支' },
    wechat:   { name: '微信支付', short: '微信', color: '#07C160', mark: '微' },
    jd:       { name: '京东', short: '京东', color: '#E1251B', mark: '京' },
    meituan:  { name: '美团', short: '美团', color: '#FFC300', mark: '美' },
    unionpay: { name: '云闪付', short: '云闪付', color: '#D02C2C', mark: '云' },
    bank:     { name: '银行卡', short: '银行卡', color: '#55585B', mark: '卡' },
    cash:     { name: '现金', short: '现金', color: '#0B6B58', mark: '现' }
  };

  const ICONS = {
    cup: '<path d="M6 8.5h10.5v4.5a5 5 0 01-5 5h-.5a5 5 0 01-5-5V8.5z"/><path d="M16.5 9.5h1.2a2.3 2.3 0 010 4.6h-1.2"/><path d="M5 21h12"/>',
    bag: '<path d="M4.5 8h15l-1.2 12H5.7L4.5 8z"/><path d="M8.6 8V6.4a3.4 3.4 0 016.8 0V8"/>',
    tram: '<rect x="4" y="4.5" width="16" height="12" rx="3"/><path d="M4 11h16"/><circle cx="8" cy="19" r="1.5"/><circle cx="16" cy="19" r="1.5"/>',
    house: '<path d="M4 10.5L12 4l8 6.5V19a1 1 0 01-1 1H5a1 1 0 01-1-1v-8.5z"/>',
    play: '<circle cx="12" cy="12" r="8.2"/><path d="M10.4 9.2l4.4 2.8-4.4 2.8V9.2z"/>',
    cross: '<circle cx="12" cy="12" r="8.2"/><path d="M12 8.2v7.6M8.2 12h7.6"/>',
    book: '<path d="M5 5.5A2.5 2.5 0 017.5 3H19v15H7.5A2.5 2.5 0 005 20.5v-15z"/><path d="M19 18v3H7.5"/>',
    dots: '<circle cx="6.5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="17.5" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    viewfinder: '<path d="M4 9V6.5A2.5 2.5 0 016.5 4H9M15 4h2.5A2.5 2.5 0 0120 6.5V9M20 15v2.5a2.5 2.5 0 01-2.5 2.5H15M9 20H6.5A2.5 2.5 0 014 17.5V15"/><path d="M4.5 12h15" stroke-opacity=".6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    home: '<path d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-4.5v-6h-5v6H5a1 1 0 01-1-1v-9.5z"/>',
    list: '<rect x="3.5" y="3" width="17" height="18" rx="5"/><path d="M8 8.5h8M8 12.5h8M8 16.5h5"/>',
    chart: '<path d="M5 20v-6M12 20V5M19 20v-9"/>',
    gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.4"/><path d="M15.6 15.6L20 20"/>',
    share: '<path d="M12 3v11"/><path d="M8 7l4-4 4 4"/><path d="M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6"/>',
    down: '<path d="M12 4v11"/><path d="M8 11l4 4 4-4"/><path d="M5 14v5a2 2 0 002 2h10a2 2 0 002-2v-5"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5"/>',
    paste: '<rect x="6" y="4" width="12" height="16" rx="3"/><path d="M9.5 4.5h5"/>',
    wave: '<path d="M3 12h2l2-5 3 10 3-14 3 12 2-3h3"/>'
  };

  const svg = (name, size = 20) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}">${ICONS[name] || ''}</svg>`;

  // ─────────────────────────── 工具
  const store = {
    key: 'mingzhang.v1',
    load() {
      try { return JSON.parse(localStorage.getItem(this.key)) || []; } catch (e) { return []; }
    },
    save(list) {
      try { localStorage.setItem(this.key, JSON.stringify(list)); } catch (e) {}
    }
  };

  const pad = n => (n < 10 ? '0' + n : '' + n);
  const money = (n, dec = true) => {
    const v = Math.abs(Number(n) || 0);
    const s = dec ? v.toFixed(2) : String(Math.round(v));
    const parts = s.split('.');
    const i = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts[1] ? i + '.' + parts[1] : i;
  };
  const dayKey = ts => { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const dayStart = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const hhmm = ts => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const ymd = ts => { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const catName = id => (CAT_MAP[id] || CAT_MAP.other).name;
  const catIcon = id => (CAT_MAP[id] || CAT_MAP.other).icon;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ─────────────────────────── 状态
  const state = {
    txns: store.load(),
    tab: 'home',
    filter: 'all',
    focusDay: dayStart(Date.now()),
    scope: 'month',
    theme: localStorage.getItem('mingzhang.theme') || 'auto'
  };

  if (!state.txns.length && !localStorage.getItem('mingzhang.seeded')) {
    seed();
    localStorage.setItem('mingzhang.seeded', '1');
  }

  function seed() {
    const now = Date.now(), D = 864e5;
    const rows = [
      [32, 'food', 'alipay', '星巴克咖啡 · 国贸店', now],
      [28.5, 'food', 'wechat', '美团外卖 · 午餐', now - 0.3 * D],
      [399, 'shopping', 'jd', '京东商城 · 机械键盘', now - D],
      [5, 'transport', 'unionpay', '地铁 1 号线', now - D - 0.4 * D],
      [2800, 'home', 'bank', '房租', now - 3 * D],
      [12600, 'other', 'bank', '工资', now - 5 * D]
    ];
    state.txns = rows.map(([amount, category, channel, merchant, ts], i) => ({
      id: 'seed' + i,
      amount,
      kind: amount > 10000 ? 'income' : 'expense',
      category, channel, merchant, note: '',
      ts, source: i === 0 ? 'auto' : 'manual'
    }));
    store.save(state.txns);
  }

  // ─────────────────────────── 渲染
  const view = document.getElementById('view');
  const tabsEl = document.getElementById('tabs');

  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    const dark = state.theme === 'dark' || (state.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    if (meta) meta.setAttribute('content', dark ? '#070908' : '#F3F2ED');
  }

  function monthTxns() {
    const d = new Date(), y = d.getFullYear(), m = d.getMonth();
    return state.txns.filter(t => { const x = new Date(t.ts); return x.getFullYear() === y && x.getMonth() === m; });
  }
  const sum = (list, kind) => list.filter(t => t.kind === kind).reduce((a, t) => a + t.amount, 0);

  function renderTabs() {
    const items = [
      ['home', '首页', 'home'], ['bills', '账单', 'list'],
      ['report', '报表', 'chart'], ['settings', '设置', 'gear']
    ];
    tabsEl.innerHTML = items.map(([id, label, icon]) =>
      `<button class="tab ${state.tab === id ? 'on' : ''}" data-act="tab" data-id="${id}">${svg(icon, 21)}<span>${label}</span></button>`
    ).join('');
  }

  function render() {
    applyTheme();
    renderTabs();
    if (state.tab === 'home') view.innerHTML = homeView();
    else if (state.tab === 'bills') view.innerHTML = billsView();
    else if (state.tab === 'report') view.innerHTML = reportView();
    else view.innerHTML = settingsView();
    view.scrollTop = 0;
  }

  // ── 首页
  function homeView() {
    const m = monthTxns();
    const exp = sum(m, 'expense'), inc = sum(m, 'income');
    const budget = Number(localStorage.getItem('mingzhang.budget') || 6000);
    const ratio = Math.min(exp / budget, 1);
    const today = state.txns.filter(t => dayKey(t.ts) === dayKey(Date.now()) && t.kind === 'expense');
    const todaySum = today.reduce((a, t) => a + t.amount, 0);
    const recent = state.txns.slice().sort((a, b) => b.ts - a.ts).slice(0, 4);
    const d = new Date();

    return `
    <div class="head">
      <div style="display:flex;align-items:flex-start">
        <div style="flex:1">
          <h1>明账</h1>
          <div class="sub">${d.getMonth() + 1}月 · 本月 ${m.length} 笔</div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="island" style="width:36px;height:36px;margin:0" data-act="scan">${svg('viewfinder', 18)}</button>
          <button class="island" style="width:36px;height:36px;margin:0" data-act="manual">${svg('plus', 18)}</button>
        </div>
      </div>
    </div>

    <div class="summary">
      <div class="lbl">本月支出</div>
      <div class="big"><i>¥</i><b>${money(exp)}</b></div>
      <div class="meta"><span>收入 <b>¥${money(inc, false)}</b></span><span>结余 <b>¥${money(Math.max(inc - exp, 0), false)}</b></span></div>
      <div class="bar"><i style="width:${(ratio * 100).toFixed(1)}%"></i></div>
      <div class="foot"><span>预算 ¥${money(budget, false)}</span><span>剩余 ¥${money(Math.max(budget - exp, 0))}</span></div>
    </div>

    <div class="quick">
      <button class="solid" data-act="scan">${svg('viewfinder')}识别屏幕</button>
      <button data-act="manual">${svg('plus')}手动记一笔</button>
    </div>

    <div class="sec"><span>今天 · ${d.getMonth() + 1}月${d.getDate()}日</span><span class="link">${today.length ? '-¥' + money(todaySum) : ''}</span></div>
    <div class="card">
      ${today.length ? today.map(rowHTML).join('') : '<div class="empty">今天还没记账，截个图试试</div>'}
    </div>

    <div class="sec"><span>最近</span><span class="link" data-act="tab" data-id="bills">全部 ›</span></div>
    <div class="card">
      ${recent.length ? recent.map(rowHTML).join('') : '<div class="empty">还没有记录</div>'}
    </div>
    `;
  }

  function rowHTML(t) {
    const c = CAT_MAP[t.category] || CAT_MAP.other;
    const ch = CHANNELS[t.channel] || CHANNELS.cash;
    const sign = t.kind === 'expense' ? '-' : '+';
    return `<div class="row" data-act="open" data-id="${t.id}">
      <div class="tile" style="background:var(--brand-soft);color:var(--brand)">${svg(c.icon, 19)}</div>
      <div class="main">
        <div class="t1">${esc(t.merchant || c.name)}</div>
        <div class="t2">${c.name} · ${hhmm(t.ts)}</div>
      </div>
      <div class="amt ${t.kind === 'income' ? 'pos' : ''}">${sign}${money(t.amount)}<small>${ch.short}</small></div>
    </div>`;
  }

  // ── 账单
  function billsView() {
    const list = state.txns.filter(t => {
      switch (state.filter) {
        case 'expense': return t.kind === 'expense';
        case 'income': return t.kind === 'income';
        case 'alipay': return t.channel === 'alipay';
        case 'wechat': return t.channel === 'wechat';
        default: return true;
      }
    }).slice().sort((a, b) => b.ts - a.ts);

    const groups = {};
    list.forEach(t => { (groups[dayKey(t.ts)] = groups[dayKey(t.ts)] || []).push(t); });
    const keys = Object.keys(groups).sort().reverse();

    const days = [];
    for (let i = 6; i >= 0; i--) days.push(dayStart(Date.now() - i * 864e5));

    const chips = [['all', '全部'], ['expense', '支出'], ['income', '收入'], ['alipay', '支付宝'], ['wechat', '微信']];

    return `
    <div class="head" style="display:flex;align-items:flex-start">
      <div style="flex:1">
        <h1>账单</h1>
        <div class="sub">共 ${state.txns.length} 笔 · 全部存在这台手机</div>
      </div>
    </div>

    <div class="days">
      ${days.map(d => {
        const on = dayStart(d) === state.focusDay;
        const names = ['日', '一', '二', '三', '四', '五', '六'];
        const has = state.txns.some(t => dayStart(t.ts) === dayStart(d));
        return `<button class="day ${on ? 'on' : ''}" data-act="day" data-ts="${d}">
          <span>${names[new Date(d).getDay()]}</span><b>${new Date(d).getDate()}</b>
          <span style="display:block;width:4px;height:4px;border-radius:50%;margin:3px auto 0;background:${on ? '#fff' : has ? 'var(--brand)' : 'transparent'}"></span>
        </button>`;
      }).join('')}
    </div>

    <div class="chips">
      ${chips.map(([id, label]) => `<button class="chip ${state.filter === id ? 'on' : ''}" data-act="filter" data-id="${id}">${label}</button>`).join('')}
    </div>

    ${keys.map(k => {
      const items = groups[k];
      const total = items.reduce((a, t) => a + (t.kind === 'expense' ? -t.amount : t.amount), 0);
      return `
      <div class="sec"><span>${labelDay(k)}</span><span class="link" style="color:var(--ink)">${total < 0 ? '-' : '+'}¥${money(Math.abs(total))}</span></div>
      <div class="card">${items.map(rowHTML).join('')}</div>`;
    }).join('') || '<div class="empty" style="margin-top:30px">没有符合条件的记录</div>'}
    `;
  }

  function labelDay(key) {
    const today = dayKey(Date.now()), yest = dayKey(Date.now() - 864e5);
    if (key === today) return '今天';
    if (key === yest) return '昨天';
    const [, m, d] = key.split('-');
    return `${Number(m)}月${Number(d)}日`;
  }

  // ── 报表
  function reportView() {
    const now = new Date();
    const list = state.txns.filter(t => {
      if (t.kind !== 'expense') return false;
      const d = new Date(t.ts);
      return state.scope === 'month'
        ? d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
        : d.getFullYear() === now.getFullYear();
    });
    const total = list.reduce((a, t) => a + t.amount, 0);

    const byCat = {};
    list.forEach(t => { byCat[t.category] = (byCat[t.category] || 0) + t.amount; });
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const colors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];

    // 环形
    const R = 50, C = 2 * Math.PI * R;
    let offset = 0;
    const arcs = cats.slice(0, 5).map(([id, v], i) => {
      const frac = total ? v / total : 0;
      const len = frac * C;
      const el = `<circle cx="66" cy="66" r="${R}" fill="none" stroke="${colors[i]}" stroke-width="16"
        stroke-dasharray="${Math.max(len - 1.5, 0).toFixed(2)} ${(C - len + 1.5).toFixed(2)}"
        stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 66 66)"/>`;
      offset += len;
      return el;
    }).join('');

    // 近四周
    const weeks = [];
    for (let i = 3; i >= 0; i--) {
      const end = dayStart(Date.now() - i * 7 * 864e5), start = end - 7 * 864e5;
      weeks.push({ label: 'W' + (4 - i), v: state.txns.filter(t => t.kind === 'expense' && t.ts > start && t.ts <= end).reduce((a, t) => a + t.amount, 0) });
    }
    const maxW = Math.max(...weeks.map(w => w.v), 1);

    return `
    <div class="head" style="display:flex;align-items:flex-start">
      <div style="flex:1"><h1>报表</h1><div class="sub">${now.getMonth() + 1}月 · 笔均 ¥${money(total / Math.max(list.length, 1))}</div></div>
      <button class="island" style="width:36px;height:36px;margin:0" data-act="export">${svg('share', 18)}</button>
    </div>

    <div class="seg">
      <button class="${state.scope === 'month' ? 'on' : ''}" data-act="scope" data-id="month">月度</button>
      <button class="${state.scope === 'year' ? 'on' : ''}" data-act="scope" data-id="year">年度</button>
    </div>

    <div class="card pad">
      <div class="cardh"><span class="t">支出构成</span><span class="m">${cats.length} 类</span></div>
      <div class="donutwrap">
        <div class="donut">
          <svg width="118" height="118" viewBox="0 0 132 132">
            <circle cx="66" cy="66" r="${R}" fill="none" stroke="var(--fill)" stroke-width="16"/>
            ${arcs}
          </svg>
          <div class="c"><span>总支出</span><b>¥${money(total, false)}</b></div>
        </div>
        <div class="legend">
          ${cats.slice(0, 5).map(([id, v], i) => `
            <div class="li"><span class="sw" style="background:${colors[i]}"></span>
              <span class="n">${catName(id)}</span>
              <span class="p">${total ? Math.round(v / total * 100) : 0}%</span></div>`).join('') || '<div class="li"><span class="n">还没有支出</span></div>'}
        </div>
      </div>
    </div>

    <div class="card pad">
      <div class="cardh"><span class="t">近 4 周</span><span class="m">本周 ¥${money(weeks[3].v, false)}</span></div>
      <div class="trend">
        ${weeks.map((w, i) => `<div class="b"><div class="bar2 ${i === 3 ? 'on' : ''}" style="height:${Math.max(w.v / maxW * 100, 4)}%"></div><span class="l">${w.label}</span></div>`).join('')}
      </div>
    </div>

    <div class="card pad">
      <div class="cardh"><span class="t">分类排行</span><span class="m">TOP 3</span></div>
      ${cats.slice(0, 3).map(([id, v]) => `
        <div class="rank"><span class="n">${catName(id)}</span>
          <span class="track"><i style="width:${(v / cats[0][1] * 100).toFixed(0)}%"></i></span>
          <span class="v">¥${money(v, false)}</span></div>`).join('') || '<div class="empty">暂无数据</div>'}
    </div>
    `;
  }

  // ── 设置
  function settingsView() {
    const count = state.txns.length;
    const auto = navigator.maxTouchPoints > 0 && /iPhone|iPad/.test(navigator.userAgent);
    return `
    <div class="head"><h1>设置</h1><div class="sub">v1.0 · 数据只在这台设备上</div></div>

    <div class="sec"><span>数据</span></div>
    <div class="card">
      <div class="srow">${svg('lock', 18)}<div><div class="st">本地数据库</div><div class="ss">${count} 笔 · 浏览器存储 · 无云端</div></div></div>
      <button class="srow" data-act="export">${svg('share', 18)}<div><div class="st">导出账单</div><div class="ss">CSV · Excel 可直接打开</div></div><span class="chev">${svg('chev', 14)}</span></button>
      <button class="srow" data-act="import">${svg('down', 18)}<div><div class="st">导入账单</div><div class="ss">支持本 App 导出的 CSV</div></div><span class="chev">${svg('chev', 14)}</span></button>
      <button class="srow" data-act="clear">${svg('trash', 18)}<div><div class="st">清空所有记录</div><div class="ss">不可恢复，建议先导出</div></div></button>
    </div>

    <div class="sec"><span>屏幕识别</span></div>
    <div class="card">
      <button class="srow" data-act="paste">${svg('paste', 18)}<div><div class="st">粘贴识别</div><div class="ss">从剪贴板读付款页文本</div></div><span class="chev">${svg('chev', 14)}</span></button>
      <button class="srow" data-act="howto">${svg('viewfinder', 18)}<div><div class="st">控制中心怎么点</div><div class="ss">用快捷指令，30 秒配好</div></div><span class="chev">${svg('chev', 14)}</span></button>
      <div class="srow" style="align-items:flex-start">${svg('wave', 18)}<div><div class="st">支持 App</div><div class="ss">支付宝 · 微信 · 京东 · 美团 · 云闪付</div></div></div>
    </div>

    <div class="sec"><span>外观</span></div>
    <div class="card">
      <div class="srow" style="flex-direction:column;align-items:stretch;gap:9px;padding:14px 16px">
        <div class="st">主题</div>
        <div class="seg" style="margin:0;background:var(--fill)">
          ${[['auto', '跟随系统'], ['light', '浅色'], ['dark', '深色']].map(([id, label]) =>
            `<button class="${state.theme === id ? 'on' : ''}" data-act="theme" data-id="${id}">${label}</button>`).join('')}
        </div>
      </div>
    </div>

    <div class="foot-note">账单、截图文字都只存在这台设备的浏览器里（localStorage），不注册账号、不上传服务器。换手机前记得先「导出账单」。</div>
    <div style="height:8px"></div>
    `;
  }

  // ─────────────────────────── 弹层
  const scrim = document.getElementById('scrim');
  const sheet = document.getElementById('sheet');
  let sheetHandler = null;

  function openSheet(html, handler) {
    sheet.innerHTML = html;
    sheetHandler = handler || null;
    scrim.classList.add('on');
    sheet.classList.add('on');
    sheet.scrollTop = 0;
  }
  function closeSheet() {
    sheet.classList.remove('on');
    scrim.classList.remove('on');
    sheetHandler = null;
    setTimeout(() => { if (!sheet.classList.contains('on')) sheet.innerHTML = ''; }, 340);
  }
  scrim.addEventListener('click', closeSheet);

  // ── 识别确认
  function openScan(parsed) {
    if (!parsed) { openPaste(); return; }
    const ch = CHANNELS[parsed.channel] || CHANNELS.cash;
    const cands = parsed.candidates.slice(0, 3);
    let amountText = money(parsed.amount);
    let category = parsed.category || 'other';
    let timeISO = toLocalISO(parsed.time);

    openSheet(`
      <div class="grab"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
        <div class="who"><span class="dot" style="background:${ch.color}">${ch.mark}</span>${ch.name} · 付款页</div>
        <span class="cand on" style="pointer-events:none">置信度 ${Math.round(parsed.confidence * 100)}%</span>
      </div>

      <div class="amount">
        <span class="cur">¥</span>
        <input class="val" id="scanAmount" inputmode="decimal" value="${amountText}" />
      </div>

      ${cands.length > 1 ? `<div class="cands">${cands.map(v => `<button class="cand ${money(v) === amountText ? 'on' : ''}" data-act="amt" data-amt="${money(v)}">¥${money(v)}</button>`).join('')}<span style="font-size:11px;color:var(--ink3);align-self:center">其他候选</span></div>` : '<div style="height:8px"></div>'}

      <div class="fields">
        <div class="field"><span class="k">商户</span><input id="scanMerchant" value="${esc(parsed.merchant)}" placeholder="可选" /></div>
        <div class="field"><span class="k">分类</span>
          <select id="scanCat">${CATS.map(c => `<option value="${c.id}" ${c.id === category ? 'selected' : ''}>${c.name}</option>`).join('')}</select>
          <span style="color:var(--ink3);font-size:13px">›</span>
        </div>
        <div class="field"><span class="k">时间</span><input type="datetime-local" id="scanTime" value="${timeISO}" /></div>
        <div class="field"><span class="k">渠道</span><span class="v">${ch.name}</span></div>
      </div>

      <button class="primary" data-act="saveScan">记一笔 · ¥${amountText}</button>
      <div class="alt"><span data-act="paste">换一段文本</span><span data-act="manual">手动录入</span></div>
      <div class="privacy">${svg('lock', 11)}文字只在本机解析，不上传</div>
    `, { parsed, ch });

    const amtInput = document.getElementById('scanAmount');
    amtInput.addEventListener('input', () => {
      document.querySelector('[data-act="saveScan"]').textContent = `记一笔 · ¥${amtInput.value || '0.00'}`;
      document.querySelectorAll('.cand[data-amt]').forEach(c => c.classList.toggle('on', c.dataset.amt === amtInput.value));
    });
  }

  function toLocalISO(ts) {
    const d = new Date(ts || Date.now());
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function saveScan() {
    const amount = parseFloat((document.getElementById('scanAmount').value || '').replace(/,/g, ''));
    if (!(amount > 0)) { toast('金额不对'); return; }
    const merchant = document.getElementById('scanMerchant').value.trim();
    const category = document.getElementById('scanCat').value;
    const timeStr = document.getElementById('scanTime').value;
    const chObj = (sheetHandler && sheetHandler.ch) ? sheetHandler.ch : CHANNELS.cash;
    const chKey = Object.keys(CHANNELS).find(k => CHANNELS[k] === chObj) || 'cash';
    const ts = timeStr ? new Date(timeStr).getTime() : Date.now();

    state.txns.unshift({
      id: 't' + Date.now() + Math.random().toString(16).slice(2, 6),
      amount,
      kind: 'expense',
      category,
      channel: chKey,
      merchant,
      note: '',
      ts,
      source: 'auto'
    });
    store.save(state.txns);
    closeSheet();
    render();
    toast('已记账 ¥' + money(amount));
  }

  // ── 手动记账
  let entry = '0';
  function openManual() {
    entry = '0';
    let category = 'food';
    let channel = 'alipay';

    openSheet(`
      <div class="grab"></div>
      <div style="display:flex;align-items:center;justify-content:space-between">
        <span style="font-size:15px;font-weight:600">记一笔</span>
        <button data-act="closeSheet" style="color:var(--ink2);font-size:14px">关闭</button>
      </div>
      <div class="entry">
        <div class="lbl">支出金额</div>
        <div class="amt"><i>¥</i><b id="entryVal">0.00</b></div>
        <div class="minis"><span class="mini">今天 ${hhmm(Date.now())}</span><span class="mini" id="chLabel">${CHANNELS[channel].name}</span></div>
      </div>
      <div class="cats" id="catGrid">
        ${CATS.map(c => `<button class="cat ${c.id === category ? 'on' : ''}" data-cat="${c.id}">${svg(c.icon, 19)}<span>${c.name}</span></button>`).join('')}
      </div>
      <div class="keypad" id="keypad">
        ${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'].map(k =>
          `<button class="key" data-key="${k}">${k === 'del' ? '⌫' : k}</button>`).join('')}
      </div>
      <button class="done" id="doneBtn" data-act="saveManual">完成</button>
    `);

    document.getElementById('catGrid').addEventListener('click', e => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      category = b.dataset.cat;
      document.querySelectorAll('[data-cat]').forEach(x => x.classList.toggle('on', x === b));
    });
    document.getElementById('keypad').addEventListener('click', e => {
      const b = e.target.closest('[data-key]');
      if (!b) return;
      const k = b.dataset.key;
      if (k === 'del') entry = entry.length > 1 ? entry.slice(0, -1) : '0';
      else if (k === '.') { if (entry.indexOf('.') < 0) entry += '.'; }
      else if (entry === '0') entry = k;
      else if (entry.replace('.', '').length < 8) entry += k;
      document.getElementById('entryVal').textContent = entry.includes('.') ? entry : entry + (entry.length ? '' : '.00');
      document.getElementById('doneBtn').disabled = !(parseFloat(entry) > 0);
    });
    document.getElementById('doneBtn').disabled = true;
    document.getElementById('doneBtn').onclick = () => {
      const amount = parseFloat(entry);
      if (!(amount > 0)) return;
      state.txns.unshift({
        id: 't' + Date.now(), amount, kind: 'expense', category, channel,
        merchant: '', note: '', ts: Date.now(), source: 'manual'
      });
      store.save(state.txns);
      closeSheet(); render(); toast('已记账 ¥' + money(amount));
    };
  }

  // ── 粘贴识别
  function openPaste() {
    openSheet(`
      <div class="grab"></div>
      <h2>粘贴识别</h2>
      <div class="hint">把付款成功页截图里的文字粘进来（或从快捷指令自动带进来），我来抓金额和商户。</div>
      <textarea class="paste" id="pasteBox" placeholder="支付成功&#10;¥68.00&#10;收款方&#10;星巴克咖啡（国贸店）"></textarea>
      <div class="warn" id="pasteWarn"></div>
      <button class="primary" data-act="pasteGo">识别</button>
      <div class="alt"><span data-act="pasteClip">读取剪贴板</span></div>
    `);
  }

  function pasteGo() {
    const text = document.getElementById('pasteBox').value;
    const parsed = window.MZParser.parse(text);
    if (!parsed) {
      document.getElementById('pasteWarn').textContent = '没找到金额，检查一下是否复制了完整页面';
      return;
    }
    openScan(parsed);
  }

  // ── 记录详情
  function openDetail(id) {
    const t = state.txns.find(x => x.id === id);
    if (!t) return;
    const c = CAT_MAP[t.category] || CAT_MAP.other;
    const ch = CHANNELS[t.channel] || CHANNELS.cash;
    openSheet(`
      <div class="grab"></div>
      <div style="display:flex;align-items:center;gap:12px;padding:4px 0 10px">
        <div class="tile" style="background:var(--brand-soft);color:var(--brand);width:44px;height:44px">${svg(c.icon, 22)}</div>
        <div><div style="font-size:17px;font-weight:600">${esc(t.merchant || c.name)}</div>
          <div style="font-size:13px;color:var(--ink2)">${c.name} · ${ch.name}</div></div>
        <div style="margin-left:auto;font-size:22px;font-weight:600;font-variant-numeric:tabular-nums">${t.kind === 'income' ? '+' : '-'}${money(t.amount)}</div>
      </div>
      <div class="fields">
        <div class="field"><span class="k">时间</span><span class="v">${ymd(t.ts)} ${hhmm(t.ts)}</span></div>
        <div class="field"><span class="k">来源</span><span class="v">${t.source === 'auto' ? '屏幕识别' : '手动记录'}</span></div>
      </div>
      <button class="primary" style="background:var(--fill);color:#D9534F;box-shadow:none" data-act="del" data-id="${t.id}">删除这笔</button>
    `);
  }

  // ─────────────────────────── CSV
  function exportCSV() {
    const head = '日期,时间,类型,金额,分类,商户,支付方式,来源,备注';
    const rows = state.txns.slice().sort((a, b) => b.ts - a.ts).map(t =>
      [ymd(t.ts), hhmm(t.ts), t.kind === 'expense' ? '支出' : '收入', t.amount.toFixed(2),
       catName(t.category), t.merchant || '', (CHANNELS[t.channel] || CHANNELS.cash).name,
       t.source === 'auto' ? '自动识别' : '手动记录', t.note || '']
        .map(v => /[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v).join(',')
    );
    const csv = '\uFEFF' + head + '\n' + rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `明账-${ymd(Date.now())}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    toast('已导出 ' + state.txns.length + ' 笔');
  }

  function importCSV(text) {
    const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim());
    if (lines.length < 2) return 0;
    const parseLine = line => {
      const out = []; let cur = '', inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch2 = line[i];
        if (inQ) {
          if (ch2 === '"' && line[i + 1] === '"') { cur += '"'; i++; }
          else if (ch2 === '"') inQ = false;
          else cur += ch2;
        } else if (ch2 === '"') inQ = true;
        else if (ch2 === ',') { out.push(cur); cur = ''; }
        else cur += ch2;
      }
      out.push(cur);
      return out;
    };
    const header = parseLine(lines[0]).map(h => h.replace(/^\uFEFF/, '').trim());
    const idx = name => header.findIndex(h => h.indexOf(name) >= 0);
    const iDate = idx('日期'), iTime = idx('时间'), iType = idx('类型'), iAmt = idx('金额'),
          iCat = idx('分类'), iMer = idx('商户'), iCh = idx('支付'), iNote = idx('备注');
    if (iAmt < 0 || iDate < 0) return 0;

    const catBy = Object.fromEntries(CATS.map(c => [c.name, c.id]));
    const chBy = Object.fromEntries(Object.entries(CHANNELS).map(([k, v]) => [v.name, k]));
    let added = 0;
    const existing = new Set(state.txns.map(t => dayKey(t.ts) + '|' + t.amount + '|' + t.merchant));

    for (let i = 1; i < lines.length; i++) {
      const c = parseLine(lines[i]);
      const amount = parseFloat((c[iAmt] || '').replace(/[^\d.\-]/g, ''));
      if (!(amount > 0)) continue;
      const ts = new Date(`${(c[iDate] || '').trim()}T${(c[iTime] || '00:00').trim()}:00`).getTime() || Date.now();
      const merchant = (c[iMer] || '').trim();
      const key = dayKey(ts) + '|' + amount + '|' + merchant;
      if (existing.has(key)) continue;
      existing.add(key);
      state.txns.push({
        id: 'i' + ts + Math.random().toString(16).slice(2, 5),
        amount,
        kind: (c[iType] || '').indexOf('收入') >= 0 ? 'income' : 'expense',
        category: catBy[(c[iCat] || '').trim()] || 'other',
        channel: chBy[(c[iCh] || '').trim()] || 'cash',
        merchant, note: (c[iNote] || '').trim(), ts, source: 'imported'
      });
      added++;
    }
    store.save(state.txns);
    return added;
  }

  // ─────────────────────────── 交互
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;

    switch (act) {
      case 'tab': state.tab = el.dataset.id; render(); break;
      case 'filter': state.filter = el.dataset.id; render(); break;
      case 'day': state.focusDay = Number(el.dataset.ts); render(); break;
      case 'scope': state.scope = el.dataset.id; render(); break;
      case 'theme':
        state.theme = el.dataset.id;
        localStorage.setItem('mingzhang.theme', state.theme);
        render(); break;
      case 'open': openDetail(el.dataset.id); break;
      case 'del':
        state.txns = state.txns.filter(t => t.id !== el.dataset.id);
        store.save(state.txns); closeSheet(); render(); toast('已删除'); break;
      case 'scan': openPaste(); break;
      case 'manual': openManual(); break;
      case 'paste': openPaste(); break;
      case 'pasteGo': pasteGo(); break;
      case 'pasteClip':
        if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then(txt => {
            const box = document.getElementById('pasteBox');
            if (box) box.value = txt || '';
            if (txt) pasteGo(); else toast('剪贴板是空的');
          }).catch(() => toast('没拿到剪贴板，手动粘贴一下'));
        } else toast('这个浏览器不支持读剪贴板');
        break;
      case 'saveScan': saveScan(); break;
      case 'closeSheet': closeSheet(); break;
      case 'export': exportCSV(); break;
      case 'import': document.getElementById('fileInput').click(); break;
      case 'clear':
        if (confirm('清空所有记账记录？建议先导出备份。')) {
          state.txns = []; store.save(state.txns); render(); toast('已清空');
        }
        break;
      case 'howto': openHowTo(); break;
      case 'amt': {
        const inp = document.getElementById('scanAmount');
        if (inp) { inp.value = el.dataset.amt; inp.dispatchEvent(new Event('input')); }
        break;
      }
    }
  });

  function openHowTo() {
    openSheet(`
      <div class="grab"></div>
      <h2>控制中心怎么点</h2>
      <div class="hint">iOS 不允许网页读别的 App 屏幕，所以取屏交给系统的快捷指令，识别仍然在明账里做。</div>
      <div style="font-size:14px;line-height:1.75;color:var(--ink)">
        1. 打开「快捷指令」→ 右上 + 新建<br>
        2. 加动作：<b>截取屏幕</b><br>
        3. 加动作：<b>从图像中提取文本</b><br>
        4. 加动作：<b>拷贝到剪贴板</b><br>
        5. 加动作：<b>打开 App</b> → 选 Safiri 打开本页面<br>
        6. 命名「记账识别」→ 详情 → <b>添加到控制中心</b>
      </div>
      <div class="foot-note" style="padding:10px 0 0">之后在付款成功页下拉控制中心，点一下就回来了，点「粘贴识别」即可。</div>
      <button class="primary" data-act="closeSheet">知道了</button>
    `);
  }

  function toast(text) {
    const t = document.getElementById('toast');
    document.getElementById('toastText').textContent = text;
    t.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('on'), 1600);
  }

  // ─────────────────────────── 启动
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.csv,text/csv';
  fileInput.id = 'fileInput';
  fileInput.style.display = 'none';
  fileInput.addEventListener('change', () => {
    const f = fileInput.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const n = importCSV(String(reader.result));
      toast(n ? `导入 ${n} 笔` : '没有可导入的新记录');
      render();
    };
    reader.readAsText(f, 'utf-8');
    fileInput.value = '';
  });
  document.body.appendChild(fileInput);

  document.getElementById('searchBtn').addEventListener('click', () => {
    state.tab = 'bills';
    render();
    view.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // 快捷指令带进来的文本：?ocr=...
  function consumeOCRParam() {
    const url = new URL(location.href);
    const text = url.searchParams.get('ocr') || decodeURIComponent((location.hash || '').replace(/^#ocr=/, ''));
    if (!text) return;
    history.replaceState(null, '', location.pathname);
    const parsed = window.MZParser.parse(text);
    if (parsed) setTimeout(() => openScan(parsed), 260);
    else { openPaste(); setTimeout(() => { const b = document.getElementById('pasteBox'); if (b) b.value = text; }, 320); }
  }

  render();
  consumeOCRParam();

  // 离线
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
