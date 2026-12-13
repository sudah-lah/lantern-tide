// Keyboard + mouse, translated into world actions. Held state is polled by
// the loop (reeling, depth); presses are events (cast, strike, buy).

export function attachInput(canvas, world, sound) {
  const held = { reel: false, up: false, down: false, left: false, right: false };
  let primaryDown = false;

  function pressPrimary() {
    if (primaryDown) return;
    primaryDown = true;
    held.reel = true;
    world.pressPrimary();
  }
  function releasePrimary() {
    primaryDown = false;
    held.reel = false;
    world.releasePrimary();
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space' || code === 'Enter') {
      event.preventDefault();
      pressPrimary();
    } else if (code === 'KeyW' || code === 'ArrowUp') held.up = true;
    else if (code === 'KeyS' || code === 'ArrowDown') held.down = true;
    else if (code === 'KeyA' || code === 'ArrowLeft') held.left = true;
    else if (code === 'KeyD' || code === 'ArrowRight') held.right = true;
    else if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
      const index = Number(code.slice(-1)) - 1;
      if (world.overlay === 'shop') world.buyGear(index);
      else world.switchSpot(index);
    } else if (code === 'Digit4') {
      if (world.overlay === 'shop') world.buyGear(3);
    } else if (code === 'KeyB') world.openOverlay('shop');
    else if (code === 'KeyL' || code === 'KeyJ') world.openOverlay('log');
    else if (code === 'KeyH') world.openOverlay('help');
    else if (code === 'KeyR') world.retrieveLure();
    else if (code === 'KeyP') world.paused = !world.paused;
    else if (code === 'KeyM') {
      const muted = sound.toggleMute();
      world.say(muted ? 'Sound off. The lake keeps its own counsel.' : 'Sound on — water, line and fish.');
    } else if (code === 'Escape') {
      if (world.overlay) world.overlay = null;
      else world.paused = !world.paused;
    }
  });

  window.addEventListener('keyup', (event) => {
    const code = event.code;
    if (code === 'Space' || code === 'Enter') releasePrimary();
    else if (code === 'KeyW' || code === 'ArrowUp') held.up = false;
    else if (code === 'KeyS' || code === 'ArrowDown') held.down = false;
    else if (code === 'KeyA' || code === 'ArrowLeft') held.left = false;
    else if (code === 'KeyD' || code === 'ArrowRight') held.right = false;
  });

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * canvas.width,
      y: (event.clientY - rect.top) / rect.height * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const pos = toGameCoords(event);
    world.aimByMouse(pos.x, pos.y);
    if (world.phase === 'waiting') {
      // Mouse height steers lure depth too: lower mouse, deeper lure.
      const frac = (pos.y - 392) / 300;
      if (frac > -0.2 && frac < 1.2) {
        world.lure.depth = Math.max(0.05, Math.min(world.spot.depthMax, frac));
      }
    }
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    const pos = toGameCoords(event);
    if (world.overlay === 'shop') {
      // Clicking a gear row buys it; clicking elsewhere closes.
      const row = Math.floor((pos.y - 220) / 82);
      if (pos.x > 180 && pos.x < 900 && row >= 0 && row < 4) {
        world.buyGear(row);
        return;
      }
    }
    pressPrimary();
  });
  window.addEventListener('mouseup', releasePrimary);
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    world.setDepth(event.deltaY > 0 ? 0.07 : -0.07);
  }, { passive: false });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return held;
}
