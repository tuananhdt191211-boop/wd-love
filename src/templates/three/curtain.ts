import * as THREE from "three";
import { clamp01, easeInOut, lerp, luminance, mix, phase, rng, type Ctx, type Handle } from "./kit";

/**
 * Rèm nhung sân khấu, nếp vải mô phỏng theo từng đỉnh lưới: kéo rèm thì nếp dồn lại sâu hơn,
 * mép dưới đi trễ hơn mép trên (vải nặng), vải lay theo quán tính. Nền trong suốt: rèm mở là lộ chính tấm thiệp.
 */

const SEG_X = 150;
const SEG_Y = 40;
const D = 30;
const FOV = 30;

/** Lông nhung: hạt rất nhỏ, lặp dày */
function pileTexture() {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgb(128,128,128)";
  g.fillRect(0, 0, S, S);
  const r = rng(11);
  for (let i = 0; i < 9000; i++) {
    const v = Math.round(128 + (r() - 0.5) * 90);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(r() * S, r() * S, 1 + r(), 1 + r() * 2.5); // lông hơi xuôi theo chiều dọc
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(26, 18);
  return t;
}

/** Tô màu theo đỉnh: nếp lõm tối sâu (khe nếp ít ánh sáng lọt vào), gấu và đầu rèm hơi tối */
function shade(geo: THREE.BufferGeometry, base: THREE.Color, ao: (i: number) => number) {
  const n = geo.attributes.position.count;
  let col = geo.attributes.color as THREE.BufferAttribute | undefined;
  if (!col) {
    col = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    geo.setAttribute("color", col);
  }
  for (let i = 0; i < n; i++) {
    const k = ao(i);
    col.setXYZ(i, base.r * k, base.g * k, base.b * k);
  }
  col.needsUpdate = true;
}

export function curtainScene(ctx: Ctx): Handle {
  const { scene, camera, palette } = ctx;
  camera.fov = FOV;
  camera.updateProjectionMatrix();

  // Màu nhung: lấy màu đậm của mẫu, giữ bão hòa (nhung thật rất sâu màu)
  let velvetColor = mix(palette.env, palette.accent, 0.3);
  if (luminance(velvetColor) > 0.05) velvetColor = mix(velvetColor, "#000000", 0.55);
  const hsl = { h: 0, s: 0, l: 0 };
  velvetColor.getHSL(hsl);
  velvetColor.setHSL(hsl.h, Math.min(1, hsl.s * 1.35), hsl.l);

  // Nhung: lông tơ rất mịn (bump hạt nhỏ), sáng lóa ở sườn nếp (sheen), tối sâu trong khe nếp (màu đỉnh)
  const velvet = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.95,
    specularIntensity: 0.25, // nhung gần như không phản chiếu kiểu bóng láng
    sheen: 0.75,
    sheenRoughness: 0.5,
    sheenColor: mix(velvetColor, "#ffe6cc", 0.22),
    bumpMap: pileTexture(),
    bumpScale: 0.25,
    side: THREE.DoubleSide,
  });
  const gold = new THREE.MeshStandardMaterial({ color: "#c9a14e", metalness: 1, roughness: 0.32 });

  /* ---- Ánh sáng sân khấu: một vùng sáng giữa, tối dần ra hai bên; rèm tự đổ bóng vào khe nếp ---- */
  const top = new THREE.SpotLight(0xfff0dc, 5.5, 0, 0.42, 0.9, 0);
  top.position.set(-3, 16, 30);
  top.target.position.set(0, -1, 0);
  top.castShadow = true;
  top.shadow.mapSize.set(1024, 1024);
  top.shadow.radius = 4;
  top.shadow.bias = -0.0008;
  top.shadow.camera.near = 15;
  top.shadow.camera.far = 60;
  const footL = new THREE.SpotLight(0xffb070, 0.9, 0, 0.5, 1, 0);
  footL.position.set(-8, -16, 16);
  const footR = footL.clone();
  footR.position.set(8, -16, 16);
  scene.add(top, top.target, footL, footR, new THREE.HemisphereLight(0xfff4ea, 0x100404, 0.12));
  scene.environmentIntensity = 0.12;

  /* ---- Hai cánh rèm ---- */
  const makePanel = () => {
    const geo = new THREE.PlaneGeometry(1, 1, SEG_X, SEG_Y);
    shade(geo, velvetColor, () => 1);
    const uv = geo.attributes.uv;
    const m = new THREE.Mesh(geo, velvet);
    m.castShadow = m.receiveShadow = true;
    return { mesh: m, geo, uv };
  };
  const left = makePanel();
  const right = makePanel();
  scene.add(left.mesh, right.mesh);

  /* ---- Diềm rèm phía trên + dây vàng ---- */
  const valGeo = new THREE.PlaneGeometry(1, 1, 220, 8);
  shade(valGeo, velvetColor, () => 1);
  const valance = new THREE.Mesh(valGeo, velvet);
  valance.castShadow = true;
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 12), gold);
  rope.rotation.z = Math.PI / 2;
  // Diềm, dây viền vàng dọc mép múi và tua rua vàng: cùng một nhóm để kéo lên cùng nhau
  const valGroup = new THREE.Group();
  valGroup.add(valance);
  scene.add(valGroup, rope);
  let braid: THREE.Mesh | null = null;
  let fringe: THREE.InstancedMesh | null = null;
  let fringeBase: { x: number; y: number; z: number; len: number; ph: number }[] = [];
  const strand = new THREE.CylinderGeometry(0.018, 0.012, 1, 5);
  strand.translate(0, -0.5, 0); // treo từ đỉnh
  const fringeMat = new THREE.MeshStandardMaterial({ color: "#c9a14e", metalness: 0.85, roughness: 0.45 });
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const one = new THREE.Vector3();
  const at = new THREE.Vector3();

  let vw = 20;
  let vh = 16;
  const layoutValance = () => {
    const p = valGeo.attributes.position;
    const uv = valGeo.attributes.uv;
    const col = valGeo.attributes.color;
    const h = vh * 0.13;
    const swags = Math.max(3, Math.round(vw / 4));
    const pleats = (vw * 1.1) / 0.7;
    // Mép dưới của diềm tại u: theo múi võng
    const hem = (u: number) => {
      const sw = Math.abs(Math.sin(u * Math.PI * swags));
      return { y: vh / 2 + 0.2 - (h + sw * 0.45), z: 0.9 + 0.16 * Math.sin(u * Math.PI * 2 * pleats) + 0.2 };
    };
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      const x = (u - 0.5) * vw * 1.1;
      // Diềm xếp nếp, mép dưới võng thành từng múi
      const sw = Math.abs(Math.sin(u * Math.PI * swags));
      const y = vh / 2 + 0.2 - (1 - v) * (h + sw * 0.45);
      const fold = Math.sin(u * Math.PI * 2 * pleats);
      const z = 0.9 + 0.16 * fold * (0.4 + 0.6 * (1 - v)) + (1 - v) * 0.2;
      p.setXYZ(i, x, y, z);
      const ao = (0.45 + 0.55 * Math.pow((fold + 1) / 2, 1.2)) * (0.6 + 0.4 * (1 - v));
      col.setXYZ(i, velvetColor.r * ao, velvetColor.g * ao, velvetColor.b * ao);
    }
    p.needsUpdate = true;
    col.needsUpdate = true;
    valGeo.computeVertexNormals();
    rope.scale.y = vw * 1.1;
    rope.position.set(0, vh / 2 + 0.2 - h - 0.05, 1.5);

    // Dây viền vàng chạy theo mép múi
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 240; i++) {
      const u = i / 240;
      const hm = hem(u);
      pts.push(new THREE.Vector3((u - 0.5) * vw * 1.1, hm.y + 0.04, hm.z + 0.05));
    }
    if (braid) {
      valGroup.remove(braid);
      braid.geometry.dispose();
    }
    braid = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 480, 0.07, 8), gold);
    braid.castShadow = true;
    valGroup.add(braid);

    // Tua rua: sợi vàng mảnh rủ xuống từ mép múi
    if (fringe) {
      valGroup.remove(fringe);
      fringe.dispose();
    }
    const count = Math.round((vw * 1.1) / 0.06);
    fringeBase = [];
    const r = rng(5);
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      const hm = hem(u);
      fringeBase.push({ x: (u - 0.5) * vw * 1.1, y: hm.y, z: hm.z + 0.04, len: 0.42 + r() * 0.08, ph: r() * 6.28 });
    }
    fringe = new THREE.InstancedMesh(strand, fringeMat, count);
    fringe.castShadow = true;
    fringe.frustumCulled = false;
    valGroup.add(fringe);
  };

  const swayFringe = (t: number, gust: number) => {
    if (!fringe) return;
    for (let i = 0; i < fringeBase.length; i++) {
      const f = fringeBase[i];
      const a = (ctx.reduced ? 0 : 0.05 * Math.sin(t * 1.6 + f.ph + f.x * 0.8)) + gust * Math.sin(t * 9 + f.x * 1.5) * 0.35;
      q.setFromEuler(e.set(a * 0.6, 0, a));
      m4.compose(at.set(f.x, f.y, f.z), q, one.set(1, f.len, 1));
      fringe.setMatrixAt(i, m4);
    }
    fringe.instanceMatrix.needsUpdate = true;
  };

  const resize = (aspect: number) => {
    vh = 2 * D * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    vw = vh * aspect;
    layoutValance();
  };

  let openAt = -1;
  const panel = (pn: ReturnType<typeof makePanel>, side: -1 | 1, t: number, p: number) => {
    const pos = pn.geo.attributes.position;
    const col = pn.geo.attributes.color;
    const pw = vw / 2 + 0.6; // chồng mép ở giữa
    const outer = (side * vw) / 2 + side * 0.4;
    const folds = Math.max(5, Math.round(pw / 0.85));
    for (let i = 0; i < pos.count; i++) {
      const u = pn.uv.getX(i); // 0 → 1 theo chiều ngang của tấm
      const v = pn.uv.getY(i); // 1 = trên
      // Mép dưới đi trễ hơn (vải nặng); mép trong chạy trước mép ngoài
      const lag = (1 - v) * 0.22;
      const g = easeInOut(clamp01((p - lag) / (1 - 0.22)));
      const width = pw * lerp(1, 0.13, g);
      // k: 0 ở mép ngoài, 1 ở mép trong
      const k = side < 0 ? u : 1 - u;
      const x = outer - side * k * width;
      // Dồn càng chặt thì nếp càng sâu
      const amp = 0.42 * Math.min(2.6, Math.sqrt(pw / width));
      const motion = 4 * g * (1 - g);
      // Nếp không đều (ba sóng chồng nhau), loe dần xuống gấu rèm
      const th = k * folds * Math.PI * 2;
      const shape = Math.sin(th + 0.6 + (1 - v) * 0.5) + 0.35 * Math.sin(1.93 * th + 1.7) + 0.18 * Math.sin(3.1 * th + 0.4);
      let z = (amp / 1.2) * shape * (0.7 + 0.5 * (1 - v));
      z += motion * 0.6 * Math.sin(k * 5 - t * 7 + v * 2) * k;
      if (!ctx.reduced) z += 0.05 * Math.sin(k * 9 + t * 1.1 + v * 3);
      // Rèm chạm sàn hơi xòe, kéo đi thì vạt dưới văng ra
      const y = (v - 0.5) * vh * 1.08 - (1 - v) * 0.1;
      const swing = motion * (1 - v) * 0.9 * side;
      pos.setXYZ(i, x + swing * k, y, z);
      // Khe nếp tối sâu, đỉnh nếp giữ màu; mép trên (dưới diềm) và gấu hơi tối
      const crest = Math.pow(clamp01((shape + 1.53) / 3.06), 1.4);
      const ends = 0.7 + 0.3 * Math.pow(Math.sin(v * Math.PI), 0.35);
      const ao = (0.22 + 0.78 * crest) * ends;
      col.setXYZ(i, velvetColor.r * ao, velvetColor.g * ao, velvetColor.b * ao);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    pn.geo.computeVertexNormals();
  };

  const update = (t: number) => {
    camera.position.set(0, 0, D);
    camera.lookAt(0, 0, 0);
    const s = openAt < 0 ? 0 : t - openAt;
    const p = phase(s, 0.2, 1.6);
    panel(left, -1, t, p);
    panel(right, 1, t, p);
    // Diềm và dây vàng lên khỏi khung khi rèm mở gần hết
    const up = easeInOut(phase(s, 1.1, 0.8));
    valGroup.position.y = up * vh * 0.2;
    swayFringe(t, 4 * p * (1 - p));
    rope.position.y = vh / 2 + 0.2 - vh * 0.13 - 0.05 + up * vh * 0.2;
    rope.position.z = 1.5;
  };

  return {
    update,
    open: (t) => {
      if (openAt < 0) openAt = t;
    },
    resize,
  };
}
