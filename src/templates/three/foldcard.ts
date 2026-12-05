import * as THREE from "three";
import {
  Print,
  easeIn,
  easeInOut,
  fitDistance,
  flowerPlane,
  flowerTextures,
  initialOf,
  invitationCard,
  lerp,
  mix,
  phase,
  rgbCss,
  rng,
  studio,
  type Ctx,
  type Handle,
} from "./kit";

/**
 * Thiệp gập giấy cotton nằm trên khăn lanh, quấn đai lụa satin, cài một bông hoa thật.
 * Bìa ép nhũ chữ lồng, mặt trong bìa lót giấy in hoa thật và lời mời; trang phải in tên, ngày cưới và tên khách.
 * Chạm: đai lụa trượt khỏi thiệp, bìa mở ra theo nếp gấp bên trái (một bìa, không tách đôi), camera nhìn xuống trang thiệp.
 */

const CW = 6.8;
const CH = 9.6;
const TH = 0.05;

export async function foldcardScene(ctx: Ctx): Promise<Handle> {
  const { scene, camera, renderer, palette, data, tex } = ctx;

  const key = studio(ctx, { key: [-12, 26, 14], intensity: 2.8 });
  key.shadow.radius = 6;

  const paperCss = rgbCss(mix(palette.paper, "#ffffff", 0.15));
  const ink = rgbCss(mix(palette.text, palette.accent, 0.2));
  const flowers = await flowerTextures(ctx, 4);

  /* ---- Trang phải (đế thiệp) ---- */
  const inside = invitationCard(ctx, CW, CH, { px: 100, guest: true, thick: TH });
  inside.rotation.x = -Math.PI / 2;
  inside.position.y = TH / 2;
  scene.add(inside);

  /* ---- Bìa ---- */
  const front = new Print(Math.round(CW * 100), Math.round(CH * 100), paperCss, tex.paperImg, 0.7, 0.85);
  {
    const x = front.W / 2;
    const u = front.H / 100;
    front.frame(Math.round(front.W * 0.045), { foil: true, width: 3 });
    front.text("Thiệp mời cưới", x, u * 18, { family: data.headingFamily, size: u * 4, weight: 600, spacing: u, upper: true, color: ink });
    // Chữ lồng: hai chữ cái đầu hai bên dấu "&"
    front.text(initialOf(data.groomName), x - front.W * 0.2, u * 44, { family: data.nameFamily, size: u * 20, foil: true });
    front.text("&", x, u * 46, { family: data.nameFamily, size: u * 8, foil: true });
    front.text(initialOf(data.brideName), x + front.W * 0.2, u * 44, { family: data.nameFamily, size: u * 20, foil: true });
    front.rule(x - u * 9, x + u * 9, u * 76, { foil: true, width: 2 });
    front.text(data.dateText, x, u * 82, { family: data.headingFamily, size: u * 4.4, weight: 600, spacing: u * 0.8, color: ink, max: front.W * 0.75 });
  }
  // Mặt trong bìa: giấy in hoa thật + lời mời
  const liner = new Print(Math.round(CW * 80), Math.round(CH * 80), rgbCss(mix(palette.paper, palette.accent, 0.1)), undefined);
  {
    const g = liner.g;
    const rand = rng(12);
    if (flowers.length) {
      for (let i = 0; i < 30; i++) {
        const img = flowers[i % flowers.length].img;
        const s = 90 + rand() * 80;
        const k = s / Math.max(img.width, img.height);
        g.save();
        g.translate(((i % 5) + rand() * 0.8) * (liner.W / 5), (Math.floor(i / 5) + rand() * 0.8) * (liner.H / 6));
        g.rotate(rand() * Math.PI * 2);
        g.globalAlpha = 0.85;
        g.drawImage(img, (-img.width * k) / 2, (-img.height * k) / 2, img.width * k, img.height * k);
        g.restore();
      }
    }
    g.save();
    g.globalCompositeOperation = "multiply";
    g.drawImage(tex.paperImg, 0, 0, liner.W, liner.H);
    g.restore();
    // Ô giấy trơn giữa trang cho lời mời
    const bw = liner.W * 0.72;
    const bh = liner.H * 0.32;
    g.fillStyle = paperCss;
    g.shadowColor = "rgba(0,0,0,0.18)";
    g.shadowBlur = 18;
    g.fillRect((liner.W - bw) / 2, (liner.H - bh) / 2, bw, bh);
    g.shadowBlur = 0;
    const u = liner.H / 100;
    liner.text("Trân trọng kính mời", liner.W / 2, u * 42, { family: data.headingFamily, size: u * 3.4, weight: 600, spacing: u * 0.6, upper: true, color: ink });
    liner.text(data.guestName || "Quý khách", liner.W / 2, u * 51, { family: data.nameFamily, size: u * 7, foil: true, max: bw * 0.86 });
    liner.text("đến dự lễ thành hôn của chúng mình", liner.W / 2, u * 59, { family: data.headingFamily, size: u * 2.8, weight: 600, color: ink, max: bw * 0.86 });
  }

  const edge = new THREE.MeshStandardMaterial({ color: palette.paper, roughness: 0.9 });
  const pivot = new THREE.Group();
  pivot.position.set(-CW / 2, TH, 0);
  scene.add(pivot);
  const cover = new THREE.Mesh(new THREE.BoxGeometry(CW, TH, CH), [edge, edge, front.material(renderer, 1.3), edge, edge, edge]);
  cover.position.set(CW / 2, TH / 2, 0);
  cover.castShadow = cover.receiveShadow = true;
  pivot.add(cover);
  const linerMesh = new THREE.Mesh(new THREE.PlaneGeometry(CW - 0.02, CH - 0.02), liner.material(renderer, 0.6));
  // Nhìn xuống khi đóng; khi bìa lật nửa vòng thì nằm ngửa, chữ đúng chiều
  linerMesh.rotation.set(Math.PI / 2, 0, Math.PI);
  linerMesh.position.set(CW / 2, -0.002, 0);
  pivot.add(linerMesh);

  /* ---- Đai lụa + hoa cài ---- */
  const satinColor = mix(palette.accent, "#ffffff", 0.25);
  const satin = new THREE.MeshPhysicalMaterial({
    color: satinColor,
    roughness: 0.32,
    sheen: 1,
    sheenRoughness: 0.25,
    sheenColor: mix(satinColor, "#ffffff", 0.6),
    anisotropy: 0.6,
  });
  const band = new THREE.Group();
  const BWD = 1.5;
  const top = new THREE.Mesh(new THREE.BoxGeometry(CW + 0.14, 0.03, BWD), satin);
  top.position.y = TH * 2 + 0.03;
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(CW + 0.14, 0.03, BWD), satin);
  bottom.position.y = -0.005;
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.03, TH * 2 + 0.06, BWD), satin);
  sideL.position.set(-CW / 2 - 0.07, TH, 0);
  const sideR = sideL.clone();
  sideR.position.x = CW / 2 + 0.07;
  for (const m of [top, sideL, sideR]) m.castShadow = true;
  band.add(top, bottom, sideL, sideR);
  if (flowers[0]) {
    const f = flowerPlane(flowers[0], 2.6);
    f.rotation.set(-Math.PI / 2 + 0.12, 0, 0.5);
    f.position.set(1.3, TH * 2 + 0.35, 0);
    band.add(f);
  }
  if (flowers[1]) {
    const f = flowerPlane(flowers[1], 1.7);
    f.rotation.set(-Math.PI / 2 + 0.1, 0, -0.6);
    f.position.set(2.5, TH * 2 + 0.3, 0.6);
    band.add(f);
  }
  const bandZ = CH * 0.12;
  band.position.z = bandZ;
  scene.add(band);

  /* ---- Camera ---- */
  const camDir = new THREE.Vector3(0, 1, 0.36).normalize();
  let dist = 40;
  let near = 30;
  const resize = () => {
    camera.near = 0.5;
    camera.updateProjectionMatrix();
    dist = fitDistance(camera, CW * 1.55, CH * 1.95);
    near = fitDistance(camera, CW * 1.12, CH * 1.12);
  };

  let openAt = -1;
  const look = new THREE.Vector3();
  const update = (t: number) => {
    const s = openAt < 0 ? 0 : t - openAt;
    const live = ctx.reduced ? 0 : 1;

    // Đai lụa trượt sang phải khỏi thiệp
    const slide = easeIn(phase(s, 0.05, 0.75));
    band.position.set(slide * (CW + 8), slide * 0.6, bandZ + slide * 1.5);
    band.rotation.y = -slide * 0.25;

    // Bìa mở quanh nếp gấp trái
    const open = easeInOut(phase(s, 0.55, 1.0));
    pivot.rotation.z = open * (Math.PI - 0.06);

    // Camera: nhìn xuống thiệp, rồi hạ thẳng xuống trang phải cho khách đọc
    const k = easeInOut(phase(s, 1.4, 1.2));
    const d = lerp(dist, near, k);
    const dir = camDir.clone().lerp(new THREE.Vector3(0, 1, 0.02), k).normalize();
    camera.position.copy(dir.multiplyScalar(d)).add(new THREE.Vector3(Math.sin(t * 0.3) * 0.4 * live * (1 - k), 0, 0));
    look.set(0, 0, lerp(0.5, 0, k));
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
