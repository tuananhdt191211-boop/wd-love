import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  Print,
  easeInOut,
  easeOutBack,
  fitDistance,
  glowSprite,
  lerp,
  luminance,
  mix,
  phase,
  repeatTexture,
  rgbCss,
  rng,
  studio,
  type Ctx,
  type Handle,
} from "./kit";

/**
 * Hộp nhẫn nhung trên khăn lanh: một nắp bản lề phía sau (không tách đôi), lót lụa in tên ép nhũ.
 * Bên trong là gối nhung có khe giữ hai chiếc nhẫn vàng, nhẫn cô dâu đính một viên kim cương.
 * Chạm: hộp khẽ nảy, nắp bật mở theo bản lề (hơi lố rồi dừng như lò xo thật), kim cương lấp lánh, camera tiến vào cặp nhẫn.
 */

const BW = 6.2; // rộng
const BD = 5.4; // sâu
const BH = 2.3; // cao thân
const LH = 1.7; // cao nắp
const R = 0.5; // bo góc

function brilliant() {
  // Mặt cắt viên kim cương giác cắt tròn: đáy nhọn, đai, mặt bàn phẳng; 8 mặt cạnh, đánh bóng phẳng từng giác
  const pts = [
    [0, -0.3],
    [0.27, -0.02],
    [0.28, 0.0],
    [0.2, 0.1],
    [0.0, 0.11],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 16);
  return g.toNonIndexed();
}

