// The hero's 3D layer: a satin ribbon in the brand gradient, the brand ring
// (the favicon's circle) in glossy pink, a few floating pearls, and the delivery
// scooter that rides in and stops in front of the phone.
// One WebGL context, paused when the hero is off screen or the tab is hidden. It draws
// twice a frame: the ribbon side is copied to a canvas behind the phone, the scooter
// stays on the WebGL canvas in front of it.
import {
  WebGLRenderer, Scene, PerspectiveCamera, PlaneGeometry, TorusGeometry, SphereGeometry, CapsuleGeometry,
  MeshPhysicalMaterial, Mesh, Group, Color, PMREMGenerator, DoubleSide, ACESFilmicToneMapping, SRGBColorSpace,
  BufferAttribute, DirectionalLight, AmbientLight, MeshBasicMaterial,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeScooter } from './scooter.js';

const PINK_1 = new Color('#b5006a');
const PINK_2 = new Color('#ff3d8a');
const BLUSH = new Color('#ffc2da');

const BACK = 0; const FRONT = 1; // render layers: behind and in front of the phone
const easeOut = (x) => 1 - (1 - x) ** 4;

export function mountHero(canvas, { back, phone, reduced = false } = {}) {
  const backCtx = back.getContext('2d');
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return; // no WebGL: the CSS glow stays as the hero's ground
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  scene.add(new AmbientLight(0xffffff, 0.35));
  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 6, 8);
  scene.add(key);
  const rim = new DirectionalLight(0xff8fbf, 1.2);
  rim.position.set(-6, -2, -4);
  scene.add(rim);

  scene.traverse((o) => o.isLight && o.layers.enableAll());

  const world = new Group();
  scene.add(world);

  /* ---- satin ribbon ---- */
  const SEG_X = 260; const SEG_Y = 26;
  const ribbonGeo = new PlaneGeometry(18, 1.9, SEG_X, SEG_Y);
  const base = ribbonGeo.attributes.position.array.slice();
  const colors = new Float32Array((SEG_X + 1) * (SEG_Y + 1) * 3);
  const c = new Color();
  for (let i = 0; i < base.length / 3; i++) {
    const t = (base[i * 3] + 9) / 18; // 0..1 along the ribbon
    if (t < 0.5) c.copy(PINK_1).lerp(PINK_2, t * 2); else c.copy(PINK_2).lerp(BLUSH, (t - 0.5) * 2);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  ribbonGeo.setAttribute('color', new BufferAttribute(colors, 3));
  const ribbonMat = new MeshPhysicalMaterial({
    vertexColors: true, side: DoubleSide, roughness: 0.32, metalness: 0.05,
    clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 1, sheenColor: new Color('#ffd6e8'), sheenRoughness: 0.35,
  });
  const ribbon = new Mesh(ribbonGeo, ribbonMat);
  world.add(ribbon);

  const shapeRibbon = (time) => {
    const p = ribbonGeo.attributes.position.array;
    for (let i = 0; i < base.length; i += 3) {
      const x = base[i]; const y = base[i + 1];
      const u = x / 9; // -1..1
      const twist = u * 2.6 + Math.sin(time * 0.35 + u * 1.7) * 0.9;
      const cy = Math.sin(u * 2.2 + time * 0.45) * 1.6 + Math.cos(u * 3.1 - time * 0.3) * 0.5;
      const cz = Math.cos(u * 1.8 + time * 0.4) * 1.8;
      p[i] = x;
      p[i + 1] = cy + y * Math.cos(twist);
      p[i + 2] = cz + y * Math.sin(twist);
    }
    ribbonGeo.attributes.position.needsUpdate = true;
    ribbonGeo.computeVertexNormals();
  };

  /* ---- brand ring ---- */
  const ringMat = new MeshPhysicalMaterial({ color: PINK_2, roughness: 0.18, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.35, iridescenceIOR: 1.4 });
  const ring = new Mesh(new TorusGeometry(1.15, 0.42, 48, 120), ringMat);
  world.add(ring);

  /* ---- pearls and a soft capsule ---- */
  const pearlMat = new MeshPhysicalMaterial({ color: '#fff1f6', roughness: 0.12, metalness: 0.0, clearcoat: 1, sheen: 1, sheenColor: new Color('#ff9cc5'), iridescence: 0.6 });
  const deepMat = new MeshPhysicalMaterial({ color: PINK_1, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 });
  const chromeMat = new MeshPhysicalMaterial({ color: '#ffd3e4', roughness: 0.08, metalness: 1 });
  const bits = [
    // all on the right half on desktop, so nothing drifts over the copy or its buttons
    { mesh: new Mesh(new SphereGeometry(0.55, 48, 48), pearlMat), pos: [3.6, 2.7, 1], speed: 0.9 },
    { mesh: new Mesh(new SphereGeometry(0.32, 40, 40), deepMat), pos: [2.0, -0.9, 2], speed: 1.3 },
    { mesh: new Mesh(new SphereGeometry(0.22, 32, 32), chromeMat), pos: [5.8, -1.4, 0.5], speed: 1.1 },
    { mesh: new Mesh(new CapsuleGeometry(0.28, 0.9, 12, 32), pearlMat), pos: [8.2, 0.6, -2], speed: 0.7 },
    { mesh: new Mesh(new SphereGeometry(0.4, 40, 40), chromeMat), pos: [7.4, -3.4, -2], speed: 0.8 },
  ];
  bits.forEach((b) => { b.home = b.pos.slice(); b.mesh.position.set(...b.pos); world.add(b.mesh); });

  /* ---- the delivery scooter, on a strip of road ---- */
  const ride = new Group(); // sits where the layout says, turned toward the viewer
  scene.add(ride);
  const scooter = makeScooter();
  const driver = new Group(); // carries the scooter along the road; it travels to the left
  driver.rotation.y = Math.PI;
  driver.add(scooter.root);
  ride.add(driver);

  const dashMat = new MeshBasicMaterial({ color: '#ff5f9e', transparent: true, opacity: 0.75 });
  const dashes = Array.from({ length: 7 }, (_, i) => {
    const m = new Mesh(new CapsuleGeometry(0.035, 0.5, 6, 12), dashMat);
    m.rotation.z = Math.PI / 2;
    m.userData.i = i;
    ride.add(m);
    return m;
  });
  const windMat = new MeshBasicMaterial({ color: '#ff7db1', transparent: true, opacity: 0 });
  const wind = [[2.5, 0.9, 0.2, 1.5], [2.4, 1.6, 0.5, 2.2], [2.5, 2.3, -0.3, 1.7], [2.3, 2.85, 0.1, 1.1], [2.5, 0.45, 0.5, 1.0]].map(([x, y, z, len]) => {
    const m = new Mesh(new CapsuleGeometry(0.018, len, 6, 10), windMat);
    m.rotation.z = Math.PI / 2;
    m.userData = { x: x + len / 2, y, z };
    ride.add(m);
    return m;
  });
  ride.traverse((o) => o.layers.set(FRONT));

  let leaveAt = 0.42; // how far the page scrolls before the rider moves on
  const RIDE_IN = 2.1; // seconds
  let rideClock = reduced ? RIDE_IN : -0.5; // a beat for the headline first
  const moveRide = (dt, time) => {
    rideClock += dt;
    const p = Math.min(1, Math.max(0, rideClock / RIDE_IN));
    const k = easeOut(p);
    const away = Math.max(0, scrollP - leaveAt) ** 2 * 26; // rides on as the page scrolls
    const speed = 5 + (1 - p) * 16;
    driver.visible = rideClock > 0;
    driver.position.x = (1 - k) * 13 - away;
    const brakeDip = p > 0.45 && p < 1 ? Math.sin(((p - 0.45) / 0.55) * Math.PI) * 0.07 : 0;
    scooter.bike.rotation.z = -brakeDip + Math.sin(time * 9) * 0.004;
    scooter.bike.position.y = Math.sin(time * 13) * 0.012 + Math.sin(time * 3.1) * 0.014;
    scooter.rider.position.y = Math.sin(time * 13 - 0.7) * 0.01;
    scooter.skull.rotation.set(0, Math.sin(time * 0.7) * 0.14, Math.sin(time * 1.3) * 0.03);
    scooter.wheels.forEach((w) => { w.rotation.z -= speed * dt; });
    // the road streams past under the wheels and fades out at both ends
    dashes.forEach((m) => {
      const span = 6.3;
      const x = (((m.userData.i * 0.9 + time * 2.1) % span) + span) % span - span / 2;
      m.position.set(x - 0.6, 0.01, 0.72);
      m.scale.setScalar(Math.max(0.001, Math.min(1, (1 - Math.abs(x) / (span / 2)) * 3)));
    });
    windMat.opacity = driver.visible ? 0.16 + (1 - p) * 0.6 : 0;
    wind.forEach((m, i) => {
      const drift = (time * (1.6 + i * 0.35) + i * 0.4) % 1;
      m.position.set(driver.position.x + m.userData.x + drift * 0.9, m.userData.y, m.userData.z);
      m.scale.y = (0.35 + Math.sin(drift * Math.PI) * 0.65) * (0.55 + (1 - p));
    });
  };

  /* A side view of the same scooter for the 60 minute route further down the page. */
  const stamps = [...document.querySelectorAll('canvas[data-scooter]')];
  const stamp = () => {
    if (!stamps.length) return;
    const cam = new PerspectiveCamera(20, 1.1, 0.1, 100);
    cam.position.set(-0.25, 1.9, 11);
    cam.lookAt(-0.25, 1.5, 0);
    cam.layers.set(FRONT);
    const solo = new Scene();
    solo.environment = scene.environment;
    solo.add(...scene.children.filter((o) => o.isLight).map((l) => l.clone()));
    solo.traverse((o) => o.isLight && o.layers.enableAll());
    scooter.root.rotation.y = -0.28;
    solo.add(scooter.root);
    renderer.setPixelRatio(1);
    renderer.setSize(660, 600, false);
    renderer.render(solo, cam);
    stamps.forEach((c) => { c.width = 660; c.height = 600; c.getContext('2d').drawImage(renderer.domElement, 0, 0); c.classList.add('is-on'); });
    scooter.root.rotation.y = 0;
    driver.add(scooter.root);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  };

  /* ---- draw: ribbon side behind the phone, scooter in front ---- */
  const draw = () => {
    camera.layers.set(BACK);
    renderer.render(scene, camera);
    backCtx.clearRect(0, 0, back.width, back.height);
    backCtx.drawImage(renderer.domElement, 0, 0);
    camera.layers.set(FRONT);
    renderer.render(scene, camera);
  };

  /** Stand the scooter at a point of the hero, given in pixels from the canvas corner. */
  const placeRide = (px, py, widthPx, yaw, pitch) => {
    const unit = (2 * 14 * Math.tan((camera.fov * Math.PI) / 360)) / canvas.clientHeight; // world units in a pixel
    const x = (px - canvas.clientWidth / 2) * unit;
    const y = (canvas.clientHeight / 2 - py) * unit;
    ride.position.set(x, y, 0);
    ride.scale.setScalar((widthPx * unit) / 3.4);
    // undo the lens' slant, so it looks the same anywhere on the canvas
    ride.rotation.set(pitch + Math.atan(y / 14), yaw - Math.atan(x / 14), 0);
  };

  /* ---- layout per screen shape ---- */
  let ringY = 2.4;
  const layout = () => {
    const w = canvas.clientWidth; const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    back.width = canvas.width; back.height = canvas.height;
    // offsets, not rects: the entrance and the phone's tilt must not move the scooter
    const stage = phone.offsetParent;
    const phW = phone.offsetWidth;
    const phX = stage.offsetLeft + phone.offsetLeft + phW / 2;
    const phTop = stage.offsetTop + phone.offsetTop - canvas.offsetTop;
    const phBottom = phTop + phone.offsetHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (innerWidth <= 900) {
      // stacked: the canvas covers only the phone's area, the phone is centred.
      // the ribbon crosses behind it edge to edge, the ring and pearls frame it.
      const hw = Math.tan((camera.fov * Math.PI) / 360) * 15 * camera.aspect; // half width at z = -1
      const small = w < 600;
      ribbon.position.set(0, -0.6, -3);
      ribbon.rotation.set(0.3, 0, -0.28);
      ribbon.scale.setScalar(1.1);
      ringY = 2.2;
      ring.position.set(hw * 0.62, ringY, -1);
      ring.scale.setScalar(small ? 0.55 : 0.8);
      placeRide(w / 2, phTop - 34, Math.min(w * 0.68, 330), 0.6, 0.36);
      leaveAt = 0.8;
      const spots = [[-0.6, 2.4, 0], [0.7, -2.6, 1], [-0.78, -1.6, 0], [0.82, 0.2, -1.5], [-0.85, 0.9, -2]];
      bits.forEach((b, i) => { b.mesh.visible = !small || i < 3; b.home = [spots[i][0] * hw, spots[i][1], spots[i][2]]; });
    } else {
      ringY = 2.4;
      // desktop: the ribbon sweeps behind the phone on the right half
      // enters at the top centre (behind the nav), leaves at the bottom right: the copy stays clear
      ribbon.position.set(4.6, -0.6, -3.5);
      ribbon.rotation.set(0.25, -0.15, -0.95);
      ribbon.scale.setScalar(1);
      ring.position.set(6.6, 2.4, -2);
      ring.scale.setScalar(1);
      bits.forEach((b) => { b.mesh.visible = true; b.home = b.pos.slice(); });
      const tight = innerWidth < 1240; // less room beside the copy: smaller, and closer to the phone
      placeRide(phX - phW * (tight ? 0.46 : 0.7), phBottom + 8, phW * (tight ? 1.08 : 1.3), 0.72, 0.5);
      leaveAt = 0.42;
    }
  };

  /* ---- pointer + scroll ---- */
  const target = { x: 0, y: 0 }; const cur = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { target.x = e.clientX / innerWidth - 0.5; target.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  let scrollP = 0;
  const readScroll = () => { scrollP = Math.min(2, scrollY / innerHeight); };
  addEventListener('scroll', readScroll, { passive: true });
  readScroll();

  /* ---- loop ---- */
  let t = 0; let last = 0; // own clock, so a pause never makes the ribbon jump
  let running = false; let visible = true;
  const frame = () => {
    if (!running) return;
    const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); t += dt; last = now;
    cur.x += (target.x - cur.x) * 0.04;
    cur.y += (target.y - cur.y) * 0.04;
    shapeRibbon(t);
    ring.rotation.set(0.9 + Math.sin(t * 0.4) * 0.25 + cur.y * 0.6, t * 0.35 + cur.x * 0.8, 0.3);
    ring.position.y += (ringY + Math.sin(t * 0.8) * 0.25 - ring.position.y) * 0.1;
    bits.forEach((b, i) => {
      const [hx, hy, hz] = b.home;
      b.mesh.position.set(
        hx + Math.sin(t * 0.5 * b.speed + i) * 0.3 - cur.x * (1 + i * 0.3),
        hy + Math.cos(t * 0.6 * b.speed + i * 2) * 0.35 + cur.y * (0.8 + i * 0.2),
        hz,
      );
      b.mesh.rotation.y = t * 0.4 * b.speed;
    });
    world.rotation.y = cur.x * 0.18;
    world.rotation.x = cur.y * 0.1 + Math.min(1, scrollP) * 0.35;
    world.position.y = Math.min(1, scrollP) * 2.2;
    moveRide(dt, t);
    draw();
    requestAnimationFrame(frame);
  };
  const start = () => { if (running || !visible || document.hidden || reduced) return; running = true; last = performance.now(); requestAnimationFrame(frame); };
  const stop = () => { running = false; };

  if (reduced) {
    // still frame, no motion
    shapeRibbon(1.2);
    ring.rotation.set(1, 0.6, 0.3);
    moveRide(0, 0.4);
  } else {
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? start() : stop(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    start();
  }
  layout();
  draw();
  new ResizeObserver(() => { layout(); draw(); }).observe(canvas);
  const logo = new Image();
  logo.onload = () => document.fonts.load("700 54px 'Satoshi'").catch(() => {}).then(() => { scooter.setLogo(logo); stamp(); layout(); draw(); });
  logo.onerror = () => { stamp(); layout(); draw(); };
  logo.src = '/media/logo.png';
  requestAnimationFrame(() => [canvas, back].forEach((c) => c.classList.add('is-on')));
}
