/* Ilustrasi SVG datar untuk keadaan pengajuan (menunggu, revisi, disetujui, SK terbit, dst.) dan antrean kosong.
   Satu gaya: latar lingkaran teal muda, garis #024F55 tebal 3, aksen hangat hanya untuk revisi dan medali.
   Selalu dekoratif (aria-hidden); arti keadaan tetap ditulis sebagai teks di sebelahnya. */
(function () {
  'use strict';
  const INK = '#024F55', MID = '#3C949E', SOFT = '#9BD8DB', PALE = '#D5F2F8', WARM = '#F2BE5C', OK = '#2E9E77', ERR = '#E06A73';
  const S = `stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
  const BG = `<ellipse cx="100" cy="84" rx="82" ry="66" fill="${PALE}"/><circle cx="28" cy="36" r="5" fill="${SOFT}"/>`
    + `<circle cx="178" cy="124" r="7" fill="${SOFT}" opacity=".7"/><circle cx="172" cy="28" r="3" fill="${MID}"/>`;
  const spark = (x, y, r, c) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`;
  /** Kertas putih bergaris; dipakai hampir semua ilustrasi agar terasa satu keluarga. */
  const doc = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="#fff" ${S}/>`
    + `<path d="M${x + 13} ${y + 20}h${w - 26}M${x + 13} ${y + 33}h${w - 34}M${x + 13} ${y + 46}h${w - 40}" stroke="${SOFT}" stroke-width="4" stroke-linecap="round"/>`;
  const badge = (cx, cy, color, mark) => `<circle cx="${cx}" cy="${cy}" r="23" fill="${color}" ${S}/>`
    + `<path d="${mark}" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;

  const ART = {
    mulai: `<rect x="50" y="56" width="70" height="78" rx="10" fill="${SOFT}" transform="rotate(-10 85 95)"/>
      <rect x="80" y="48" width="70" height="78" rx="10" fill="#fff" ${S} transform="rotate(9 115 87)"/>
      ${doc(62, 38, 74, 88)}<rect x="62" y="38" width="74" height="16" rx="8" fill="${MID}"/>
      <path d="M126 104v30l8-8 6 12 6-3-6-12h11z" fill="${INK}"/>${spark(160, 56, 9, WARM)}`,
    tunggu: `<rect x="64" y="28" width="72" height="10" rx="5" fill="${INK}"/><rect x="64" y="122" width="72" height="10" rx="5" fill="${INK}"/>
      <path d="M73 38h54c0 27-21 31-21 42s21 15 21 42H73c0-27 21-31 21-42s-21-15-21-42z" fill="#fff" ${S}/>
      <path d="M80 45h40c-2 14-14 21-20 27-6-6-18-13-20-27z" fill="${MID}"/><path d="M79 116c4-12 15-17 21-19 6 2 17 7 21 19z" fill="${MID}"/>
      <path class="ilus-sand" d="M100 74v26" stroke="${MID}" stroke-width="3" stroke-dasharray="4 5" stroke-linecap="round"/>
      <circle cx="154" cy="56" r="15" fill="#fff" ${S}/><path d="M154 48v8l6 4" ${S} fill="none"/>`,
    tulis: `${doc(54, 30, 82, 98)}<path d="M67 106h34" ${S}/>
      <path d="M116 116l36-36 11 11-36 36-15 4z" fill="${MID}" ${S}/><path d="M146 86l11 11" ${S}/>${spark(40, 108, 8, WARM)}${spark(160, 52, 6, MID)}`,
    baca: `${doc(56, 32, 76, 96)}<circle cx="128" cy="96" r="21" fill="${PALE}" fill-opacity=".85" ${S}/><path d="M143 111l17 17" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
      <rect x="134" y="26" width="44" height="26" rx="13" fill="${INK}"/>
      <circle class="ilus-dot" cx="147" cy="39" r="3" fill="#fff"/><circle class="ilus-dot" cx="156" cy="39" r="3" fill="#fff"/><circle class="ilus-dot" cx="165" cy="39" r="3" fill="#fff"/>`,
    revisi: `${doc(48, 30, 82, 98)}<rect x="58" y="44" width="56" height="10" rx="3" fill="${WARM}" opacity=".55"/>
      <rect x="114" y="74" width="50" height="50" rx="7" fill="${WARM}" ${S} transform="rotate(8 139 99)"/>
      <path d="M126 92h26M126 102h20M126 112h14" stroke="${INK}" stroke-width="3" stroke-linecap="round" transform="rotate(8 139 99)"/>`,
    setuju: `${doc(52, 30, 80, 98)}${badge(134, 102, OK, 'M122 102l8 8 16-16')}${spark(46, 48, 9, WARM)}${spark(164, 60, 7, MID)}${spark(170, 132, 5, WARM)}`,
    sk: `<rect x="30" y="38" width="128" height="88" rx="9" fill="#fff" ${S}/><rect x="40" y="48" width="108" height="68" rx="5" fill="none" stroke="${SOFT}" stroke-width="3"/>
      <path d="M56 66h60M56 80h44M56 94h36" stroke="${SOFT}" stroke-width="4" stroke-linecap="round"/>
      <path d="M130 124l-7 24 11-6 7 10 5-24M150 124l7 24-11-6-7 10-5-24" fill="${MID}" ${S}/>
      <circle cx="140" cy="112" r="19" fill="${WARM}" ${S}/>${spark(140, 112, 8, '#fff')}
      ${spark(28, 30, 8, WARM)}${spark(176, 40, 9, MID)}<rect x="168" y="96" width="8" height="5" rx="2" fill="${WARM}" transform="rotate(30 172 98)"/>
      <rect x="20" y="118" width="8" height="5" rx="2" fill="${MID}" transform="rotate(-25 24 120)"/>`,
    tolak: `${doc(52, 30, 80, 98)}${badge(134, 102, ERR, 'M126 94l16 16M142 94l-16 16')}`,
    tutup: `<rect x="48" y="36" width="96" height="88" rx="11" fill="#fff" ${S}/><path d="M48 60h96" ${S}/><path d="M50 47a9 9 0 0 1 9-9h74a9 9 0 0 1 9 9v12H50z" fill="${MID}"/>
      <path d="M72 28v16M120 28v16" ${S}/>${[70, 90, 110].map((x) => `<circle cx="${x}" cy="78" r="4" fill="${SOFT}"/><circle cx="${x}" cy="98" r="4" fill="${SOFT}"/>`).join('')}
      <path d="M128 98v-9a11 11 0 0 1 22 0v9" stroke="${INK}" stroke-width="5" fill="none"/><rect x="120" y="96" width="38" height="32" rx="7" fill="${INK}"/><circle cx="139" cy="110" r="4" fill="#fff"/>`,
    kalender: `<rect x="44" y="36" width="100" height="90" rx="11" fill="#fff" ${S}/><path d="M46 47a9 9 0 0 1 9-9h78a9 9 0 0 1 9 9v12H46z" fill="${MID}"/>
      <path d="M70 28v16M118 28v16" ${S}/>${[68, 88, 108].map((x) => `<circle cx="${x}" cy="80" r="4" fill="${SOFT}"/><circle cx="${x}" cy="102" r="4" fill="${SOFT}"/>`).join('')}
      ${badge(140, 108, OK, 'M129 108l7 7 14-14')}${spark(170, 50, 7, WARM)}`,
    kosong: `<path d="M42 94l18-36h80l18 36v26a6 6 0 0 1-6 6H48a6 6 0 0 1-6-6z" fill="#fff" ${S}/><path d="M42 94h34l8 12h32l8-12h34" ${S} fill="none"/>
      ${spark(100, 38, 10, WARM)}${spark(72, 46, 6, MID)}${spark(130, 44, 6, MID)}`,
    data: `<rect x="50" y="34" width="100" height="94" rx="11" fill="#fff" ${S}/>
      <rect x="68" y="88" width="16" height="26" rx="3" fill="${SOFT}"/><rect x="92" y="70" width="16" height="44" rx="3" fill="${MID}"/><rect x="116" y="54" width="16" height="60" rx="3" fill="${INK}"/>
      <path d="M64 114h72" ${S}/>${spark(160, 40, 8, WARM)}<circle cx="40" cy="104" r="12" fill="#fff" ${S}/><path d="M34 104l4 4 8-8" stroke="${OK}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  };

  /** Ilustrasi berdasarkan nama di ART; size = lebar piksel (tinggi 0,8 lebar). */
  window.ILUS = (name, size = 168) => `<svg class="ilus ilus-${name}" viewBox="0 0 200 160" width="${size}" height="${Math.round(size * 0.8)}" aria-hidden="true" focusable="false">${BG}${ART[name] || ART.kosong}</svg>`;
})();
