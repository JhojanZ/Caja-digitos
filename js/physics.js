/* ═══════════════════════════════════════════════════
   physics.js  —  Motor de física (Matter.js)
   Crea el engine, el suelo global y el mouse constraint.
   Las paredes del camión son gestionadas por truck.js
   ═══════════════════════════════════════════════════ */

'use strict';

// ── roundRect polyfill ──
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    this.beginPath();
    this.moveTo(x + r, y);
    this.arcTo(x + w, y,     x + w, y + h, r);
    this.arcTo(x + w, y + h, x,     y + h, r);
    this.arcTo(x,     y + h, x,     y,     r);
    this.arcTo(x,     y,     x + w, y,     r);
    this.closePath();
    return this;
  };
}

var PhysicsEngine = (function () {
  var engine, world, runner, mouse, mouseConstraint;
  var globalFloor, globalLeft, globalRight;

  function init(canvas, W, H) {
    engine = Matter.Engine.create({ gravity: { x: 0, y: 2.5 } });
    world  = engine.world;

    runner = Matter.Runner.create();
    Matter.Runner.run(runner, engine);

    // Suelo global (cubrirá toda la pantalla por debajo)
    globalFloor = Matter.Bodies.rectangle(W / 2, H -40, W * 4, 60, {
      isStatic: true, label: 'floor',
      friction: 0.8, restitution: 0.25, frictionStatic: 1
    });
    // Paredes de pantalla
    globalLeft  = Matter.Bodies.rectangle(-30, H / 2, 60, H * 2, { isStatic: true, label: 'screenWall' });
    globalRight = Matter.Bodies.rectangle(W + 30, H / 2, 60, H * 2, { isStatic: true, label: 'screenWall' });

    Matter.Composite.add(world, [globalFloor, globalLeft, globalRight]);

    // Mouse constraint para arrastre
    mouse = Matter.Mouse.create(canvas);
    mouseConstraint = Matter.MouseConstraint.create(engine, {
      mouse: mouse,
      constraint: { stiffness: 0.2, damping: 0.1, render: { visible: false } }
    });
    Matter.Composite.add(world, mouseConstraint);

    return api;
  }

  function setWorldSize(W, H) {
    // Actualizar suelo y paredes si la pantalla cambia de tamaño
    if (globalFloor) {
      Matter.Body.setPosition(globalFloor, { x: W / 2,   y: H + 30   });
      Matter.Body.setPosition(globalLeft,  { x: -30,     y: H / 2    });
      Matter.Body.setPosition(globalRight, { x: W + 30,  y: H / 2    });
    }
  }

  var api = {
    init:           init,
    setWorldSize:   setWorldSize,
    get engine()            { return engine;           },
    get world()             { return world;            },
    get mouse()             { return mouse;            },
    get mouseConstraint()   { return mouseConstraint;  }
  };
  return api;
})();
