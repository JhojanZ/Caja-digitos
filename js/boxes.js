/* ═══════════════════════════════════════════════════
   boxes.js  —  Cajas físicas
   Spawn, renderizado y limpieza de cajas.
   Las cajas son cuerpos reales de Matter.js;
   el jugador puede arrastrarlas dentro y fuera del camión.
   ═══════════════════════════════════════════════════ */

'use strict';

var BoxManager = (function () {

  // Configuración por valor
  var CFG = {
    100: { size: 150, fill: '#FAEEDA', border: '#BA7517', text: '#6B3A0A', fontSize: 22 },
    10:  { size: 100, fill: '#EAF3DE', border: '#3B6D11', text: '#1E4A08', fontSize: 20 },
    1:   { size: 50, fill: '#E6F1FB', border: '#185FA5', text: '#0B3A7A', fontSize: 18 }
  };

  var MAX_BOXES = 90;
  var boxes = [];

  // ── Spawn ──
  function spawn(value, spawnX, spawnY) {
    if (boxes.length >= MAX_BOXES) return null;
    var cfg = CFG[value];
    var s   = cfg.size;

    var body = Matter.Bodies.rectangle(spawnX, spawnY, s, s, {
      restitution:  0.3,
      friction:     0.65,
      frictionAir:  0.015,
      density:      0.005,
      label:        'box',
      // Esquinas físicas suaves
      chamfer:      { radius: 5 }
    });
    body.gameValue = value;

    // Pequeño impulso aleatorio lateral
    Matter.Body.applyForce(body, body.position, {
      x: (Math.random() - 0.5) * 0.004,
      y: 0
    });

    Matter.Composite.add(PhysicsEngine.world, body);
    boxes.push(body);
    return body;
  }

  // ── Eliminar una caja ──
  function remove(body) {
    Matter.Composite.remove(PhysicsEngine.world, body);
    boxes = boxes.filter(function (b) { return b !== body; });
  }

  // ── Limpiar todas las cajas ──
  function clearAll() {
    boxes.slice().forEach(function (b) {
      Matter.Composite.remove(PhysicsEngine.world, b);
    });
    boxes = [];
  }

  // ── ¿Está siendo arrastrada? ──
  function isDragging(body) {
    return PhysicsEngine.mouseConstraint.body === body;
  }

  // ── Dibujar todas las cajas ──
  function draw(ctx) {
    boxes.forEach(function (body) {
      var cfg = CFG[body.gameValue];
      var pos = body.position;
      var s   = cfg.size;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(body.angle);

      // Sombra
      ctx.shadowColor   = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur    = 7;
      ctx.shadowOffsetY = 3;

      // Cuerpo
      ctx.fillStyle   = cfg.fill;
      ctx.strokeStyle = cfg.border;
      ctx.lineWidth   = 2.5;
      ctx.beginPath();
      ctx.roundRect(-s / 2, -s / 2, s, s, 7);
      ctx.fill();
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur  = 0;

      // Líneas decorativas de madera/cajón
      ctx.strokeStyle = cfg.border;
      ctx.lineWidth   = 0.8;
      ctx.globalAlpha = 0.22;
      [-s / 2 + 10, s / 2 - 10].forEach(function (lx) {
        ctx.beginPath();
        ctx.moveTo(lx, -s / 2 + 4);
        ctx.lineTo(lx,  s / 2 - 4);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // Valor
      ctx.fillStyle    = cfg.text;
      ctx.font         = 'bold ' + cfg.fontSize + 'px "Segoe UI", Arial, sans-serif';
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(body.gameValue), 0, 0);

      ctx.restore();
    });
  }

  // ── Suma de valores cuyo centro esté dentro de un rect ──
  function sumInsideRect(rx, ry, rw, rh) {
    var total = 0;
    boxes.forEach(function (b) {
      var p = b.position;
      if (p.x >= rx && p.x <= rx + rw && p.y >= ry && p.y <= ry + rh) {
        total += b.gameValue;
      }
    });
    return total;
  }

  // ── Impulsar cajas dentro del rect hacia la derecha (para animación de salida) ──
  function launchInsideRect(rx, ry, rw, rh, forceX) {
    boxes.forEach(function (b) {
      var p = b.position;
      if (p.x >= rx && p.x <= rx + rw && p.y >= ry && p.y <= ry + rh) {
        Matter.Body.setVelocity(b, { x: forceX, y: -2 });
      }
    });
  }

  return {
    spawn:         spawn,
    remove:        remove,
    clearAll:      clearAll,
    isDragging:    isDragging,
    draw:          draw,
    sumInsideRect: sumInsideRect,
    launchInsideRect: launchInsideRect,
    get boxes()  { return boxes; },
    CFG:           CFG
  };
})();
