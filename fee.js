// 부동산 중개보수(중개수수료) 상한 계산 — 확인일 2026-12-06
// 주택: 서울특별시 주택 중개보수 등에 관한 조례 별표1 (2021-12-30 시행, 2021-10-19 계약분부터 인하 요율)
//   https://land.seoul.go.kr/land/broker/brokerageCommission.do
// 오피스텔·주택 외: 공인중개사법 시행규칙 제20조④ / 월세 환산: 같은 조⑤
var EOK = 100000000, MAN = 10000;
// [상한 미만 금액, 요율, 한도액(없으면 0)]
var RATES = {
  sale: [[5000 * MAN, 0.006, 25 * MAN], [2 * EOK, 0.005, 80 * MAN], [9 * EOK, 0.004, 0], [12 * EOK, 0.005, 0], [15 * EOK, 0.006, 0], [Infinity, 0.007, 0]],
  lease: [[5000 * MAN, 0.005, 20 * MAN], [1 * EOK, 0.004, 30 * MAN], [6 * EOK, 0.003, 0], [12 * EOK, 0.004, 0], [15 * EOK, 0.005, 0], [Infinity, 0.006, 0]]
};
// 월세 환산: 보증금 + 월세×100, 그 값이 5천만 미만이면 보증금 + 월세×70
function leaseAmount(deposit, rent) {
  if (!rent) return { amount: deposit, x: 0 };
  var a = deposit + rent * 100;
  return a < 5000 * MAN ? { amount: deposit + rent * 70, x: 70 } : { amount: a, x: 100 };
}
// kind: house | officetel(요건 충족) | officetel_other | other(토지·상가) / deal: sale | lease
function fee(kind, deal, amount) {
  var rate, cap = 0;
  if (kind === 'house') {
    var t = RATES[deal]; for (var i = 0; i < t.length; i++) if (amount < t[i][0]) { rate = t[i][1]; cap = t[i][2]; break; }
  } else if (kind === 'officetel') rate = deal === 'sale' ? 0.005 : 0.004;
  else rate = 0.009;
  var raw = Math.floor(amount * rate + 1e-6), f = cap && raw > cap ? cap : raw;  // 원 미만 버림(가정)
  return { rate: rate, cap: cap, capped: f !== raw, fee: f, vat: Math.floor(f * 0.1), total: f + Math.floor(f * 0.1) };
}

if (typeof module !== 'undefined') module.exports = { fee: fee, leaseAmount: leaseAmount, RATES: RATES };

// 검증: node fee.js (예시는 output/research/2026-12-06-중개수수료계산기.md 표와 같다)
if (typeof require !== 'undefined' && require.main === module) {
  var a = require('assert');
  var r = fee('house', 'sale', 5 * EOK); a.strictEqual(r.fee, 2000000); a.strictEqual(r.total, 2200000);
  a.strictEqual(fee('house', 'sale', 9 * EOK).fee, 4500000);          // 9억 '이상' → 0.5%
  a.strictEqual(fee('house', 'sale', 8.9 * EOK).fee, 3560000);        // 경계 바로 아래 0.4%
  a.strictEqual(fee('house', 'sale', 1.8 * EOK).fee, 800000);         // 0.5% = 90만 → 한도 80만
  a.ok(fee('house', 'sale', 1.8 * EOK).capped);
  a.strictEqual(fee('house', 'sale', 4500 * MAN).fee, 250000);        // 27만 → 한도 25만
  a.strictEqual(fee('house', 'sale', 3000 * MAN).fee, 180000);
  a.strictEqual(fee('house', 'sale', 15 * EOK).fee, 10500000);        // 0.7%
  a.strictEqual(fee('house', 'lease', 4 * EOK).fee, 1200000);         // 전세 0.3%
  a.strictEqual(fee('house', 'lease', 6 * EOK).fee, 2400000);         // 6억 이상 0.4%
  var m = leaseAmount(1000 * MAN, 50 * MAN); a.deepStrictEqual(m, { amount: 6000 * MAN, x: 100 });
  a.strictEqual(fee('house', 'lease', m.amount).fee, 240000);
  var s = leaseAmount(500 * MAN, 40 * MAN); a.deepStrictEqual(s, { amount: 3300 * MAN, x: 70 }); // 100배 4,500만 < 5천만
  a.strictEqual(fee('house', 'lease', s.amount).fee, 165000);
  a.strictEqual(fee('officetel', 'lease', 2 * EOK).fee, 800000);
  a.strictEqual(fee('officetel', 'sale', 2 * EOK).fee, 1000000);
  a.strictEqual(fee('other', 'sale', 5 * EOK).fee, 4500000);
  console.log('ok 중개보수 검증 통과');
}
