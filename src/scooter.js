// The delivery rider: a scooter, its rider and an OutStyl box, built from simple shapes.
// Faces +x, stands on y = 0, about 3.4 units long and 3.1 tall.
import {
  Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, Color, Vector3, Shape,
  TorusGeometry, CylinderGeometry, SphereGeometry, CapsuleGeometry, ExtrudeGeometry, PlaneGeometry,
  CanvasTexture, SRGBColorSpace,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const UP = new Vector3(0, 1, 0);

/** A soft round shadow for the ground under the wheels. */
const shadowTexture = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(60,0,32,.55)');
  r.addColorStop(0.5, 'rgba(60,0,32,.22)');
  r.addColorStop(1, 'rgba(60,0,32,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
};

/** The box's print: the logo, with "60 min" under it. */
const printTexture = (logo) => {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 400;
  const g = c.getContext('2d');
  const w = 400; const h = (w * logo.naturalHeight) / logo.naturalWidth;
  g.drawImage(logo, 56, 70, w, h);
  g.fillStyle = '#121212';
  g.beginPath(); g.roundRect(136, 226, 240, 96, 48); g.fill();
  g.fillStyle = '#fff';
  g.font = "700 54px 'Satoshi', system-ui, sans-serif";
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('60 min', 256, 276);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

export function makeScooter() {
  const root = new Group();
  const bike = new Group(); // everything that bounces on the suspension
  root.add(bike);

  const paint = new MeshPhysicalMaterial({ color: '#f5156f', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
  const deep = new MeshPhysicalMaterial({ color: '#b5006a', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
  const cream = new MeshPhysicalMaterial({ color: '#fff6f9', roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const ink = new MeshStandardMaterial({ color: '#1b1a1e', roughness: 0.62 });
  const trousers = new MeshStandardMaterial({ color: '#34323b', roughness: 0.8 });
  const rubber = new MeshStandardMaterial({ color: '#17161a', roughness: 0.85 });
  const chrome = new MeshPhysicalMaterial({ color: '#f3e9ee', roughness: 0.14, metalness: 1 });
  const skin = new MeshStandardMaterial({ color: '#a9694a', roughness: 0.65 });
  const glass = new MeshPhysicalMaterial({ color: '#16131a', roughness: 0.06, clearcoat: 1 });
  const lamp = new MeshStandardMaterial({ color: '#fff7dc', emissive: new Color('#ffe9a8'), emissiveIntensity: 0.9 });
  const brake = new MeshStandardMaterial({ color: '#ff1f3d', emissive: new Color('#ff1f3d'), emissiveIntensity: 0.6 });

  const add = (geo, mat, x = 0, y = 0, z = 0, parent = bike) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  /** A rounded limb or tube from a to b. */
  const tube = (a, b, r, mat, parent = bike) => {
    const A = new Vector3(...a); const B = new Vector3(...b);
    const d = B.clone().sub(A);
    const m = add(new CapsuleGeometry(r, d.length(), 10, 20), mat, 0, 0, 0, parent);
    m.position.copy(A).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  };
  /** A side profile pulled out to a width, with soft edges. */
  const slab = (draw, width, bevel, mat) => {
    const s = new Shape();
    draw(s);
    const g = new ExtrudeGeometry(s, { depth: width, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 8, curveSegments: 28 });
    return add(g, mat, 0, 0, -width / 2);
  };

  /* ---- wheels ---- */
  const wheels = [-1.02, 1.2].map((x) => {
    const w = new Group();
    w.position.set(x, 0.42, 0);
    root.add(w);
    add(new TorusGeometry(0.3, 0.125, 20, 48), rubber, 0, 0, 0, w);
    const hub = add(new CylinderGeometry(0.2, 0.2, 0.15, 32), cream, 0, 0, 0, w);
    hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) { // spokes, so the spin can be seen
      const a = (i / 5) * Math.PI * 2;
      const s = add(new CylinderGeometry(0.028, 0.028, 0.18, 12), deep, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0, w);
      s.rotation.x = Math.PI / 2;
    }
    const cap = add(new CylinderGeometry(0.06, 0.06, 0.2, 20), chrome, 0, 0, 0, w);
    cap.rotation.x = Math.PI / 2;
    return w;
  });

  /* ---- body ---- */
  slab((s) => { // rear cowl, cut away over the wheel
    s.moveTo(-1.62, 0.78);
    s.bezierCurveTo(-1.66, 1.02, -1.45, 1.12, -1.15, 1.13);
    s.lineTo(-0.2, 1.13);
    s.bezierCurveTo(-0.08, 1.02, -0.08, 0.6, -0.02, 0.5);
    s.lineTo(-0.42, 0.46);
    s.bezierCurveTo(-0.5, 0.86, -0.78, 0.98, -1.04, 0.96);
    s.bezierCurveTo(-1.28, 0.95, -1.44, 0.86, -1.62, 0.78);
  }, 0.34, 0.11, paint);
  [-1, 1].forEach((side) => { // side bulges
    const b = add(new SphereGeometry(0.4, 40, 28), paint, -0.78, 0.88, side * 0.2);
    b.scale.set(1.5, 0.66, 0.52);
    const trim = add(new CapsuleGeometry(0.022, 0.62, 8, 12), chrome, -0.78, 0.9, side * 0.405);
    trim.rotation.z = Math.PI / 2 - 0.06;
  });
  slab((s) => { // footboard, swept up into the leg shield
    s.moveTo(-0.2, 0.44);
    s.lineTo(0.5, 0.44);
    s.bezierCurveTo(0.72, 0.45, 0.76, 0.62, 0.8, 0.8);
    s.lineTo(0.98, 1.5);
    s.lineTo(1.04, 1.5);
    s.bezierCurveTo(1.0, 1.1, 0.95, 0.72, 0.84, 0.5);
    s.bezierCurveTo(0.76, 0.36, 0.6, 0.36, 0.5, 0.36);
    s.lineTo(-0.2, 0.36);
  }, 0.5, 0.06, paint);
  add(new RoundedBoxGeometry(0.62, 0.03, 0.46, 3, 0.014), rubber, 0.2, 0.51, 0);
  tube([1.2, 0.44, 0.13], [1.04, 1.15, 0.1], 0.04, chrome);
  tube([1.2, 0.44, -0.13], [1.04, 1.15, -0.1], 0.04, chrome);
  const fender = add(new TorusGeometry(0.4, 0.13, 20, 40, Math.PI * 0.82), paint, 1.2, 0.45, 0);
  fender.rotation.z = 0.36;
  fender.scale.z = 1.25;
  // front badge strip
  const strip = add(new CapsuleGeometry(0.035, 0.5, 8, 16), cream, 1.03, 1.02, 0);
  strip.rotation.z = 0.2;

  /* ---- handlebars and lamp ---- */
  const head = add(new SphereGeometry(0.21, 36, 28), paint, 1.0, 1.66, 0);
  head.scale.set(1.1, 0.95, 1.15);
  const bezel = add(new CylinderGeometry(0.155, 0.155, 0.1, 36), chrome, 1.18, 1.67, 0);
  bezel.rotation.z = Math.PI / 2;
  const bulb = add(new SphereGeometry(0.135, 28, 20), lamp, 1.21, 1.67, 0);
  bulb.scale.x = 0.5;
  tube([0.95, 1.76, -0.46], [0.95, 1.76, 0.46], 0.035, chrome);
  [-1, 1].forEach((side) => {
    tube([0.95, 1.76, side * 0.36], [0.95, 1.76, side * 0.52], 0.055, rubber);
    tube([1.0, 1.78, side * 0.3], [0.96, 2.06, side * 0.42], 0.016, chrome);
    const mirror = add(new SphereGeometry(0.1, 24, 18), chrome, 0.96, 2.1, side * 0.43);
    mirror.scale.x = 0.3;
  });

  /* ---- seat, rack, tail lamp ---- */
  const seat = add(new CapsuleGeometry(0.15, 0.72, 12, 24), ink, -0.6, 1.25, 0);
  seat.rotation.z = Math.PI / 2;
  seat.scale.z = 1.5;
  add(new RoundedBoxGeometry(0.1, 0.16, 0.26, 4, 0.04), brake, -1.74, 0.94, 0);
  add(new RoundedBoxGeometry(0.94, 0.05, 0.6, 3, 0.02), chrome, -1.38, 1.36, 0);

  /* ---- delivery box ---- */
  const BOX = { x: -1.42, y: 1.88, w: 1.06, h: 0.96, d: 0.98 };
  add(new RoundedBoxGeometry(BOX.w, BOX.h, BOX.d, 6, 0.09), cream, BOX.x, BOX.y, 0);
  add(new RoundedBoxGeometry(BOX.w + 0.05, 0.16, BOX.d + 0.05, 6, 0.07), paint, BOX.x, BOX.y + BOX.h / 2 - 0.02, 0);
  const printMat = new MeshStandardMaterial({ transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
  const prints = [1, -1].map((side) => {
    const p = add(new PlaneGeometry(0.88, 0.69), printMat, BOX.x, BOX.y - 0.06, side * (BOX.d / 2 + 0.004));
    if (side < 0) p.rotation.y = Math.PI;
    p.visible = false;
    return p;
  });

  /* ---- rider ---- */
  const rider = new Group();
  bike.add(rider);
  const hip = [-0.46, 1.5]; const chest = [-0.2, 2.1];
  const torso = tube([hip[0], hip[1], 0], [chest[0], chest[1], 0], 0.25, ink, rider);
  torso.scale.z = 1.25;
  [-1, 1].forEach((side) => {
    const z = side;
    tube([-0.16, 2.2, z * 0.3], [0.28, 1.86, z * 0.42], 0.1, ink, rider); // upper arm
    tube([0.28, 1.86, z * 0.42], [0.82, 1.82, z * 0.43], 0.085, ink, rider); // forearm
    add(new SphereGeometry(0.095, 24, 18), paint, 0.94, 1.79, z * 0.43, rider); // glove
    tube([-0.4, 1.46, z * 0.15], [0.26, 1.36, z * 0.23], 0.145, trousers, rider); // thigh
    tube([0.26, 1.36, z * 0.23], [0.2, 0.74, z * 0.21], 0.11, trousers, rider); // shin
    add(new RoundedBoxGeometry(0.4, 0.15, 0.19, 5, 0.07), cream, 0.28, 0.6, z * 0.21, rider); // shoe
  });
  tube([-0.13, 2.34, 0], [-0.08, 2.46, 0], 0.1, skin, rider);
  const skull = new Group();
  skull.position.set(-0.04, 2.66, 0);
  rider.add(skull);
  add(new SphereGeometry(0.235, 36, 28), skin, 0.05, -0.04, 0, skull);
  add(new SphereGeometry(0.325, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.62), paint, -0.015, 0.03, 0, skull).rotation.z = 0.28; // helmet
  const visor = add(new SphereGeometry(0.322, 40, 24, Math.PI * 0.62, Math.PI * 0.76, Math.PI * 0.36, Math.PI * 0.26), glass, 0.028, 0.0, 0, skull);
  visor.scale.setScalar(1.03);
  const crest = add(new TorusGeometry(0.327, 0.028, 10, 40, Math.PI * 0.72), cream, -0.015, 0.03, 0, skull);
  crest.rotation.z = Math.PI * 0.32;

  /* ---- shadow ---- */
  const shade = add(new PlaneGeometry(4.4, 1.9), new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }), -0.1, 0.005, 0, root);
  shade.rotation.x = -Math.PI / 2;

  return {
    root, bike, wheels, rider, skull, shade,
    setLogo(img) {
      printMat.map = printTexture(img);
      printMat.needsUpdate = true;
      prints.forEach((p) => { p.visible = true; });
    },
  };
}
