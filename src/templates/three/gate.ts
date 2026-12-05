import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FOIL, easeInOut, glowSprite, luminance, mix, phase, rng, type Ctx, type Handle } from "./kit";

/**
 * Cổng son hai cánh: gỗ sơn mài (vân gỗ dưới lớp sơn bóng), khung nổi bo cạnh, đinh cửa vàng đúc,
 * vòng gõ cửa treo trên đế hoa văn. Ánh sáng lọt qua khe cửa; chạm thì vòng gõ nhấc lên,
 * hai cánh nặng nề mở vào trong, máy quay tiến qua cổng, nắng tràn ra cùng bụi vàng.
 * Nền trong suốt: cổng mở là lộ chính tấm thiệp phía sau.
 */

const D = 30;
const FOV = 30;
const GAP = 0.05; // khe giữa hai cánh (để lọt sáng)
const GLINT = 12; // đèn nhỏ trôi trước cổng (mạnh quá thì sơn bóng lóa trắng)

/** Vân gỗ dưới lớp sơn: bump (vân + rãnh ghép ván) và màu (vân in rất nhẹ qua lớp sơn) */
function woodCanvases() {
  const W = 512;
  const H = 1024;
  const raw = document.createElement("canvas");
  raw.width = W;
  raw.height = H;
  const g = raw.getContext("2d")!;
  g.fillStyle = "rgb(128,128,128)";
  g.fillRect(0, 0, W, H);
  const r = rng(7);
  for (let i = 0; i < 520; i++) {
    const x0 = r() * W;
    const a1 = 1.5 + r() * 6;
    const f1 = 0.002 + r() * 0.008;
    const a2 = r() * 2;
    const f2 = 0.02 + r() * 0.03;
    const ph = r() * 6.28;
    const v = Math.round(128 + (r() - 0.5) * 80);
    g.strokeStyle = `rgba(${v},${v},${v},${0.25 + r() * 0.5})`;
    g.lineWidth = 0.6 + r() * 2.4;
    g.beginPath();
    for (let y = -8; y <= H + 8; y += 8) {
      const x = x0 + a1 * Math.sin(y * f1 + ph) + a2 * Math.sin(y * f2 + ph * 2);
      if (y < 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  // Rãnh ghép ván
  g.fillStyle = "rgb(60,60,60)";
  for (const k of [1, 2]) g.fillRect((W * k) / 3 - 1.5, 0, 3, H);

  const bump = document.createElement("canvas");
  bump.width = W;
  bump.height = H;
  const gb = bump.getContext("2d")!;
  gb.filter = "blur(0.7px)";
  gb.drawImage(raw, 0, 0);

  const color = document.createElement("canvas");
  color.width = W;
  color.height = H;
  const gc = color.getContext("2d")!;
  gc.fillStyle = "#fff";
  gc.fillRect(0, 0, W, H);
  gc.globalCompositeOperation = "multiply";
  gc.globalAlpha = 0.3;
  gc.drawImage(bump, 0, 0);
  // Sơn mài lâu năm: sáng hơn chút ở giữa cánh, sẫm dần về mép
  gc.globalAlpha = 1;
  const lg = gc.createLinearGradient(0, 0, W, 0);
  lg.addColorStop(0, "rgb(205,205,205)");
  lg.addColorStop(0.5, "rgb(255,255,255)");
  lg.addColorStop(1, "rgb(205,205,205)");
  gc.fillStyle = lg;
  gc.fillRect(0, 0, W, H);
  return { bump, color };
}

/** Hoa văn đúc nổi trên đế vòng gõ cửa */
function plateBump() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgb(128,128,128)";
  g.fillRect(0, 0, S, S);
  const cx = S / 2;
  g.strokeStyle = "rgb(225,225,225)";
  g.lineWidth = 16;
  g.beginPath();
  g.arc(cx, cx, S * 0.44, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "rgb(210,210,210)";
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    g.beginPath();
    g.arc(cx + Math.cos(a) * S * 0.37, cx + Math.sin(a) * S * 0.37, 7, 0, Math.PI * 2);
    g.fill();
  }
  // Tám cánh hoa
  for (let i = 0; i < 8; i++) {
    g.save();
    g.translate(cx, cx);
    g.rotate((i / 8) * Math.PI * 2);
    const grad = g.createLinearGradient(0, 0, 0, -S * 0.3);
    grad.addColorStop(0, "rgb(150,150,150)");
    grad.addColorStop(0.6, "rgb(215,215,215)");
    grad.addColorStop(1, "rgb(170,170,170)");
    g.fillStyle = grad;
    g.beginPath();
    g.ellipse(0, -S * 0.19, S * 0.06, S * 0.12, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  const out = document.createElement("canvas");
  out.width = out.height = S;
  const go = out.getContext("2d")!;
  go.filter = "blur(2px)";
  go.drawImage(c, 0, 0);
  return out;
}

/** Vệt sáng sau cổng: sáng ở giữa, tỏa dọc */
function beamCanvas() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  const lg = g.createLinearGradient(0, 0, 256, 0);
  lg.addColorStop(0, "rgba(255,214,150,0)");
  lg.addColorStop(0.35, "rgba(255,226,170,0.35)");
  lg.addColorStop(0.5, "rgba(255,246,220,1)");
  lg.addColorStop(0.65, "rgba(255,226,170,0.35)");
  lg.addColorStop(1, "rgba(255,214,150,0)");
  g.fillStyle = lg;
  g.fillRect(0, 0, 256, 256);
  // mờ dần lên trên/xuống dưới
  g.globalCompositeOperation = "destination-in";
  const vg = g.createLinearGradient(0, 0, 0, 256);
  vg.addColorStop(0, "rgba(0,0,0,0.35)");
  vg.addColorStop(0.5, "rgba(0,0,0,1)");
  vg.addColorStop(1, "rgba(0,0,0,0.35)");
  g.fillStyle = vg;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function gateScene(ctx: Ctx): Handle {
  const { scene, camera, palette, renderer } = ctx;
  camera.fov = FOV;
  camera.updateProjectionMatrix();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  /* ---- Chất liệu ---- */
  let lacquerColor = palette.panel.clone();
  if (luminance(lacquerColor) > 0.08) lacquerColor = mix(lacquerColor, "#000000", 0.35);
  const wood = woodCanvases();
  const woodMap = new THREE.CanvasTexture(wood.color);
  woodMap.colorSpace = THREE.SRGBColorSpace;
  woodMap.anisotropy = aniso;
  const woodBump = new THREE.CanvasTexture(wood.bump);
  woodBump.anisotropy = aniso;
  const lacquer = new THREE.MeshPhysicalMaterial({
    color: lacquerColor,
    map: woodMap,
    bumpMap: woodBump,
    bumpScale: 1.2,
    roughness: 0.5,
    clearcoat: 0.5,
    clearcoatRoughness: 0.28,
  });
  // Khung nổi: cùng sơn, vân chạy theo chiều dài thanh
  const lacquerFrame = lacquer.clone();
  lacquerFrame.color = mix(lacquerColor, "#000000", 0.12);

  const goldColor = mix(new THREE.Color(FOIL), palette.accent, 0.15);
  const gold = new THREE.MeshStandardMaterial({ color: goldColor, metalness: 1, roughness: 0.3 });
  const goldAged = new THREE.MeshStandardMaterial({ color: mix(goldColor, "#3a2408", 0.25), metalness: 1, roughness: 0.42 });
  const plateTex = new THREE.CanvasTexture(plateBump());
  const plateGold = new THREE.MeshStandardMaterial({ color: goldColor, metalness: 1, roughness: 0.34, bumpMap: plateTex, bumpScale: 4 });

  /* ---- Ánh sáng ---- */
  const key = new THREE.SpotLight(0xfff0dc, 3.4, 0, 0.62, 0.9, 0);
  // Đèn xiên hẳn từ trên trái: điểm phản chiếu trên sơn bóng rơi ra ngoài khung hình
  key.position.set(-20, 18, 26);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  key.shadow.camera.near = 18;
  key.shadow.camera.far = 70;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x1a0a06, 0.3));
  scene.environmentIntensity = 0.5;
  // Đèn nhỏ ấm trôi chậm trước cổng: đinh vàng lần lượt lóe sáng
  const glint = new THREE.PointLight(0xffe2b0, GLINT, 0, 2);
  scene.add(glint);
  // Nắng sau cổng: chiếu sáng mép cánh khi cổng mở
  const back = new THREE.PointLight(0xffe6c0, 0, 0, 2);
  back.position.set(0, 2, -6);
  scene.add(back);

  /* ---- Vệt sáng sau cổng ---- */
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamCanvas(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.5,
  });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), beamMat);
  beam.position.z = -0.8;
  scene.add(beam);

  /* ---- Bụi vàng bay trong nắng ---- */
  const DUST = 160;
  const dustPos = new Float32Array(DUST * 3);
  const dustSeed = new Float32Array(DUST * 4);
  const dr = rng(31);
  for (let i = 0; i < DUST; i++) {
    dustSeed.set([dr(), dr(), dr(), dr()], i * 4);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    map: glowSprite(),
    color: 0xffdca0,
    size: 0.16,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.5,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);

  /* ---- Hai cánh cổng (dựng lại khi đổi kích thước màn hình) ---- */
  type Leaf = { pivot: THREE.Group; side: -1 | 1; ring: THREE.Group };
  let leaves: Leaf[] = [];
  let built: THREE.Group | null = null;
  let vw = 20;
  let vh = 16;

  const build = () => {
    if (built) {
      scene.remove(built);
      built.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    }
    built = new THREE.Group();
    leaves = [];
    const Wt = vw * 1.06;
    const Ht = vh * 1.06;
    const leafW = Wt / 2 - GAP;
    const leafH = Ht;
    const T = 0.55;
    const f = THREE.MathUtils.clamp(Math.min(leafW, leafH) * 0.07, 0.32, 0.85); // bề rộng khung
    const lift = 0.16; // khung nổi khỏi mặt cánh
    const Rk = THREE.MathUtils.clamp(leafW * 0.13, 0.42, 0.95); // bán kính đế vòng gõ

    const stud = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    stud.rotateX(Math.PI / 2);
    const plateGeo = new THREE.CylinderGeometry(Rk, Rk * 1.04, 0.12, 72);
    plateGeo.rotateX(Math.PI / 2);
    const bossGeo = new THREE.SphereGeometry(Rk * 0.2, 32, 16);
    const ringGeo = new THREE.TorusGeometry(Rk * 0.62, Rk * 0.075, 20, 80);
    const loopGeo = new THREE.TorusGeometry(Rk * 0.12, Rk * 0.04, 12, 32);

    for (const side of [-1, 1] as const) {
      const pivot = new THREE.Group();
      pivot.position.x = side * (Wt / 2);
      const leaf = new THREE.Group();
      leaf.position.x = -side * (leafW / 2);
      pivot.add(leaf);

      const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = m.receiveShadow = true;
        leaf.add(m);
        return m;
      };

      // Thân cánh
      add(new RoundedBoxGeometry(leafW, leafH, T, 3, 0.06), lacquer, 0, 0, -T / 2);
      // Khung: hai thanh đứng, ba thanh ngang (trên, giữa, dưới)
      const zF = lift / 2;
      add(new RoundedBoxGeometry(f, leafH, lift, 3, 0.05), lacquerFrame, -leafW / 2 + f / 2, 0, zF);
      add(new RoundedBoxGeometry(f, leafH, lift, 3, 0.05), lacquerFrame, leafW / 2 - f / 2, 0, zF);
      for (const y of [leafH / 2 - f / 2, 0, -leafH / 2 + f / 2]) {
        add(new RoundedBoxGeometry(leafW - 2 * f + 0.02, y === 0 ? f * 1.3 : f, lift, 3, 0.05), lacquerFrame, 0, y, zF);
      }
      // Chỉ vàng viền trong mỗi ô cánh
      const iw = leafW - 2 * f;
      const panelH = leafH / 2 - f - (f * 1.3) / 2;
      const inset = Math.min(0.22, f * 0.35);
      const lineW = 0.05;
      for (const sy of [1, -1]) {
        const cy = sy * ((f * 1.3) / 2 + panelH / 2);
        const w = iw - inset * 2;
        const h = panelH - inset * 2;
        add(new THREE.BoxGeometry(w, lineW, 0.03), goldAged, 0, cy + h / 2, 0.015);
        add(new THREE.BoxGeometry(w, lineW, 0.03), goldAged, 0, cy - h / 2, 0.015);
        add(new THREE.BoxGeometry(lineW, h, 0.03), goldAged, -w / 2, cy, 0.015);
        add(new THREE.BoxGeometry(lineW, h, 0.03), goldAged, w / 2, cy, 0.015);

        // Đinh cửa vàng: lưới đều trong ô
        const xs = w / 2 - inset * 1.6;
        const ys = h / 2 - inset * 1.6;
        const cols = THREE.MathUtils.clamp(Math.round((2 * xs) / 1.3), 1, 7) + 1;
        const rows = THREE.MathUtils.clamp(Math.round((2 * ys) / 1.3), 1, 6) + 1;
        const sx = (2 * xs) / (cols - 1);
        const sy2 = (2 * ys) / (rows - 1);
        const rs = THREE.MathUtils.clamp(Math.min(sx, sy2) * 0.2, 0.11, 0.24);
        const inst = new THREE.InstancedMesh(stud, gold, cols * rows);
        inst.castShadow = inst.receiveShadow = true;
        const m4 = new THREE.Matrix4();
        let n = 0;
        for (let i = 0; i < cols; i++)
          for (let j = 0; j < rows; j++) {
            m4.makeScale(rs, rs, rs * 0.8).setPosition(-xs + i * sx, cy - ys + j * sy2, 0);
            inst.setMatrixAt(n++, m4);
          }
        leaf.add(inst);
      }

      // Vòng gõ cửa trên thanh ngang giữa, sát mép trong
      const kx = -side * (leafW / 2 - f - Rk * 1.15);
      const knock = new THREE.Group();
      knock.position.set(kx, 0, lift);
      leaf.add(knock);
      const plate = new THREE.Mesh(plateGeo, plateGold);
      plate.position.z = 0.06;
      plate.castShadow = plate.receiveShadow = true;
      const boss = new THREE.Mesh(bossGeo, gold);
      boss.position.z = 0.12;
      boss.scale.z = 0.7;
      boss.castShadow = true;
      const loop = new THREE.Mesh(loopGeo, gold);
      loop.position.set(0, -Rk * 0.16, 0.2);
      loop.rotation.y = Math.PI / 2;
      knock.add(plate, boss, loop);
      const ring = new THREE.Group();
      ring.position.set(0, -Rk * 0.24, 0.22);
      const ringMesh = new THREE.Mesh(ringGeo, gold);
      ringMesh.position.y = -Rk * 0.62;
      ringMesh.castShadow = true;
      ring.add(ringMesh);
      knock.add(ring);

      built.add(pivot);
      leaves.push({ pivot, side, ring });
    }
    scene.add(built);

    beam.scale.set(Wt * 0.55, Ht, 1);
    key.target.position.set(0, -1, 0);
  };

  const resize = (aspect: number) => {
    const nh = 2 * D * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const nw = nh * aspect;
    if (built && Math.abs(nw - vw) < 0.05 && Math.abs(nh - vh) < 0.05) return;
    vw = nw;
    vh = nh;
    build();
  };

  let openAt = -1;
  const update = (t: number) => {
    const s = openAt < 0 ? 0 : t - openAt;
    const opened = openAt >= 0;

    // Mở cổng: cánh nặng, khởi đầu chậm rồi trôi, cuối hơi nảy nhẹ khi chạm điểm dừng
    const g = easeInOut(phase(s, 0.35, 1.9));
    const settle = phase(s, 2.0, 0.6);
    const angle = g * 1.72 + Math.sin(settle * Math.PI) * 0.03;
    // Cú gõ: vòng nhấc lên rồi rơi xuống trước khi cổng mở
    const knock = Math.sin(phase(s, 0, 0.35) * Math.PI);
    for (const { pivot, side, ring } of leaves) {
      pivot.rotation.y = -side * angle;
      // Mở chốt: cánh nhích ra trước một chút
      pivot.position.z = Math.sin(phase(s, 0.25, 0.3) * Math.PI) * 0.12;
      const sway = ctx.reduced ? 0 : 0.035 * Math.sin(t * 1.3 + side);
      const swing = opened ? 0.3 * Math.sin(s * 7) * Math.exp(-s * 1.6) * phase(s, 0.35, 0.2) : 0;
      ring.rotation.x = -knock * 0.7 + sway + swing;
      ring.rotation.z = 0.04 * Math.sin(t * 0.9 + side * 2);
    }

    // Máy quay tiến qua cổng
    const push = easeInOut(phase(s, 0.6, 2.0));
    camera.position.set(0, 0, D - push * D * 0.3);
    camera.lookAt(0, 0, 0);

    // Đèn lóe trên đinh vàng
    const drift = ctx.reduced ? 0 : 1;
    glint.position.set(Math.sin(t * 0.33) * vw * 0.42 * drift, Math.cos(t * 0.27) * vh * 0.3 * drift, 7);
    glint.intensity = GLINT * (1 - g);

    // Nắng sau cổng: khe sáng nhấp nháy nhẹ khi đóng, tràn ra khi mở
    const leak = 0.45 + (ctx.reduced ? 0 : 0.1 * Math.sin(t * 1.7) + 0.05 * Math.sin(t * 4.3));
    beamMat.opacity = Math.min(1, leak + g * 0.9) * (1 - phase(s, 1.6, 0.8) * 0.6);
    beam.scale.x = vw * 1.06 * (0.25 + g * 0.6);
    back.intensity = g * 260;

    // Bụi: trôi lững lờ trước cổng, cuộn theo luồng gió khi cổng mở
    for (let i = 0; i < DUST; i++) {
      const [a, b, c, d] = dustSeed.subarray(i * 4, i * 4 + 4);
      const x = (a - 0.5) * vw * 1.1 + Math.sin(t * (0.2 + d * 0.3) + c * 9) * 0.6;
      const y = (((b + t * (0.015 + d * 0.02)) % 1) - 0.5) * vh * 1.1;
      const z = 0.4 + c * 9 + g * (2 + d * 4);
      dustPos.set([x, y, z], i * 3);
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = 0.35 + g * 0.5 + (ctx.reduced ? 0 : 0.1 * Math.sin(t * 2));
  };

  return {
    update,
    open: (t) => {
      if (openAt < 0) openAt = t;
    },
    resize,
  };
}
