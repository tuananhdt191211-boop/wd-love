import * as THREE from "three";
import { easeIn, easeInOut, fitDistance, invitationCard, lerp, mix, phase, rng, studio, type Ctx, type Handle } from "./kit";

/**
 * Chùm bóng bay cao su bóng và bóng nhũ vàng (crôm) lơ lửng trước tấm thiệp dựng trên giá, dây ruy băng xoăn rủ xuống.
 * Bóng khẽ bập bềnh, xoay theo dây. Chạm: buông dây, từng quả bay vút lên và tản ra, lộ tấm thiệp; camera tiến tới thiệp.
 */

/** Dáng quả bóng cao su: tròn trên, thuôn về cuống, có nút thắt */
function balloonGeometry() {
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(0.0, -1.5), new THREE.Vector2(0.1, -1.47), new THREE.Vector2(0.12, -1.42), new THREE.Vector2(0.07, -1.36), new THREE.Vector2(0.08, -1.27));
  const N = 40;
  for (let i = 1; i <= N; i++) {
    const a = Math.PI - (i / N) * Math.PI; // từ đáy lên đỉnh
    const c = Math.cos(a);
    const r = Math.sin(a) * (1 - 0.12 * Math.max(0, -c));
    const y = c < 0 ? c * 1.22 : c * 0.98;
    if (y < -1.2) continue;
    pts.push(new THREE.Vector2(Math.max(r, 0.08 * (y < -1 ? 1 : 0)), y));
  }
  pts[pts.length - 1].x = 0;
  return new THREE.LatheGeometry(pts, 64);
}

