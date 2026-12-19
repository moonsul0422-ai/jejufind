/* ============================================================
   SamplePhotos — 체험용 샘플 사진을 브라우저 캔버스로 즉석 생성
   (음식, 바다, 산, 셀피, 강아지·고양이, 문서, 야경, 흔들린 사진,
    중복 사진, 어두운 사진 등 — 모두 기기 안에서 그려진 가짜 사진)
   ============================================================ */
(function (global) {
  'use strict';

  const W = 960, H = 720;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  function createCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function addNoise(ctx, w, h, amp, rnd) {
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rnd() - 0.5) * 2 * amp;
      const nc = (rnd() - 0.5) * 2 * amp * 0.35;
      d[i] = clamp(d[i] + n + nc);
      d[i + 1] = clamp(d[i + 1] + n);
      d[i + 2] = clamp(d[i + 2] + n - nc);
    }
    ctx.putImageData(id, 0, 0);
  }
  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* -------------------- 장면들 -------------------- */

  function drawBeach(ctx, w, h, rnd) {
    let g = ctx.createLinearGradient(0, 0, 0, h * 0.56);
    g.addColorStop(0, '#3a92e6'); g.addColorStop(0.6, '#7dc1f4'); g.addColorStop(1, '#c9e9ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h * 0.57);

    ctx.fillStyle = 'rgba(255,250,210,.28)'; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.16, w * 0.12, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff6c4'; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.16, w * 0.05, 0, 7); ctx.fill();

    for (let i = 0; i < 7; i++) {
      const cx = rnd() * w, cy = h * (0.07 + rnd() * 0.3), cs = w * (0.045 + rnd() * 0.05);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.5 + rnd() * 0.35) + ')';
      ctx.beginPath();
      ctx.ellipse(cx, cy, cs * 2.0, cs * 0.6, 0, 0, 7);
      ctx.ellipse(cx + cs * 0.9, cy + cs * 0.12, cs * 1.2, cs * 0.45, 0, 0, 7);
      ctx.ellipse(cx - cs * 0.8, cy - cs * 0.15, cs * 1.0, cs * 0.4, 0, 0, 7);
      ctx.fill();
    }

    g = ctx.createLinearGradient(0, h * 0.54, 0, h * 0.82);
    g.addColorStop(0, '#0f76ba'); g.addColorStop(0.45, '#1fa3d4'); g.addColorStop(1, '#6fe0d6');
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.55, w, h * 0.28);

    // 반짝이는 물결
    for (let i = 0; i < 320; i++) {
      const y = h * (0.555 + Math.pow(rnd(), 0.8) * 0.25);
      const x = rnd() * w;
      const len = w * (0.012 + rnd() * 0.05) * (0.5 + (y / h));
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.15 + rnd() * 0.5) + ')';
      ctx.lineWidth = Math.max(1, w * (0.0012 + rnd() * 0.002));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len / 2, y - w * 0.006 * (rnd() - 0.5) * 3, x + len, y);
      ctx.stroke();
    }
    // 수평선 배
    ctx.fillStyle = '#ffffff'; ctx.beginPath();
    ctx.moveTo(w * 0.2, h * 0.545); ctx.lineTo(w * 0.26, h * 0.545); ctx.lineTo(w * 0.252, h * 0.562); ctx.lineTo(w * 0.208, h * 0.562); ctx.fill();
    ctx.fillRect(w * 0.226, h * 0.512, w * 0.004, h * 0.036);

    // 모래사장
    g = ctx.createLinearGradient(0, h * 0.8, 0, h);
    g.addColorStop(0, '#f4e0b6'); g.addColorStop(1, '#d9b478');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.83);
    ctx.quadraticCurveTo(w * 0.45, h * 0.78, w, h * 0.84);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = w * 0.006;
    ctx.beginPath(); ctx.moveTo(0, h * 0.828); ctx.quadraticCurveTo(w * 0.45, h * 0.778, w, h * 0.838); ctx.stroke();

    for (let i = 0; i < 1400; i++) {
      const x = rnd() * w, y = h * (0.8 + rnd() * 0.2);
      ctx.fillStyle = 'rgba(' + (140 + rnd() * 70 | 0) + ',' + (110 + rnd() * 55 | 0) + ',70,' + (0.18 + rnd() * 0.3) + ')';
      ctx.fillRect(x, y, w * 0.004, w * 0.004);
    }

    // 파라솔
    ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = w * 0.012;
    ctx.beginPath(); ctx.moveTo(w * 0.86, h * 0.7); ctx.lineTo(w * 0.86, h * 0.95); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ff5d5d';
      ctx.beginPath();
      ctx.moveTo(w * 0.86, h * 0.655);
      ctx.arc(w * 0.86, h * 0.7, w * 0.135, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6);
      ctx.closePath(); ctx.fill();
    }
    addNoise(ctx, w, h, 7, rnd);
  }

  function drawMountain(ctx, w, h, rnd) {
    let g = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    g.addColorStop(0, '#4b9aeb'); g.addColorStop(0.7, '#9cd0f8'); g.addColorStop(1, '#e3f3ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h * 0.64);
    ctx.fillStyle = '#fff4bd'; ctx.beginPath(); ctx.arc(w * 0.17, h * 0.15, w * 0.045, 0, 7); ctx.fill();

    for (let i = 0; i < 6; i++) {
      const cx = rnd() * w, cy = h * (0.06 + rnd() * 0.26), cs = w * (0.05 + rnd() * 0.05);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.55 + rnd() * 0.3) + ')';
      ctx.beginPath();
      ctx.ellipse(cx, cy, cs * 2.0, cs * 0.55, 0, 0, 7);
      ctx.ellipse(cx + cs, cy + cs * 0.1, cs * 1.2, cs * 0.42, 0, 0, 7);
      ctx.fill();
    }

    // 먼 산
    function peak(px, py, hw, hh, col, snow) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(px - hw, py);
      ctx.lineTo(px, py - hh);
      ctx.lineTo(px + hw, py);
      ctx.closePath(); ctx.fill();
      if (snow) {
        ctx.fillStyle = '#f4f8ff';
        ctx.beginPath();
        ctx.moveTo(px, py - hh);
        ctx.lineTo(px + hw * 0.3, py - hh * 0.68);
        ctx.lineTo(px + hw * 0.12, py - hh * 0.72);
        ctx.lineTo(px + hw * 0.02, py - hh * 0.6);
        ctx.lineTo(px - hw * 0.1, py - hh * 0.72);
        ctx.lineTo(px - hw * 0.26, py - hh * 0.67);
        ctx.closePath(); ctx.fill();
      }
    }
    peak(w * 0.22, h * 0.6, w * 0.3, h * 0.34, '#6f8fae', true);
    peak(w * 0.55, h * 0.6, w * 0.34, h * 0.4, '#5d82a4', true);
    peak(w * 0.86, h * 0.6, w * 0.28, h * 0.3, '#7a9cbb', true);
    peak(w * 0.1, h * 0.62, w * 0.24, h * 0.24, '#3f8a63', false);
    peak(w * 0.42, h * 0.63, w * 0.3, h * 0.26, '#2f7a55', false);
    peak(w * 0.76, h * 0.63, w * 0.32, h * 0.25, '#3a8a5e', false);

    // 호수
    g = ctx.createLinearGradient(0, h * 0.6, 0, h);
    g.addColorStop(0, '#3f9bc9'); g.addColorStop(0.6, '#63b8da'); g.addColorStop(1, '#9adbe8');
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.62, w, h * 0.38);
    for (let i = 0; i < 260; i++) {
      const y = h * (0.63 + rnd() * 0.35), x = rnd() * w, len = w * (0.02 + rnd() * 0.06);
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.12 + rnd() * 0.4) + ')';
      ctx.lineWidth = Math.max(1, w * 0.0016);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (rnd() - 0.5) * 4); ctx.stroke();
    }
    // 소나무들
    for (let i = 0; i < 26; i++) {
      const px = rnd() * w;
      const baseY = h * (0.66 + rnd() * 0.3);
      const s = w * (0.02 + rnd() * 0.03);
      ctx.fillStyle = 'rgba(35,88,58,.9)';
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(px, baseY - s * (2.4 - k * 0.55));
        ctx.lineTo(px + s * (0.85 + k * 0.3), baseY - s * (0.7 - k * 0.1));
        ctx.lineTo(px - s * (0.85 + k * 0.3), baseY - s * (0.7 - k * 0.1));
        ctx.closePath(); ctx.fill();
      }
    }
    // 풀밭
    g = ctx.createLinearGradient(0, h * 0.88, 0, h);
    g.addColorStop(0, '#5aa84c'); g.addColorStop(1, '#3d8b3e');
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.9, w, h * 0.1);
    for (let i = 0; i < 500; i++) {
      const x = rnd() * w, y = h * (0.9 + rnd() * 0.1);
      ctx.strokeStyle = 'rgba(' + (60 + rnd() * 60 | 0) + ',' + (140 + rnd() * 60 | 0) + ',60,.6)';
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 10, y - 8 - rnd() * 14); ctx.stroke();
    }
    addNoise(ctx, w, h, 7, rnd);
  }

  function drawPizza(ctx, w, h, rnd) {
    ctx.fillStyle = '#c08243'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const y = (h / 8) * i;
      ctx.fillStyle = i % 2 ? 'rgba(95,58,25,.16)' : 'rgba(255,220,170,.08)';
      ctx.fillRect(0, y, w, h / 16);
      ctx.fillStyle = 'rgba(80,48,20,.35)'; ctx.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 260; i++) {
      ctx.strokeStyle = 'rgba(120,70,30,' + (0.08 + rnd() * 0.16) + ')';
      ctx.lineWidth = 1.5;
      const x = rnd() * w, y = rnd() * h;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 40 + rnd() * 60, y + (rnd() - 0.5) * 10, x + 100 + rnd() * 90, y); ctx.stroke();
    }

    const cx = w * 0.44, cy = h * 0.52, R = w * 0.31;
    ctx.fillStyle = 'rgba(40,20,5,.28)'; ctx.beginPath(); ctx.ellipse(cx + 14, cy + 20, R * 1.14, R * 1.05, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fbf7ef'; ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.13, R * 1.04, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e4dccb'; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.05, R * 0.97, 0, 0, 7); ctx.stroke();

    ctx.fillStyle = '#d9964a'; ctx.beginPath(); ctx.ellipse(cx, cy, R, R * 0.93, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f6c54f'; ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.9, R * 0.84, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 60; i++) {
      const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * R * 0.82;
      ctx.fillStyle = rnd() > 0.5 ? '#ffd86b' : '#eeb23a';
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.92, R * (0.02 + rnd() * 0.045), 0, 7); ctx.fill();
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283 + rnd() * 0.2, rr = Math.sqrt(0.15 + rnd() * 0.62) * R * 0.78;
      const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.92;
      ctx.fillStyle = '#c9322b'; ctx.beginPath(); ctx.arc(px, py, R * 0.085, 0, 7); ctx.fill();
      ctx.fillStyle = '#a5231f';
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(px + (rnd() - 0.5) * R * 0.1, py + (rnd() - 0.5) * R * 0.1, R * 0.012, 0, 7); ctx.fill(); }
    }
    for (let i = 0; i < 14; i++) {
      const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * R * 0.78;
      ctx.fillStyle = '#2f9440';
      ctx.save();
      ctx.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.92);
      ctx.rotate(rnd() * 3.14);
      ctx.beginPath(); ctx.ellipse(0, 0, R * 0.055, R * 0.025, 0, 0, 7); ctx.fill();
      ctx.restore();
    }
    // 커팅 라인
    ctx.strokeStyle = 'rgba(150,90,30,.45)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI + 0.4;
      ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * R * 0.9, cy - Math.sin(a) * R * 0.84);
      ctx.lineTo(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.84); ctx.stroke();
    }
    // 콜라 잔
    rrect(ctx, w * 0.8, h * 0.24, w * 0.13, h * 0.46, 16);
    const gg = ctx.createLinearGradient(w * 0.8, 0, w * 0.93, 0);
    gg.addColorStop(0, '#4a2312'); gg.addColorStop(0.35, '#8a4a25'); gg.addColorStop(0.55, '#c07a45'); gg.addColorStop(0.75, '#5a2c16'); gg.addColorStop(1, '#39190c');
    ctx.fillStyle = gg; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(w * 0.83, h * 0.27, 6, h * 0.4);
    for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(255,230,190,' + (0.1 + rnd() * 0.25) + ')'; ctx.beginPath(); ctx.arc(w * (0.81 + rnd() * 0.11), h * (0.26 + rnd() * 0.42), 1.5 + rnd() * 2.5, 0, 7); ctx.fill(); }
    addNoise(ctx, w, h, 7, rnd);
  }

  function drawRamen(ctx, w, h, rnd) {
    ctx.fillStyle = '#6b4a35'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const y = (h / 9) * i;
      ctx.fillStyle = i % 2 ? 'rgba(40,20,10,.16)' : 'rgba(255,200,150,.06)';
      ctx.fillRect(0, y, w, h / 18);
      ctx.fillStyle = 'rgba(30,15,5,.4)'; ctx.fillRect(0, y, w, 3);
    }
    for (let i = 0; i < 200; i++) {
      ctx.strokeStyle = 'rgba(40,20,10,' + (0.1 + rnd() * 0.16) + ')'; ctx.lineWidth = 1.5;
      const x = rnd() * w, y = rnd() * h;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 60, y + (rnd() - 0.5) * 8, x + 150, y); ctx.stroke();
    }
    const cx = w * 0.46, cy = h * 0.52, R = w * 0.3;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(cx + 12, cy + 22, R * 1.1, R * 1.02, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#262b36'; ctx.beginPath(); ctx.arc(cx, cy, R * 1.06, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4a5568'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(cx, cy, R * 1.03, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#11141a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, 0, 7); ctx.stroke();

    const g = ctx.createRadialGradient(cx - R * 0.2, cy - R * 0.2, R * 0.1, cx, cy, R * 0.88);
    g.addColorStop(0, '#f6a444'); g.addColorStop(0.6, '#e57d25'); g.addColorStop(1, '#c25e16');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 0.86, 0, 7); ctx.fill();

    // 면
    for (let i = 0; i < 46; i++) {
      const y0 = cy - R * 0.6 + (i / 46) * R * 1.2;
      ctx.strokeStyle = 'rgba(250,222,150,' + (0.55 + rnd() * 0.4) + ')';
      ctx.lineWidth = 6 + rnd() * 4;
      ctx.beginPath();
      ctx.moveTo(cx - R * 0.55, y0);
      for (let k = 1; k <= 8; k++) {
        ctx.lineTo(cx - R * 0.55 + (k / 8) * R * 1.1, y0 + Math.sin(k * 1.7 + i) * R * 0.09);
      }
      ctx.stroke();
    }
    // 계란
    function egg(ex, ey, rot) {
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(rot);
      ctx.fillStyle = '#fbf3dc'; ctx.beginPath(); ctx.ellipse(0, 0, R * 0.24, R * 0.17, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#f6a623'; ctx.beginPath(); ctx.ellipse(0, 0, R * 0.12, R * 0.1, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,120,.8)'; ctx.beginPath(); ctx.ellipse(-R * 0.03, -R * 0.03, R * 0.04, R * 0.03, 0, 0, 7); ctx.fill();
      ctx.restore();
    }
    egg(cx - R * 0.38, cy - R * 0.3, -0.4);
    egg(cx + R * 0.36, cy + R * 0.28, 0.5);
    // 대파·옥수수
    for (let i = 0; i < 70; i++) {
      const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * R * 0.72;
      ctx.fillStyle = rnd() > 0.35 ? '#57c24a' : '#ffd94a';
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 5 + rnd() * 5, 0, 7); ctx.fill();
    }
    // 김
    ctx.fillStyle = '#1d2b24';
    ctx.save(); ctx.translate(cx + R * 0.5, cy - R * 0.52); ctx.rotate(0.35); ctx.fillRect(-R * 0.2, -R * 0.26, R * 0.36, R * 0.5); ctx.restore();
    // 고추기름 점
    for (let i = 0; i < 26; i++) {
      const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * R * 0.7;
      ctx.fillStyle = 'rgba(200,40,25,.55)';
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3 + rnd() * 4, 0, 7); ctx.fill();
    }
    // 젓가락
    ctx.strokeStyle = '#3a2314'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(w * 0.79, h * 0.14); ctx.lineTo(w * 0.6, h * 0.52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.86, h * 0.17); ctx.lineTo(w * 0.66, h * 0.56); ctx.stroke();
    // 김 모락모락
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.2 - i * 0.03) + ')'; ctx.lineWidth = 10;
      ctx.beginPath();
      const sx = cx - R * 0.4 + i * R * 0.28;
      ctx.moveTo(sx, cy - R * 0.75);
      ctx.bezierCurveTo(sx + 30, cy - R * 1.05, sx - 30, cy - R * 1.25, sx + 10, cy - R * 1.5);
      ctx.stroke();
    }
    addNoise(ctx, w, h, 7, rnd);
  }

  function drawSelfie(ctx, w, h, rnd, variant) {
    let g;
    if (variant === 0) {
      g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#ffd3e0'); g.addColorStop(1, '#ffe7cf');
    } else {
      g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#bfe0ff'); g.addColorStop(1, '#dcf7e4');
    }
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // 보케
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, y = rnd() * h * 0.7, r = w * (0.015 + rnd() * 0.05);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.08 + rnd() * 0.22) + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    // 어깨/옷
    const shirt = variant === 0 ? '#2fa6a0' : '#f0a53a';
    ctx.fillStyle = shirt;
    ctx.beginPath(); ctx.ellipse(w * 0.5, h * 1.12, w * 0.56, h * 0.56, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    ctx.beginPath(); ctx.ellipse(w * 0.5, h * 1.2, w * 0.5, h * 0.45, 0, 0, 7); ctx.fill();

    // 목
    ctx.fillStyle = '#eeba94';
    rrect(ctx, w * 0.43, h * 0.72, w * 0.14, h * 0.2, w * 0.05); ctx.fill();

    // 귀
    ctx.fillStyle = '#f0bf9b';
    ctx.beginPath(); ctx.ellipse(w * 0.295, h * 0.48, w * 0.03, h * 0.05, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * 0.705, h * 0.48, w * 0.03, h * 0.05, 0, 0, 7); ctx.fill();

    // 머리카락(뒤)
    const hair = variant === 0 ? '#2c2320' : '#5b3b28';
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.4, w * 0.27, h * 0.35, 0, 0, 7); ctx.fill();
    if (variant === 0) {
      ctx.beginPath(); ctx.ellipse(w * 0.27, h * 0.6, w * 0.1, h * 0.3, 0.15, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(w * 0.73, h * 0.6, w * 0.1, h * 0.3, -0.15, 0, 7); ctx.fill();
    }

    // 얼굴
    g = ctx.createRadialGradient(w * 0.45, h * 0.42, w * 0.04, w * 0.5, h * 0.48, w * 0.25);
    g.addColorStop(0, '#f8d4b5'); g.addColorStop(1, '#eeb894');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.47, w * 0.22, h * 0.26, 0, 0, 7); ctx.fill();

    // 앞머리
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(w * 0.28, h * 0.36);
    ctx.quadraticCurveTo(w * 0.32, h * 0.1, w * 0.52, h * 0.12);
    ctx.quadraticCurveTo(w * 0.74, h * 0.13, w * 0.73, h * 0.4);
    ctx.quadraticCurveTo(w * 0.64, h * 0.28, w * 0.52, h * 0.3);
    ctx.quadraticCurveTo(w * 0.38, h * 0.31, w * 0.28, h * 0.36);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    ctx.beginPath(); ctx.ellipse(w * 0.47, h * 0.18, w * 0.1, h * 0.03, -0.1, 0, 7); ctx.fill();

    // 눈썹
    ctx.strokeStyle = variant === 0 ? '#3a2a22' : '#4a3020'; ctx.lineWidth = w * 0.011; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(w * 0.375, h * 0.415); ctx.quadraticCurveTo(w * 0.415, h * 0.4, w * 0.455, h * 0.41); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.545, h * 0.41); ctx.quadraticCurveTo(w * 0.585, h * 0.4, w * 0.625, h * 0.415); ctx.stroke();

    // 눈
    function eye(ex, ey) {
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, ey, w * 0.04, h * 0.027, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#3b2619'; ctx.beginPath(); ctx.arc(ex, ey, w * 0.023, 0, 7); ctx.fill();
      ctx.fillStyle = '#14100d'; ctx.beginPath(); ctx.arc(ex, ey, w * 0.012, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex - w * 0.008, ey - h * 0.008, w * 0.006, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(60,35,20,.55)'; ctx.lineWidth = w * 0.005;
      ctx.beginPath(); ctx.ellipse(ex, ey, w * 0.042, h * 0.03, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    }
    eye(w * 0.415, h * 0.465);
    eye(w * 0.585, h * 0.465);

    // 안경(변형 1)
    if (variant === 1) {
      ctx.strokeStyle = '#2c2c38'; ctx.lineWidth = w * 0.011;
      rrect(ctx, w * 0.35, h * 0.425, w * 0.135, h * 0.085, w * 0.03); ctx.stroke();
      rrect(ctx, w * 0.515, h * 0.425, w * 0.135, h * 0.085, w * 0.03); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.485, h * 0.46); ctx.lineTo(w * 0.515, h * 0.46); ctx.stroke();
    }

    // 코
    ctx.strokeStyle = 'rgba(170,105,70,.55)'; ctx.lineWidth = w * 0.007;
    ctx.beginPath(); ctx.moveTo(w * 0.49, h * 0.5); ctx.quadraticCurveTo(w * 0.48, h * 0.545, w * 0.51, h * 0.55); ctx.stroke();

    // 볼터치
    ctx.fillStyle = 'rgba(255,140,140,.3)';
    ctx.beginPath(); ctx.ellipse(w * 0.36, h * 0.54, w * 0.045, h * 0.025, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * 0.64, h * 0.54, w * 0.045, h * 0.025, 0, 0, 7); ctx.fill();

    // 입
    ctx.fillStyle = '#bf554c';
    ctx.beginPath();
    ctx.moveTo(w * 0.44, h * 0.6);
    ctx.quadraticCurveTo(w * 0.5, h * 0.625, w * 0.56, h * 0.6);
    ctx.quadraticCurveTo(w * 0.5, h * 0.665, w * 0.44, h * 0.6);
    ctx.fill();
    ctx.fillStyle = '#f4e4dc';
    ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.604, w * 0.042, h * 0.008, 0, 0, 7); ctx.fill();

    // 이어폰 (변형 0)
    if (variant === 0) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w * 0.008;
      ctx.beginPath(); ctx.moveTo(w * 0.29, h * 0.47); ctx.quadraticCurveTo(w * 0.24, h * 0.6, w * 0.3, h * 0.86); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(w * 0.295, h * 0.47, w * 0.015, 0, 7); ctx.fill();
    }
    addNoise(ctx, w, h, 7, rnd);
  }

  function drawDog(ctx, w, h, rnd) {
    let g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#7cc45f'); g.addColorStop(1, '#3f8d3a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = rnd() * w, y = rnd() * h;
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(160,220,110,.35)' : 'rgba(35,95,40,.35)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 12, y - 14 - rnd() * 22); ctx.stroke();
    }
    for (let i = 0; i < 22; i++) {
      const x = rnd() * w, y = rnd() * h;
      ctx.fillStyle = rnd() > 0.5 ? '#fff3b0' : '#fff';
      ctx.beginPath(); ctx.arc(x, y, 4 + rnd() * 4, 0, 7); ctx.fill();
    }
    const cx = w * 0.5, cy = h * 0.5;
    ctx.fillStyle = 'rgba(20,50,20,.35)'; ctx.beginPath(); ctx.ellipse(cx, h * 0.9, w * 0.36, h * 0.08, 0, 0, 7); ctx.fill();

    // 몸통
    ctx.fillStyle = '#c98f4f';
    ctx.beginPath(); ctx.ellipse(cx, h * 0.9, w * 0.26, h * 0.3, 0, 0, 7); ctx.fill();
    // 귀
    ctx.fillStyle = '#7d5028';
    ctx.beginPath(); ctx.ellipse(cx - w * 0.24, cy + h * 0.03, w * 0.085, h * 0.19, 0.25, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + w * 0.24, cy + h * 0.03, w * 0.085, h * 0.19, -0.25, 0, 7); ctx.fill();
    // 머리
    g = ctx.createRadialGradient(cx - w * 0.08, cy - h * 0.12, w * 0.05, cx, cy, w * 0.27);
    g.addColorStop(0, '#e3b06c'); g.addColorStop(1, '#c08b4b');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.25, h * 0.3, 0, 0, 7); ctx.fill();
    // 털결
    for (let i = 0; i < 260; i++) {
      const a = rnd() * 6.283, rr = 0.6 + rnd() * 0.36;
      const x = cx + Math.cos(a) * w * 0.25 * rr, y = cy + Math.sin(a) * h * 0.3 * rr;
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,225,180,.4)' : 'rgba(120,75,35,.35)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 8, y + 6 + rnd() * 8); ctx.stroke();
    }
    // 주둥이
    ctx.fillStyle = '#f1d8b2';
    ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.12, w * 0.125, h * 0.1, 0, 0, 7); ctx.fill();
    // 볼
    ctx.fillStyle = 'rgba(200,120,70,.22)';
    ctx.beginPath(); ctx.ellipse(cx - w * 0.15, cy + h * 0.08, w * 0.045, h * 0.035, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + w * 0.15, cy + h * 0.08, w * 0.045, h * 0.035, 0, 0, 7); ctx.fill();
    // 눈
    function eye(ex, ey) {
      ctx.fillStyle = '#241a14'; ctx.beginPath(); ctx.arc(ex, ey, w * 0.032, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - w * 0.01, ey - h * 0.012, w * 0.011, 0, 7); ctx.fill();
    }
    eye(cx - w * 0.095, cy - h * 0.055);
    eye(cx + w * 0.095, cy - h * 0.055);
    ctx.fillStyle = '#3a2a1c'; ctx.beginPath(); ctx.ellipse(cx - w * 0.095, cy - h * 0.115, w * 0.03, h * 0.013, 0.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + w * 0.095, cy - h * 0.115, w * 0.03, h * 0.013, -0.2, 0, 7); ctx.fill();
    // 코
    ctx.fillStyle = '#2a2220'; ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.07, w * 0.045, h * 0.035, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(cx - w * 0.012, cy + h * 0.058, w * 0.014, h * 0.008, 0, 0, 7); ctx.fill();
    // 입·혀
    ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy + h * 0.105); ctx.lineTo(cx, cy + h * 0.155); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy + h * 0.155); ctx.quadraticCurveTo(cx - w * 0.05, cy + h * 0.18, cx - w * 0.075, cy + h * 0.135); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy + h * 0.155); ctx.quadraticCurveTo(cx + w * 0.05, cy + h * 0.18, cx + w * 0.075, cy + h * 0.135); ctx.stroke();
    ctx.fillStyle = '#f2798a';
    ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.2, w * 0.035, h * 0.05, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(190,70,90,.6)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy + h * 0.165); ctx.lineTo(cx, cy + h * 0.23); ctx.stroke();
    // 목걸이
    ctx.fillStyle = '#d64141';
    rrect(ctx, cx - w * 0.17, cy + h * 0.28, w * 0.34, h * 0.05, h * 0.025); ctx.fill();
    ctx.fillStyle = '#ffd35c'; ctx.beginPath(); ctx.arc(cx, cy + h * 0.32, w * 0.025, 0, 7); ctx.fill();
    addNoise(ctx, w, h, 7, rnd);
  }

  function drawCat(ctx, w, h, rnd) {
    let g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#cdb7e8'); g.addColorStop(1, '#f5dcec');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 4;
    for (let i = -8; i < 14; i++) {
      ctx.beginPath(); ctx.moveTo(i * 100, 0); ctx.lineTo(i * 100 + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i * 100, 0); ctx.lineTo(i * 100 - h, h); ctx.stroke();
    }
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.2 + rnd() * 0.3) + ')';
      ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, 5 + rnd() * 9, 0, 7); ctx.fill();
    }
    const cx = w * 0.5, cy = h * 0.52;
    ctx.fillStyle = 'rgba(80,50,110,.25)'; ctx.beginPath(); ctx.ellipse(cx, h * 0.93, w * 0.28, h * 0.07, 0, 0, 7); ctx.fill();
    // 귀
    ctx.fillStyle = '#8e8f9b';
    ctx.beginPath(); ctx.moveTo(cx - w * 0.22, cy - h * 0.12); ctx.lineTo(cx - w * 0.18, cy - h * 0.36); ctx.lineTo(cx - w * 0.02, cy - h * 0.22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + w * 0.22, cy - h * 0.12); ctx.lineTo(cx + w * 0.18, cy - h * 0.36); ctx.lineTo(cx + w * 0.02, cy - h * 0.22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4a7be';
    ctx.beginPath(); ctx.moveTo(cx - w * 0.18, cy - h * 0.17); ctx.lineTo(cx - w * 0.168, cy - h * 0.31); ctx.lineTo(cx - w * 0.07, cy - h * 0.22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + w * 0.18, cy - h * 0.17); ctx.lineTo(cx + w * 0.168, cy - h * 0.31); ctx.lineTo(cx + w * 0.07, cy - h * 0.22); ctx.closePath(); ctx.fill();
    // 머리
    g = ctx.createRadialGradient(cx - w * 0.05, cy - h * 0.08, w * 0.05, cx, cy, w * 0.28);
    g.addColorStop(0, '#a9aab6'); g.addColorStop(1, '#7f808c');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.25, h * 0.26, 0, 0, 7); ctx.fill();
    // 줄무늬
    ctx.strokeStyle = 'rgba(70,70,85,.55)'; ctx.lineWidth = w * 0.02; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * w * 0.06, cy - h * 0.235); ctx.lineTo(cx + i * w * 0.055, cy - h * 0.14); ctx.stroke();
    }
    for (let i = 0; i < 260; i++) {
      const a = rnd() * 6.283, rr = 0.5 + rnd() * 0.45;
      const x = cx + Math.cos(a) * w * 0.25 * rr, y = cy + Math.sin(a) * h * 0.26 * rr;
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(230,230,240,.3)' : 'rgba(60,60,75,.3)';
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 8, y + 5 + rnd() * 6); ctx.stroke();
    }
    // 눈
    function eye(ex, ey) {
      ctx.fillStyle = '#c4e55a'; ctx.beginPath(); ctx.ellipse(ex, ey, w * 0.062, h * 0.05, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#1a1a20'; ctx.beginPath(); ctx.ellipse(ex, ey, w * 0.016, h * 0.046, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - w * 0.02, ey - h * 0.018, w * 0.012, 0, 7); ctx.fill();
      ctx.strokeStyle = '#3a3a48'; ctx.lineWidth = w * 0.008;
      ctx.beginPath(); ctx.ellipse(ex, ey, w * 0.065, h * 0.052, 0, 0, 7); ctx.stroke();
    }
    eye(cx - w * 0.105, cy - h * 0.02);
    eye(cx + w * 0.105, cy - h * 0.02);
    // 주둥이
    ctx.fillStyle = '#f4f2f6';
    ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.11, w * 0.1, h * 0.075, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f0899f';
    ctx.beginPath(); ctx.moveTo(cx - w * 0.022, cy + h * 0.075); ctx.lineTo(cx + w * 0.022, cy + h * 0.075); ctx.lineTo(cx, cy + h * 0.105); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a4a58'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy + h * 0.105); ctx.lineTo(cx, cy + h * 0.135); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy + h * 0.135); ctx.quadraticCurveTo(cx - w * 0.035, cy + h * 0.165, cx - w * 0.055, cy + h * 0.125); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy + h * 0.135); ctx.quadraticCurveTo(cx + w * 0.035, cy + h * 0.165, cx + w * 0.055, cy + h * 0.125); ctx.stroke();
    // 수염
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3;
    [[-1, 0.09], [-1, 0.125], [-1, 0.16], [1, 0.09], [1, 0.125], [1, 0.16]].forEach(([s, dy]) => {
      ctx.beginPath(); ctx.moveTo(cx + s * w * 0.085, cy + h * dy);
      ctx.quadraticCurveTo(cx + s * w * 0.2, cy + h * (dy - 0.02), cx + s * w * 0.3, cy + h * (dy + (dy > 0.12 ? 0.03 : -0.02))); ctx.stroke();
    });
    addNoise(ctx, w, h, 7, rnd);
  }

  function drawDoc(ctx, w, h, rnd) {
    ctx.fillStyle = '#e6e1d8'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = 'rgba(150,140,125,.18)'; ctx.fillRect(0, (h / 12) * i, w, 3);
    }
    for (let i = 0; i < 60; i++) {
      ctx.strokeStyle = 'rgba(160,150,135,' + (0.1 + rnd() * 0.12) + ')'; ctx.lineWidth = 1.5;
      const y = rnd() * h; ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(w * 0.5, y + (rnd() - 0.5) * 14, w, y); ctx.stroke();
    }
    // 종이
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5); ctx.rotate(-0.035); ctx.translate(-w * 0.5, -h * 0.5);
    ctx.fillStyle = 'rgba(60,50,40,.25)'; rrect(ctx, w * 0.085 + 12, h * 0.075 + 14, w * 0.84, h * 0.85, 12); ctx.fill();
    ctx.fillStyle = '#fdfdfb'; rrect(ctx, w * 0.085, h * 0.075, w * 0.84, h * 0.85, 12); ctx.fill();
    // 제목
    ctx.fillStyle = '#2e3345'; rrect(ctx, w * 0.14, h * 0.13, w * 0.4, h * 0.045, 8); ctx.fill();
    ctx.fillStyle = '#e2574c'; rrect(ctx, w * 0.57, h * 0.13, w * 0.12, h * 0.045, 8); ctx.fill();
    ctx.fillStyle = '#b9bfd0'; rrect(ctx, w * 0.14, h * 0.2, w * 0.54, h * 0.018, 8); ctx.fill();
    // 줄글
    let y = h * 0.27;
    for (let line = 0; line < 11; line++) {
      const isBullet = line % 4 === 0;
      let x0 = w * 0.14;
      if (isBullet) {
        ctx.strokeStyle = '#5b6cff'; ctx.lineWidth = 4;
        rrect(ctx, x0, y - 4, 22, 22, 5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x0 + 5, y + 6); ctx.lineTo(x0 + 10, y + 12); ctx.lineTo(x0 + 18, y + 1); ctx.stroke();
        x0 += 36;
      }
      let x = x0;
      const endX = w * (0.78 + (line % 3 === 0 ? 0.05 : line % 3 === 1 ? -0.02 : 0.02));
      while (x < endX) {
        const seg = 30 + rnd() * 60;
        ctx.strokeStyle = 'rgba(58,64,82,' + (0.7 + rnd() * 0.25) + ')';
        ctx.lineWidth = 4.5; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y + (rnd() - 0.5) * 4);
        ctx.quadraticCurveTo(x + seg / 2, y + (rnd() - 0.5) * 12, Math.min(x + seg, endX), y + (rnd() - 0.5) * 4);
        ctx.stroke();
        x += seg + 10 + rnd() * 8;
      }
      y += h * 0.058;
    }
    // 빨간 동그라미
    ctx.strokeStyle = '#e2574c'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(w * 0.66, h * 0.64, w * 0.09, h * 0.045, -0.08, 0, 7); ctx.stroke();
    // 포스트잇
    ctx.save(); ctx.translate(w * 0.84, h * 0.2); ctx.rotate(0.12);
    ctx.fillStyle = '#ffe37a'; ctx.fillRect(-45, -45, 90, 90);
    ctx.fillStyle = 'rgba(180,140,20,.5)'; ctx.fillRect(-30, -20, 60, 5); ctx.fillRect(-30, -4, 44, 5); ctx.fillRect(-30, 12, 52, 5);
    ctx.restore();
    ctx.restore();
    // 펜
    ctx.save(); ctx.translate(w * 0.68, h * 0.87); ctx.rotate(-0.48);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; rrect(ctx, 4, 8, 230, 22, 10); ctx.fill();
    ctx.fillStyle = '#3a4a8a'; rrect(ctx, 0, 0, 230, 22, 10); ctx.fill();
    ctx.fillStyle = '#d8dce8'; rrect(ctx, 190, 0, 40, 22, 10); ctx.fill();
    ctx.fillStyle = '#1b2440'; ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(-26, 15); ctx.lineTo(0, 20); ctx.fill();
    ctx.restore();
    addNoise(ctx, w, h, 7, rnd);
  }

  function drawNightCity(ctx, w, h, rnd) {
    // 하늘(석양이 남은 밤하늘)
    let g = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    g.addColorStop(0, '#0e1535'); g.addColorStop(0.4, '#1d2760'); g.addColorStop(0.68, '#5a3a86'); g.addColorStop(0.88, '#c96a86'); g.addColorStop(1, '#f2a273');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h * 0.62);

    // 별
    for (let i = 0; i < 180; i++) {
      const x = rnd() * w, y = rnd() * h * 0.42, r = 1 + rnd() * 2.2;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + rnd() * 0.6) + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    // 달
    ctx.fillStyle = 'rgba(255,246,200,.22)'; ctx.beginPath(); ctx.arc(w * 0.2, h * 0.16, w * 0.11, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(w * 0.2, h * 0.16, w * 0.05, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(225,215,170,.5)'; ctx.beginPath(); ctx.arc(w * 0.19, h * 0.15, w * 0.012, 0, 7); ctx.arc(w * 0.215, h * 0.175, w * 0.008, 0, 7); ctx.fill();

    // 도시 스카이라인
    const baseY = h * 0.68;
    let x = -20;
    while (x < w) {
      const bw = w * (0.045 + rnd() * 0.075);
      const bh = h * (0.14 + rnd() * 0.34);
      const top = baseY - bh;
      const shade = 12 + rnd() * 18;
      ctx.fillStyle = 'rgb(' + (shade | 0) + ',' + ((shade + 4) | 0) + ',' + ((shade + 22) | 0) + ')';
      ctx.fillRect(x, top, bw, h - top);
      ctx.fillStyle = 'rgba(255,190,120,.14)'; ctx.fillRect(x, top, bw, 5);
      // 창문
      const cols = Math.max(2, Math.floor(bw / (w * 0.019)));
      const rows = Math.max(2, Math.floor(bh / (h * 0.035)));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (rnd() < 0.38) {
            const wx = x + (c + 0.25) * (bw / cols), wy = top + (r + 0.3) * (bh / rows);
            const ww = (bw / cols) * 0.5, wh = (bh / rows) * 0.42;
            ctx.fillStyle = rnd() > 0.3 ? 'rgba(255,214,102,' + (0.65 + rnd() * 0.35) + ')' : 'rgba(255,160,90,' + (0.5 + rnd() * 0.4) + ')';
            ctx.fillRect(wx, wy, ww, wh);
          }
        }
      }
      // 안테나
      if (rnd() > 0.6) { ctx.fillStyle = '#0d1226'; ctx.fillRect(x + bw / 2, top - h * 0.05, 3, h * 0.05); ctx.fillStyle = '#ff5a5a'; ctx.beginPath(); ctx.arc(x + bw / 2 + 1, top - h * 0.05, 4, 0, 7); ctx.fill(); }
      x += bw + w * 0.004;
    }

    // 강과 반영
    g = ctx.createLinearGradient(0, baseY, 0, h);
    g.addColorStop(0, '#1a2350'); g.addColorStop(0.5, '#27306a'); g.addColorStop(1, '#3b2a5c');
    ctx.fillStyle = g; ctx.fillRect(0, baseY, w, h - baseY);
    for (let i = 0; i < 260; i++) {
      const rx = rnd() * w, ry = baseY + rnd() * (h - baseY);
      const len = w * (0.01 + rnd() * 0.05);
      ctx.fillStyle = rnd() > 0.35 ? 'rgba(255,205,110,' + (0.1 + rnd() * 0.4) + ')' : 'rgba(180,140,255,' + (0.08 + rnd() * 0.25) + ')';
      ctx.fillRect(rx, ry, len, 3);
    }
    // 다리
    ctx.fillStyle = '#0b0f24';
    ctx.fillRect(0, baseY + h * 0.08, w, h * 0.02);
    for (let i = 0; i < 9; i++) ctx.fillRect(w * (0.03 + i * 0.11), baseY + h * 0.08, w * 0.012, h * 0.1);
    addNoise(ctx, w, h, 6, rnd);
  }

  function drawStreetScene(ctx, w, h, rnd) {
    ctx.fillStyle = '#8ec7f0'; ctx.fillRect(0, 0, w, h * 0.2);
    for (let i = 0; i < 4; i++) {
      const cx = rnd() * w, cy = h * (0.03 + rnd() * 0.1);
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.09, h * 0.035, 0, 0, 7); ctx.fill();
    }
    // 건물들
    ctx.fillStyle = '#e9b98c'; ctx.fillRect(0, h * 0.16, w * 0.55, h * 0.66);
    ctx.fillStyle = '#d98f6a'; ctx.fillRect(w * 0.55, h * 0.1, w * 0.45, h * 0.72);
    ctx.fillStyle = '#c97a55'; ctx.fillRect(w * 0.55, h * 0.1, w * 0.45, h * 0.08);
    // 차양
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#e84545';
      ctx.fillRect(w * 0.03 + i * w * 0.052, h * 0.3, w * 0.052, h * 0.09);
    }
    // 창문
    ctx.fillStyle = '#9ed8e8'; rrect(ctx, w * 0.08, h * 0.46, w * 0.38, h * 0.28, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(w * 0.1, h * 0.49, w * 0.12, h * 0.05);
    ctx.strokeStyle = '#6b4a35'; ctx.lineWidth = 12; ctx.strokeRect(w * 0.08, h * 0.46, w * 0.38, h * 0.28);
    // 문·간판
    ctx.fillStyle = '#6b4a35'; rrect(ctx, w * 0.6, h * 0.44, w * 0.16, h * 0.38, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; rrect(ctx, w * 0.58, h * 0.34, w * 0.22, h * 0.075, 10); ctx.fill();
    ctx.fillStyle = '#7a4424';
    for (let i = 0; i < 4; i++) ctx.fillRect(w * (0.61 + i * 0.045), h * 0.36, w * 0.03, h * 0.028);
    // 길
    ctx.fillStyle = '#c9b9a8'; ctx.fillRect(0, h * 0.82, w, h * 0.18);
    for (let i = 0; i < 30; i++) { ctx.fillStyle = 'rgba(120,105,90,.3)'; ctx.beginPath(); ctx.ellipse(rnd() * w, h * (0.84 + rnd() * 0.14), 12 + rnd() * 24, 5 + rnd() * 8, 0, 0, 7); ctx.fill(); }
    // 테이블·의자·화분
    ctx.fillStyle = '#7a4f2c'; rrect(ctx, w * 0.1, h * 0.72, w * 0.16, h * 0.03, 10); ctx.fill(); ctx.fillRect(w * 0.17, h * 0.74, w * 0.02, h * 0.1);
    ctx.fillStyle = '#5f8f4a'; ctx.beginPath(); ctx.arc(w * 0.47, h * 0.78, w * 0.05, 0, 7); ctx.fill();
    ctx.fillStyle = '#b5653f'; ctx.fillRect(w * 0.445, h * 0.81, w * 0.05, h * 0.07);
    ctx.fillStyle = '#f0a53a'; ctx.beginPath(); ctx.arc(w * 0.3, h * 0.8, w * 0.03, 0, 7); ctx.fill();
  }

  function drawBlurred(ctx, w, h, rnd, sceneFn) {
    const tmp = createCanvas(w, h);
    const tctx = tmp.getContext('2d');
    sceneFn(tctx, w, h, rnd);
    addNoise(tctx, w, h, 6, rnd);
    if ('filter' in ctx) {
      ctx.filter = 'blur(' + Math.round(w * 0.011) + 'px)';
      ctx.drawImage(tmp, 0, 0);
      ctx.filter = 'none';
    } else {
      // 낮은 해상도로 줄였다가 다시 늘려 흐리게
      const tiny = createCanvas(24, 18);
      tiny.getContext('2d').drawImage(tmp, 0, 0, 24, 18);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(tiny, 0, 0, 24, 18, 0, 0, w, h);
    }
  }

  function drawBlurSea(ctx, w, h, rnd) {
    drawBlurred(ctx, w, h, mulberry32(4242), (c, ww, hh, r) => drawBeach(c, ww, hh, r));
  }
  function drawBlurStreet(ctx, w, h, rnd) {
    drawBlurred(ctx, w, h, mulberry32(9191), (c, ww, hh, r) => drawStreetScene(c, ww, hh, r));
  }

  function drawDark(ctx, w, h, rnd) {
    ctx.fillStyle = '#05070d'; ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, h * 0.5, 0, h);
    g.addColorStop(0, '#070a14'); g.addColorStop(1, '#0c1020');
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.5, w, h * 0.5);
    // 희미한 실루엣
    ctx.fillStyle = '#0d111c';
    for (let i = 0; i < 8; i++) {
      const bw = w * (0.06 + rnd() * 0.08), bh = h * (0.12 + rnd() * 0.24);
      ctx.fillRect(i * w * 0.13, h * 0.7 - bh, bw, bh + h * 0.2);
    }
    ctx.fillStyle = '#23242b'; ctx.beginPath(); ctx.arc(w * 0.75, h * 0.2, w * 0.04, 0, 7); ctx.fill();
    for (let i = 0; i < 12; i++) { ctx.fillStyle = 'rgba(90,90,110,.5)'; ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h * 0.4, 1.5, 0, 7); ctx.fill(); }
    addNoise(ctx, w, h, 3, rnd);
  }

  function drawBlocks(ctx, w, h, rnd) {
    let g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#eef5ef'); g.addColorStop(1, '#dcebe1');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(90,110,95,.18)'; ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.86, w * 0.34, h * 0.06, 0, 0, 7); ctx.fill();
    const colors = ['#ff6a5e', '#ffc53d', '#4d8dff', '#33c08c', '#a26bff', '#ff9a3d'];
    const specs = [
      [0.3, 0.68, 0.24, 0.17, 0], [0.44, 0.51, 0.2, 0.17, 1], [0.24, 0.5, 0.14, 0.14, 2],
      [0.56, 0.66, 0.22, 0.19, 3], [0.42, 0.33, 0.16, 0.15, 4], [0.68, 0.44, 0.15, 0.15, 5],
      [0.16, 0.36, 0.11, 0.11, 1]
    ];
    for (const [fx, fy, fw, fh, ci] of specs) {
      const x = fx * w, y = fy * h, bw = fw * w, bh = fh * h;
      ctx.fillStyle = 'rgba(40,60,45,.18)'; rrect(ctx, x + 6, y + 10, bw, bh, 16); ctx.fill();
      ctx.fillStyle = colors[ci]; rrect(ctx, x, y, bw, bh, 16); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rrect(ctx, x + 8, y + 8, bw - 16, bh * 0.28, 10); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.arc(x + bw * 0.5, y + bh * 0.55, Math.min(bw, bh) * 0.22, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(x + bw * 0.5, y + bh * 0.55, Math.min(bw, bh) * 0.12, 0, 7); ctx.fill();
    }
    // 나무 링 장난감
    ctx.strokeStyle = '#d9a05c'; ctx.lineWidth = 14;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(w * 0.8, h * 0.72 - i * 16, w * (0.09 - i * 0.02), h * 0.028, 0, 0, 7); ctx.stroke(); }
    ctx.fillStyle = '#8a5a2c'; ctx.fillRect(w * 0.8 - 7, h * 0.45, 14, h * 0.26);
    addNoise(ctx, w, h, 7, rnd);
  }

  /* -------------------- 샘플 목록 -------------------- */
  const SPECS = [
    { name: 'IMG_20261218_1241.jpg', date: [2026, 11, 18, 12, 41], seed: 101, scene: drawPizza },
    { name: 'IMG_20261218_1312.jpg', date: [2026, 11, 18, 13, 12], seed: 102, scene: drawRamen },
    { name: 'IMG_20261217_1508.jpg', date: [2026, 11, 17, 15, 8], seed: 103, scene: drawBeach },
    { name: 'IMG_20261217_1611.jpg', date: [2026, 11, 17, 16, 11], seed: 104, scene: drawMountain },
    { name: 'IMG_20261217_1509.jpg', date: [2026, 11, 17, 15, 9], seed: 103, scene: drawBeach, dup: true, quality: 0.62 },
    { name: 'IMG_20261216_1002.jpg', date: [2026, 11, 16, 10, 2], seed: 105, scene: (c, w, h, r) => drawSelfie(c, w, h, r, 0) },
    { name: 'IMG_20261216_1857.jpg', date: [2026, 11, 16, 18, 57], seed: 106, scene: (c, w, h, r) => drawSelfie(c, w, h, r, 1) },
    { name: 'IMG_20261216_1421.jpg', date: [2026, 11, 16, 14, 21], seed: 107, scene: drawDog },
    { name: 'IMG_20261215_1130.jpg', date: [2026, 11, 15, 11, 30], seed: 108, scene: drawCat },
    { name: 'IMG_20261215_0935.jpg', date: [2026, 11, 15, 9, 35], seed: 109, scene: drawDoc },
    { name: 'IMG_20261215_2104.jpg', date: [2026, 11, 15, 21, 4], seed: 110, scene: drawNightCity },
    { name: 'IMG_20261214_1648.jpg', date: [2026, 11, 14, 16, 48], seed: 111, scene: drawBlurSea, quality: 0.86 },
    { name: 'IMG_20261214_1752.jpg', date: [2026, 11, 14, 17, 52], seed: 112, scene: drawBlurStreet, quality: 0.86 },
    { name: 'IMG_20261214_2318.jpg', date: [2026, 11, 14, 23, 18], seed: 113, scene: drawDark, quality: 0.86 },
    { name: 'IMG_20261213_1107.jpg', date: [2026, 11, 13, 11, 7], seed: 114, scene: drawBlocks }
  ];

  function renderScene(spec) {
    const rnd = mulberry32(spec.seed * 7919 + 13);
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    spec.scene(ctx, W, H, rnd);
    if (spec.dup) {
      const out = createCanvas(W, H);
      const octx = out.getContext('2d');
      octx.fillStyle = '#ffffff'; octx.fillRect(0, 0, W, H);
      octx.globalAlpha = 0.965;
      octx.drawImage(c, 5, 3);
      octx.globalAlpha = 1;
      octx.fillStyle = 'rgba(255,244,214,.10)';
      octx.fillRect(0, 0, W, H);
      return out;
    }
    return c;
  }

  async function generate() {
    const files = [];
    for (const spec of SPECS) {
      const canvas = renderScene(spec);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', spec.quality || 0.9));
      const d = spec.date;
      const dt = new Date(d[0], d[1], d[2], d[3], d[4], 0);
      files.push(new File([blob], spec.name, { type: 'image/jpeg', lastModified: dt.getTime() }));
    }
    return files;
  }

  global.SamplePhotos = { generate };
})(window);
