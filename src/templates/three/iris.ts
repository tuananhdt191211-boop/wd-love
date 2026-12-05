import * as THREE from "three";
import { easeIn, easeInOut, luminance, mix, phase, rgbCss, rng, type Ctx, type Handle } from "./kit";

/**
 * Ống kính máy ảnh nhìn thẳng: thân máy bọc da, vành ống kính kim loại khắc tên hai bạn, thấu kính trước
 * có lớp phủ ánh tím xanh, phía sau là 9 lá khẩu kim loại đen xếp chồng xoắn ốc, khép lại chỉ còn lỗ nhỏ lọt sáng.
 * Chạm: màn trập "tách" một nhịp, lá khẩu xoay mở rộng, máy quay lao qua ống kính vào tấm thiệp.
 * Nền trong suốt: qua lỗ khẩu là chính tấm thiệp phía sau.
 */

const D = 30;
const FOV = 30;
const BLADES = 9;
const Z_BLADES = -1.6; // mặt phẳng lá khẩu, sâu trong ống
const Z_BODY = -0.7; // mặt thân máy

/** Vân da bọc thân máy: hạt sần không đều */
function leatherBump() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgb(150,150,150)";
  g.fillRect(0, 0, S, S);
  const r = rng(19);
  for (let i = 0; i < 2600; i++) {
    const v = Math.round(95 + r() * 70);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath();
    g.ellipse(r() * S, r() * S, 2 + r() * 5, 2 + r() * 4, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  const out = document.createElement("canvas");
  out.width = out.height = S;
  const go = out.getContext("2d")!;
  go.filter = "blur(1.2px)";
  go.drawImage(c, 0, 0);
  const t = new THREE.CanvasTexture(out);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 10);
  return t;
}

