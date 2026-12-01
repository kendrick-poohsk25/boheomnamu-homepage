/* 사진이 없을 때 보이는 전용 그래픽입니다.
   images 폴더에 같은 이름의 사진을 넣으면 사진이 대신 나옵니다. */
(function () {
  var BG = '#fff7ed', INK = '#1c1917', PT = '#ea580c', SOFT = '#ffedd5', DEEP = '#0c0a09', P2 = '#f97316', BTN = '#09090b';
  var B = 'font-weight="700"', M = 'font-weight="700" text-anchor="middle"';
  function R(x, y, w, h, f, r, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r === undefined ? 8 : r) + '" fill="' + f + '" ' + (more || '') + '/>'; }
  function T(x, y, s, t, f, more) { return '<text x="' + x + '" y="' + y + '" font-size="' + s + '" fill="' + (f || INK) + '" ' + (more || '') + '>' + t + '</text>'; }
  function L(x1, y1, x2, y2, c, w) { return '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>'; }
  function rings(x, y, list, c, w) { return list.map(function (r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"/>'; }).join(''); }
  function bars(x, y, ws, c, gap, h) { return ws.map(function (w, i) { return R(x, y + i * gap, w, h, c, h / 2); }).join(''); }

  var A = {
    /* 첫 화면: 교육을 한 장으로 */
    'hero.jpg': [BG, '360 300',
      T(32, 54, 19, '보험나무 교육, 한 장 요약', INK, B) + L(32, 74, 328, 74, INK, 2) +
      [['상담', '거절을 줄이는 순서', PT], ['제안서', '한 장으로 정리', P2], ['보장분석', '쉬운 설명', SOFT]].map(function (r, i) {
        var y = 92 + i * 52;
        return R(32, y, 92, 38, r[2]) + T(78, y + 25, 17, r[0], BTN, M) + T(142, y + 25, 17, r[1]);
      }).join('') + T(32, 276, 22, '1h 20만원', INK, B) + T(328, 275, 16, '1:1 · 소그룹', INK, 'text-anchor="end"')],

    /* 상담교육: 대화 */
    'service-1.jpg': [DEEP, '400 300',
      R(36, 44, 214, 64, SOFT, 16) + '<path d="M60 104v24l26-24z" fill="' + SOFT + '"/>' + T(60, 83, 20, '생각해 볼게요', INK, B) +
      R(116, 150, 248, 92, P2, 16) + '<path d="M340 238v26l-28-26z" fill="' + P2 + '"/>' + T(140, 188, 20, '어떤 부분이 가장', BTN, B) + T(140, 220, 20, '고민되세요?', BTN, B)],

    /* 제안서교육: 여러 장에서 한 장으로 */
    'service-2.jpg': [PT, '400 300',
      R(44, 74, 104, 138, SOFT, 8, 'transform="rotate(-12 96 143)"') + R(54, 78, 104, 138, P2, 8, 'transform="rotate(-4 106 147)"') + R(64, 82, 104, 138, BG, 8, 'transform="rotate(5 116 151)"') +
      '<g transform="rotate(5 116 151)">' + bars(76, 98, [80, 70, 80, 62, 80, 74, 80, 54], INK, 14, 5) + '</g>' +
      '<path d="M196 150h30m-11-11 11 11-11 11" fill="none" stroke="' + BTN + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
      R(246, 72, 118, 158, BG) + R(262, 90, 86, 14, INK, 4) + R(262, 120, 38, 44, P2) + R(310, 120, 38, 44, SOFT) + bars(262, 180, [86, 60], INK, 16, 6) +
      T(112, 272, 20, '여러 장', BTN, M) + T(305, 272, 20, '한 장', BTN, M)],

    /* 보장분석교육: 지금과 필요 (수치 없는 개념 그림) */
    'service-3.jpg': [BG, '400 300',
      T(36, 52, 20, '지금과 필요를 나란히', INK, B) + L(36, 244, 364, 244, INK, 2) +
      [[56, 92, 126], [160, 54, 146], [264, 108, 118]].map(function (b) {
        return R(b[0], 244 - b[1], 36, b[1], PT, 6) + R(b[0] + 42, 244 - b[2], 36, b[2], SOFT, 6, 'stroke="' + PT + '" stroke-width="2"');
      }).join('') + R(120, 265, 14, 14, PT, 3) + T(142, 279, 17, '지금') + R(218, 265, 14, 14, SOFT, 3, 'stroke="' + PT + '" stroke-width="2"') + T(240, 279, 17, '필요')],

    /* 제안서교육 세 장면 */
    'product-1.jpg': [BG, '400 500',
      R(92, 64, 216, 286, SOFT) + bars(116, 96, [168, 150, 168, 130, 168, 160, 168, 112, 168, 144], INK, 24, 7) +
      '<circle cx="280" cy="290" r="58" fill="' + BG + '" fill-opacity=".55" stroke="' + PT + '" stroke-width="10"/>' + L(324, 334, 356, 366, PT, 14) +
      T(40, 440, 28, '점검합니다', INK, B) + T(40, 474, 19, '지금 쓰는 제안서부터')],
    'product-2.jpg': [P2, '400 500',
      R(92, 64, 216, 286, BG) + R(116, 92, 130, 18, INK, 4) + R(116, 132, 78, 78, PT) + R(206, 132, 78, 78, SOFT) + bars(116, 236, [168, 120], INK, 24, 8) + R(116, 298, 168, 28, PT, 6) +
      T(40, 440, 28, '한 장으로 정리합니다', BTN, B) + T(40, 474, 19, '꼭 알아야 할 내용만', BTN)],
    'product-3.jpg': [DEEP, '400 500',
      R(56, 150, 154, 200, BG) + R(76, 174, 90, 14, INK, 4) + R(76, 206, 52, 52, P2) + R(138, 206, 52, 52, SOFT) + bars(76, 282, [114, 80], INK, 22, 7) +
      R(206, 72, 148, 110, P2, 16) + '<path d="M230 178v30l34-30z" fill="' + P2 + '"/>' + bars(230, 104, [100, 76, 92], BTN, 22, 7) +
      T(40, 440, 28, '말로 설명합니다', BG, B) + T(40, 474, 19, '롤플레잉과 피드백', BG)],

    /* 대표자 이름 카드 */
    'profile-1.jpg': [PT, '400 500',
      rings(330, 110, [40, 84, 128, 172, 216], BTN, 2) + '<circle cx="330" cy="110" r="14" fill="' + BTN + '"/>' +
      T(36, 378, 76, '박나무', BTN, B + ' letter-spacing="-3"') + T(38, 426, 22, '보험나무 대표', BTN, B) + T(38, 458, 20, '세일즈 코칭 전문가', BTN)],

    /* 브랜드: 나이테와 나무 */
    'space-1.jpg': [P2, '400 300',
      rings(200, 300, [70, 115, 160, 205, 250, 295], BTN, 2) + '<g fill="none" stroke="' + BTN + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><circle cx="200" cy="122" r="66" fill="' + BG + '"/><path d="M200 94v206M200 170l34-32M200 142l-26-24"/></g>'],

    /* 위치: 문정동에서 전국으로 */
    'space-2.jpg': [BG, '400 300',
      rings(280, 124, [44, 88, 132, 176, 220], P2, 2) + '<path d="M280 160s38-36 38-66a38 38 0 1 0-76 0c0 30 38 66 38 66z" fill="' + PT + '"/><circle cx="280" cy="93" r="14" fill="' + BG + '"/>' +
      R(28, 190, 226, 82, DEEP, 12) + T(48, 224, 20, '서울 송파구 문정동', BG, B) + T(48, 254, 17, '전국 출강', BG)],

    /* 진행 과정 */
    'intro.mp4': [DEEP, '480 270',
      L(72, 112, 408, 112, P2, 3) +
      ['사전 진단', '맞춤 교육', '롤플레잉', '사후 Q&amp;A'].map(function (t, i) {
        var x = 72 + i * 112;
        return '<circle cx="' + x + '" cy="112" r="36" fill="' + (i % 2 ? SOFT : P2) + '"/>' + T(x, 122, 28, i + 1, BTN, M) + T(x, 190, 20, t, BG, M);
      }).join('')]
  };

  Array.prototype.forEach.call(document.querySelectorAll('.ph[data-ph]'), function (el) {
    var a = A[el.dataset.ph.split(' · ').pop()];
    if (!a) return;
    var d = document.createElement('div');
    d.className = 'ph__art'; d.setAttribute('aria-hidden', 'true'); d.style.background = a[0];
    d.innerHTML = '<svg viewBox="0 0 ' + a[1] + '">' + a[2] + '</svg>';
    el.appendChild(d);
  });
})();
