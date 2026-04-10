/* ═══════════════════════════════════════════════════
   game.js  —  Módulo principal
   Fullscreen canvas, botones en canvas, bucle.
   ═══════════════════════════════════════════════════ */

'use strict';

var game = (function () {

  var canvas, ctx, W, H;
  var initialized = false;

  var TUBE_CFGS = [
    { value: 100, fill: '#FBE9C5', border: '#BA7517', btnFill: '#9E5F09', label: '100' },
    { value:  10, fill: '#D8F0C2', border: '#3B6D11', btnFill: '#2B5209', label:  '10' },
    { value:   1, fill: '#D5E9F9', border: '#185FA5', btnFill: '#0D3E75', label:   '1' }
  ];

  var tubes      = [];
  var clickZones = [];
  var mousePos   = { x: -9999, y: -9999 };
  var clouds     = [];

  var score     = 0;
  var gameState = 'playing';
  var prevSum   = -1;

  // ═══ INIT ═══

  function init() {
    canvas = document.getElementById('gameCanvas');
    ctx    = canvas.getContext('2d');
    _resize();
    window.addEventListener('resize', _resize);
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      mousePos.x = (e.clientX - r.left) * (W / r.width);
      mousePos.y = (e.clientY - r.top)  * (H / r.height);
    });
    canvas.addEventListener('click', _onClick);
    canvas.addEventListener('touchend', function (e) {
      e.preventDefault();
      var t = e.changedTouches[0];
      var r = canvas.getBoundingClientRect();
      _handleClick(
        (t.clientX - r.left) * (W / r.width),
        (t.clientY - r.top)  * (H / r.height)
      );
    }, { passive: false });
    requestAnimationFrame(_loop);
  }

  // ═══ RESIZE ═══

  function _resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width  = W;
    canvas.height = H;
    _buildLayout();
  }

  function _buildLayout() {
    // Tubos: zona izquierda ~38%
    var zoneW   = W * 0.38;
    var slot    = zoneW / 3;
    var tubeW   = Math.min(slot * 0.70, 120);
    var tubeTop = H * 0.04;
    var tubeBot = H * 0.40;
    var tubeH   = tubeBot - tubeTop;
    var btnH    = Math.max(tubeH * 0.14, 48);

    tubes = TUBE_CFGS.map(function (cfg, i) {
      var cx = slot * i + slot / 2;
      var bx = cx - tubeW / 2 + 5;
      var by = tubeTop + tubeH - btnH - 6;
      return {
        cfg: cfg, value: cfg.value,
        cx: cx, top: tubeTop, width: tubeW, height: tubeH,
        spawnY: tubeBot + 32,
        btn: { x: bx, y: by, w: tubeW - 10, h: btnH }
      };
    });

    // Camión: zona derecha (~42% → 97%)
    var tIX = W * 0.42;
    var tIY = H * 0.45;
    var tIW = W * 0.545;
    var tIH = H * 0.4;

    if (!initialized) {
      PhysicsEngine.init(canvas, W, H);
      Truck.init(tIX, tIY, tIW, tIH);
      initialized = true;
      _newRound();
    } else {
      PhysicsEngine.setWorldSize(W, H);
      Truck.init(tIX, tIY, tIW, tIH);
    }

    // Nubes decorativas
    clouds = [];
    var nc = Math.ceil(W / 260);
    for (var i = 0; i < nc; i++) {
      clouds.push({
        x: (i + 0.2 + Math.random() * 0.6) * 260,
        y: H * (0.04 + Math.random() * 0.1),
        s: 0.55 + Math.random() * 0.65,
        sp: 0.1 + Math.random() * 0.18
      });
    }
  }

  // ═══ RONDA ═══

  function _newRound() {
    BoxManager.clearAll();
    Truck.setTarget(Math.floor(Math.random() * 999) + 1);
    gameState = 'playing';
    prevSum   = -1;
  }

  function _spawnBox(value) {
    if (gameState !== 'playing' || Truck.state !== 'idle') return;
    var tube = null;
    for (var i = 0; i < tubes.length; i++) {
      if (tubes[i].value === value) { tube = tubes[i]; break; }
    }
    if (tube) BoxManager.spawn(value, tube.cx, tube.spawnY);
  }

  // ═══ CLICKS ═══

  function _onClick(e) {
    var r = canvas.getBoundingClientRect();
    _handleClick(
      (e.clientX - r.left) * (W / r.width),
      (e.clientY - r.top)  * (H / r.height)
    );
  }

  function _handleClick(mx, my) {
    // Toggle HUD del camión (prioridad)
    if (Truck.hitToggle(mx, my)) { Truck.toggleHud(); return; }
    // Zonas registradas
    for (var i = 0; i < clickZones.length; i++) {
      var z = clickZones[i];
      if (mx >= z.x && mx <= z.x + z.w && my >= z.y && my <= z.y + z.h) {
        z.fn(); return;
      }
    }
  }

  function _hov(z) {
    return mousePos.x >= z.x && mousePos.x <= z.x + z.w &&
           mousePos.y >= z.y && mousePos.y <= z.y + z.h;
  }

  // ═══ RENDER HELPERS ═══

  function _rrect(x, y, w, h, r, fill, stroke, lw) {
    ctx.fillStyle   = fill   || 'transparent';
    ctx.strokeStyle = stroke || 'transparent';
    ctx.lineWidth   = lw || 1;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    if (fill)   ctx.fill();
    if (stroke) ctx.stroke();
  }

  function _txt(text, x, y, size, color, align) {
    ctx.fillStyle    = color;
    ctx.font         = 'bold ' + size + 'px "Segoe UI",Arial,sans-serif';
    ctx.textAlign    = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  function _bright(hex) {
    return hex.replace(/[\da-f]{2}/gi, function (c) {
      return Math.min(255, parseInt(c,16) + 28).toString(16).padStart(2,'0');
    });
  }

  // ═══ DRAW BACKGROUND ═══

  function _drawBg() {
    ctx.fillStyle = '#7bbde8';
    ctx.fillRect(0, 0, W, H);

    clouds.forEach(function (c) {
      c.x = (c.x + c.sp) % (W + 240);
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.s, c.s);
      ctx.fillStyle = 'rgba(255,255,255,0.76)';
      ctx.beginPath();
      ctx.arc( 0,  0, 28,0,Math.PI*2); ctx.arc(38,-8,22,0,Math.PI*2);
      ctx.arc(66,  2, 24,0,Math.PI*2); ctx.arc(42,18,20,0,Math.PI*2);
      ctx.arc(14, 18, 22,0,Math.PI*2);
      ctx.fill();
      ctx.restore();
    });

    var gy = H * 0.87;
    ctx.fillStyle = '#68a82a'; ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = '#4a8a18'; ctx.fillRect(0, gy, W, 7);

    // Asfalto bajo el camión
    ctx.fillStyle = '#6c6c62';
    ctx.fillRect(W * 0.40, gy + 7, W, H - gy - 7);
    ctx.strokeStyle = '#aaa898'; ctx.lineWidth = 3;
    ctx.setLineDash([30, 22]);
    var ay = gy + 7 + (H - gy - 7) * 0.55;
    ctx.beginPath(); ctx.moveTo(W * 0.40, ay); ctx.lineTo(W, ay); ctx.stroke();
    ctx.setLineDash([]);
  }

  // ═══ DRAW TUBES ═══

  function _drawTubes() {
    // Reconstruir click zones (tubos + reset)
    clickZones = [];

    tubes.forEach(function (tube) {
      var cfg = tube.cfg;
      var btn = tube.btn;
      var x   = tube.cx - tube.width / 2;
      var y   = tube.top;
      var tw  = tube.width;
      var th  = tube.height;
      var hov = _hov(btn);

      if (hov) canvas.style.cursor = 'pointer';

      // Cuerpo tubo
      ctx.save();
      ctx.shadowColor='rgba(0,0,0,0.22)'; ctx.shadowBlur=12; ctx.shadowOffsetY=4;
      _rrect(x, y, tw, th, 14, cfg.fill, cfg.border, 3);
      ctx.restore();

      // Reflejo
      ctx.fillStyle = 'rgba(255,255,255,0.26)';
      ctx.beginPath(); ctx.roundRect(x+6, y+12, 9, th-28, 5); ctx.fill();

      // Valor (grande, en la parte central del tubo)
      var fSz = Math.round(tw * 0.45);
      _txt(cfg.label, tube.cx, y + (th - btn.h) * 0.42, fSz, cfg.border);

      // ── Botón SACAR dentro del tubo ──
      ctx.save();
      if (hov) { ctx.shadowColor='rgba(0,0,0,0.38)'; ctx.shadowBlur=8; ctx.shadowOffsetY=2; }
      _rrect(btn.x, btn.y, btn.w, btn.h, 9,
             hov ? _bright(cfg.btnFill) : cfg.btnFill,
             'rgba(255,255,255,0.2)', 1.5);
      ctx.restore();
      _txt('▼  SACAR', tube.cx, btn.y + btn.h/2, Math.round(btn.h*0.33), 'rgba(255,255,255,0.9)');

      // Labio/boca del tubo
      _rrect(x-5, y+th-8, tw+10, 13, 5, cfg.border, 'rgba(0,0,0,0.1)', 1);

      // Registrar click
      var val = tube.value;
      clickZones.push({ x: btn.x, y: btn.y, w: btn.w, h: btn.h,
        fn: function () { _spawnBox(val); } });
    });

    // Botón reiniciar (superior derecha)
    var rx = W*0.7, ry = H*0.02, rw = 120, rh = 34;
    var rhov = _hov({ x:rx, y:ry, w:rw, h:rh });
    if (rhov) canvas.style.cursor = 'pointer';
    ctx.save();
    if (rhov) { ctx.shadowColor='rgba(0,0,0,0.3)'; ctx.shadowBlur=6; }
    _rrect(rx, ry, rw, rh, 8,
           rhov ? 'rgba(185,28,28,0.9)' : 'rgba(110,18,18,0.75)',
           'rgba(255,255,255,0.15)', 1);
    ctx.restore();
    _txt('↺  Reiniciar', rx + rw/2, ry + rh/2 + 1, 13, 'rgba(255,255,255,0.9)');
    clickZones.push({ x:rx, y:ry, w:rw, h:rh, fn: _newRound });

    if (!rhov && !tubes.some(function(t){return _hov(t.btn);})) {
      canvas.style.cursor = 'default';
    }
  }

  // ═══ DRAW UI ═══

  function _drawUI() {
    var sum = Truck.currentSum();
    var tgt = Truck.target;

    // Barra de progreso (arriba)
    var pct = tgt > 0 ? Math.min(sum / tgt, 1) : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0,0,W,7);
    ctx.fillStyle = sum > tgt ? '#e04040' : sum === tgt ? '#50d030' : '#50a8e0';
    ctx.fillRect(0,0,W*pct,7);

    // Banner de estado
    if (gameState === 'overflow') {
      _banner('¡Demasiado! Saca cajas para bajar la suma  ·  objetivo: ' + tgt + '  ·  en camión: ' + sum, '#a01818');
    } else if (gameState === 'success') {
      _banner('¡Perfecto! 🎉  ' + tgt + ' exacto — camión en camino...', '#1a7020');
    }

    // Marcador esquina superior derecha
    var px = W-130, py = 12;
    _rrect(px, py, 118, 44, 10, 'rgba(10,20,50,0.75)', 'rgba(255,255,255,0.1)', 1);
    _txt('CAMIONES',  px+59, py+14, 10, '#FAC775');
    _txt(String(score), px+59, py+33, 19, 'white');
  }

  function _banner(msg, color) {
    var bw = Math.min(W*0.74, 800), bh = 48;
    var bx = (W-bw)/2, by = 12;
    ctx.save();
    ctx.fillStyle = color + 'dd';
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill(); ctx.stroke();
    ctx.restore();
    _txt(msg, W/2, by+bh/2+1, Math.round(Math.min(H*0.022, 17)), 'white');
  }

  // ═══ LÓGICA ═══

  function _gameLogic() {
    if (Truck.state !== 'idle') return;
    var sum = Truck.currentSum();
    if (sum === prevSum) return;
    prevSum = sum;

    if (sum === Truck.target && gameState === 'playing') {
      gameState = 'success';
      score++;
      setTimeout(function () {
        if (Truck.state !== 'idle') return;
        BoxManager.launchInsideRect(Truck.ix + Truck.animDX, Truck.iy, Truck.iw, Truck.ih, 22);
        Truck.startExit(function () { _newRound(); });
      }, 500);

    } else if (sum > Truck.target && gameState === 'playing') {
      gameState = 'overflow';
    } else if (sum <= Truck.target && gameState === 'overflow') {
      gameState = 'playing';
    }
  }

  // ═══ LOOP ═══

  function _loop() {
    ctx.clearRect(0, 0, W, H);
    _drawBg();
    BoxManager.draw(ctx);      // cajas debajo de paredes del camión
    Truck.update();
    Truck.draw(ctx, score);    // camión (paredes semitransparentes + HUD)
    _drawTubes();              // tubos encima de todo en zona izquierda
    _drawUI();                 // marcadores, banners
    _gameLogic();
    requestAnimationFrame(_loop);
  }

  return { init: init };
})();

window.addEventListener('load', function () { game.init(); });
