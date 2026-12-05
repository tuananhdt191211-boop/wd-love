import * as THREE from "three";
import {
  Print,
  easeIn,
  easeInOut,
  fitDistance,
  flowerPlane,
  flowerTextures,
  invitationCard,
  liftToCamera,
  lerp,
  luminance,
  mix,
  phase,
  rgbCss,
  studio,
  type Ctx,
  type Handle,
} from "./kit";

/**
 * Tráp tròn sơn mài (hộp tròn đựng lễ): đế loe, thân tròn sơn son bóng như gương (clearcoat) với dải cánh sen
 * và tên cô dâu chú rể nhũ vàng, nắp vòm dát chữ Song Hỷ, núm búp sen bằng đồng vàng. Trong lót lụa, đặt tấm thiệp ép nhũ.
 * Dáng tròn có chủ ý: hộp chữ nhật sơn đỏ nắp phẳng trông như cỗ áo quan, kiêng kỵ ở đám cưới.
 * Chạm: nắp nhấc lên, ngả ra sau rồi rời khung hình; tấm thiệp nâng lên trước mắt khách.
 */

const R = 3.4; // bán kính thân
const BH = 2.5; // chiều cao thân
const T = 0.16; // độ dày thành
const FOOT = 0.42; // chiều cao đế
const LR = R + 0.16; // bán kính nắp
const LH = 0.85; // chiều cao vành nắp
const DOME = 0.5; // độ vồng mặt nắp
const PX = 110; // điểm ảnh / đơn vị

const HY = "囍";
const CJK = `"Noto Serif CJK SC", "Noto Serif SC", "Songti SC", "SimSun", "Microsoft YaHei", "PingFang SC", serif`;
const GOLD = [
  ["g", "#d6ad5c"],
  ["gm", "rgb(0,60,255)"],
  ["gb", "rgb(175,175,175)"],
] as const;

/** Vẽ cùng một hình nhũ vàng lên cả ba lớp (màu, kim loại, nổi) */
function gold(p: Print, draw: (g: CanvasRenderingContext2D, style: string) => void) {
  for (const [k, style] of GOLD) {
    const g = p[k];
    g.save();
    draw(g, style);
    g.restore();
  }
}

/** Nền sơn mài: màu có độ sâu, vệt sáng mờ như lớp sơn mài mài bóng */
function lacquerBase(p: Print, radial: boolean) {
  const g = p.g;
  const grad = radial
    ? g.createRadialGradient(p.W / 2, p.H / 2, 0, p.W / 2, p.H / 2, p.W / 2)
    : g.createLinearGradient(0, 0, 0, p.H);
  grad.addColorStop(0, "rgba(255,255,255,0.05)");
  grad.addColorStop(radial ? 0.7 : 0.5, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.25)");
  g.fillStyle = grad;
  g.fillRect(0, 0, p.W, p.H);
}

/** Dải cánh sen chạy quanh thân (hình vòm nhọn lặp lại) */
function lotusBand(p: Print, y: number, h: number, n: number, up: boolean) {
  const w = p.W / n;
  gold(p, (g, style) => {
    g.strokeStyle = style;
    g.lineWidth = 3;
    for (let i = 0; i < n; i++) {
      const x = i * w;
      const base = up ? y + h : y;
      const tip = up ? y : y + h;
      g.beginPath();
      g.moveTo(x + w * 0.06, base);
      g.bezierCurveTo(x + w * 0.06, lerp(base, tip, 0.55), x + w * 0.38, lerp(base, tip, 0.8), x + w / 2, tip);
      g.bezierCurveTo(x + w * 0.62, lerp(base, tip, 0.8), x + w * 0.94, lerp(base, tip, 0.55), x + w * 0.94, base);
      g.stroke();
      // gân giữa cánh
      g.beginPath();
      g.moveTo(x + w / 2, base);
      g.lineTo(x + w / 2, lerp(base, tip, 0.55));
      g.stroke();
    }
  });
}

function rule(p: Print, y: number, width: number) {
  gold(p, (g, style) => {
    g.fillStyle = style;
    g.fillRect(0, y - width / 2, p.W, width);
  });
}

