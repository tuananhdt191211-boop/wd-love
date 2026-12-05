import * as THREE from "three";
import {
  Print,
  bokehCanvas,
  easeInOut,
  easeOut,
  fitDistance,
  flowerPlane,
  flowerTextures,
  glowSprite,
  invitationCard,
  liftToCamera,
  lerp,
  mix,
  phase,
  rgbCss,
  ribbonStrip,
  rng,
  studio,
  type Ctx,
  type Handle,
} from "./kit";

/**
 * Bàn tiệc cưới lúc nâng ly: hai ly champagne pha lê viền vàng, chân ly buộc nơ lụa, rượu vàng sủi bọt li ti;
 * bên phải là chai champagne bọc giấy nhũ vàng, nhãn in tên cô dâu chú rể; bên trái tấm thiệp ép nhũ dựng nghiêng.
 * Hậu cảnh đèn tiệc nhòe ấm, khăn bàn chìm dần vào bóng tối (không có đường chân trời cắt ngang).
 * Ly là thủy tinh khúc xạ thật (transmission).
 * Chạm: hai ly nghiêng vào nhau cụng "keng", tia sáng lóe ở miệng ly, kim tuyến bay, bọt sủi mạnh; thiệp nâng lên trước mắt khách.
 */

const GX = 1.4; // nửa khoảng cách hai ly
const RIM = 5.95;
const LIQ = 5.3; // mặt rượu

// Mặt cắt ly (vỏ thủy tinh có độ dày: đi lên phía ngoài, vòng xuống phía trong)
const GLASS = [
  [0.0, 0.0],
  [1.0, 0.0],
  [1.02, 0.04],
  [0.94, 0.08],
  [0.3, 0.14],
  [0.12, 0.24],
  [0.085, 0.6],
  [0.085, 2.55],
  [0.16, 2.78],
  [0.42, 3.1],
  [0.57, 3.9],
  [0.62, 4.9],
  [0.61, RIM],
  [0.585, RIM],
  [0.59, 4.9],
  [0.545, 3.92],
  [0.39, 3.18],
  [0.12, 2.95],
  [0.0, 2.93],
];
const LIQUID = [
  [0.0, 2.96],
  [0.12, 2.98],
  [0.38, 3.2],
  [0.535, 3.93],
  [0.567, 4.5],
  [0.575, 4.9],
  [0.57, LIQ],
  [0.0, LIQ],
];

// Chai champagne (đơn vị như ly: ly cao ~24cm ≈ 6)
const BOTTLE = [
  [0, 0.06],
  [0.7, 0],
  [0.95, 0.05],
  [1.0, 0.25],
  [1.0, 4.6],
  [0.96, 5.2],
  [0.7, 5.95],
  [0.42, 6.6],
  [0.34, 7.2],
  [0.34, 7.95],
  [0.38, 8.0],
  [0.38, 8.15],
  [0, 8.2],
];
const FOIL_TOP = [
  [0.4, 6.35],
  [0.37, 6.8],
  [0.36, 7.2],
  [0.36, 7.95],
  [0.4, 8.0],
  [0.4, 8.2],
  [0.34, 8.32],
  [0, 8.36],
];

const lathe = (pts: number[][], seg = 96) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

