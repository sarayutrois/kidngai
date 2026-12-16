import * as THREE from "three";

export type CameraAngleId = "iso" | "left" | "right" | "top";
export type RoomId = "bedroom" | "living" | "kitchen" | "garage";

export type SmartHomeSceneState = {
  hour: number;
  isWeekend: boolean;
  isDaytime: boolean;
  isOnPeak: boolean;
  solarDcKw: number;
  inverterAcKw: number;
  totalLoadKw: number;
  gridImportKw: number;
  gridExportKw: number;
  activeRooms: Record<RoomId, boolean>;
  roomWatts?: Record<RoomId, number>;
};

export const CAMERA_PRESETS: Record<
  CameraAngleId,
  { azimuth: number; polar: number; distance: number }
> = {
  iso: { azimuth: 0.56, polar: 1.06, distance: 17.4 },
  left: { azimuth: -0.78, polar: 1.12, distance: 17.6 },
  right: { azimuth: 1.12, polar: 1.08, distance: 18.0 },
  top: { azimuth: 0.25, polar: 0.54, distance: 19.4 },
};

type FlowStream = {
  curve: THREE.CatmullRomCurve3;
  tube: THREE.Mesh;
  tubeMat: THREE.MeshStandardMaterial;
  particles: THREE.Mesh[];
  particleMat: THREE.MeshBasicMaterial;
  speed: number;
  reverse: boolean;
  active: boolean;
};

type DynamicHandles = {
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  fillLight: THREE.DirectionalLight;
  celestialOrb: THREE.Mesh;
  celestialMat: THREE.MeshBasicMaterial;
  skyGlowLight: THREE.PointLight;
  poolLight: THREE.PointLight;
  coveLedMat: THREE.MeshStandardMaterial;
  roomLights: Record<RoomId, THREE.PointLight>;
  tvScreenMat: THREE.MeshStandardMaterial;
  acGlowBedroom: THREE.Mesh;
  acGlowLiving: THREE.Mesh;
  lampShadeMat: THREE.MeshStandardMaterial;
  livingLampMat: THREE.MeshStandardMaterial;
  evChargeBarMat: THREE.MeshStandardMaterial;
  evHeadlightMat: THREE.MeshStandardMaterial;
  solarPanelMat: THREE.MeshPhysicalMaterial;
  inverterLedMat: THREE.MeshStandardMaterial;
  mdbLedMat: THREE.MeshStandardMaterial;
  fridgeLedMat: THREE.MeshStandardMaterial;
  streams: {
    solarToInverter: FlowStream;
    inverterToMdb: FlowStream;
    gridMdb: FlowStream;
    roomStreams: Record<RoomId, FlowStream>;
  };
};

function createCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    draw(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildArchitecturalTextures() {
  const woodFloor = createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#b88454";
      ctx.fillRect(0, 0, w, h);
      const planks = 6;
      const ph = h / planks;
      for (let i = 0; i < planks; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "#c49060" : "#a97546";
        ctx.fillRect(0, i * ph + 1, w, ph - 2);
        ctx.strokeStyle = "#7a5230";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, i * ph);
        ctx.lineTo(w, i * ph);
        ctx.stroke();
      }
    },
    3,
    3,
  );

  const plasterTex = createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#ece9e2";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i += 1) {
        const x = (i * 59) % w;
        const y = (i * 113) % h;
        ctx.fillStyle = i % 2 === 0 ? "#e4e0d6" : "#f4f2ec";
        ctx.fillRect(x, y, 3, 3);
      }
    },
    2,
    2,
  );

  const paverTex = createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 3;
      for (let i = 0; i <= 4; i += 1) {
        const p = (i * w) / 4;
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(w, p);
        ctx.stroke();
      }
      for (let r = 0; r < 4; r += 1) {
        const offset = r % 2 === 0 ? 0 : w / 8;
        for (let c = 0; c <= 4; c += 1) {
          const x = (c * w) / 4 + offset;
          ctx.beginPath();
          ctx.moveTo(x % w, (r * h) / 4);
          ctx.lineTo(x % w, ((r + 1) * h) / 4);
          ctx.stroke();
        }
      }
    },
    2,
    3,
  );

  const kitchenTile = createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      for (let i = 0; i <= 4; i += 1) {
        const p = (i * w) / 4;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(w, p);
        ctx.stroke();
      }
    },
    3,
    3,
  );

  const solarCellTex = createCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#081a3d";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#38bdf8";
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 1.6;
    for (let x = 0; x <= w; x += w / 6) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += h / 10) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 7;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  });

  const lawnTex = createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#145338";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 620; i += 1) {
        const x = (i * 73) % 256;
        const y = (i * 137) % 256;
        ctx.fillStyle = i % 3 === 0 ? "#1f7a52" : "#0f432c";
        ctx.fillRect(x, y, 4, 4);
      }
    },
    5,
    4,
  );

  return {
    woodFloor,
    plasterTex,
    paverTex,
    kitchenTile,
    solarCellTex,
    lawnTex,
  };
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

