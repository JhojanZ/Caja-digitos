/* ═══════════════════════════════════════════════════
   truck.js  —  Camión contenedor
   
   El camión es un contenedor de física real:
   paredes estáticas izquierda/derecha + suelo.
   Las cajas entran por la parte superior (abierta)
   y el jugador puede sacarlas arrastrando hacia arriba.

   HUD transparente encima del camión muestra
   Objetivo / En camión. Botón 👁 para ocultarlo.
   ═══════════════════════════════════════════════════ */

'use strict';

var Truck = (function () {

  // ── Geometría (calculada al init) ──
  var ix, iy, iw, ih;         // interior: x, y, width, height
  var WALL_T   = 22;          // grosor de pared física/visual
  var CAB_W, CAB_H;           // cabina
  var WHEEL_R;

  // ── Cuerpos físicos del camión ──
  var bodyLeft, bodyRight, bodyFloor;

  // ── Estado ──
  var target     = 0;
  var state      = 'idle';    // idle | exiting | entering
  var animDX     = 0;         // desplazamiento animación
  var animVX     = 0;
  var onComplete = null;
  var particles  = [];

  // ── HUD toggle ──
  var hudVisible = true;

  // ── Botón toggle HUD: rect en canvas ──
  var toggleBtn  = { x: 0, y: 0, w: 36, h: 24 };

  // ═══ INICIALIZACIÓN ═══

  function init(interiorX, interiorY, interiorW, interiorH) {
    ix = interiorX;
    iy = interiorY;
    iw = interiorW;
    ih = interiorH;

    CAB_W  = Math.round(iw * 0.11);
    CAB_H  = Math.round(ih * 0.55);
    WHEEL_R = Math.round((ih + WALL_T) * 0.048);
    WHEEL_R = Math.max(WHEEL_R, 14);

    _createBodies(0);

    // Posición del botón toggle (esquina superior derecha del camión)
    toggleBtn.x = ix + iw + CAB_W + WALL_T - 42;
    toggleBtn.y = iy - WALL_T - 30;
    toggleBtn.w = 36;
    toggleBtn.h = 24;
  }

  function _createBodies(dx) {
    // Eliminar cuerpos anteriores si existen
    if (bodyLeft)  Matter.Composite.remove(PhysicsEngine.world, bodyLeft);
    if (bodyRight) Matter.Composite.remove(PhysicsEngine.world, bodyRight);
    if (bodyFloor) Matter.Composite.remove(PhysicsEngine.world, bodyFloor);

    var x = ix + dx;
    var opts = { isStatic: true, label: 'truckWall', friction: 0.9, restitution: 0.2, frictionStatic: 1 };

    bodyLeft  = Matter.Bodies.rectangle(
      x - WALL_T / 2,
      iy + ih / 2,
      WALL_T, ih + WALL_T,
      opts
    );
    bodyRight = Matter.Bodies.rectangle(
      x + iw + WALL_T / 2,
      iy + ih / 2,
      WALL_T, ih + WALL_T,
      opts
    );
    bodyFloor = Matter.Bodies.rectangle(
      x + iw / 2,
      iy + ih + WALL_T / 2,
      iw + WALL_T * 2, WALL_T,
      opts
    );

    Matter.Composite.add(PhysicsEngine.world, [bodyLeft, bodyRight, bodyFloor]);
  }

  // ═══ CONTROL ═══

  function setTarget(t) {
    target   = t;
    state    = 'idle';
    animDX   = 0;
    animVX   = 0;
    particles = [];
  }

  function startExit(callback) {
    state      = 'exiting';
    animVX     = 2;
    onComplete = callback;
    _spawnParticles();
  }

  function toggleHud() {
    hudVisible = !hudVisible;
  }

  // Hit-test del botón toggle (coordenadas canvas)
  function hitToggle(mx, my) {
    return mx >= toggleBtn.x && mx <= toggleBtn.x + toggleBtn.w &&
           my >= toggleBtn.y && my <= toggleBtn.y + toggleBtn.h;
  }

  // ── Devuelve la suma de cajas dentro del interior ──
  function currentSum() {
    return BoxManager.sumInsideRect(ix + animDX, iy, iw, ih);
  }

  // ═══ UPDATE ═══

  function _spawnParticles() {
    var cols = ['#FAC775','#C0DD97','#85B7EB','#F09595','#9FE1CB','#ffffff'];
    for (var i = 0; i < 40; i++) {
      particles.push({
        x: ix + animDX + Math.random() * iw,
        y: iy + Math.random() * ih,
        vx: (Math.random() - 0.5) * 7,
        vy: -(Math.random() * 8 + 2),
        r: Math.random() * 7 + 3,
        col: cols[i % cols.length],
        life: 1
      });
    }
  }

  function update() {
    // Partículas
    particles = particles.filter(function (p) {
      p.x   += p.vx;
      p.y   += p.vy;
      p.vy  += 0.3;
      p.life -= 0.022;
      return p.life > 0;
    });

    if (state === 'exiting') {
      animVX  += 1.8;
      animDX  += animVX;

      // Mover cuerpos físicos con el camión
      if (bodyLeft && bodyRight && bodyFloor) {
        Matter.Body.setPosition(bodyLeft,  { x: ix + animDX - WALL_T / 2,           y: iy + ih / 2    });
        Matter.Body.setPosition(bodyRight, { x: ix + animDX + iw + WALL_T / 2,      y: iy + ih / 2    });
        Matter.Body.setPosition(bodyFloor, { x: ix + animDX + iw / 2,               y: iy + ih + WALL_T / 2 });
      }

      if (animDX > window.innerWidth + 200) {
        // Fuera de pantalla → callback, luego volver a entrar
        state   = 'entering';
        animDX  = -(window.innerWidth + iw + 400);
        animVX  = 0;
        _createBodies(animDX);   // recrear paredes en posición inicial izquierda
        if (onComplete) { onComplete(); onComplete = null; }
      }
    }

    if (state === 'entering') {
      // Ease hacia animDX = 0
      var target0 = 0;
      animDX += (target0 - animDX) * 0.09;

      if (bodyLeft && bodyRight && bodyFloor) {
        Matter.Body.setPosition(bodyLeft,  { x: ix + animDX - WALL_T / 2,           y: iy + ih / 2    });
        Matter.Body.setPosition(bodyRight, { x: ix + animDX + iw + WALL_T / 2,      y: iy + ih / 2    });
        Matter.Body.setPosition(bodyFloor, { x: ix + animDX + iw / 2,               y: iy + ih + WALL_T / 2 });
      }

      if (Math.abs(animDX) < 1.5) {
        animDX = 0;
        state  = 'idle';
        _createBodies(0);
      }
    }
  }

  // ═══ RENDER ═══

  function draw(ctx, score) {
    var dx  = animDX;
    var tx  = ix + dx;          // x del interior izquierdo
    var ty  = iy;
    var tw  = iw;
    var th  = ih;
    var wt  = WALL_T;

    var cabX = tx + tw + wt;    // X de la cabina (derecha del tráiler)
    var wfY  = ty + th + wt;    // Y de la parte baja del camión (para ruedas)

    // Partículas de celebración
    particles.forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle   = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // ── 1. Zona de entrada (guía punteada, solo cuando idle) ──
    if (state === 'idle') {
      ctx.save();
      ctx.strokeStyle = 'rgba(99,153,34,0.5)';
      ctx.fillStyle   = 'rgba(99,153,34,0.04)';
      ctx.lineWidth   = 2.5;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.roundRect(tx + 8, ty + 8, tw - 16, th - 16, 8);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // ── 2. Tráiler — paredes con semi-transparencia ──
    ctx.save();
    ctx.shadowColor   = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur    = 18;
    ctx.shadowOffsetY = 6;

    // Pared izquierda
    ctx.fillStyle   = 'rgba(200,195,180,0.82)';
    ctx.strokeStyle = '#5a5850';
    ctx.lineWidth   = 2;
    ctx.beginPath();
    ctx.roundRect(tx - wt, ty - wt / 2, wt, th + wt, 6);
    ctx.fill(); ctx.stroke();

    // Pared derecha (hacia la cabina)
    ctx.beginPath();
    ctx.roundRect(tx + tw, ty - wt / 8, wt, th + wt, 6);
    ctx.fill(); ctx.stroke();

    // Suelo del tráiler
    ctx.beginPath();
    ctx.roundRect(tx - wt, ty + th, tw + wt * 2, wt, 6);
    ctx.fill(); ctx.stroke();

    /*  
    // Techo del tráiler (cerrado)
    ctx.beginPath();
    ctx.roundRect(tx - wt, ty - wt, tw + wt * 2, wt, 6);
    ctx.fill(); ctx.stroke();
    */

    ctx.restore();


    // Rayas decorativas del tráiler
    ctx.save();
    ctx.strokeStyle = 'rgba(160,155,140,0.35)';
    ctx.lineWidth   = 1;
    var stripeStep = Math.round(tw / 12);
    for (var sx = tx + stripeStep; sx < tx + tw; sx += stripeStep) {
      ctx.beginPath();
      ctx.moveTo(sx, ty - wt + 3);
      ctx.lineTo(sx, ty + th + wt - 3);
      ctx.stroke();
    }
    ctx.restore();

    // ── 3. Cabina ──
    var cabH = Math.round(th * 0.62);
    ctx.save();
    ctx.shadowColor   = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur    = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle   = '#c0bc9c';
    ctx.strokeStyle = '#5a5850';
    ctx.lineWidth   = 2.5;
    ctx.beginPath();
    ctx.roundRect(cabX, ty + th - cabH + wt / 2, CAB_W, cabH + wt / 2, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Ventana cabina
    var winY = ty + th - cabH + wt + 6;
    var winH = Math.round(cabH * 0.38);
    ctx.fillStyle   = '#5b98d4';
    ctx.strokeStyle = '#1a4a80';
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.roundRect(cabX + 6, winY, CAB_W - 14, winH, 6);
    ctx.fill();
    ctx.stroke();

    // Reflejo ventana
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.roundRect(cabX + 8, winY + 4, CAB_W - 26, winH * 0.38, 4);
    ctx.fill();

    // Faro delantero
    ctx.fillStyle   = '#FAC775';
    ctx.strokeStyle = '#AA7010';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.roundRect(cabX + CAB_W - 8, ty + th - 30, 10, 18, 4);
    ctx.fill(); ctx.stroke();

    // Parachoques
    ctx.fillStyle   = '#888780';
    ctx.strokeStyle = '#444';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.roundRect(cabX + CAB_W - 4, ty + th - 10, 10, 12, 3);
    ctx.fill(); ctx.stroke();

    // ── 4. Ruedas ──
    var wr = WHEEL_R;
    var wy = wfY + wr - 2;
    var wheelXs = [
      tx + tw * 0.15,
      tx + tw * 0.42,
      tx + tw * 0.72,
      cabX + CAB_W * 0.45
    ];

    wheelXs.forEach(function (wx) {
      ctx.save();
      ctx.shadowColor   = 'rgba(0,0,0,0.3)';
      ctx.shadowBlur    = 6;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle     = '#252522';
      ctx.strokeStyle   = '#111';
      ctx.lineWidth     = 1.5;
      ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#777570'; ctx.beginPath(); ctx.arc(wx, wy, wr * 0.54, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ccc';    ctx.beginPath(); ctx.arc(wx, wy, wr * 0.22, 0, Math.PI * 2); ctx.fill();
    });

    // ── 5. HUD encima del camión ──
    if (hudVisible) {
      _drawHUD(ctx, tx, ty, tw, th, score);
    }

    // ── 6. Botón toggle HUD ──
    _drawToggleBtn(ctx, dx);
  }

  function _drawHUD(ctx, tx, ty, tw, th, score) {
    var sum = BoxManager.sumInsideRect(tx - ix + ix + animDX, iy, iw, ih);
    // Recalcular usando la posición real del interior
    sum = BoxManager.sumInsideRect(ix + animDX, iy, iw, ih);

    var panW = Math.min(tw * 0.5, 280);
    var panH = 100;
    var panX = tx + (tw - panW) / 2;
    var panY = ty + th / 2 - panH / 2;

    // Panel semi-transparente
    ctx.save();
    ctx.fillStyle   = 'rgba(10, 30, 55, 0.72)';
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.roundRect(panX, panY, panW, panH, 14);
    ctx.fill();
    ctx.stroke();

    // Objetivo
    ctx.fillStyle    = 'rgba(255,199,117,0.9)';
    ctx.font         = 'bold 13px "Segoe UI",Arial,sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('OBJETIVO', panX + panW / 2, panY + 12);

    ctx.fillStyle = 'white';
    ctx.font      = 'bold 30px "Segoe UI",Arial,sans-serif';
    ctx.fillText(String(target), panX + panW / 2, panY + 30);

    // Línea divisoria
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(panX + 14, panY + 66);
    ctx.lineTo(panX + panW - 14, panY + 66);
    ctx.stroke();

    // En camión
    ctx.fillStyle = sum === target ? 'rgba(160,225,100,0.95)' :
                    sum  >  target ? 'rgba(245,100,100,0.95)' :
                                     'rgba(180,220,255,0.85)';
    ctx.font      = 'bold 13px "Segoe UI",Arial,sans-serif';
    ctx.fillText('EN CAMIÓN', panX + panW / 2, panY + 70);

    ctx.font      = 'bold 14px "Segoe UI",Arial,sans-serif';
    ctx.fillText(String(sum), panX + panW / 2 + 40, panY + 70);

    ctx.restore();
  }

  function _drawToggleBtn(ctx, dx) {
    var bx = toggleBtn.x;  // posición fija (no se mueve con el tráiler)
    var by = toggleBtn.y;
    var bw = toggleBtn.w;
    var bh = toggleBtn.h;

    ctx.save();
    ctx.fillStyle   = 'rgba(10,30,55,0.72)';
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle    = hudVisible ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.35)';
    ctx.font         = '14px sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hudVisible ? '👁' : '🚫', bx + bw / 2, by + bh / 2);
    ctx.restore();
  }

  // ─── API pública ───
  return {
    init:       init,
    setTarget:  setTarget,
    startExit:  startExit,
    update:     update,
    draw:       draw,
    toggleHud:  toggleHud,
    hitToggle:  hitToggle,
    currentSum: currentSum,
    get state()  { return state;  },
    get target() { return target; },
    get ix()     { return ix;     },
    get iy()     { return iy;     },
    get iw()     { return iw;     },
    get ih()     { return ih;     },
    get animDX() { return animDX; }
  };
})();
