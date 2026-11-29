/* 明账 · 付款页文本解析器
 * 与 iOS 版 MingZhang/Services/ReceiptParser.swift 同一套规则：
 * 先按关键词判渠道，再把所有货币数字捞出来打分排序，最后给候选 + 置信度。
 * 浏览器里挂到 window.MZParser，Node 下可直接 require 做测试。
 */
(function (global) {
  'use strict';

  var TEMPLATES = [
    { channel: 'alipay',   markers: ['支付宝', '花呗', '余额宝', '付款成功', '付款金额'], labels: ['收款方', '收款商户', '商户名称', '商户全称'] },
    { channel: 'wechat',   markers: ['微信支付', '零钱', '转账', '已支付'],               labels: ['商户', '商户全称', '收款方', '对方'] },
    { channel: 'jd',       markers: ['京东', '白条', '京豆', '订单编号'],                 labels: ['商家', '店铺', '订单商家'] },
    { channel: 'meituan',  markers: ['美团', '点评', '外卖', '配送'],                     labels: ['商家', '店铺'] },
    { channel: 'unionpay', markers: ['云闪付', '银联', '消费金融'],                       labels: ['商户名称', '商户'] }
  ];

  var RE_CURRENCY = /(?:[¥￥])\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/g;
  var RE_YUAN     = /([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*元/g;
  var RE_TIME     = /(20[0-9]{2})[-\/年.]([0-9]{1,2})[-\/月.]([0-9]{1,2})日?[ T]*([0-9]{1,2}):([0-9]{2})/;

  var POSITIVE = ['实付', '支付金额', '付款金额', '合计', '总计', '订单金额', '支付成功', '已支付', '应付'];
  var NEGATIVE = ['优惠', '立减', '红包', '余额', '券', '返现', '满减', '利息', '积分', '可用'];

  var RULES = [
    ['food',      ['星巴克', '咖啡', '奶茶', '茶饮', '餐厅', '餐饮', '饭', '面馆', '火锅', '烧烤', '汉堡', '麦当劳', '肯德基', '外卖', '便利店', '小吃', '快餐', '餐馆']],
    ['transport', ['地铁', '公交', '打车', '滴滴', '出租车', '高铁', '火车', '机票', '航空', '加油', '停车', '充电桩', '出行']],
    ['home',      ['房租', '物业', '水费', '电费', '燃气', '宽带', '家政', '保洁', '装修']],
    ['shopping',  ['京东', '商城', '淘宝', '天猫', '拼多多', '超市', '购物', '旗舰店', '数码', '家电', '服饰']],
    ['fun',       ['电影', '影城', '游戏', 'KTV', '演出', '门票', '会员', '健身', '剧院']],
    ['health',    ['药', '医院', '诊所', '体检', '挂号', '牙科', '眼科']],
    ['study',     ['书店', '图书', '课程', '培训', '学费', '考试', '教育', '学堂']]
  ];

  function normalize(text) {
    var out = '';
    for (var i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i);
      if (c >= 0xFF10 && c <= 0xFF19) out += String.fromCharCode(c - 0xFF10 + 0x30);  // ０-９
      else if (c === 0xFF0E) out += '.';      // ．
      else if (c === 0xFF1A) out += ':';      // ：
      else if (c === 0xFF0C || c === 0x3001) out += ' '; // ，、
      else if (c === 0x00A0 || c === 0x3000) out += ' ';
      else out += text[i];
    }
    return out.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).join('\n');
  }

  function detectChannel(text) {
    var best = 'cash', hits = 0;
    TEMPLATES.forEach(function (t) {
      var h = t.markers.filter(function (m) { return text.indexOf(m) >= 0; }).length;
      if (h > hits) { best = t.channel; hits = h; }
    });
    return hits > 0 ? best : 'bank';
  }

  function scoreLine(line, value, prev, next) {
    var s = 0;
    if (POSITIVE.some(function (w) { return line.indexOf(w) >= 0; })) s += 3;
    if (NEGATIVE.some(function (w) { return line.indexOf(w) >= 0; })) s -= 3;
    if (line.indexOf('¥') >= 0 || line.indexOf('￥') >= 0) s += 1;
    if (line.indexOf('支付成功') >= 0) s += 1;
    if (prev && POSITIVE.some(function (w) { return prev.indexOf(w) >= 0; })) s += 2;
    if (next && POSITIVE.some(function (w) { return next.indexOf(w) >= 0; })) s += 1;
    if (value > 100000) s -= 4;
    if (value <= 0) s -= 5;
    return s;
  }

  function extractAmounts(text) {
    var lines = text.split('\n');
    var seen = {};
    var hits = [];
    lines.forEach(function (line, i) {
      var prev = i > 0 ? lines[i - 1] : '';
      var next = i + 1 < lines.length ? lines[i + 1] : '';
      [RE_CURRENCY, RE_YUAN].forEach(function (re) {
        re.lastIndex = 0;
        var m;
        while ((m = re.exec(line)) !== null) {
          var raw = m[1].replace(/,/g, '');
          var value = parseFloat(raw);
          if (!isFinite(value) || seen[raw]) continue;
          seen[raw] = 1;
          hits.push({ value: value, score: scoreLine(line, value, prev, next), line: line });
        }
      });
    });
    hits.sort(function (a, b) {
      if (a.score !== b.score) return b.score - a.score;
      return b.value - a.value;
    });
    return hits;
  }

  function isMerchantLike(v) {
    if (!v || v.length < 2 || v.length > 24) return false;
    if (v[0] === '¥' || v[0] === '￥') return false;
    return /[^\d\s\-]/.test(v);
  }

  function extractMerchant(text, channel) {
    var tpl = TEMPLATES.filter(function (t) { return t.channel === channel; })[0];
    var labels = (tpl ? tpl.labels : []).concat(['商户', '收款方', '商家']);
    var lines = text.split('\n');
    for (var i = 0; i < lines.length; i++) {
      for (var j = 0; j < labels.length; j++) {
        var lab = labels[j];
        var at = lines[i].indexOf(lab);
        if (at < 0) continue;
        var rest = lines[i].slice(at + lab.length).replace(/^[\s:：\t]+/, '').trim();
        if (isMerchantLike(rest)) return rest;
        if (!rest && i + 1 < lines.length && isMerchantLike(lines[i + 1].trim())) {
          return lines[i + 1].trim();
        }
      }
    }
    var m = text.match(/向(.{2,20}?)(?:付款|转账)/);
    if (m) return m[1].trim();
    for (var k = 0; k < lines.length; k++) {
      var t = lines[k].trim();
      if (t.length >= 2 && t.length <= 20 && /(店|公司|超市|咖啡)/.test(t)) return t;
    }
    return '';
  }

  function classify(merchant, text) {
    var hay = merchant + '\n' + text;
    for (var i = 0; i < RULES.length; i++) {
      var cat = RULES[i][0], kws = RULES[i][1];
      for (var j = 0; j < kws.length; j++) {
        if (hay.indexOf(kws[j]) >= 0) return cat;
      }
    }
    return 'other';
  }

  function extractTime(text) {
    var m = text.match(RE_TIME);
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    return isNaN(d.getTime()) ? null : d.getTime();
  }

  function parse(raw, now) {
    var text = normalize(raw || '');
    if (!text) return null;
    var channel = detectChannel(text);
    var amounts = extractAmounts(text);
    if (!amounts.length) return null;
    var best = amounts[0];
    var merchant = extractMerchant(text, channel);
    var warnings = [];
    if (amounts.length > 1) warnings.push('识别到 ' + amounts.length + ' 个金额，已选最可能的一个');
    if (!merchant) warnings.push('没认出商户，可以手动补');
    return {
      amount: best.value,
      candidates: amounts.map(function (a) { return a.value; }),
      merchant: merchant,
      category: classify(merchant, text),
      channel: channel,
      time: extractTime(text) || (now || Date.now()),
      confidence: best.score >= 3 ? 0.98 : (best.score >= 1 ? 0.86 : 0.62),
      warnings: warnings
    };
  }

  var api = { parse: parse, normalize: normalize, detectChannel: detectChannel, extractAmounts: extractAmounts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.MZParser = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