function createFlowStream(
  parent: THREE.Object3D,
  points: THREE.Vector3[],
  colorHex: number,
  particleCount = 5,
  radius = 0.045,
): FlowStream {
  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.12);
  const tubeGeo = new THREE.TubeGeometry(curve, 36, radius, 8, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.42,
    roughness: 0.3,
    transparent: true,
    opacity: 0.52,
  });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  parent.add(tube);

  const particleMat = new THREE.MeshBasicMaterial({ color: colorHex });
  const sphereGeo = new THREE.SphereGeometry(radius * 2.25, 10, 10);
  const particles: THREE.Mesh[] = [];
  for (let i = 0; i < particleCount; i += 1) {
    const orb = new THREE.Mesh(sphereGeo, particleMat);
    orb.userData.phase = i / particleCount;
    parent.add(orb);
    particles.push(orb);
  }

  return {
    curve,
    tube,
    tubeMat,
    particles,
    particleMat,
    speed: 0.45,
    reverse: false,
    active: true,
  };
}

function buildTree(parent: THREE.Object3D, x: number, z: number, scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c4033,
    roughness: 0.9,
  });
  const leafMat1 = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.78,
  });
  const leafMat2 = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.72,
  });

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.17, 1.45, 10),
    trunkMat,
  );
  trunk.position.y = 0.72;
  trunk.castShadow = true;
  group.add(trunk);

  const canopy1 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.75, 2),
    leafMat1,
  );
  canopy1.position.set(0, 1.6, 0);
  canopy1.castShadow = true;
  group.add(canopy1);

  const canopy2 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.55, 2),
    leafMat2,
  );
  canopy2.position.set(0.32, 2.05, -0.15);
  canopy2.castShadow = true;
  group.add(canopy2);

  parent.add(group);
}

function buildShrubs(parent: THREE.Object3D, coords: [number, number][]) {
  const bushMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.85,
  });
  for (const [bx, bz] of coords) {
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), bushMat);
    shrub.position.set(bx, 0.25, bz);
    shrub.scale.set(1.2, 0.82, 1.1);
    shrub.castShadow = true;
    parent.add(shrub);
  }
}

function buildSculptedEvCar(parent: THREE.Object3D) {
  const car = new THREE.Group();
  car.position.set(2.88, 0.12, 0.25);

  // Side silhouette extruded into realistic fastback EV body
  const profile = new THREE.Shape();
  profile.moveTo(-1.26, 0.16);
  profile.lineTo(1.26, 0.16);
  profile.lineTo(1.28, 0.36);
  profile.quadraticCurveTo(1.16, 0.56, 0.62, 0.62);
  profile.lineTo(0.24, 0.96);
  profile.lineTo(-0.56, 0.96);
  profile.quadraticCurveTo(-1.02, 0.72, -1.24, 0.54);
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.24,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  bodyGeo.translate(0, 0, -0.62);
  bodyGeo.rotateY(Math.PI / 2);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    metalness: 0.5,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  car.add(bodyMesh);

  // Panoramic tinted cabin roof glass
  const cabinGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    metalness: 0.25,
    roughness: 0.06,
    transparent: true,
    opacity: 0.82,
    clearcoat: 1,
  });
  addBox(car, 1.14, 0.22, 1.28, cabinGlassMat, 0, 0.78, -0.14);

  // Dark rocker skirt & bumper trim
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.6,
  });
  addBox(car, 1.4, 0.1, 2.52, trimMat, 0, 0.17, 0);

  // Front LED DRL strip & Rear taillight bar
  const evHeadlightMat = new THREE.MeshStandardMaterial({
    color: 0xecfeff,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.45,
  });
  addBox(car, 1.18, 0.055, 0.05, evHeadlightMat, 0, 0.44, 1.32);
  addBox(
    car,
    1.14,
    0.05,
    0.05,
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 1.0,
    }),
    0,
    0.5,
    -1.32,
  );

  // 4 alloy wheels with brake rotors
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.85,
    roughness: 0.2,
  });
  const wheelCoords: [number, number][] = [
    [-0.69, 0.82],
    [0.69, 0.82],
    [-0.69, -0.82],
    [0.69, -0.82],
  ];
  for (const [wx, wz] of wheelCoords) {
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.18, 22),
      tireMat,
    );
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.24, wz);
    tire.castShadow = true;
    car.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.145, 0.19, 14),
      rimMat,
    );
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.24, wz);
    car.add(rim);
  }

  parent.add(car);
  return { evHeadlightMat };
}

