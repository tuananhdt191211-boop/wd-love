import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { easeIn, easeInOut, fitDistance, glowSprite, lerp, mix, phase, rgbCss, rng, type Ctx, type Handle } from "./kit";

/**
 * Đêm thả đèn trời trên mặt hồ lặng: đèn giấy dó phát sáng từ ngọn lửa bên trong, khung tre in bóng lên giấy,
 * mặt hồ phản chiếu thật (Reflector). Chiếc đèn gần nhất in tên cô dâu chú rể.
 * Chạm: chiếc đèn mang tên bay lên, cả bầu trời đèn bay theo, camera ngước nhìn lên.
 */

// Mặt cắt đèn trời: miệng hở phía dưới, vai tròn và đỉnh kín
const PROFILE = [
  [0.6, 0],
  [0.64, 0.4],
  [0.7, 0.9],
  [0.76, 1.4],
  [0.79, 1.68],
  [0.74, 1.84],
  [0.56, 1.95],
  [0.28, 2.0],
  [0.0, 2.01],
].map(([x, y]) => new THREE.Vector2(x, y));

/** Giấy đèn: sáng ở dưới (gần lửa), sẫm dần lên đỉnh, có bóng nan tre và thớ giấy */
function lanternCanvas(paper: HTMLImageElement, text?: { names: string; date: string; nameFamily: string; headingFamily: string }) {
  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, H, 0, 0);
  grad.addColorStop(0, "#fff1c8");
  grad.addColorStop(0.3, "#ffd27e");
  grad.addColorStop(0.75, "#f59a3e");
  grad.addColorStop(1, "#c8642a");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // Thớ giấy dó
  g.globalCompositeOperation = "multiply";
  g.globalAlpha = 0.55;
  g.drawImage(paper, 0, 0, W, H);
  g.globalAlpha = 1;
  // Nan tre dọc
  g.fillStyle = "rgba(120,50,10,0.35)";
  for (let i = 0; i < 8; i++) g.fillRect((i / 8) * W - 2, 0, 4, H);
  g.fillStyle = "rgba(120,50,10,0.45)";
  g.fillRect(0, H - 10, W, 10);
  g.globalCompositeOperation = "source-over";
  if (text) {
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "rgba(110,28,12,0.92)";
    let size = 96;
    g.font = `${size}px ${text.nameFamily}`;
    const w = g.measureText(text.names).width;
    if (w > W * 0.42) size = Math.floor((size * W * 0.42) / w);
    g.font = `${size}px ${text.nameFamily}`;
    g.fillText(text.names, W / 2, H * 0.46);
    g.font = `700 30px ${text.headingFamily}`;
    if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "6px";
    g.fillText(text.date, W / 2, H * 0.66);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function skyCanvas(top: THREE.Color, horizon: THREE.Color) {
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 512;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, rgbCss(top));
  grad.addColorStop(0.42, rgbCss(mix(top, horizon, 0.5)));
  grad.addColorStop(0.5, rgbCss(horizon));
  grad.addColorStop(0.58, rgbCss(mix(top, "#000000", 0.4)));
  grad.addColorStop(1, rgbCss(mix(top, "#000000", 0.6)));
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function lanternsScene(ctx: Ctx): Handle {
  const { scene, camera, renderer, palette, data, tex } = ctx;
  scene.environmentIntensity = 0.1;

  /* ---- Bầu trời đêm + sao ---- */
  const night = mix(mix(palette.env, "#0a1430", 0.7), "#000000", 0.2);
  const horizon = mix(night, "#c0703a", 0.35);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 32),
    new THREE.MeshBasicMaterial({ map: skyCanvas(night, horizon), side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  scene.add(sky);
  const rand = rng(21);
  {
    const n = 500;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const e = 0.08 + rand() * 1.3;
      p[i * 3] = Math.cos(a) * Math.cos(e) * 280;
      p[i * 3 + 1] = Math.sin(e) * 280;
      p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 280;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff6e8, size: 0.9, sizeAttenuation: true, fog: false, transparent: true, opacity: 0.8 })));
  }

  // Dãy đồi xa in bóng
  {
    const shape = new THREE.Shape();
    shape.moveTo(-400, 0);
    for (let x = -400; x <= 400; x += 10) shape.lineTo(x, 8 + 6 * Math.sin(x * 0.02) + 4 * Math.sin(x * 0.053 + 1) + 2 * Math.sin(x * 0.13));
    shape.lineTo(400, 0);
    const hills = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: mix(night, "#000000", 0.55), fog: false }));
    hills.position.set(0, -0.5, -170);
    scene.add(hills);
  }

  /* ---- Mặt hồ phản chiếu ---- */
  const water = new Reflector(new THREE.PlaneGeometry(800, 800), {
    textureWidth: Math.min(1024, window.innerWidth * renderer.getPixelRatio()) * 0.6,
    textureHeight: Math.min(1024, window.innerHeight * renderer.getPixelRatio()) * 0.6,
    color: 0x7a7f8c,
  });
  water.rotation.x = -Math.PI / 2;
  scene.add(water);

  /* ---- Đèn trời ---- */
  const glow = glowSprite(128);
  const lanternGeo = new THREE.LatheGeometry(PROFILE, 48, -Math.PI, Math.PI * 2);
  const plainMat = new THREE.MeshBasicMaterial({ map: lanternCanvas(tex.paperImg), side: THREE.DoubleSide });
  type L = { g: THREE.Group; v: number; ph: number; halo: THREE.Sprite };
  const make = (mat: THREE.Material, scale: number) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(lanternGeo, mat);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffd890, blending: THREE.AdditiveBlending, depthWrite: false }));
    flame.scale.setScalar(0.9);
    flame.position.y = 0.25;
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glow, color: 0xff9a40, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5, fog: false }),
    );
    halo.scale.setScalar(5);
    halo.position.y = 1;
    g.add(body, flame, halo);
    g.scale.setScalar(scale);
    scene.add(g);
    return { g, halo };
  };

  const lanterns: L[] = [];
  for (let i = 0; i < 34; i++) {
    const { g, halo } = make(plainMat, 0.9 + rand() * 0.5);
    const z = -12 - rand() * 120;
    g.position.set((rand() - 0.5) * (40 + -z * 0.9), 3 + rand() * (10 + -z * 0.45), z);
    g.rotation.y = rand() * 6;
    lanterns.push({ g, v: 0.6 + rand() * 0.6, ph: rand() * 6, halo });
  }

  // Đèn trời xa: chấm sáng
  const FAR = 260;
  const farPos = new Float32Array(FAR * 3);
  for (let i = 0; i < FAR; i++) {
    farPos[i * 3] = (rand() - 0.5) * 360;
    farPos[i * 3 + 1] = 8 + rand() * 130;
    farPos[i * 3 + 2] = -140 - rand() * 120;
  }
  const farGeo = new THREE.BufferGeometry();
  farGeo.setAttribute("position", new THREE.BufferAttribute(farPos, 3));
  const far = new THREE.Points(
    farGeo,
    new THREE.PointsMaterial({ map: glow, color: 0xffb060, size: 2.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  );
  far.frustumCulled = false;
  scene.add(far);

  // Chiếc đèn mang tên
  const heroMat = new THREE.MeshBasicMaterial({
    map: lanternCanvas(tex.paperImg, {
      names: `${data.groomName} & ${data.brideName}`,
      date: data.dateText,
      nameFamily: data.nameFamily,
      headingFamily: data.headingFamily,
    }),
    side: THREE.DoubleSide,
  });
  const hero = make(heroMat, 2.4);
  const heroHome = new THREE.Vector3(0, 2.6, 6);
  hero.g.position.copy(heroHome);
  hero.halo.material.opacity = 0.35;

  /* ---- Camera ---- */
  let dist = 24;
  const resize = () => {
    camera.near = 0.5;
    camera.far = 700;
    camera.updateProjectionMatrix();
    dist = fitDistance(camera, 9, 15);
  };

  let openAt = -1;
  const look = new THREE.Vector3();
  const update = (t: number, dt: number) => {
    const s = openAt < 0 ? 0 : t - openAt;
    const live = ctx.reduced ? 0.2 : 1;
    const boost = 1 + easeIn(phase(s, 0, 1.2)) * 2.5;

    for (const l of lanterns) {
      l.g.position.y += l.v * dt * live * boost * 0.6;
      l.g.position.x += Math.sin(t * 0.3 + l.ph) * dt * 0.15;
      l.g.rotation.y += dt * 0.1;
      if (l.g.position.y > 70) l.g.position.y = 2;
      l.halo.material.opacity = 0.42 + Math.sin(t * 5 + l.ph) * 0.06;
    }
    for (let i = 0; i < FAR; i++) {
      farPos[i * 3 + 1] += dt * live * boost * 0.8;
      if (farPos[i * 3 + 1] > 150) farPos[i * 3 + 1] = 8;
    }
    farGeo.attributes.position.needsUpdate = true;

    // Đèn mang tên: bập bềnh trước mặt, chạm thì bay lên
    const rise = easeIn(phase(s, 0.15, 2.4));
    hero.g.position.set(
      heroHome.x + Math.sin(t * 0.6) * 0.15 * live + rise * 2,
      heroHome.y + Math.sin(t * 1.1) * 0.12 * live + rise * 26,
      heroHome.z - rise * 14,
    );
    hero.g.rotation.y = Math.sin(t * 0.4) * 0.12 * live + rise * 0.8;
    hero.g.rotation.z = Math.sin(t * 0.7) * 0.03 * live;

    // Camera ngước lên theo đèn
    const up = easeInOut(phase(s, 0.3, 2.2));
    camera.position.set(0, lerp(4.6, 6, up), heroHome.z + dist * 0.9);
    look.set(0, lerp(heroHome.y + 2.4, 24, up), lerp(heroHome.z, -30, up));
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
