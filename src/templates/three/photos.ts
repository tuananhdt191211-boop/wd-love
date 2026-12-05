import * as THREE from "three";
import {
  easeInOut,
  easeOut,
  fitDistance,
  flowerPlane,
  flowerTextures,
  invitationCard,
  liftToCamera,
  loadImage,
  mix,
  phase,
  rgbCss,
  rng,
  studio,
  type Ctx,
  type Handle,
} from "./kit";

/**
 * Xấp ảnh rửa giấy bóng (ảnh cưới thật của cặp đôi, viền trắng) đặt chồng lên tấm thiệp trên khăn lanh.
 * Chạm: từng tấm ảnh được gạt ra như chia bài, xoay nhẹ rồi nằm rải quanh bàn, lộ tấm thiệp; thiệp nâng lên trước mắt khách.
 * Thiệp chưa có ảnh: các tấm in hoa thật thay cho ảnh.
 */

const PW = 6.2; // ảnh rửa
const PH = 7.6;
const CW = 7;
const CH = 9.8;
const N = 5;

/** Ảnh rửa: viền trắng, ảnh cắt vừa khung (giữ phần mặt người: lệch lên 25%) */
function printCanvas(img: HTMLImageElement | null, paper: string, flower: HTMLImageElement | null) {
  const S = 110;
  const W = Math.round(PW * S);
  const H = Math.round(PH * S);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fbfaf6";
  g.fillRect(0, 0, W, H);
  const m = W * 0.06;
  const iw = W - m * 2;
  const ih = H - m * 2 - W * 0.12; // viền dưới dày hơn
  if (img) {
    const k = Math.max(iw / img.width, ih / img.height);
    const sw = iw / k;
    const sh = ih / k;
    g.drawImage(img, (img.width - sw) * 0.5, (img.height - sh) * 0.25, sw, sh, m, m, iw, ih);
  } else {
    g.fillStyle = paper;
    g.fillRect(m, m, iw, ih);
    if (flower) {
      const k = Math.min(iw / flower.width, ih / flower.height) * 0.8;
      g.drawImage(flower, m + (iw - flower.width * k) / 2, m + (ih - flower.height * k) / 2, flower.width * k, flower.height * k);
    }
  }
  // Lớp phủ rất nhẹ như giấy ảnh
  g.fillStyle = "rgba(255,248,235,0.04)";
  g.fillRect(m, m, iw, ih);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export async function photosScene(ctx: Ctx): Promise<Handle> {
  const { scene, camera, palette, data } = ctx;

  const key = studio(ctx, { key: [-12, 26, 12], intensity: 2.8 });
  key.shadow.radius = 5;
  scene.environmentIntensity = 0.7;

  /* ---- Thiệp nằm dưới cùng ---- */
  const card = invitationCard(ctx, CW, CH, { px: 100, guest: true });
  card.rotation.x = -Math.PI / 2;
  card.position.y = 0.03;
  scene.add(card);

  /* ---- Ảnh rửa ---- */
  const imgs = (await Promise.all(data.photos.slice(0, N).map((u) => loadImage(u).catch(() => null)))).filter(
    (x): x is HTMLImageElement => !!x,
  );
  const flowers = await flowerTextures(ctx, 4);
  const paper = rgbCss(mix(palette.paper, palette.accent, 0.12));
  const back = new THREE.MeshStandardMaterial({ color: "#f3f1ec", roughness: 0.9 });
  const edge = new THREE.MeshStandardMaterial({ color: "#f6f4ef", roughness: 0.8 });
  const rand = rng(6);
  // Nơi mỗi tấm ảnh nằm lại sau khi gạt ra (x, z, góc xoay)
  const DEST: [number, number, number][] = [
    [-8.2, -3.6, 0.35],
    [8.4, 2.2, -0.42],
    [-7.4, 7.4, -0.2],
    [7.6, -8.2, 0.25],
    [0.6, -12.5, -0.1],
  ];
  type Pr = { m: THREE.Mesh; home: THREE.Vector3; rot: number; dest: THREE.Vector3; drot: number };
  const prints: Pr[] = [];
  for (let i = 0; i < N; i++) {
    const img = imgs.length ? imgs[i % imgs.length] : null;
    const face = new THREE.MeshPhysicalMaterial({
      map: printCanvas(img, paper, flowers.length ? flowers[i % flowers.length].img : null),
      roughness: 0.32,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.025, PH), [edge, edge, face, back, edge, edge]);
    // BoxGeometry mặt +y: uv nhìn từ trên xuống, ảnh đúng chiều khi camera ở phía +z
    m.castShadow = m.receiveShadow = true;
    const home = new THREE.Vector3((rand() - 0.5) * 0.7, 0.09 + i * 0.04, (rand() - 0.5) * 0.7 - 0.3);
    const rot = (rand() - 0.5) * 0.32;
    m.position.copy(home);
    m.rotation.y = rot;
    scene.add(m);
    const [dx, dz, dr] = DEST[N - 1 - i];
    prints.push({ m, home, rot, dest: new THREE.Vector3(dx, 0.05 + i * 0.01, dz), drot: dr });
  }

  // Một bông hoa thật cạnh xấp ảnh
  if (flowers[0]) {
    const f = flowerPlane(flowers[0], 3.2);
    f.rotation.set(-Math.PI / 2, 0, 0.6);
    f.position.set(5.2, 0.35, 6.8);
    scene.add(f);
  }

  /* ---- Camera ---- */
  const camDir = new THREE.Vector3(0, 1, 0.38).normalize();
  let dist = 40;
  const resize = () => {
    camera.near = 0.5;
    camera.updateProjectionMatrix();
    dist = fitDistance(camera, CW * 1.6, CH * 2);
  };

  let openAt = -1;
  let lifting = false;
  const from = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
  const update = (t: number) => {
    const s = openAt < 0 ? 0 : t - openAt;
    const live = ctx.reduced ? 0 : 1;

    // Chia từng tấm từ trên xuống
    for (let i = N - 1; i >= 0; i--) {
      const pr = prints[i];
      const order = N - 1 - i;
      const k = phase(s, 0.08 + order * 0.17, 0.75);
      const e = easeOut(k);
      pr.m.position.lerpVectors(pr.home, pr.dest, e);
      pr.m.position.y += Math.sin(k * Math.PI) * (0.9 + order * 0.1);
      pr.m.rotation.y = pr.rot + (pr.drot - pr.rot) * e + Math.sin(k * Math.PI) * 0.25;
      pr.m.rotation.z = Math.sin(k * Math.PI) * 0.12 * (pr.dest.x > 0 ? -1 : 1);
    }

    const zoom = easeInOut(phase(s, 0.9, 1.3));
    const d = dist * (1 + zoom * 0.15);
    camera.position.copy(camDir.clone().multiplyScalar(d)).add(new THREE.Vector3(Math.sin(t * 0.3) * 0.4 * live, 0, 0));
    camera.lookAt(0, 0, 0.3);

    const p = easeInOut(phase(s, 1.5, 1.0));
    if (p > 0) {
      if (!lifting) {
        lifting = true;
        from.pos.copy(card.position);
        from.quat.copy(card.quaternion);
        card.castShadow = false;
      }
      liftToCamera(card, camera, from, CW, CH, p, 0.6);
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
