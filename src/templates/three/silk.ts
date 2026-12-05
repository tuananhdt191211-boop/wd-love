import * as THREE from "three";
import {
  clamp01,
  easeInOut,
  fitDistance,
  flowerPlane,
  flowerTextures,
  invitationCard,
  liftToCamera,
  mix,
  phase,
  repeatTexture,
  rng,
  studio,
  type Ctx,
  type Handle,
} from "./kit";

/**
 * Tấm thiệp nằm trên khăn lanh, phủ một tấm lụa satin rủ mềm (nếp vải dựng theo từng đỉnh lưới, đổ bóng thật).
 * Chạm: lụa được kéo từ một góc, trượt đi như có bàn tay vén, nếp gợn chạy dọc tấm vải; lộ thiệp, thiệp nâng lên trước mắt khách.
 * Một tấm liền, không bao giờ tách đôi.
 */

const CW = 6.6;
const CH = 9.4;
const SW = 13; // khăn lụa
const SD = 15.5;
const SEG = 90;

export async function silkScene(ctx: Ctx): Promise<Handle> {
  const { scene, camera, palette, tex } = ctx;

  const key = studio(ctx, { key: [-10, 26, 10], intensity: 2.8 });
  key.shadow.radius = 8;
  const side = new THREE.DirectionalLight(0xfff0e6, 0.8);
  side.position.set(12, 8, -4);
  scene.add(side);

  /* ---- Thiệp ---- */
  const card = invitationCard(ctx, CW, CH, { px: 100, guest: true });
  card.rotation.x = -Math.PI / 2;
  card.position.y = 0.03;
  scene.add(card);

  // Vài bông hoa thật đặt cạnh, ngoài vùng khăn
  const flowers = await flowerTextures(ctx, 3);
  const spots: [number, number, number, number][] = [
    [-6.3, -7.4, 2.6, 0.4],
    [6.8, 6.6, 2.4, -0.6],
    [-7.4, 5.2, 1.8, 1.9],
  ];
  flowers.forEach((f, i) => {
    const [x, z, size, rot] = spots[i];
    const m = flowerPlane(f, size);
    m.rotation.set(-Math.PI / 2, 0, rot);
    m.position.set(x, 0.25, z);
    scene.add(m);
  });

  /* ---- Khăn lụa: lưới mặt phẳng, độ cao rủ theo khoảng cách tới mép thiệp ---- */
  const geo = new THREE.PlaneGeometry(SW, SD, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position;
  const rest = new Float32Array(P.array.length);
  {
    const rand = rng(14);
    const folds = Array.from({ length: 6 }, () => ({ a: rand() * Math.PI, k: 0.8 + rand() * 1.4, ph: rand() * 6, h: 0.05 + rand() * 0.08 }));
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i);
      const z = P.getZ(i);
      // khoảng cách ra ngoài mép thiệp
      const dx = Math.max(0, Math.abs(x) - CW / 2);
      const dz = Math.max(0, Math.abs(z) - CH / 2);
      const d = Math.hypot(dx, dz);
      const drape = 0.11 * Math.exp(-(d * d) / 0.5);
      let wr = 0;
      for (const f of folds) wr += f.h * Math.sin((Math.cos(f.a) * x + Math.sin(f.a) * z) * f.k + f.ph);
      const out = clamp01(d / 1.6);
      // trên mặt thiệp: gợn nhẹ; ngoài thiệp: nếp to hơn, nằm trên mặt bàn
      const y = Math.max(0.012, drape + 0.04 + wr * (0.25 + out * 0.9) * 0.6);
      rest[i * 3] = x;
      rest[i * 3 + 1] = y;
      rest[i * 3 + 2] = z;
      P.setY(i, y);
    }
    geo.computeVertexNormals();
  }
  const silkColor = mix(mix(palette.paper, palette.accent, 0.35), "#ffffff", 0.15);
  const silk = new THREE.Mesh(
    geo,
    new THREE.MeshPhysicalMaterial({
      color: silkColor,
      roughness: 0.38,
      sheen: 1,
      sheenRoughness: 0.28,
      sheenColor: mix(silkColor, "#ffffff", 0.6),
      anisotropy: 0.7,
      anisotropyRotation: Math.PI / 4,
      bumpMap: repeatTexture(tex.linen, 6, 6, false),
      bumpScale: 0.12,
      side: THREE.DoubleSide,
    }),
  );
  silk.castShadow = silk.receiveShadow = true;
  scene.add(silk);

  /* ---- Camera ---- */
  let dist = 40;
  const camDir = new THREE.Vector3(0, 1, 0.42).normalize();
  const resize = () => {
    camera.near = 0.5;
    camera.updateProjectionMatrix();
    dist = fitDistance(camera, CW * 1.55, CH * 1.9);
  };

  // Kéo từ góc trên bên phải (theo màn hình), hướng ra ngoài
  const grab = new THREE.Vector2(SW / 2, -SD / 2);
  const dir = new THREE.Vector3(0.7, 0, -1).normalize();
  const perp = new THREE.Vector3(-dir.z, 0, dir.x);
  const REACH = Math.hypot(SW, SD); // xa nhất tới góc đối diện
  const TRAVEL = 34;

  let openAt = -1;
  const from = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
  let lifting = false;
  const update = (t: number) => {
    const s = openAt < 0 ? 0 : t - openAt;
    const live = ctx.reduced ? 0 : 1;

    // Lụa: mỗi đỉnh bắt đầu chạy khi "lực kéo" lan tới nó, vải nhấc lên, gợn sóng ngang hướng kéo
    if (openAt >= 0) {
      const pull = s - 0.1;
      for (let i = 0; i < P.count; i++) {
        const rx = rest[i * 3];
        const ry = rest[i * 3 + 1];
        const rz = rest[i * 3 + 2];
        const delay = (Math.hypot(rx - grab.x, rz - grab.y) / REACH) * 0.75;
        const k = phase(pull, delay, 1.05);
        const e = k * k * (3 - 2 * k);
        const wave = Math.sin((rx * perp.x + rz * perp.z) * 1.6 - s * 9) * 0.35 * Math.sin(k * Math.PI);
        P.setXYZ(i, rx + dir.x * e * TRAVEL, ry + Math.sin(k * Math.PI) * (1.6 + wave) + e * 1.5, rz + dir.z * e * TRAVEL);
      }
      P.needsUpdate = true;
      geo.computeVertexNormals();
    } else if (live) {
      // Gió rất nhẹ làm lụa khẽ lay
      for (let i = 0; i < P.count; i += 1) {
        const rx = rest[i * 3];
        const rz = rest[i * 3 + 2];
        P.setY(i, rest[i * 3 + 1] + Math.max(0, Math.sin(rx * 0.7 + rz * 0.4 + t * 1.3)) * 0.02 * clamp01((Math.abs(rx) - CW / 2) / 2));
      }
      P.needsUpdate = true;
    }

    // Camera nhìn từ trên xuống, nghiêng nhẹ
    camera.position.copy(camDir.clone().multiplyScalar(dist)).add(new THREE.Vector3(Math.sin(t * 0.3) * 0.4 * live, 0, 0));
    camera.lookAt(0, 0, 0.4);

    // Thiệp nâng lên trước mắt khách
    const p = easeInOut(phase(s, 1.35, 0.9));
    if (p > 0) {
      if (!lifting) {
        lifting = true;
        from.pos.copy(card.position);
        from.quat.copy(card.quaternion);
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