/** Kim loại xước tròn (vân tiện) cho vành ống kính: dùng làm bump theo bán kính */
function turnedBump() {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgb(128,128,128)";
  g.fillRect(0, 0, S, S);
  const r = rng(3);
  for (let i = 0; i < 700; i++) {
    const v = Math.round(128 + (r() - 0.5) * 60);
    g.strokeStyle = `rgba(${v},${v},${v},0.6)`;
    g.lineWidth = 0.6 + r();
    g.beginPath();
    g.arc(S / 2, S / 2, r() * S * 0.5, 0, Math.PI * 2);
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}

/** Mặt vành khắc chữ: tên hai bạn + ngày cưới chạy vòng, vạch chia như thang lấy nét */
function engravingCanvas(ctx: Ctx, rIn: number, rOut: number) {
  const { data, palette } = ctx;
  const S = 2048;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "#121214";
  g.fillRect(0, 0, S, S);
  const k = S / 2 / rOut; // px trên một đơn vị thế giới
  const mid = ((rIn + rOut) / 2) * k;
  const band = (rOut - rIn) * k;
  const cx = S / 2;

  const paint = "rgba(238,236,230,0.92)";
  const accent = rgbCss(mix(palette.accent, "#ffffff", 0.25));
  const text = `${data.groomName.toUpperCase()}  &  ${data.brideName.toUpperCase()}   ·   ${data.dateText}   ·   `;
  const size = band * 0.36;
  g.font = `500 ${size}px ${data.headingFamily}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  // Chữ chạy theo cung tròn, đọc thuận chiều kim đồng hồ ở nửa trên
  const chars = [...text];
  const widths = chars.map((ch) => g.measureText(ch).width + size * 0.12);
  const total = widths.reduce((a, b) => a + b, 0);
  const span = Math.min(Math.PI * 1.55, total / mid);
  let a = -Math.PI / 2 - span / 2;
  const scale = span / (total / mid);
  for (let i = 0; i < chars.length; i++) {
    const w = (widths[i] / mid) * scale;
    const ang = a + w / 2;
    g.save();
    g.translate(cx + Math.cos(ang) * mid, cx + Math.sin(ang) * mid);
    g.rotate(ang + Math.PI / 2);
    g.fillStyle = chars[i] === "&" ? accent : paint;
    g.fillText(chars[i], 0, 0);
    g.restore();
    a += w;
  }
  // Vạch chia ở nửa dưới (như thang khoảng cách lấy nét) + dấu ∞
  g.strokeStyle = paint;
  for (let i = 0; i <= 24; i++) {
    const ang = Math.PI * 0.28 + (i / 24) * Math.PI * 0.44;
    const long = i % 4 === 0;
    const r1 = mid - band * (long ? 0.28 : 0.16);
    const r2 = mid + band * (long ? 0.28 : 0.16);
    g.lineWidth = long ? 3 : 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(ang) * r1, cx + Math.sin(ang) * r1);
    g.lineTo(cx + Math.cos(ang) * r2, cx + Math.sin(ang) * r2);
    g.stroke();
  }
  g.save();
  g.translate(cx, cx + mid);
  g.fillStyle = accent;
  g.font = `600 ${size * 1.2}px ${data.headingFamily}`;
  g.fillText("∞", 0, 0);
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Vệt sáng trên thấu kính: các cung sáng mềm uốn theo mặt cầu của kính (không phải ô vuông phản chiếu đèn),
 * kèm ánh tím/xanh của lớp phủ chống lóa. Vẽ cộng sáng lên mặt kính.
 */
function lensHighlightCanvas() {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const cx = S / 2;
  const deg = (d: number) => (d * Math.PI) / 180;
  const arc = (r: number, a0: number, a1: number, width: number, color: string, blur: number) => {
    g.save();
    g.filter = `blur(${blur}px)`;
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = "round";
    g.beginPath();
    g.arc(cx, cx, r, deg(a0), deg(a1));
    g.stroke();
    g.restore();
  };
  // Cung sáng chính phía trên trái: một dải mềm rộng + một đường mảnh sắc bên trong
  arc(S * 0.4, 196, 252, S * 0.05, "rgba(255,255,255,0.32)", 14);
  arc(S * 0.37, 204, 244, S * 0.008, "rgba(255,255,255,0.75)", 1.5);
  // Cung phụ dưới phải (ánh sáng dội lại)
  arc(S * 0.43, 18, 46, S * 0.02, "rgba(255,255,255,0.18)", 8);
  // Lớp phủ: ánh tím và xanh lục ở các thấu kính sâu hơn
  arc(S * 0.3, 212, 236, S * 0.03, "rgba(170,120,255,0.3)", 10);
  arc(S * 0.22, 218, 232, S * 0.02, "rgba(90,230,170,0.22)", 8);
  arc(S * 0.33, 30, 50, S * 0.018, "rgba(255,170,120,0.16)", 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Một lá khẩu: dải kim loại mỏng, mép trong thẳng (tạo cạnh của lỗ khẩu), bo nhẹ hai đầu */
function bladeGeometry(halfSide: number, reach: number) {
  const s = new THREE.Shape();
  const a = halfSide * 1.15; // đầu ngắn: chui dưới lá kế bên
  const b = reach; // đầu dài: phủ ra tới vành
  s.moveTo(-a, 0);
  s.lineTo(b, 0);
  s.quadraticCurveTo(b + reach * 0.15, reach * 0.5, b * 0.7, reach * 1.1);
  s.lineTo(-a, reach * 1.2);
  s.lineTo(-a, 0);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 16,
  });
  return geo;
}

export function irisScene(ctx: Ctx): Handle {
  const { scene, camera, palette } = ctx;
  camera.fov = FOV;
  camera.near = 0.05;
  camera.updateProjectionMatrix();

  /* ---- Chất liệu ---- */
  let bodyColor = mix(palette.env, "#000000", 0.55);
  if (luminance(bodyColor) > 0.03) bodyColor = mix(bodyColor, "#000000", 0.5);
  const body = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.78, bumpMap: leatherBump(), bumpScale: 1.6 });
  const turned = turnedBump();
  const metal = new THREE.MeshStandardMaterial({ color: "#1c1c1f", metalness: 0.85, roughness: 0.38, bumpMap: turned, bumpScale: 0.6 });
  const edge = new THREE.MeshStandardMaterial({ color: "#8a8a90", metalness: 1, roughness: 0.25 });
  const accentRing = new THREE.MeshStandardMaterial({ color: palette.accent, metalness: 0.3, roughness: 0.4 });
  const inner = new THREE.MeshStandardMaterial({ color: "#060607", roughness: 0.92 });
  const blade = new THREE.MeshStandardMaterial({ color: "#151517", metalness: 0.35, roughness: 0.62, side: THREE.DoubleSide });
  const glass = new THREE.MeshPhysicalMaterial({
    color: "#0c0d18",
    roughness: 0.03,
    metalness: 0,
    // Gần như không phản chiếu phòng/đèn (thành ô vuông trông giả); vệt sáng vẽ riêng bằng lensHighlightCanvas
    specularIntensity: 0.12,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    // Không dùng iridescence: nó phản chiếu đèn phòng thành ô vuông xanh; ánh lớp phủ đã vẽ trong lensHighlightCanvas
  });
  let engraved: THREE.MeshStandardMaterial | null = null;
  const shineMat = new THREE.MeshBasicMaterial({
    map: lensHighlightCanvas(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  let shine: THREE.Mesh | null = null;

  /* ---- Ánh sáng ---- */
  const key = new THREE.SpotLight(0xfff2e0, 4.2, 0, 0.6, 0.9, 0);
  key.position.set(-14, 15, 28);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0005;
  key.shadow.camera.near = 15;
  key.shadow.camera.far = 60;
  const rim = new THREE.DirectionalLight(0xc8d8ff, 0.6);
  rim.position.set(12, -8, 10);
  scene.add(key, key.target, rim, new THREE.HemisphereLight(0xfff6ee, 0x101010, 0.25));
  scene.environmentIntensity = 0.9;
  // Đèn nhỏ lướt qua mặt kính: vệt phản chiếu trượt chậm như khi nghiêng máy
  const glint = new THREE.PointLight(0xffffff, 20, 0, 2);
  scene.add(glint);

  /* ---- Dựng ống kính theo kích thước màn hình ---- */
  let rig: THREE.Group | null = null;
  let blades: THREE.Mesh[] = [];
  let bladeHolders: THREE.Group[] = [];
  let glassMesh: THREE.Mesh | null = null;
  let Rb = 4;
  let vw = 20;
  let vh = 16;

  const build = () => {
    if (rig) {
      scene.remove(rig);
      rig.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      engraved?.map?.dispose();
      engraved?.dispose();
    }
    rig = new THREE.Group();
    // Ống kính nằm gọn giữa dòng tên (trên) và lời mời (dưới)
    Rb = Math.min(vw * 0.34, vh * 0.215);
    const rFace = Rb * 1.14; // mặt khắc chữ: Rb → rFace
    const rLip = Rb * 1.24; // gờ kim loại
    const rOuter = Rb * 1.3;

    // Thân máy: tấm bọc da có lỗ tròn cho ống kính
    const plate = new THREE.Shape();
    plate.moveTo(-vw * 1.5, -vh * 1.5);
    plate.lineTo(vw * 1.5, -vh * 1.5);
    plate.lineTo(vw * 1.5, vh * 1.5);
    plate.lineTo(-vw * 1.5, vh * 1.5);
    const hole = new THREE.Path();
    hole.absarc(0, 0, rOuter * 1.02, 0, Math.PI * 2, true);
    plate.holes.push(hole);
    const bodyGeo = new THREE.ShapeGeometry(plate, 96);
    // UV theo tọa độ (vân da lặp đều)
    const p = bodyGeo.attributes.position;
    const uv = bodyGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6, p.getY(i) / 6);
    const bodyMesh = new THREE.Mesh(bodyGeo, body);
    bodyMesh.position.z = Z_BODY;
    bodyMesh.receiveShadow = true;
    rig.add(bodyMesh);

    // Vỏ ngoài ống kính (tiện tròn): từ thân máy lên gờ trước
    const profile = [
      new THREE.Vector2(rOuter * 1.02, Z_BODY),
      new THREE.Vector2(rOuter, Z_BODY + 0.05),
      new THREE.Vector2(rOuter, 0.18),
      new THREE.Vector2(rLip + 0.04, 0.34),
      new THREE.Vector2(rLip, 0.38),
      new THREE.Vector2(rFace + 0.05, 0.38),
      new THREE.Vector2(rFace, 0.3),
      new THREE.Vector2(rFace, 0.02),
    ];
    const shell = new THREE.Mesh(new THREE.LatheGeometry(profile, 160), metal);
    shell.rotation.x = Math.PI / 2;
    shell.castShadow = shell.receiveShadow = true;
    rig.add(shell);
    // Gờ sáng ở mép trước + vòng màu của mẫu
    const lipEdge = new THREE.Mesh(new THREE.TorusGeometry(rLip + 0.02, 0.025, 8, 160), edge);
    lipEdge.position.z = 0.37;
    const ring = new THREE.Mesh(new THREE.TorusGeometry((rFace + rLip) / 2 + 0.01, 0.022, 8, 160), accentRing);
    ring.position.z = 0.39;
    rig.add(lipEdge, ring);

    // Mặt khắc chữ
    engraved = new THREE.MeshStandardMaterial({ map: engravingCanvas(ctx, Rb, rFace), metalness: 0.4, roughness: 0.5 });
    const face = new THREE.Mesh(new THREE.RingGeometry(Rb, rFace, 160, 2), engraved);
    face.position.z = 0.02;
    face.receiveShadow = true;
    rig.add(face);

    // Lòng ống: tường đen nhung + vài gờ chắn sáng
    const wallDepth = 0.02 - Z_BLADES + 0.3;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(Rb, Rb, wallDepth, 128, 1, true), inner);
    wall.material.side = THREE.BackSide;
    wall.rotation.x = Math.PI / 2;
    wall.position.z = 0.02 - wallDepth / 2;
    wall.receiveShadow = true;
    rig.add(wall);
    for (const [z, r] of [
      [-0.35, Rb * 0.985],
      [-0.85, Rb * 0.975],
    ] as const) {
      const baffle = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 6, 128), metal);
      baffle.position.z = z;
      rig.add(baffle);
    }

    // Thấu kính trước: chỏm cầu, kính phủ ánh tím xanh
    const Rs = Rb * 2.4;
    const theta = Math.asin((Rb * 0.99) / Rs);
    const capGeo = new THREE.SphereGeometry(Rs, 96, 24, 0, Math.PI * 2, 0, theta);
    capGeo.rotateX(Math.PI / 2);
    glassMesh = new THREE.Mesh(capGeo, glass);
    glassMesh.position.z = -0.25 - Rs;
    glassMesh.renderOrder = 2;
    rig.add(glassMesh);
    shine = new THREE.Mesh(new THREE.CircleGeometry(Rb * 0.99, 96), shineMat);
    shine.position.z = -0.2;
    shine.renderOrder = 3;
    rig.add(shine);

    // Lá khẩu
    blades = [];
    bladeHolders = [];
    const halfSide = Rb * Math.tan(Math.PI / BLADES);
    const bGeo = bladeGeometry(halfSide, Rb * 1.5);
    for (let i = 0; i < BLADES; i++) {
      const holder = new THREE.Group();
      holder.position.z = Z_BLADES;
      const m = new THREE.Mesh(bGeo, blade);
      m.castShadow = m.receiveShadow = true;
      // Nghiêng nhẹ quanh trục pháp tuyến mép: đầu dài cao hơn đầu ngắn, nhờ vậy lá sau đè lên lá trước theo vòng
      m.rotation.y = -0.045;
      m.position.z = 0;
      holder.add(m);
      rig.add(holder);
      blades.push(m);
      bladeHolders.push(holder);
    }

    scene.add(rig);
  };

  /** r: bán kính lỗ khẩu (khoảng cách từ tâm tới mép lá); twist: góc xoay thêm của cả bộ lá */
  const setAperture = (r: number, twist: number) => {
    for (let i = 0; i < BLADES; i++) {
      const ang = (i / BLADES) * Math.PI * 2 + twist;
      const h = bladeHolders[i];
      h.rotation.z = ang;
      blades[i].position.y = r;
      // mỗi lá cao hơn lá trước một chút (cộng với độ nghiêng → chồng vòng như thật)
      blades[i].position.z = (i / BLADES) * 0.03;
    }
  };

  const resize = (aspect: number) => {
    const nh = 2 * D * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const nw = nh * aspect;
    if (rig && Math.abs(nw - vw) < 0.05 && Math.abs(nh - vh) < 0.05) return;
    vw = nw;
    vh = nh;
    build();
  };

  let openAt = -1;
  const update = (t: number) => {
    const s = openAt < 0 ? 0 : t - openAt;
    const live = ctx.reduced ? 0 : 1;

    // Khẩu: khi chờ "thở" rất nhẹ quanh f/16; chạm thì khép tách một nhịp rồi mở hết cỡ
    const rClosed = Rb * (0.075 + live * 0.012 * Math.sin(t * 1.4));
    const click = Math.sin(phase(s, 0, 0.16) * Math.PI);
    const g = easeInOut(phase(s, 0.14, 1.15));
    const r = (rClosed - click * Rb * 0.05) * (1 - g) + Rb * 1.12 * g;
    const twist = -0.55 * g + live * 0.03 * Math.sin(t * 0.6);
    setAperture(Math.max(0.02, r), twist);

    // Kính mờ dần khi máy quay lao vào
    glass.opacity = 0.32 * (1 - phase(s, 0.5, 0.6));
    shineMat.opacity = 1 - phase(s, 0.4, 0.5);
    // Vệt sáng trượt nhẹ theo góc nhìn (như khi nghiêng máy dưới đèn)
    if (shine) shine.rotation.z = live * (0.12 * Math.sin(t * 0.45) + 0.05 * Math.sin(t * 0.21));

    // Máy quay: lắc rất nhẹ khi chờ (thấy được chiều sâu ống kính), chạm thì lao qua lỗ khẩu
    const push = easeIn(phase(s, 0.55, 1.6));
    const sway = (1 - g) * live;
    camera.position.set(Math.sin(t * 0.45) * 1.2 * sway, Math.cos(t * 0.38) * 0.8 * sway, D - push * (D - Z_BLADES + 1.5));
    camera.lookAt(0, 0, Z_BLADES - 2);

    glint.position.set(Math.sin(t * 0.5) * Rb * 0.9, Rb * 0.5 + Math.cos(t * 0.33) * Rb * 0.4, 3.5);
    glint.intensity = 20 * (1 - g);
  };

  return {
    update,
    open: (t) => {
      if (openAt < 0) openAt = t;
    },
    resize,
  };
}
