// 用 Node 直接验解析器：和 Swift 版、Python 版同一批样本
const P = require('./parser.js');

const samples = [
  ['支付宝 · 星巴克', `支付成功\n¥68.00\n收款方\n星巴克咖啡（国贸店）\n付款方式 花呗\n支付时间 2026-11-29 09:12:33`,
    { channel: 'alipay', amount: 68, merchant: '星巴克咖啡（国贸店）', category: 'food' }],
  ['微信 · 京东商城（含优惠）', `微信支付\n已支付 ¥399.00\n商户 京东商城\n支付时间 2026-11-28 21:04\n优惠 -¥20.00`,
    { channel: 'wechat', amount: 399, merchant: '京东商城', category: 'shopping' }],
  ['美团 · 外卖（含配送费）', `美团外卖\n订单已支付\n实付金额 ¥28.50\n商家 老王川菜馆\n配送费 ¥3.00\n2026-11-28 12:38`,
    { channel: 'meituan', amount: 28.5, merchant: '老王川菜馆', category: 'food' }],
  ['云闪付 · 地铁', `云闪付\n消费成功\n交易金额 ¥5.00\n商户名称 北京地铁运营公司\n2026-11-27 08:26`,
    { channel: 'unionpay', amount: 5, merchant: '北京地铁运营公司', category: 'transport' }],
  ['京东 · 千分位', `京东\n订单支付成功\n实付款 ¥1,299.00\n商家 Apple 授权专营店\n订单编号 202611280001`,
    { channel: 'jd', amount: 1299, merchant: 'Apple 授权专营店' }],
  ['微信 · 余额干扰', `微信支付\n支付成功\n¥156.00\n商户 全家便利店\n付款方式 零钱\n账户余额 ¥1,024.35\n2026-11-25 18:40`,
    { channel: 'wechat', amount: 156, merchant: '全家便利店' }],
  ['全角数字', `支付宝\n支付成功\n￥３２．５０\n收款方 沙县小吃`,
    { channel: 'alipay', amount: 32.5, merchant: '沙县小吃', category: 'food' }],
];

let fail = 0;
for (const [name, text, expect] of samples) {
  const got = P.parse(text);
  let ok = true;
  for (const k of Object.keys(expect)) {
    if (!got || got[k] !== expect[k]) ok = false;
  }
  console.log((ok ? '✅ ' : '❌ ') + name + ' → ' + JSON.stringify(got));
  if (!ok) { fail++; console.log('   期望:', JSON.stringify(expect)); }
}
if (P.parse('今天天气不错') !== null) { console.log('❌ 垃圾输入应返回 null'); fail++; }
else console.log('✅ 垃圾输入返回 null');

console.log(fail === 0 ? '\n全部通过' : `\n${fail} 个失败`);
process.exit(fail ? 1 : 0);