export function balloonsScene(ctx: Ctx): Handle {
  const { scene, camera, palette } = ctx;

  const key = studio(ctx, { key: [-10, 24, 16], intensity: 2.6, fog: [50, 140] });
  key.shadow.radius = 7;
  const rimL = new THREE.DirectionalLight(0xffffff, 1.2);
  rimL.position.set(9, 12, -8);
  scene.add(rimL);
  scene.environmentIntensity = 0.8;

  /* ---- Thiệp trên giá vẽ ---- */
  const CW = 6;
  const CH = 8.4;
  const card = invitationCard(ctx, CW, CH, { px: 100, guest: true });
  const lean = 0.12;
  card.rotation.x = -lean;
  card.position.set(0, 0.6 + (CH / 2) * Math.cos(lean), -(CH / 2) * Math.sin(lean));
  scene.add(card);
  const wood = new THREE.MeshStandardMaterial({ color: "#c8a57a", roughness: 0.6 });
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(CW + 0.6, 0.18, 0.5), wood);
  ledge.position.set(0, 0.6, 0.25);
  ledge.castShadow = true;
  scene.add(ledge);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 10.5, 12), wood);
    leg.position.set(sx * (CW / 2 - 0.6), 4.6, -0.9);
    leg.rotation.x = -0.18;
    leg.castShadow = true;
    scene.add(leg);
  }

  /* ---- Bóng ---- */
  const geo = balloonGeometry();
  const latex = (c: THREE.Color) =>
    new THREE.MeshPhysicalMaterial({
      color: c,
      roughness: 0.3,
      clearcoat: 0.8,
      clearcoatRoughness: 0.18,
      sheen: 0.4,
      sheenColor: mix(c, "#ffffff", 0.6),
    });
  const chrome = new THREE.MeshPhysicalMaterial({ color: "#e8c27a", metalness: 1, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
  const pearl = new THREE.MeshPhysicalMaterial({ color: "#fbf6ef", roughness: 0.25, clearcoat: 1, iridescence: 0.6, iridescenceIOR: 1.4 });
  const mats = [latex(palette.accent), chrome, pearl, latex(mix(palette.accent, "#ffffff", 0.55)), pearl, chrome, latex(palette.accent), latex(mix(palette.accent, "#ffffff", 0.3)), pearl];

  const ribbonMat = new THREE.MeshStandardMaterial({ color: "#f1e6d4", roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide });
  const rand = rng(13);
  const anchor = new THREE.Vector3(0.2, -6, 7);
  type B = { mesh: THREE.Mesh; home: THREE.Vector3; ph: number; v: THREE.Vector3; string: THREE.Mesh; s: number };
  const SEG = 36;
  const homes = [
    [0, 7.2, 4.2],
    [-2.2, 6.4, 3.4],
    [2.1, 6.6, 3.6],
    [-1.1, 8.9, 2.6],
    [1.3, 9.1, 3.0],
    [-3.1, 8.6, 2.0],
    [3.0, 8.8, 2.2],
    [0.1, 4.9, 5.0],
    [-0.4, 10.6, 1.6],
  ];
  const balloons: B[] = homes.map(([x, y, z], i) => {
    const s = 1.15 + rand() * 0.25;
    const mesh = new THREE.Mesh(geo, mats[i % mats.length]);
    mesh.scale.setScalar(s);
    mesh.castShadow = true;
    scene.add(mesh);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array((SEG + 1) * 2 * 3), 3));
    const idx: number[] = [];
    for (let j = 0; j < SEG; j++) {
      const a = j * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    sg.setIndex(idx);
    const string = new THREE.Mesh(sg, ribbonMat);
    string.frustumCulled = false;
    scene.add(string);
    return { mesh, home: new THREE.Vector3(x, y, z), ph: rand() * 6, v: new THREE.Vector3((rand() - 0.5) * 3, 6 + rand() * 4, (rand() - 0.5) * 2), string, s };
  });

  const knot = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const drawString = (b: B, end: THREE.Vector3, t: number) => {
    // Dây ruy băng xoăn từ nút bóng xuống điểm giữ
    b.mesh.localToWorld(knot.set(0, -1.48, 0));
    const pos = b.string.geometry.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j <= SEG; j++) {
      const k = j / SEG;
      tmp.lerpVectors(knot, end, k);
      const sag = Math.sin(k * Math.PI) * 0.4;
      const curl = 0.12 * Math.sin(k * 40 + b.ph) * (1 - k * 0.5);
      tmp.x += curl + Math.sin(t * 0.8 + b.ph + k * 3) * 0.15 * k;
      tmp.z += Math.cos(k * 40 + b.ph) * 0.08 + sag * 0.3;
      pos.setXYZ(j * 2, tmp.x - 0.025, tmp.y, tmp.z);
      pos.setXYZ(j * 2 + 1, tmp.x + 0.025, tmp.y, tmp.z);
    }
    pos.needsUpdate = true;
  };

  /* ---- Camera ---- */
  let dist = 30;
  const resize = () => {
    camera.near = 0.5;
    camera.updateProjectionMatrix();
    dist = fitDistance(camera, 9.5, 16);
  };

  let openAt = -1;
  const look = new THREE.Vector3();
  const end = new THREE.Vector3();
  const update = (t: number) => {
    const s = openAt < 0 ? 0 : t - openAt;
    const live = ctx.reduced ? 0 : 1;

    balloons.forEach((b, i) => {
      const release = phase(s, 0.05 + i * 0.07, 2);
      const fly = easeIn(release);
      const bob = Math.sin(t * 1.1 + b.ph) * 0.18 * live;
      b.mesh.position.set(
        b.home.x + Math.sin(t * 0.5 + b.ph) * 0.12 * live + b.v.x * fly * 2.2,
        b.home.y + bob + b.v.y * fly * 2.6,
        b.home.z + b.v.z * fly,
      );
      // Bóng nghiêng theo hướng dây (kéo về điểm giữ), khi bay thì lắc lư
      tmp.subVectors(b.mesh.position, anchor).normalize();
      b.mesh.rotation.z = -tmp.x * 0.5 + Math.sin(t * 2 + b.ph) * 0.1 * release;
      b.mesh.rotation.x = tmp.z * 0.3;
      b.mesh.rotation.y = t * 0.15 + b.ph;
      // Khi buông, đầu dây đi theo bóng
      end.copy(anchor).lerp(b.mesh.position.clone().add(new THREE.Vector3(0, -6, 0)), Math.min(1, release * 3));
      drawString(b, end, t);
    });

    // Camera tiến tới thiệp khi bóng đã bay lên
    const dive = easeInOut(phase(s, 0.9, 1.5));
    const orbit = Math.sin(t * 0.25) * 0.1 * live * (1 - dive);
    const cd = fitDistance(camera, CW * 1.12, CH * 1.12);
    camera.position.set(Math.sin(orbit) * dist, lerp(6.6, card.position.y + 0.6, dive), lerp(Math.cos(orbit) * dist, cd + 0.4, dive));
    look.set(0, lerp(6.2, card.position.y, dive), lerp(0, card.position.z, dive));
    camera.lookAt(look);
  };

  return {
    update,
    open: (t) => {
      if (openAt < 0) openAt = t;
    },
    resize,
  };
}