/** Chữ Hỷ trong vòng tròn nhũ */
function hyMedallion(p: Print, x: number, y: number, r: number) {
  gold(p, (g, style) => {
    g.strokeStyle = style;
    g.lineWidth = Math.max(3, r * 0.06);
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = Math.max(1.5, r * 0.025);
    g.beginPath();
    g.arc(x, y, r * 0.88, 0, Math.PI * 2);
    g.stroke();
  });
  p.text(HY, x, y + r * 0.04, { family: CJK, size: r * 1.25, weight: 700, foil: true });
}

/** UV phẳng nhìn từ trên xuống (như CircleGeometry nằm ngang): ảnh vuông phủ lên mặt tròn */
function planarUV(geo: THREE.BufferGeometry, radius: number) {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / (2 * radius) + 0.5;
    uv[i * 2 + 1] = 0.5 - pos.getZ(i) / (2 * radius);
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

const lathe = (pts: number[][], seg = 128) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
/** Mặt trụ quanh trục y, giữa ảnh (u = 0.5) quay về phía trước (+z) */
const sleeve = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 160, 1, true, -Math.PI, Math.PI * 2);

export async function lacquerScene(ctx: Ctx): Promise<Handle> {
  const { scene, camera, renderer, palette, data } = ctx;

  const key = studio(ctx, { key: [-10, 22, 15], intensity: 2.6, table: mix(palette.paper, palette.env, 0.2) });
  key.shadow.radius = 6;
  scene.environmentIntensity = 0.9;
  const rimL = new THREE.DirectionalLight(0xfff2e0, 1.1);
  rimL.position.set(9, 10, -9);
  scene.add(rimL);
  const glowL = new THREE.PointLight(0xffd8a0, 0, 12, 1.6);
  glowL.position.set(0, FOOT + BH + 1, 0);
  scene.add(glowL);

  // Màu sơn: theo màu mẫu, đủ sâu để sơn mài có chiều sâu
  let lc = palette.accent.clone();
  if (luminance(lc) > 0.25) lc = mix(lc, "#1a0505", 0.35);
  const lacCss = rgbCss(lc);
  const lacquer = new THREE.MeshPhysicalMaterial({ color: lc, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 });
  const satinColor = mix(lc, "#ffffff", 0.18);
  const satin = new THREE.MeshPhysicalMaterial({ color: satinColor, roughness: 0.5, sheen: 1, sheenColor: mix(lc, "#ffffff", 0.55) });
  const brass = new THREE.MeshPhysicalMaterial({ color: "#d9b062", metalness: 1, roughness: 0.22 });
  const finish = (p: Print, side: THREE.Side = THREE.FrontSide) => {
    const m = p.material(renderer, 0.8);
    const phys = new THREE.MeshPhysicalMaterial({
      map: m.map,
      roughnessMap: m.roughnessMap,
      metalnessMap: m.metalnessMap,
      roughness: 1,
      metalness: 1,
      bumpMap: m.bumpMap,
      bumpScale: 0.8,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      side,
    });
    m.dispose();
    return phys;
  };
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, y = 0, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    m.castShadow = shadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const box = new THREE.Group();
  scene.add(box);

  /* ---- Đế loe ---- */
  add(
    box,
    lathe([
      [0, 0],
      [R - 0.05, 0],
      [R + 0.16, 0.05],
      [R + 0.22, 0.16],
      [R + 0.12, 0.27],
      [R - 0.02, 0.34],
      [R - 0.04, FOOT],
      [0, FOOT],
    ]),
    lacquer,
  );
  add(box, new THREE.TorusGeometry(R + 0.2, 0.035, 10, 160).rotateX(Math.PI / 2), brass, 0.17, false);

  /* ---- Thân tròn: tên ở mặt trước, Song Hỷ ở sau, dải cánh sen dưới chân ---- */
  const circ = 2 * Math.PI * R;
  const bodyP = new Print(Math.round(circ * PX), Math.round(BH * PX), lacCss, undefined, 1, 0.35);
  lacquerBase(bodyP, false);
  rule(bodyP, bodyP.H * 0.07, 5);
  rule(bodyP, bodyP.H * 0.11, 2);
  lotusBand(bodyP, bodyP.H * 0.7, bodyP.H * 0.22, 36, true);
  rule(bodyP, bodyP.H * 0.94, 5);
  bodyP.text(`${data.groomName}  ·  ${data.brideName}`, bodyP.W / 2, bodyP.H * 0.4, {
    family: data.nameFamily,
    size: bodyP.H * 0.3,
    foil: true,
    max: bodyP.W * 0.2,
  });
  for (const x of [0, bodyP.W * 0.25, bodyP.W * 0.75, bodyP.W]) hyMedallion(bodyP, x, bodyP.H * 0.4, bodyP.H * 0.2);
  add(box, sleeve(R, BH), finish(bodyP), FOOT + BH / 2);
  add(box, new THREE.CylinderGeometry(R - T, R - T, BH, 128, 1, true), new THREE.MeshPhysicalMaterial({ color: satinColor, roughness: 0.55, side: THREE.BackSide }), FOOT + BH / 2, false);
  add(box, new THREE.RingGeometry(R - T, R, 128).rotateX(-Math.PI / 2), lacquer, FOOT + BH, false);

  /* ---- Gối lụa + thiệp ---- */
  const bed = FOOT + BH - 0.75;
  add(box, new THREE.CylinderGeometry(R - T, R - T, bed - FOOT, 96), satin, FOOT + (bed - FOOT) / 2, false);
  const CW = 4.6;
  const CH = 3.1;
  const redPaper = rgbCss(mix(lc, "#b3121b", 0.5));
  const card = invitationCard(ctx, CW, CH, { px: 150, base: redPaper, label: "Lễ thành hôn", ink: "#f4dfa6" });
  card.rotation.x = -Math.PI / 2;
  card.position.set(0, bed + 0.04, 0);
  box.add(card);

  /* ---- Nắp vòm (gốc tọa độ ở mép dưới vành nắp) ---- */
  const lid = new THREE.Group();
  const bandP = new Print(Math.round(2 * Math.PI * LR * PX), Math.round(LH * PX), lacCss, undefined, 1, 0.35);
  lacquerBase(bandP, false);
  rule(bandP, bandP.H * 0.14, 4);
  rule(bandP, bandP.H * 0.86, 4);
  // hàng hạt vàng giữa vành
  gold(bandP, (g, style) => {
    g.fillStyle = style;
    const n = 90;
    for (let i = 0; i < n; i++) {
      g.beginPath();
      g.arc((i + 0.5) * (bandP.W / n), bandP.H / 2, bandP.H * 0.07, 0, Math.PI * 2);
      g.fill();
    }
  });
  add(lid, sleeve(LR, LH), finish(bandP), LH / 2);
  add(lid, new THREE.CylinderGeometry(LR - 0.1, LR - 0.1, LH, 128, 1, true), new THREE.MeshPhysicalMaterial({ color: satinColor, roughness: 0.55, side: THREE.BackSide }), LH / 2, false);
  add(lid, new THREE.RingGeometry(LR - 0.1, LR, 128).rotateX(Math.PI / 2), lacquer, 0, false);
  add(lid, new THREE.CircleGeometry(LR - 0.1, 96).rotateX(Math.PI / 2), satin, LH - 0.02, false);

  // Mặt nắp vồng lên, in Song Hỷ trong vòng nhũ, vòng cánh sen quanh viền
  const topP = new Print(Math.round(2 * LR * 130), Math.round(2 * LR * 130), lacCss, undefined, 1, 0.35);
  lacquerBase(topP, true);
  const c = topP.W / 2;
  gold(topP, (g, style) => {
    g.strokeStyle = style;
    g.lineWidth = 5;
    for (const k of [0.9, 0.86]) {
      g.beginPath();
      g.arc(c, c, c * k, 0, Math.PI * 2);
      g.stroke();
    }
    // cánh sen tỏa tròn
    g.lineWidth = 3;
    const n = 16;
    for (let i = 0; i < n; i++) {
      g.save();
      g.translate(c, c);
      g.rotate((i / n) * Math.PI * 2);
      g.beginPath();
      g.moveTo(-c * 0.08, -c * 0.5);
      g.quadraticCurveTo(-c * 0.09, -c * 0.7, 0, -c * 0.8);
      g.quadraticCurveTo(c * 0.09, -c * 0.7, c * 0.08, -c * 0.5);
      g.stroke();
      g.restore();
    }
  });
  hyMedallion(topP, c, c, c * 0.42);
  const domeR = LR + 0.03;
  const domeGeo = planarUV(
    lathe([
      [domeR, 0],
      [domeR - 0.06, 0.1],
      [domeR - 0.3, 0.22],
      [domeR * 0.7, 0.36],
      [domeR * 0.38, 0.46],
      [0, DOME],
    ]),
    domeR,
  );
  add(lid, domeGeo, finish(topP), LH);
  add(lid, new THREE.TorusGeometry(LR + 0.01, 0.045, 10, 160).rotateX(Math.PI / 2), brass, LH, false);
  add(lid, new THREE.TorusGeometry(LR + 0.005, 0.035, 10, 160).rotateX(Math.PI / 2), brass, 0.03, false);
  // Núm búp sen bằng đồng
  add(
    lid,
    lathe(
      [
        [0, 0],
        [0.42, 0],
        [0.46, 0.08],
        [0.3, 0.16],
        [0.4, 0.34],
        [0.34, 0.56],
        [0.16, 0.78],
        [0, 0.9],
      ],
      48,
    ),
    brass,
    LH + DOME - 0.04,
  );

  const lidHome = new THREE.Vector3(0, FOOT + BH - 0.5, 0);
  lid.position.copy(lidHome);
  box.add(lid);

  // Hoa thật đặt cạnh tráp
  const flowers = await flowerTextures(ctx, 2);
  flowers.forEach((f, i) => {
    const m = flowerPlane(f, 2.6);
    m.rotation.set(-Math.PI / 2, 0, i ? -0.5 : 0.7);
    m.position.set(i ? 5.2 : -5.0, 0.3, i ? 3.0 : 2.6);
    scene.add(m);
  });

  /* ---- Camera ---- */
  const camDir = new THREE.Vector3(0, 0.62, 1).normalize();
  const TOP = FOOT + BH + LH - 0.5 + DOME + 0.9;
  let dist = 30;
  const resize = () => {
    camera.near = 0.5;
    camera.updateProjectionMatrix();
    dist = fitDistance(camera, R * 2 * 1.75, TOP * 3.1);
  };

  let openAt = -1;
  let lifting = false;
  const from = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
  const look = new THREE.Vector3();
  const update = (t: number) => {
    const s = openAt < 0 ? 0 : t - openAt;
    const live = ctx.reduced ? 0 : 1;

    // Nắp nhấc thẳng lên rồi ngả ra sau, rời khung hình
    const lift = easeInOut(phase(s, 0.1, 0.8));
    const away = easeIn(phase(s, 0.8, 0.9));
    lid.position.set(lidHome.x, lidHome.y + lift * 2.4 + away * 10, lidHome.z - lift * 1.2 - away * 8);
    lid.rotation.x = -lift * 0.5 - away * 0.6;
    glowL.intensity = phase(s, 0.4, 0.6) * 10;

    const orbit = Math.sin(t * 0.3) * 0.12 * live;
    camera.position.copy(camDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), orbit).multiplyScalar(dist));
    // Nhìn thấp hơn tâm tráp để tráp nằm nửa trên màn hình, chừa chỗ cho lời mời bên dưới
    look.set(0, lerp(0.1, BH, phase(s, 0.6, 1)), 0);
    camera.lookAt(look);

    // Thiệp nâng lên
    const p = easeInOut(phase(s, 1.2, 1.1));
    if (p > 0) {
      if (!lifting) {
        lifting = true;
        card.updateMatrixWorld();
        card.getWorldPosition(from.pos);
        card.getWorldQuaternion(from.quat);
        box.remove(card);
        scene.add(card);
        card.castShadow = false;
      }
      liftToCamera(card, camera, from, CW, CH, p, 1);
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