export function ringboxScene(ctx: Ctx): Handle {
  const { scene, camera, renderer, palette, data, tex } = ctx;

  const key = studio(ctx, { key: [-10, 20, 16], intensity: 2.6, fog: [40, 110] });
  const rimLight = new THREE.DirectionalLight(0xffffff, 0.9);
  rimLight.position.set(8, 10, -10);
  scene.add(rimLight);
  const warm = new THREE.PointLight(0xffe2b0, 0, 12, 1.6);
  warm.position.set(0, BH + 3, 3);
  scene.add(warm);

  /* ---- Nhung: giữ màu mẫu nhưng đủ đậm để thấy ánh nhung ---- */
  let vc = palette.accent.clone();
  if (luminance(vc) > 0.45) vc = mix(vc, "#000000", 0.25);
  const velvet = new THREE.MeshPhysicalMaterial({
    color: vc,
    roughness: 0.92,
    sheen: 1,
    sheenRoughness: 0.42,
    sheenColor: mix(vc, "#ffffff", 0.5),
    bumpMap: repeatTexture(tex.linen, 2.5, 2.5, false),
    bumpScale: 0.6,
  });
  const cushionMat = velvet.clone();
  cushionMat.color = mix(vc, "#ffffff", 0.08);

  const box = new THREE.Group();
  scene.add(box);

  const body = new THREE.Mesh(new RoundedBoxGeometry(BW, BH, BD, 5, R), velvet);
  body.position.y = BH / 2;
  body.castShadow = body.receiveShadow = true;
  box.add(body);

  // Viền kim loại mảnh ở đường nối nắp/thân như hộp nhẫn thật
  const gold = new THREE.MeshPhysicalMaterial({ color: "#e2bd72", metalness: 1, roughness: 0.2, clearcoat: 0.4 });
  const trim = new THREE.Mesh(new RoundedBoxGeometry(BW - 0.04, 0.06, BD - 0.04, 3, 0.03), gold);
  trim.position.y = BH;
  box.add(trim);

  /* ---- Gối nhung hai múi, khe ở giữa giữ nhẫn ---- */
  for (const z of [-0.58, 0.58]) {
    const roll = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, BW - 2.2, 12, 40), cushionMat);
    roll.rotation.z = Math.PI / 2;
    roll.scale.set(0.82, 1, 1);
    roll.position.set(0, BH - 0.12, z);
    roll.receiveShadow = roll.castShadow = true;
    box.add(roll);
  }

  /* ---- Cặp nhẫn ---- */
  const ringMat = new THREE.MeshPhysicalMaterial({ color: "#efc879", metalness: 1, roughness: 0.14, clearcoat: 0.6, clearcoatRoughness: 0.08 });
  const rings = new THREE.Group();
  const groomRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.12, 40, 160), ringMat);
  groomRing.scale.z = 1.6; // bản nhẫn dẹt
  groomRing.position.set(-0.62, BH + 0.42, 0);
  groomRing.rotation.set(0, 0.32, -0.06);
  const brideRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.085, 40, 160), ringMat);
  brideRing.scale.z = 1.4;
  brideRing.position.set(0.64, BH + 0.36, 0.02);
  brideRing.rotation.set(0, -0.3, 0.07);
  for (const r of [groomRing, brideRing]) r.castShadow = true;
  rings.add(groomRing, brideRing);

  // Ổ chấu + viên kim cương trên nhẫn cô dâu
  const stone = new THREE.Group();
  stone.position.set(0, 0.56 + 0.12, 0);
  const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.18, 24), ringMat);
  prong.position.y = -0.04;
  const diamond = new THREE.Mesh(
    brilliant(),
    new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      metalness: 0,
      roughness: 0,
      transmission: 1,
      thickness: 0.4,
      ior: 2.42,
      dispersion: 4,
      specularIntensity: 1,
      envMapIntensity: 2.4,
      flatShading: true,
    }),
  );
  diamond.position.y = 0.2;
  diamond.scale.setScalar(1.05);
  stone.add(prong, diamond);
  brideRing.add(stone);
  box.add(rings);

  // Lấp lánh trên giác kim cương
  const glint = glowSprite();
  const sparkles = Array.from({ length: 4 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glint, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.scale.setScalar(0.5);
    brideRing.add(s);
    return s;
  });
  const sp = rng(4);
  const sparkOff = sparkles.map(() => new THREE.Vector3((sp() - 0.5) * 0.4, 0.62 + 0.12 + sp() * 0.2, 0.1 + sp() * 0.15));

  /* ---- Nắp + lót lụa in tên ---- */
  const pivot = new THREE.Group();
  pivot.position.set(0, BH, -BD / 2 + R * 0.6);
  box.add(pivot);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(BW, LH, BD, 5, R), velvet);
  lid.position.set(0, LH / 2, BD / 2 - R * 0.6);
  lid.castShadow = lid.receiveShadow = true;
  pivot.add(lid);

  const lw = BW - 0.9;
  const ld = BD - 0.9;
  const lp = new Print(Math.round(lw * 120), Math.round(ld * 120), rgbCss(mix(palette.paper, "#ffffff", 0.45)), tex.paperImg, 0.5, 0.45);
  {
    const x = lp.W / 2;
    const u = lp.H / 100;
    lp.frame(18, { foil: true, width: 2 });
    lp.text(data.groomName, x, u * 30, { family: data.nameFamily, size: u * 15, foil: true, max: lp.W * 0.84 });
    lp.text("&", x, u * 47, { family: data.nameFamily, size: u * 10, foil: true });
    lp.text(data.brideName, x, u * 64, { family: data.nameFamily, size: u * 15, foil: true, max: lp.W * 0.84 });
    lp.text(data.dateText, x, u * 84, {
      family: data.headingFamily,
      size: u * 6,
      weight: 600,
      spacing: u,
      color: rgbCss(mix(palette.text, palette.accent, 0.3)),
      max: lp.W * 0.8,
    });
  }
  const satinTop = lp.material(renderer, 0.6);
  satinTop.roughness = 0.6;
  const lining = new THREE.Mesh(new THREE.PlaneGeometry(lw, ld), satinTop);
  lining.rotation.x = Math.PI / 2; // nhìn xuống, chữ hướng về mép trước của nắp
  lining.position.y = -LH / 2 + 0.02;
  lid.add(lining);

  /* ---- Camera ---- */
  const camDir = new THREE.Vector3(0, 0.78, 1).normalize();
  let dist = 30;
  const resize = () => {
    camera.near = 0.5;
    camera.updateProjectionMatrix();
    dist = fitDistance(camera, BW * 1.7, (BH + LH + 2) * 2.5);
  };

  let openAt = -1;
  const look = new THREE.Vector3();
  const update = (t: number) => {
    const s = openAt < 0 ? 0 : t - openAt;
    const live = ctx.reduced ? 0 : 1;

    // Hộp khẽ nảy khi chạm
    const hop = openAt < 0 ? 0 : Math.sin(phase(s, 0, 0.3) * Math.PI);
    box.position.y = hop * 0.25;
    box.rotation.y = Math.sin(t * 0.4) * 0.04 * live;

    // Nắp bật mở quanh bản lề, lố một chút rồi dừng
    const lidK = easeOutBack(phase(s, 0.2, 1.0));
    pivot.rotation.x = -lidK * THREE.MathUtils.degToRad(102);

    // Ánh sáng ấm và lấp lánh khi nhẫn lộ ra
    const shine = phase(s, 0.6, 0.6);
    warm.intensity = shine * 14;
    key.intensity = 2.6 + shine * 0.4;
    sparkles.forEach((sp, i) => {
      const tw = Math.max(0, Math.sin(t * (3.1 + i) + i * 1.7));
      sp.position.copy(sparkOff[i]);
      sp.material.opacity = shine * Math.pow(tw, 6) * 0.95;
      sp.scale.setScalar(0.25 + Math.pow(tw, 6) * 0.45);
    });

    // Camera: chầm chậm lượn quanh, sau đó tiến vào cặp nhẫn
    const dive = easeInOut(phase(s, 1.0, 1.4));
    const orbit = Math.sin(t * 0.3) * 0.08 * live * (1 - dive);
    const from = camDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), orbit).multiplyScalar(dist);
    from.y += BH * 0.4;
    const to = new THREE.Vector3(0, BH + 1.9, 4.4);
    camera.position.lerpVectors(from, to, dive);
    look.set(0, lerp(BH * 0.75, BH + 0.55, dive), lerp(0, 0, dive));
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