/** Giấy nhũ nhăn: bump ngẫu nhiên cho lá vàng bọc cổ chai */
function crinkle(seed: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgb(128,128,128)";
  g.fillRect(0, 0, 256, 256);
  const rand = rng(seed);
  for (let i = 0; i < 260; i++) {
    const v = Math.round(60 + rand() * 140);
    g.strokeStyle = `rgb(${v},${v},${v})`;
    g.lineWidth = 1 + rand() * 3;
    g.beginPath();
    const x = rand() * 256;
    const y = rand() * 256;
    g.moveTo(x, y);
    g.lineTo(x + (rand() - 0.5) * 60, y + (rand() - 0.5) * 30);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export async function champagneScene(ctx: Ctx): Promise<Handle> {
  const { scene, camera, palette, renderer, data, tex } = ctx;

  const night = mix(palette.env, "#1a1008", 0.35);
  const key = studio(ctx, { key: [-8, 16, 12], intensity: 2.3, table: mix(palette.paper, palette.env, 0.12) });
  key.shadow.radius = 5;
  // Khăn bàn chìm dần vào bóng tối phòng tiệc: không có mép bàn cắt ngang nền đèn
  scene.fog = new THREE.Fog(night, 17, 34);
  const back = new THREE.SpotLight(0xffd9a0, 40, 0, 0.55, 0.8, 1.2);
  back.position.set(2, 10, -10);
  back.target.position.set(0, 3, 0);
  scene.add(back, back.target);
  const catchL = new THREE.PointLight(0xfff0d0, 6, 14, 1.5);
  catchL.position.set(-3, 7, 5);
  scene.add(catchL);
  scene.environmentIntensity = 1;

  // Hậu cảnh tiệc cưới: đèn nhòe (vật đục: thủy tinh khúc xạ thấy được)
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 60),
    new THREE.MeshBasicMaterial({ map: bokehCanvas(night, "rgba(255,206,140,A)", 90, 12), toneMapped: false, fog: false }),
  );
  bg.position.set(0, 16, -34);
  scene.add(bg);

  /* ---- Thiệp dựng nghiêng bên trái ---- */
  const CW = 3.7;
  const CH = 5.2;
  const card = invitationCard(ctx, CW, CH, { px: 140, label: "Save the date" });
  const lean = 0.14;
  card.rotation.set(-lean, 0.32, 0, "YXZ");
  card.position.set(-3.7, (CH / 2) * Math.cos(lean), -1.6);
  scene.add(card);

  /* ---- Chai champagne bên phải ---- */
  const bottle = new THREE.Group();
  const glassGreen = new THREE.MeshPhysicalMaterial({ color: "#123322", roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.4 });
  const bottleMesh = new THREE.Mesh(lathe(BOTTLE), glassGreen);
  bottleMesh.castShadow = true;
  bottle.add(bottleMesh);
  const goldLeaf = new THREE.MeshPhysicalMaterial({ color: "#d6b46a", metalness: 1, roughness: 0.32, bumpMap: crinkle(5), bumpScale: 2 });
  bottle.add(new THREE.Mesh(lathe(FOIL_TOP, 64), goldLeaf));
  // Nhãn giấy kem in tên, ép nhũ (mặt trụ quấn quanh thân chai, giữa nhãn quay về phía khách)
  const LBL_H = 2.2;
  const LBL_A = 1.9; // góc ôm của nhãn (rad)
  const lp = new Print(Math.round(LBL_A * 1.01 * 170), Math.round(LBL_H * 170), rgbCss(mix(palette.paper, "#fff8e8", 0.4)), tex.paperImg, 0.6, 0.8);
  const lx = lp.W / 2;
  lp.frame(10, { foil: true, width: 4 });
  lp.frame(20, { foil: true, width: 1.5 });
  lp.text("Cuvée des mariés", lx, lp.H * 0.2, { family: data.headingFamily, size: lp.H * 0.08, weight: 600, spacing: 3, upper: true, color: "#5a4630", max: lp.W * 0.8 });
  lp.text(data.groomName, lx, lp.H * 0.42, { family: data.nameFamily, size: lp.H * 0.16, foil: true, max: lp.W * 0.82 });
  lp.text("&", lx, lp.H * 0.56, { family: data.nameFamily, size: lp.H * 0.1, foil: true });
  lp.text(data.brideName, lx, lp.H * 0.7, { family: data.nameFamily, size: lp.H * 0.16, foil: true, max: lp.W * 0.82 });
  lp.text(data.dateText, lx, lp.H * 0.86, { family: data.headingFamily, size: lp.H * 0.065, weight: 600, spacing: 2, color: "#5a4630", max: lp.W * 0.8 });
  const label = new THREE.Mesh(new THREE.CylinderGeometry(1.012, 1.012, LBL_H, 64, 1, true, -LBL_A / 2, LBL_A), lp.material(renderer, 0.8));
  label.position.y = 3.1;
  bottle.add(label);
  // Dải nhũ cổ chai
  const neckP = new Print(512, 96, "#c9a14e", undefined, 1, 0.3);
  neckP.text(`${data.groomName} & ${data.brideName}`.toUpperCase(), 256, 48, { family: data.headingFamily, size: 30, weight: 700, spacing: 4, color: "#4a3418", max: 230 });
  const neckBand = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.6, 0.6, 64, 1, true, -1.2, 2.4), neckP.material(renderer, 0.6));
  neckBand.position.y = 6.05;
  bottle.add(neckBand);
  bottle.position.set(4.1, 0, -3.2);
  bottle.scale.setScalar(0.92);
  bottle.rotation.y = -0.35;
  scene.add(bottle);

  /* ---- Ly ---- */
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    metalness: 0,
    roughness: 0.02,
    transmission: 1,
    thickness: 0.14,
    ior: 1.5,
    specularIntensity: 1,
    envMapIntensity: 2.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: "#f2c95e",
    emissive: "#7a5212",
    emissiveIntensity: 0.35,
    roughness: 0.06,
    transparent: true,
    opacity: 0.9,
    clearcoat: 1,
    depthWrite: false,
  });
  const goldRim = new THREE.MeshPhysicalMaterial({ color: "#e2c07a", metalness: 1, roughness: 0.18 });
  const satin = new THREE.MeshPhysicalMaterial({
    color: mix(palette.accent, "#ffffff", 0.3),
    roughness: 0.42,
    sheen: 1,
    sheenColor: mix(palette.accent, "#ffffff", 0.7),
    side: THREE.DoubleSide,
  });
  const glassGeo = lathe(GLASS);
  const liquidGeo = lathe(LIQUID);
  const rimGeo = new THREE.TorusGeometry(0.6, 0.018, 8, 96).rotateX(Math.PI / 2);

  // Nơ lụa buộc chân ly: nút thắt, hai quai và hai đuôi buông
  const BOW_Y = 2.35;
  const flat = (tan: THREE.Vector3) => new THREE.Vector3(0, 0, 1).cross(tan);
  const loop = (dir: number) =>
    ribbonStrip(
      [
        new THREE.Vector3(0, BOW_Y, 0.12),
        new THREE.Vector3(dir * 0.28, BOW_Y + 0.2, 0.2),
        new THREE.Vector3(dir * 0.5, BOW_Y + 0.08, 0.17),
        new THREE.Vector3(dir * 0.42, BOW_Y - 0.12, 0.16),
        new THREE.Vector3(dir * 0.14, BOW_Y - 0.04, 0.14),
      ],
      0.15,
      (_, t) => flat(t),
      { closed: true, segments: 50 },
    );
  const tail = (dir: number) =>
    ribbonStrip(
      [
        new THREE.Vector3(0, BOW_Y - 0.02, 0.13),
        new THREE.Vector3(dir * 0.16, BOW_Y - 0.45, 0.22),
        new THREE.Vector3(dir * 0.1, BOW_Y - 0.95, 0.24),
        new THREE.Vector3(dir * 0.24, BOW_Y - 1.4, 0.2),
      ],
      0.14,
      (_, t) => flat(t),
      { segments: 40, taper: (k) => 1 - k * 0.15 },
    );
  const bowGeos = [loop(-1), loop(1), tail(-1), tail(1)];
  const knotGeo = new THREE.SphereGeometry(0.11, 20, 12);
  const wrapGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.14, 24);

  const glow = glowSprite();
  const rand = rng(2);
  type Flute = { g: THREE.Group; bubbles: THREE.Points; pos: Float32Array; v: Float32Array };
  const flutes: Flute[] = [-1, 1].map((sideX) => {
    const g = new THREE.Group();
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.renderOrder = 2;
    const liquid = new THREE.Mesh(liquidGeo, liquidMat);
    liquid.renderOrder = 1;
    const rim = new THREE.Mesh(rimGeo, goldRim);
    rim.position.y = RIM - 0.01;
    g.add(liquid, glass, rim);
    // Nơ quay về phía khách
    const bow = new THREE.Group();
    for (const geo of bowGeos) {
      const m = new THREE.Mesh(geo, satin);
      m.castShadow = true;
      bow.add(m);
    }
    const knot = new THREE.Mesh(knotGeo, satin);
    knot.scale.set(1, 1.1, 0.7);
    knot.position.set(0, BOW_Y, 0.13);
    const wrap = new THREE.Mesh(wrapGeo, satin);
    wrap.position.y = BOW_Y;
    bow.add(knot, wrap);
    bow.rotation.y = -sideX * 0.4;
    g.add(bow);

    const n = 110;
    const pos = new Float32Array(n * 3);
    const v = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const y = 3.0 + rand() * (LIQ - 3.05);
      const r = (0.1 + (y - 3) * 0.28) * Math.sqrt(rand());
      const a = rand() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * r;
      v[i] = 0.35 + rand() * 0.5;
    }
    const bg2 = new THREE.BufferGeometry();
    bg2.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const bubbles = new THREE.Points(
      bg2,
      new THREE.PointsMaterial({ map: glow, size: 0.07, color: 0xfff6dc, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    bubbles.renderOrder = 3;
    g.add(bubbles);
    g.position.set(sideX * GX, 0, 0.6 + sideX * 0.2);
    g.rotation.y = sideX * 0.4;
    scene.add(g);
    return { g, bubbles, pos, v };
  });

  // Hoa thật rơi trên khăn bàn
  const flowers = await flowerTextures(ctx, 3);
  flowers.forEach((f, i) => {
    const m = flowerPlane(f, i === 2 ? 1.6 : 2.1);
    m.rotation.set(-Math.PI / 2, 0, [0.6, -0.4, 1.4][i]);
    m.position.set(...([[-2.2, 0.06, 2.6], [2.6, 0.06, 2.2], [-0.2, 0.05, 3.4]][i] as [number, number, number]));
    scene.add(m);
  });

  // Tia lóe khi cụng ly
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xfff0c8, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  flash.position.set(0, RIM - 0.25, 0.7);
  flash.scale.setScalar(2.6);
  scene.add(flash);
  // Kim tuyến bay khi cụng ly
  const NS = 160;
  const sp = new Float32Array(NS * 3);
  const sv = Array.from({ length: NS }, () => new THREE.Vector3());
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const sparkMat = new THREE.PointsMaterial({ map: glow, size: 0.13, color: 0xffe2a8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  scene.add(sparks);

  /* ---- Camera: góc thấp kiểu ảnh bàn tiệc, ly nằm nửa trên màn hình ---- */
  let dist = 20;
  const resize = () => {
    camera.near = 0.3;
    camera.updateProjectionMatrix();
    dist = fitDistance(camera, 12.5, 12.5);
  };

  let openAt = -1;
  let burst = false;
  let lifting = false;
  const from = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
  const look = new THREE.Vector3();
  const update = (t: number, dt: number) => {
    const s = openAt < 0 ? 0 : t - openAt;
    const live = ctx.reduced ? 0.3 : 1;

    // Hai ly nghiêng vào nhau, chạm miệng ly rồi tách nhẹ ra
    const meet = easeInOut(phase(s, 0.05, 0.55));
    const back2 = easeOut(phase(s, 0.62, 0.6));
    const k = meet - back2 * 0.35;
    flutes.forEach((f, i) => {
      const sx = i === 0 ? -1 : 1;
      // Ly trái quay -tilt thì miệng ly dịch sang phải (vào giữa) RIM·sin(tilt); hai miệng chạm khi k = 1
      const TILT = 0.1;
      f.g.rotation.z = sx * k * TILT;
      f.g.position.x = sx * lerp(GX, 0.6 + RIM * Math.sin(TILT), k);
      f.g.position.z = 0.6 + sx * 0.2 * (1 - k);
      // bọt
      const fizz = 1 + phase(s, 0.6, 0.2) * 3 * (1 - phase(s, 1.6, 1));
      for (let j = 0; j < f.v.length; j++) {
        f.pos[j * 3 + 1] += f.v[j] * dt * live * fizz;
        f.pos[j * 3] += Math.sin(t * 7 + j) * dt * 0.01;
        if (f.pos[j * 3 + 1] > LIQ - 0.03) {
          f.pos[j * 3 + 1] = 2.98 + Math.random() * 0.1;
          f.pos[j * 3] = (Math.random() - 0.5) * 0.08;
          f.pos[j * 3 + 2] = (Math.random() - 0.5) * 0.08;
        }
      }
      f.bubbles.geometry.attributes.position.needsUpdate = true;
    });

    // Lóe sáng ở điểm chạm
    const clink = phase(s, 0.55, 0.5);
    flash.material.opacity = clink > 0 ? Math.sin(clink * Math.PI) * 0.95 : 0;
    flash.scale.setScalar(1.5 + clink * 2.5);
    if (clink > 0 && !burst) {
      burst = true;
      for (let i = 0; i < NS; i++) {
        sp[i * 3] = 0;
        sp[i * 3 + 1] = RIM - 0.2;
        sp[i * 3 + 2] = 0.7;
        sv[i].set((Math.random() - 0.5) * 6, 1 + Math.random() * 4.5, (Math.random() - 0.3) * 3);
      }
    }
    if (burst) {
      sparkMat.opacity = 1 - phase(s, 1.4, 1);
      for (let i = 0; i < NS; i++) {
        sv[i].y -= dt * 3;
        sv[i].multiplyScalar(1 - dt * 0.6);
        sp[i * 3] += sv[i].x * dt;
        sp[i * 3 + 1] += sv[i].y * dt;
        sp[i * 3 + 2] += sv[i].z * dt;
      }
      sparkGeo.attributes.position.needsUpdate = true;
    }

    const orbit = Math.sin(t * 0.3) * 0.1 * (ctx.reduced ? 0 : 1);
    camera.position.set(Math.sin(orbit) * dist, 4.4, Math.cos(orbit) * dist);
    look.set(0, 2.6, -0.5);
    camera.lookAt(look);

    // Sau tiếng cụng ly, tấm thiệp nâng lên trước mắt khách
    const p = easeInOut(phase(s, 1.05, 1.25));
    if (p > 0) {
      if (!lifting) {
        lifting = true;
        card.updateMatrixWorld();
        card.getWorldPosition(from.pos);
        card.getWorldQuaternion(from.quat);
        card.castShadow = false;
      }
      liftToCamera(card, camera, from, CW, CH, p, 0.8);
    }
  };

  return {
    update,
    open: (t) => {
      if (openAt < 0) openAt = t;
    },
    resize,
  };
}