export function createSmartHomeThreeScene(container: HTMLElement) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  const width = Math.max(320, container.clientWidth || 720);
  const height = Math.max(320, container.clientHeight || 440);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x091526, 0.012);
  const camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 120);
  const target = new THREE.Vector3(0.2, 2.3, 0);

  const textures = buildArchitecturalTextures();

  // Ambient + Directional Sky Rig
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.92);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4dd, 2.4);
  sunLight.position.set(-7, 11, 8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 38;
  sunLight.shadow.camera.left = -10;
  sunLight.shadow.camera.right = 10;
  sunLight.shadow.camera.top = 10;
  sunLight.shadow.camera.bottom = -8;
  sunLight.shadow.bias = -0.0006;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
  fillLight.position.set(9, 6, 9);
  scene.add(fillLight);

  const skyGlowLight = new THREE.PointLight(0xfbbf24, 1.5, 26);
  skyGlowLight.position.set(-5.5, 7.8, -1.5);
  scene.add(skyGlowLight);

  const celestialMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const celestialOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 22, 22),
    celestialMat,
  );
  celestialOrb.position.set(-5.5, 7.8, -1.5);
  scene.add(celestialOrb);

  const world = new THREE.Group();
  scene.add(world);

  // Materials palette (Warm Tropical Modern Villa)
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.72,
  });
  const lawnMat = new THREE.MeshStandardMaterial({
    map: textures.lawnTex,
    roughness: 0.9,
  });
  const drivewayMat = new THREE.MeshStandardMaterial({
    map: textures.paverTex,
    roughness: 0.8,
  });
  const stuccoMat = new THREE.MeshStandardMaterial({
    map: textures.plasterTex,
    roughness: 0.76,
  });
  const warmWallMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3cd,
    roughness: 0.8,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.6,
    roughness: 0.34,
  });
  const teakMat = new THREE.MeshStandardMaterial({
    map: textures.woodFloor,
    roughness: 0.56,
  });
  const kitchenFloorMat = new THREE.MeshStandardMaterial({
    map: textures.kitchenTile,
    roughness: 0.42,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x172030,
    metalness: 0.42,
    roughness: 0.44,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.25,
    roughness: 0.06,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.78,
  });
  const coveLedMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.85,
  });

  // 1. Landscaped Ground Plinth, Teak Deck & Glowing Infinity Pool
  addBox(world, 14.0, 0.34, 9.0, plinthMat, 0.2, -0.17, 0, false, true);
  addBox(world, 13.4, 0.08, 8.4, lawnMat, 0.2, 0.03, 0, false, true);
  addBox(world, 4.3, 0.1, 6.2, drivewayMat, 2.85, 0.06, 0.7, false, true);
  // Warm Teak Front Terrace & Garden Steps
  addBox(world, 3.3, 0.13, 2.15, teakMat, -2.55, 0.085, 2.65, true, true);
  // Shallow Architectural Reflecting Pool alongside Deck
  addBox(world, 1.9, 0.12, 2.05, plinthMat, 0.15, 0.07, 2.65, false, true);
  addBox(world, 1.72, 0.08, 1.88, waterMat, 0.15, 0.11, 2.65, false, false);
  const poolLight = new THREE.PointLight(0x22d3ee, 1.1, 4.2);
  poolLight.position.set(0.15, 0.45, 2.65);
  world.add(poolLight);
  // Garden stone stepping pavers
  for (let i = 0; i < 3; i += 1) {
    addBox(world, 0.58, 0.06, 0.38, warmWallMat, -2.4, 0.06, 3.85 + i * 0.18, false, true);
  }
  // Perimeter dwarf garden wall & lush foliage
  addBox(world, 13.4, 0.48, 0.18, stuccoMat, 0.2, 0.25, -4.1);
  buildTree(world, -5.65, -2.5, 1.18);
  buildTree(world, -5.25, 2.25, 0.88);
  buildTree(world, 5.75, -2.8, 0.98);
  buildShrubs(world, [
    [-4.9, -0.2],
    [-4.8, 0.7],
    [-4.4, 3.3],
    [1.0, 3.55],
    [5.3, -1.6],
  ]);

  // 2. Main 2-Story House Shell (Cutaway Dollhouse facing Front +Z)
  addBox(world, 4.85, 0.14, 4.15, kitchenFloorMat, -1.85, 0.1, -0.35, false, true);
  addBox(world, 4.9, 2.32, 0.18, stuccoMat, -1.85, 1.29, -2.35);
  addBox(world, 0.18, 2.32, 4.15, stuccoMat, -4.2, 1.29, -0.35);
  addBox(world, 0.18, 2.32, 4.15, stuccoMat, 0.55, 1.29, -0.35);
  addBox(world, 0.12, 2.32, 0.12, steelMat, -4.2, 1.29, 1.68);
  addBox(world, 0.12, 2.32, 0.12, steelMat, 0.55, 1.29, 1.68);
  addBox(world, 4.7, 2.1, 0.04, glassMat, -1.85, 1.22, 1.66, false, false);

  // Architectural Floating Staircase in Kitchen/Core
  for (let s = 0; s < 6; s += 1) {
    addBox(
      world,
      0.85,
      0.08,
      0.34,
      teakMat,
      -0.02,
      0.42 + s * 0.34,
      -0.8 + s * 0.3,
    );
  }

  // 2F Floor Slab + Wood Floor + Warm Architectural LED Cove Strip along Overhang
  addBox(world, 9.5, 0.2, 4.3, steelMat, 0.42, 2.46, -0.32);
  addBox(world, 9.3, 0.06, 4.08, teakMat, 0.42, 2.58, -0.32, false, true);
  addBox(world, 9.25, 0.04, 0.06, coveLedMat, 0.42, 2.35, 1.72, false, false);
  // Carport columns
  addBox(world, 0.16, 2.42, 0.16, steelMat, 5.02, 1.26, 1.65);
  addBox(world, 0.16, 2.42, 0.16, steelMat, 5.02, 1.26, -2.3);

  // 2F Walls, Louvers & Glass Cutaway Balcony Railing
  addBox(world, 9.45, 2.28, 0.18, stuccoMat, 0.42, 3.71, -2.35);
  addBox(world, 0.18, 2.28, 4.15, stuccoMat, -4.2, 3.71, -0.35);
  addBox(world, 0.18, 2.28, 4.15, stuccoMat, 5.05, 3.71, -0.35);
  addBox(world, 0.16, 2.24, 3.55, warmWallMat, 0.4, 3.71, -0.58);
  for (let i = 0; i < 6; i += 1) {
    addBox(world, 0.07, 2.14, 0.12, teakMat, 5.17, 3.71, -1.7 + i * 0.45);
  }
  addBox(world, 9.12, 0.74, 0.05, glassMat, 0.42, 2.96, 1.68, false, false);
  addBox(world, 9.28, 0.06, 0.09, steelMat, 0.42, 3.34, 1.68);

  // 3. Modern Pitched Overhang Roof + Warm Soffit LED + 3D Rooftop Solar Array
  const roofPivot = new THREE.Group();
  roofPivot.position.set(0.42, 4.84, -0.32);
  world.add(roofPivot);

  const roofSlope = new THREE.Mesh(
    new THREE.BoxGeometry(10.55, 0.2, 5.25),
    roofMat,
  );
  roofSlope.rotation.x = 0.22;
  roofSlope.position.set(0, 0.48, 0.1);
  roofSlope.castShadow = true;
  roofSlope.receiveShadow = true;
  roofPivot.add(roofSlope);

  const soffit = new THREE.Mesh(new THREE.BoxGeometry(10.35, 0.06, 5.05), teakMat);
  soffit.rotation.x = 0.22;
  soffit.position.set(0, 0.37, 0.1);
  roofPivot.add(soffit);

  const eaveLed = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 0.04, 0.05),
    coveLedMat,
  );
  eaveLed.position.set(0, -0.14, 2.48);
  roofPivot.add(eaveLed);

  const solarPanelMat = new THREE.MeshPhysicalMaterial({
    map: textures.solarCellTex,
    roughness: 0.16,
    metalness: 0.48,
    clearcoat: 0.92,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.16,
  });
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.78,
    roughness: 0.22,
  });
  const solarGroup = new THREE.Group();
  solarGroup.rotation.x = 0.22;
  solarGroup.position.set(0, 0.65, 0.15);
  roofPivot.add(solarGroup);

  // Mounting rails under the 2 rows of PV panels
  addBox(solarGroup, 8.2, 0.05, 0.08, aluminumMat, 0, -0.04, -0.82);
  addBox(solarGroup, 8.2, 0.05, 0.08, aluminumMat, 0, -0.04, 0.66);

  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const px = -3.15 + col * 2.1;
      const pz = -0.82 + row * 1.48;
      addBox(solarGroup, 1.92, 0.07, 1.32, aluminumMat, px, 0, pz);
      addBox(solarGroup, 1.84, 0.08, 1.24, solarPanelMat, px, 0.01, pz);
    }
  }

  // 4. Furnished Room 1: Upper Left Bedroom ("ห้องนอนชั้นบน")
  const bedroomFloorY = 2.61;
  addBox(world, 1.78, 0.24, 2.08, teakMat, -2.55, bedroomFloorY + 0.12, -1.05);
  addBox(world, 1.82, 0.78, 0.12, teakMat, -2.55, bedroomFloorY + 0.45, -2.06);
  // Framed artwork above bed headboard
  addBox(
    world,
    0.85,
    0.46,
    0.04,
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 }),
    -2.55,
    bedroomFloorY + 1.15,
    -2.23,
  );
  addBox(
    world,
    1.64,
    0.2,
    1.9,
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }),
    -2.55,
    bedroomFloorY + 0.33,
    -1.02,
  );
  addBox(
    world,
    1.66,
    0.1,
    1.18,
    new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.78 }),
    -2.55,
    bedroomFloorY + 0.42,
    -0.66,
  );
  addBox(
    world,
    0.64,
    0.1,
    0.36,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }),
    -2.95,
    bedroomFloorY + 0.48,
    -1.72,
  );
  addBox(
    world,
    0.64,
    0.1,
    0.36,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }),
    -2.15,
    bedroomFloorY + 0.48,
    -1.72,
  );
  addBox(world, 0.48, 0.45, 0.44, teakMat, -1.25, bedroomFloorY + 0.22, -1.85);
  const lampShadeMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.9,
  });
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 0.24, 14),
    lampShadeMat,
  );
  lampShade.position.set(-1.25, bedroomFloorY + 0.64, -1.85);
  world.add(lampShade);

  const acWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });
  addBox(world, 1.05, 0.26, 0.22, acWhite, -2.55, bedroomFloorY + 1.65, -2.14);
  const acGlowBedroom = addBox(
    world,
    0.96,
    0.06,
    0.35,
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 }),
    -2.55,
    bedroomFloorY + 1.48,
    -1.95,
    false,
    false,
  );

  // 5. Furnished Room 2: Upper Right Living Room ("ห้องนั่งเล่น")
  addBox(
    world,
    2.65,
    0.03,
    1.98,
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.95 }),
    2.7,
    bedroomFloorY + 0.02,
    -0.25,
  );
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
  addBox(world, 2.24, 0.36, 0.86, sofaMat, 2.5, bedroomFloorY + 0.2, 0.45);
  addBox(world, 2.24, 0.42, 0.2, sofaMat, 2.5, bedroomFloorY + 0.5, 0.78);
  addBox(world, 0.82, 0.36, 1.05, sofaMat, 3.21, bedroomFloorY + 0.2, -0.35);
  addBox(world, 1.08, 0.08, 0.65, teakMat, 2.1, bedroomFloorY + 0.32, -0.55);
  addBox(world, 1.9, 0.38, 0.42, teakMat, 2.4, bedroomFloorY + 0.19, -2.02);
  addBox(world, 1.58, 0.9, 0.06, steelMat, 2.4, bedroomFloorY + 1.06, -2.18);
  const tvScreenMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.95,
    roughness: 0.14,
  });
  addBox(world, 1.46, 0.8, 0.03, tvScreenMat, 2.4, bedroomFloorY + 1.06, -2.14, false, false);
  // Warm floor lamp beside living sofa
  const livingLampMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde047,
    emissiveIntensity: 0.85,
  });
  const lPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 1.45, 8),
    steelMat,
  );
  lPole.position.set(4.3, bedroomFloorY + 0.72, 0.55);
  world.add(lPole);
  const lShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.28, 12),
    livingLampMat,
  );
  lShade.position.set(4.3, bedroomFloorY + 1.5, 0.55);
  world.add(lShade);

  addBox(world, 1.15, 0.28, 0.22, acWhite, 3.85, bedroomFloorY + 1.65, -2.14);
  const acGlowLiving = addBox(
    world,
    1.04,
    0.06,
    0.35,
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 }),
    3.85,
    bedroomFloorY + 1.48,
    -1.95,
    false,
    false,
  );

  // 6. Furnished Room 3: Lower Left Kitchen ("ห้องครัว")
  const groundFloorY = 0.17;
  const counterBody = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const marbleTop = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2 });
  addBox(world, 2.5, 0.84, 0.72, counterBody, -2.75, groundFloorY + 0.42, -1.85);
  addBox(world, 2.56, 0.06, 0.76, marbleTop, -2.75, groundFloorY + 0.86, -1.85);
  addBox(world, 0.72, 0.84, 1.7, counterBody, -3.65, groundFloorY + 0.42, -0.65);
  addBox(world, 0.76, 0.06, 1.74, marbleTop, -3.65, groundFloorY + 0.86, -0.65);
  addBox(world, 2.2, 0.6, 0.42, teakMat, -2.65, groundFloorY + 1.68, -2.02);
  // Stainless steel range hood
  addBox(
    world,
    0.85,
    0.26,
    0.55,
    aluminumMat,
    -2.65,
    groundFloorY + 1.38,
    -1.92,
  );
  const fridgeMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.68,
    roughness: 0.24,
  });
  addBox(world, 0.84, 1.74, 0.78, fridgeMat, -0.95, groundFloorY + 0.87, -1.82);
  const fridgeLedMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.25,
  });
  addBox(world, 0.18, 0.08, 0.04, fridgeLedMat, -0.95, groundFloorY + 1.32, -1.42);
  addBox(world, 1.25, 0.74, 0.68, teakMat, -1.75, groundFloorY + 0.37, 0.15);
  addBox(world, 0.24, 0.22, 0.24, acWhite, -2.0, groundFloorY + 0.85, 0.15);

  // 7. Furnished Room 4: Lower Right EV Carport & Laundry ("โรงจอดรถ & ซักล้าง")
  const { evHeadlightMat } = buildSculptedEvCar(world);
  addBox(world, 0.34, 0.5, 0.18, steelMat, 0.78, 1.35, -0.2);
  const evChargeBarMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.45,
  });
  addBox(world, 0.08, 0.32, 0.04, evChargeBarMat, 0.96, 1.35, -0.2);
  addBox(world, 0.64, 0.86, 0.62, acWhite, 1.25, 0.53, -1.85);
  const washerDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.21, 0.05, 18),
    glassMat,
  );
  washerDrum.rotation.x = Math.PI / 2;
  washerDrum.position.set(1.25, 0.56, -1.53);
  world.add(washerDrum);

  // 8. Energy Infrastructure Boxes (Inverter, MDB, Utility Pole + Smart TOU Meter)
  addBox(world, 0.28, 0.78, 0.56, acWhite, -4.36, 1.65, -0.25);
  const inverterLedMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.55,
  });
  addBox(world, 0.05, 0.28, 0.34, inverterLedMat, -4.51, 1.72, -0.25);

  addBox(world, 0.26, 0.62, 0.42, steelMat, 0.42, 1.85, -1.35);
  const mdbLedMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.45,
  });
  addBox(world, 0.28, 0.12, 0.18, mdbLedMat, 0.42, 1.92, -1.14);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.72 });
  addBox(world, 0.24, 5.25, 0.24, poleMat, 6.28, 2.62, 0.65);
  addBox(world, 1.38, 0.14, 0.14, steelMat, 6.28, 4.98, 0.65);
  addBox(world, 0.28, 0.44, 0.28, acWhite, 6.1, 1.55, 0.65);
  addBox(world, 0.05, 0.16, 0.16, inverterLedMat, 5.95, 1.6, 0.65);

  const makeRoomLight = (x: number, y: number, z: number, color: number) => {
    const pt = new THREE.PointLight(color, 1.8, 6.8, 1.45);
    pt.position.set(x, y, z);
    world.add(pt);
    return pt;
  };
  const roomLights: Record<RoomId, THREE.PointLight> = {
    bedroom: makeRoomLight(-2.0, 4.18, -0.35, 0xfef08a),
    living: makeRoomLight(2.7, 4.18, -0.35, 0xe0f2fe),
    kitchen: makeRoomLight(-1.9, 1.88, -0.35, 0xfef3c7),
    garage: makeRoomLight(2.6, 1.88, 0.1, 0x6ee7b7),
  };

  // 9. Animated 3D Power Conduits & Flowing Energy Particles
  const streamsGroup = new THREE.Group();
  world.add(streamsGroup);

  const solarToInverter = createFlowStream(
    streamsGroup,
    [
      new THREE.Vector3(-2.6, 5.25, -0.25),
      new THREE.Vector3(-4.42, 4.65, -0.25),
      new THREE.Vector3(-4.42, 2.15, -0.25),
    ],
    0xfbbf24,
    6,
    0.05,
  );

  const inverterToMdb = createFlowStream(
    streamsGroup,
    [
      new THREE.Vector3(-4.35, 1.65, -0.35),
      new THREE.Vector3(-4.05, 2.25, -2.05),
      new THREE.Vector3(0.42, 2.15, -1.55),
    ],
    0x22d3ee,
    6,
    0.05,
  );

  const gridMdb = createFlowStream(
    streamsGroup,
    [
      new THREE.Vector3(6.05, 1.55, 0.65),
      new THREE.Vector3(5.6, 0.25, 0.25),
      new THREE.Vector3(0.7, 0.25, -1.35),
      new THREE.Vector3(0.42, 1.75, -1.35),
    ],
    0xfb7185,
    6,
    0.052,
  );

  const roomStreams: Record<RoomId, FlowStream> = {
    bedroom: createFlowStream(
      streamsGroup,
      [
        new THREE.Vector3(0.42, 2.05, -1.35),
        new THREE.Vector3(-0.4, 2.75, -1.85),
        new THREE.Vector3(-2.4, 3.85, -2.0),
      ],
      0x34d399,
      4,
      0.038,
    ),
    living: createFlowStream(
      streamsGroup,
      [
        new THREE.Vector3(0.42, 2.05, -1.35),
        new THREE.Vector3(1.2, 2.8, -1.85),
        new THREE.Vector3(2.85, 3.7, -1.95),
      ],
      0x34d399,
      4,
      0.038,
    ),
    kitchen: createFlowStream(
      streamsGroup,
      [
        new THREE.Vector3(0.42, 1.75, -1.35),
        new THREE.Vector3(-0.95, 1.65, -1.75),
        new THREE.Vector3(-2.6, 1.25, -1.75),
      ],
      0x34d399,
      4,
      0.038,
    ),
    garage: createFlowStream(
      streamsGroup,
      [
        new THREE.Vector3(0.42, 1.75, -1.35),
        new THREE.Vector3(0.95, 1.35, -0.3),
        new THREE.Vector3(2.15, 0.65, 0.25),
      ],
      0x34d399,
      4,
      0.038,
    ),
  };

  const handles: DynamicHandles = {
    sunLight,
    hemiLight,
    fillLight,
    celestialOrb,
    celestialMat,
    skyGlowLight,
    poolLight,
    coveLedMat,
    roomLights,
    tvScreenMat,
    acGlowBedroom,
    acGlowLiving,
    lampShadeMat,
    livingLampMat,
    evChargeBarMat,
    evHeadlightMat,
    solarPanelMat,
    inverterLedMat,
    mdbLedMat,
    fridgeLedMat,
    streams: { solarToInverter, inverterToMdb, gridMdb, roomStreams },
  };

  const currentCam = { ...CAMERA_PRESETS.iso };
  const targetCam = { ...CAMERA_PRESETS.iso };

  const setPresetCamera = (angle: CameraAngleId) => {
    const preset = CAMERA_PRESETS[angle];
    targetCam.azimuth = preset.azimuth;
    targetCam.polar = preset.polar;
    targetCam.distance = preset.distance;
  };

  const orbitBy = (dAzimuth: number, dPolar: number) => {
    targetCam.azimuth += dAzimuth;
    targetCam.polar = Math.max(0.32, Math.min(1.42, targetCam.polar + dPolar));
  };

  const zoomBy = (delta: number) => {
    targetCam.distance = Math.max(10.5, Math.min(27, targetCam.distance + delta));
  };

  const resize = () => {
    const w = Math.max(320, container.clientWidth || 720);
    const h = Math.max(320, container.clientHeight || 440);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  let latestState: SmartHomeSceneState = {
    hour: 13,
    isWeekend: false,
    isDaytime: true,
    isOnPeak: true,
    solarDcKw: 3,
    inverterAcKw: 2.91,
    totalLoadKw: 1.36,
    gridImportKw: 0,
    gridExportKw: 1.55,
    activeRooms: { bedroom: false, living: true, kitchen: true, garage: false },
  };

  const updateState = (next: SmartHomeSceneState) => {
    latestState = next;

    const sunAngle = ((next.hour - 6) / 12) * Math.PI;
    const isDay = next.isDaytime;
    const orbX = isDay ? -Math.cos(sunAngle) * 7.2 : 4.8;
    const orbY = isDay ? Math.max(2.6, Math.sin(sunAngle) * 8.2) : 6.8;
    const orbZ = -2.2;
    handles.celestialOrb.position.set(orbX, orbY, orbZ);
    handles.skyGlowLight.position.set(orbX, orbY, orbZ);

    if (isDay) {
      const noonWarmth = Math.sin(
        Math.max(0.15, Math.min(Math.PI - 0.15, sunAngle)),
      );
      handles.celestialMat.color.setHex(
        noonWarmth > 0.55 ? 0xfef08a : 0xfb923c,
      );
      handles.sunLight.position.set(
        orbX * 1.15,
        Math.max(5.5, orbY * 1.25),
        7.5,
      );
      handles.sunLight.color.setHex(noonWarmth > 0.55 ? 0xfff7e6 : 0xfdba74);
      handles.sunLight.intensity = 1.75 + noonWarmth * 0.95;
      handles.hemiLight.intensity = 0.88 + noonWarmth * 0.3;
      handles.skyGlowLight.color.setHex(0xfbbf24);
      handles.skyGlowLight.intensity = 1.65;
      handles.coveLedMat.emissiveIntensity = 0.35;
      handles.poolLight.intensity = 0.7;
      handles.solarPanelMat.emissive.setHex(0xfbbf24);
      handles.solarPanelMat.emissiveIntensity = Math.min(
        0.48,
        0.1 + next.solarDcKw * 0.12,
      );
    } else {
      handles.celestialMat.color.setHex(0xe2e8f0);
      handles.sunLight.position.set(5, 9, 7);
      handles.sunLight.color.setHex(0x60a5fa);
      handles.sunLight.intensity = 0.88;
      handles.hemiLight.intensity = 0.58;
      handles.skyGlowLight.color.setHex(0x38bdf8);
      handles.skyGlowLight.intensity = 0.75;
      handles.coveLedMat.emissiveIntensity = 1.25;
      handles.poolLight.intensity = 1.65;
      handles.solarPanelMat.emissive.setHex(0x0f172a);
      handles.solarPanelMat.emissiveIntensity = 0.02;
    }

    handles.roomLights.bedroom.intensity = next.activeRooms.bedroom
      ? isDay
        ? 1.45
        : 2.85
      : 0.16;
    handles.roomLights.living.intensity = next.activeRooms.living
      ? isDay
        ? 1.55
        : 3.0
      : 0.16;
    handles.roomLights.kitchen.intensity = next.activeRooms.kitchen
      ? isDay
        ? 1.35
        : 2.7
      : 0.16;
    handles.roomLights.garage.intensity = next.activeRooms.garage
      ? isDay
        ? 1.45
        : 2.8
      : 0.18;

    handles.tvScreenMat.emissiveIntensity = next.activeRooms.living ? 1.2 : 0.04;
    handles.livingLampMat.emissiveIntensity = next.activeRooms.living ? 1.15 : 0.1;
    handles.acGlowLiving.visible = next.activeRooms.living;
    handles.acGlowBedroom.visible = next.activeRooms.bedroom;
    handles.lampShadeMat.emissiveIntensity = next.activeRooms.bedroom
      ? 1.35
      : 0.12;
    handles.fridgeLedMat.emissiveIntensity = next.activeRooms.kitchen
      ? 1.45
      : 0.15;
    handles.evChargeBarMat.emissive.setHex(
      next.activeRooms.garage ? 0x34d399 : 0x475569,
    );
    handles.evChargeBarMat.emissiveIntensity = next.activeRooms.garage
      ? 1.85
      : 0.25;
    handles.evHeadlightMat.emissiveIntensity = next.activeRooms.garage
      ? 1.55
      : 0.25;

    const solarActive = next.solarDcKw > 0.05;
    handles.inverterLedMat.emissive.setHex(solarActive ? 0x22d3ee : 0x475569);
    handles.inverterLedMat.emissiveIntensity = solarActive ? 1.55 : 0.25;
    handles.mdbLedMat.emissiveIntensity = next.totalLoadKw > 0 ? 1.5 : 0.25;

    handles.streams.solarToInverter.active = solarActive;
    handles.streams.solarToInverter.speed =
      0.3 + Math.min(0.65, next.solarDcKw * 0.18);

    handles.streams.inverterToMdb.active = next.inverterAcKw > 0.05;
    handles.streams.inverterToMdb.speed =
      0.28 + Math.min(0.6, next.inverterAcKw * 0.18);

    const gridColor =
      next.gridExportKw > 0.02
        ? 0xfbbf24
        : next.isOnPeak
          ? 0xfb7185
          : 0x34d399;
    handles.streams.gridMdb.active =
      next.gridImportKw > 0.02 || next.gridExportKw > 0.02;
    handles.streams.gridMdb.reverse = next.gridExportKw > 0.02;
    handles.streams.gridMdb.speed =
      0.26 +
      Math.min(0.65, Math.max(next.gridImportKw, next.gridExportKw) * 0.2);
    handles.streams.gridMdb.tubeMat.color.setHex(gridColor);
    handles.streams.gridMdb.tubeMat.emissive.setHex(gridColor);
    handles.streams.gridMdb.particleMat.color.setHex(gridColor);

    (Object.keys(handles.streams.roomStreams) as RoomId[]).forEach((roomId) => {
      const s = handles.streams.roomStreams[roomId];
      s.active = next.activeRooms[roomId];
      const watts = next.roomWatts?.[roomId];
      s.speed =
        watts !== undefined
          ? 0.28 + Math.min(0.75, (watts / 1000) * 0.25)
          : roomId === "living" || roomId === "garage"
            ? 0.56
            : 0.42;
    });
  };

  let rafId = 0;
  let lastTime = performance.now();
  const tempPos = new THREE.Vector3();

  const animateFlowStream = (stream: FlowStream, dt: number) => {
    stream.tubeMat.opacity = stream.active ? 0.58 : 0.1;
    stream.tubeMat.emissiveIntensity = stream.active ? 0.55 : 0.05;
    for (const orb of stream.particles) {
      orb.visible = stream.active;
      if (!stream.active) continue;
      let phase =
        (orb.userData.phase as number) +
        dt * stream.speed * (stream.reverse ? -1 : 1);
      phase = ((phase % 1) + 1) % 1;
      orb.userData.phase = phase;
      stream.curve.getPointAt(phase, tempPos);
      orb.position.copy(tempPos);
    }
  };

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const damp = 1 - Math.exp(-8.5 * dt);
    currentCam.azimuth += (targetCam.azimuth - currentCam.azimuth) * damp;
    currentCam.polar += (targetCam.polar - currentCam.polar) * damp;
    currentCam.distance += (targetCam.distance - currentCam.distance) * damp;

    const sinP = Math.sin(currentCam.polar);
    camera.position.set(
      target.x + currentCam.distance * sinP * Math.sin(currentCam.azimuth),
      target.y + currentCam.distance * Math.cos(currentCam.polar),
      target.z + currentCam.distance * sinP * Math.cos(currentCam.azimuth),
    );
    camera.lookAt(target);

    animateFlowStream(handles.streams.solarToInverter, dt);
    animateFlowStream(handles.streams.inverterToMdb, dt);
    animateFlowStream(handles.streams.gridMdb, dt);
    (Object.keys(handles.streams.roomStreams) as RoomId[]).forEach((roomId) => {
      animateFlowStream(handles.streams.roomStreams[roomId], dt);
    });

    if (latestState.solarDcKw > 0.05) {
      handles.skyGlowLight.intensity = 1.55 + Math.sin(now * 0.003) * 0.22;
    }

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  const dispose = () => {
    window.cancelAnimationFrame(rafId);
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.dispose();
      }
    });
    Object.values(textures).forEach((tex) => tex.dispose());
    renderer.dispose();
  };

  return {
    setPresetCamera,
    orbitBy,
    zoomBy,
    resize,
    updateState,
    dispose,
  };
}
