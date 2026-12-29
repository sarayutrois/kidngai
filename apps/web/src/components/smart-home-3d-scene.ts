import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  resolveVisibleSolarPanelCount,
  type SmartBuildingType,
} from "@/lib/smart-home-3d-data";

export type CameraAngleId = "iso" | "left" | "right" | "top";
export type RoomId = "bedroom" | "living" | "kitchen" | "garage";
export type ModelLoadState = "loading" | "ready" | "error";
export type BuildingType = SmartBuildingType;
export type HotspotId =
  | "solar"
  | "inverter"
  | "battery"
  | "ev"
  | "meter"
  | "bedroom"
  | "living"
  | "kitchen";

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
  buildingType?: BuildingType;
  solarSizeKwp?: number;
  solarEnabled?: boolean;
  batteryEnabled?: boolean;
  batterySocPct?: number;
  batteryChargeKw?: number;
  batteryDischargeKw?: number;
  xrayMode?: boolean;
};

export type SmartHomeSceneOptions = {
  modelUrl?: string;
  initialBuildingType?: BuildingType;
  onLoadStateChange?: (state: ModelLoadState) => void;
  onSelectHotspot?: (hotspot: HotspotId | null) => void;
  onHoverHotspot?: (hotspot: HotspotId | null) => void;
};

export const BUILDING_MODEL_URLS: Record<BuildingType, string> = {
  home: "/models/kidmgai_smart_house.glb",
  shop: "/models/kidngai_smart_shop.glb",
  business: "/models/kidngai_smart_business.glb",
};

export const CAMERA_PRESETS: Record<
  CameraAngleId,
  { azimuth: number; polar: number; distance: number }
> = {
  iso: { azimuth: 0.36, polar: 1.07, distance: 23.2 },
  left: { azimuth: -0.78, polar: 1.09, distance: 22.0 },
  right: { azimuth: 1.18, polar: 1.08, distance: 22.0 },
  top: { azimuth: 0.16, polar: 0.54, distance: 22.2 },
};

const DEFAULT_TARGET = new THREE.Vector3(0.0, 2.75, 0.0);

const HOTSPOT_CAMERA_TARGETS: Record<
  HotspotId,
  { target: [number, number, number]; azimuth: number; polar: number; distance: number }
> = {
  solar:    { target: [-0.3, 6.0, -0.6], azimuth: 0.25, polar: 0.62, distance: 11.2 },
  inverter: { target: [-4.2, 1.5, -0.67], azimuth: -1.35, polar: 1.18, distance: 7.4 },
  battery:  { target: [0.1, 1.0, -1.97], azimuth: 2.35, polar: 1.22, distance: 6.8 },
  ev:       { target: [1.75, 0.9, -0.4], azimuth: 0.85, polar: 1.18, distance: 7.8 },
  meter:    { target: [4.2, 1.7, 1.0], azimuth: 1.05, polar: 1.18, distance: 6.5 },
  bedroom:  { target: [-2.1, 4.1, -0.8], azimuth: -0.22, polar: 1.22, distance: 8.6 },
  living:   { target: [1.75, 4.1, -0.8], azimuth: 0.28, polar: 1.22, distance: 8.6 },
  kitchen:  { target: [-2.1, 1.4, -0.8], azimuth: -0.25, polar: 1.22, distance: 8.4 },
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

type WallXrayRecord = {
  mesh: THREE.Mesh;
  originalMat: THREE.Material;
  xrayMat: THREE.MeshStandardMaterial;
};

type CanopySwayRecord = {
  mesh: THREE.Mesh;
  baseRotZ: number;
  baseRotX: number;
  phase: number;
};

type SolarPanelGroupRecord = {
  index: number;
  meshes: THREE.Mesh[];
};

type DynamicHandles = {
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  fillLight: THREE.DirectionalLight;
  celestialOrb: THREE.Mesh;
  celestialMat: THREE.MeshBasicMaterial;
  celestialHaloMat: THREE.MeshBasicMaterial;
  skyGlowLight: THREE.PointLight;
  poolLight: THREE.PointLight;
  starMat: THREE.PointsMaterial;
  roomLights: Record<RoomId, THREE.PointLight>;
  acGlowBedroom: THREE.Mesh;
  acGlowLiving: THREE.Mesh;
  // GLB material & object handles wired once model loads
  solarPanelMats: THREE.MeshStandardMaterial[];
  solarPanels: SolarPanelGroupRecord[];
  coveLedMats: THREE.MeshStandardMaterial[];
  evHeadlightMats: THREE.MeshStandardMaterial[];
  tvScreenMat: THREE.MeshStandardMaterial | null;
  lampShadeMat: THREE.MeshStandardMaterial | null;
  livingLampMat: THREE.MeshStandardMaterial | null;
  evChargeBarMat: THREE.MeshStandardMaterial | null;
  mdbLedMat: THREE.MeshStandardMaterial | null;
  mdbLedMesh: THREE.Mesh | null;
  mdbLedBaseScaleY: number;
  mdbLedBasePosY: number;
  inverterLedMat: THREE.MeshStandardMaterial | null;
  waterNormalTex: THREE.Texture | null;
  wallRecords: WallXrayRecord[];
  canopyRecords: CanopySwayRecord[];
  streams: {
    solarToInverter: FlowStream;
    inverterToMdb: FlowStream;
    gridMdb: FlowStream;
    roomStreams: Record<RoomId, FlowStream>;
  };
};

function addOverlayBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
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
  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.14);
  const tubeGeo = new THREE.TubeGeometry(curve, 38, radius, 8, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    transparent: true,
    opacity: 0.52,
  });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  parent.add(tube);

  const particleMat = new THREE.MeshBasicMaterial({ color: colorHex });
  const sphereGeo = new THREE.SphereGeometry(radius * 2.15, 10, 10);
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

function createStarfield(scene: THREE.Scene): {
  points: THREE.Points;
  mat: THREE.PointsMaterial;
} {
  const count = 220;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    // Seeded-like deterministic hemisphere behind/above house
    const theta = ((i * 137.5) % 360) * (Math.PI / 180);
    const phi = 0.18 + ((i * 53) % 100) * 0.011;
    const radius = 34 + (i % 7) * 2.1;
    positions[i * 3] = Math.cos(theta) * Math.sin(phi) * radius;
    positions[i * 3 + 1] = Math.max(2.5, Math.cos(phi) * radius + 4.5);
    positions[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * radius;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 0.32,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  scene.add(points);
  return { points, mat };
}

function classifyHotspotByName(name: string): HotspotId | null {
  if (name.startsWith("Solar_Panel_")) return "solar";
  if (name.startsWith("Inverter_")) return "inverter";
  if (name.startsWith("Battery_")) return "battery";
  if (name.startsWith("EV_Car_") || name.startsWith("EV_Charger_")) return "ev";
  if (name.startsWith("Utility_") || name.startsWith("Meter_")) return "meter";
  if (name.startsWith("Bedroom_") || name.startsWith("AC_Bedroom")) return "bedroom";
  if (name.startsWith("Living_") || name.startsWith("AC_Living")) return "living";
  if (
    name.startsWith("Kitchen_") ||
    name.startsWith("Shop_") ||
    name.startsWith("Biz_Server") ||
    name.startsWith("Biz_Chiller") ||
    name.startsWith("Biz_Reception") ||
    name.startsWith("Stairs_")
  ) {
    return "kitchen";
  }
  return null;
}

function parseSolarPanelIndex(name: string): number | null {
  const m = /^Solar_Panel_(\d+)(?:_Frame)?$/.exec(name);
  if (!m) return null;
  const idx = Number(m[1]);
  return Number.isFinite(idx) && idx > 0 ? idx : null;
}

function isXrayWallMesh(name: string): boolean {
  return (
    name.startsWith("Wall_F1_") ||
    name.startsWith("Wall_F2_") ||
    name.startsWith("Back_Wall_") ||
    name.startsWith("Garden_Wall_")
  );
}

function disposeMaterial(mat: THREE.Material) {
  if (mat instanceof THREE.MeshStandardMaterial) {
    const maps: Array<THREE.Texture | null> = [
      mat.map,
      mat.normalMap,
      mat.roughnessMap,
      mat.metalnessMap,
      mat.emissiveMap,
      mat.aoMap,
      mat.alphaMap,
      mat.bumpMap,
    ];
    for (const tex of maps) {
      tex?.dispose();
    }
  }
  mat.dispose();
}

function disposeObjectTree(root: THREE.Object3D) {
  const disposedGeos = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (!disposedGeos.has(obj.geometry)) {
        disposedGeos.add(obj.geometry);
        obj.geometry.dispose();
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!disposedMats.has(m)) {
          disposedMats.add(m);
          disposeMaterial(m);
        }
      }
    }
  });
}

function cloneStandardMaterial(
  mesh: THREE.Mesh,
): THREE.MeshStandardMaterial | null {
  if (mesh.material instanceof THREE.MeshStandardMaterial) {
    const cloned = mesh.material.clone();
    mesh.material = cloned;
    return cloned;
  }
  return null;
}

export function createSmartHomeThreeScene(
  container: HTMLElement,
  options?: SmartHomeSceneOptions,
) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
  } catch {
    options?.onLoadStateChange?.("error");
    return null;
  }

  let disposed = false;
  let loadToken = 0;
  let currentBuildingType: BuildingType = options?.initialBuildingType ?? "home";
  const width = Math.max(320, container.clientWidth || 720);
  const height = Math.max(320, container.clientHeight || 440);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b1726, 0.0095);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const pmremRT = pmremGenerator.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  scene.environment = pmremRT.texture;
  scene.environmentIntensity = 0.48;

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 140);
  const currentTarget = DEFAULT_TARGET.clone();
  const targetTarget = DEFAULT_TARGET.clone();

  const { points: starPoints, mat: starMat } = createStarfield(scene);

  // Dynamic Sky & Architectural Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.88);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4dd, 2.35);
  sunLight.position.set(-6.5, 11.2, 8.2);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 42;
  sunLight.shadow.camera.left = -9;
  sunLight.shadow.camera.right = 9;
  sunLight.shadow.camera.top = 9;
  sunLight.shadow.camera.bottom = -6;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
  fillLight.position.set(9, 6.5, 8.5);
  scene.add(fillLight);

  const skyGlowLight = new THREE.PointLight(0xfbbf24, 1.25, 28);
  skyGlowLight.position.set(-5.5, 7.0, -1.8);
  scene.add(skyGlowLight);

  const celestialMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    fog: false,
  });
  const celestialOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 26, 26),
    celestialMat,
  );
  const celestialHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.24,
    fog: false,
    depthWrite: false,
  });
  const celestialHalo = new THREE.Mesh(
    new THREE.SphereGeometry(1.22, 24, 24),
    celestialHaloMat,
  );
  celestialOrb.add(celestialHalo);
  celestialOrb.position.set(11.0, 4.1, -15.0);
  scene.add(celestialOrb);

  const world = new THREE.Group();
  scene.add(world);

  // Plunge Pool Glow
  const poolLight = new THREE.PointLight(0x22d3ee, 0.85, 4.5);
  poolLight.position.set(-0.2, 0.45, 2.45);
  world.add(poolLight);

  // Room practical point lights
  const makeRoomLight = (x: number, y: number, z: number, color: number) => {
    const pt = new THREE.PointLight(color, 1.5, 6.8, 1.45);
    pt.position.set(x, y, z);
    world.add(pt);
    return pt;
  };
  const roomLights: Record<RoomId, THREE.PointLight> = {
    bedroom: makeRoomLight(-2.2, 4.65, -0.8, 0xfef08a),
    living: makeRoomLight(1.75, 4.65, -0.8, 0xe0f2fe),
    kitchen: makeRoomLight(-2.2, 2.25, -0.8, 0xfef3c7),
    garage: makeRoomLight(1.75, 2.35, -0.6, 0x6ee7b7),
  };

  // Cool AC airflow indicator bars right under Bedroom & Living AC units
  const acGlowBedroom = addOverlayBox(
    world,
    0.82,
    0.055,
    0.26,
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
    }),
    -1.17,
    5.2,
    -2.25,
  );
  const acGlowLiving = addOverlayBox(
    world,
    0.82,
    0.055,
    0.26,
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
    }),
    2.43,
    5.2,
    -2.25,
  );

  // Animated 3D Power Conduits aligned to Blender hardware coordinates
  const streamsGroup = new THREE.Group();
  world.add(streamsGroup);

  const solarToInverter = createFlowStream(
    streamsGroup,
    [
      new THREE.Vector3(-2.8, 6.08, -0.67),
      new THREE.Vector3(-4.38, 5.55, -0.67),
      new THREE.Vector3(-4.38, 1.55, -0.67),
    ],
    0xfbbf24,
    6,
    0.048,
  );

  const inverterToMdb = createFlowStream(
    streamsGroup,
    [
      new THREE.Vector3(-4.35, 1.35, -0.67),
      new THREE.Vector3(-4.35, 1.35, -2.92),
      new THREE.Vector3(0.15, 1.35, -2.92),
      new THREE.Vector3(0.15, 1.35, -1.97),
    ],
    0x22d3ee,
    7,
    0.048,
  );

  const gridMdb = createFlowStream(
    streamsGroup,
    [
      new THREE.Vector3(4.2, 1.55, 1.02),
      new THREE.Vector3(4.18, 0.22, 0.88),
      new THREE.Vector3(3.4, 0.22, -2.05),
      new THREE.Vector3(0.2, 0.85, -1.97),
    ],
    0xfb7185,
    7,
    0.05,
  );

  const roomStreams: Record<RoomId, FlowStream> = {
    bedroom: createFlowStream(
      streamsGroup,
      [
        new THREE.Vector3(0.1, 1.45, -1.97),
        new THREE.Vector3(-0.45, 3.2, -2.5),
        new THREE.Vector3(-1.45, 5.15, -2.35),
      ],
      0x34d399,
      4,
      0.036,
    ),
    living: createFlowStream(
      streamsGroup,
      [
        new THREE.Vector3(0.1, 1.45, -1.97),
        new THREE.Vector3(0.75, 3.2, -2.5),
        new THREE.Vector3(2.2, 4.95, -2.35),
      ],
      0x34d399,
      4,
      0.036,
    ),
    kitchen: createFlowStream(
      streamsGroup,
      [
        new THREE.Vector3(0.1, 1.25, -1.97),
        new THREE.Vector3(-1.2, 1.35, -2.45),
        new THREE.Vector3(-2.25, 1.15, -1.8),
      ],
      0x34d399,
      4,
      0.036,
    ),
    garage: createFlowStream(
      streamsGroup,
      [
        new THREE.Vector3(0.18, 1.25, -1.9),
        new THREE.Vector3(0.18, 1.38, 0.47),
        new THREE.Vector3(0.98, 0.78, -0.35),
      ],
      0x34d399,
      4,
      0.036,
    ),
  };

  const handles: DynamicHandles = {
    sunLight,
    hemiLight,
    fillLight,
    celestialOrb,
    celestialMat,
    celestialHaloMat,
    skyGlowLight,
    poolLight,
    starMat,
    roomLights,
    acGlowBedroom,
    acGlowLiving,
    solarPanelMats: [],
    solarPanels: [],
    coveLedMats: [],
    evHeadlightMats: [],
    tvScreenMat: null,
    lampShadeMat: null,
    livingLampMat: null,
    evChargeBarMat: null,
    mdbLedMat: null,
    mdbLedMesh: null,
    mdbLedBaseScaleY: 1,
    mdbLedBasePosY: 0,
    inverterLedMat: null,
    waterNormalTex: null,
    wallRecords: [],
    canopyRecords: [],
    streams: { solarToInverter, inverterToMdb, gridMdb, roomStreams },
  };

  const currentCam = { ...CAMERA_PRESETS.iso };
  const targetCam = { ...CAMERA_PRESETS.iso };
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let gltfRoot: THREE.Object3D | null = null;

  const setPresetCamera = (angle: CameraAngleId) => {
    const preset = CAMERA_PRESETS[angle];
    targetTarget.copy(DEFAULT_TARGET);
    targetCam.azimuth = preset.azimuth;
    targetCam.polar = preset.polar;
    targetCam.distance = preset.distance;
  };

  const focusHotspot = (hotspot: HotspotId | null) => {
    if (!hotspot) {
      setPresetCamera("iso");
      return;
    }
    const cfg = HOTSPOT_CAMERA_TARGETS[hotspot];
    targetTarget.set(cfg.target[0], cfg.target[1], cfg.target[2]);
    targetCam.azimuth = cfg.azimuth;
    targetCam.polar = cfg.polar;
    targetCam.distance = cfg.distance;
  };

  const orbitBy = (dAzimuth: number, dPolar: number) => {
    targetCam.azimuth += dAzimuth;
    targetCam.polar = Math.max(0.32, Math.min(1.42, targetCam.polar + dPolar));
  };

  const zoomBy = (delta: number) => {
    targetCam.distance = Math.max(5.5, Math.min(27.5, targetCam.distance + delta));
  };

  const pickHotspotAtClientPoint = (
    clientX: number,
    clientY: number,
  ): HotspotId | null => {
    if (!gltfRoot) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(gltfRoot, true);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      const hs = classifyHotspotByName(hit.object.name);
      if (hs) return hs;
    }
    return null;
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
    buildingType: currentBuildingType,
    solarSizeKwp: 3.6,
    solarEnabled: true,
    batteryEnabled: false,
    batterySocPct: 50,
    batteryChargeKw: 0,
    batteryDischargeKw: 0,
    xrayMode: false,
  };

  const updateState = (next: SmartHomeSceneState) => {
    latestState = next;

    // Trigger model switch if buildingType changed
    if (next.buildingType && next.buildingType !== currentBuildingType) {
      loadBuildingModel(next.buildingType);
    }

    const sunAngle = ((next.hour - 6) / 12) * Math.PI;
    const isDay = next.isDaytime;
    // Place sun & moon in wide-open distant sky clearly separated from roof & utility pole
    let orbX = 11.2;
    let orbY = 4.2;
    const orbZ = -15.0;
    if (isDay) {
      if (next.hour < 11) {
        // Morning sun floats far upper-left in open sky
        orbX = -15.5 + (next.hour - 6) * 0.4;
        orbY = 3.2 + Math.sin(sunAngle) * 1.4;
      } else {
        // Midday & afternoon sun floats far upper-right in open sky
        orbX = 10.6 + (next.hour - 12) * 0.45;
        orbY = 3.6 + Math.sin(sunAngle) * 0.85;
      }
    } else {
      // Night moon floats high in open upper-right starry sky
      orbX = 11.0;
      orbY = 4.1;
    }
    handles.celestialOrb.position.set(orbX, orbY, orbZ);
    handles.skyGlowLight.position.set(orbX * 0.45, Math.max(6.2, orbY + 2.2), -4.5);

    const solarEnabled = next.solarEnabled !== false;
    const solarActive = solarEnabled && next.solarDcKw > 0.05;
    const batteryEnabled = next.batteryEnabled === true;
    const xray = next.xrayMode === true;

    // Dynamic Solar Panel visibility matching configured kWp
    const maxPanels = handles.solarPanels.length;
    const visiblePanels = resolveVisibleSolarPanelCount(
      next.solarSizeKwp ?? 3.6,
      maxPanels,
      solarEnabled,
    );
    for (const grp of handles.solarPanels) {
      const show = grp.index <= visiblePanels;
      for (const mesh of grp.meshes) {
        mesh.visible = show;
      }
    }

    // X-Ray translucent walls toggle
    for (const rec of handles.wallRecords) {
      rec.mesh.material = xray ? rec.xrayMat : rec.originalMat;
      rec.mesh.castShadow = !xray;
    }

    if (isDay) {
      const noonWarmth = Math.sin(
        Math.max(0.15, Math.min(Math.PI - 0.15, sunAngle)),
      );
      scene.environmentIntensity = 0.44;
      handles.starMat.opacity = 0;
      handles.celestialMat.color.setHex(
        noonWarmth > 0.55 ? 0xfef08a : 0xfb923c,
      );
      handles.celestialHaloMat.color.setHex(
        noonWarmth > 0.55 ? 0xfde047 : 0xfb923c,
      );
      handles.celestialHaloMat.opacity = 0.22;
      handles.sunLight.position.set(
        orbX * 1.12,
        Math.max(5.8, orbY * 1.25),
        7.8,
      );
      handles.sunLight.color.setHex(noonWarmth > 0.55 ? 0xfff8ea : 0xfdba74);
      handles.sunLight.intensity = 1.75 + noonWarmth * 0.85;
      handles.hemiLight.intensity = 0.8 + noonWarmth * 0.22;
      handles.fillLight.color.setHex(0xbae6fd);
      handles.fillLight.intensity = 0.52;
      handles.skyGlowLight.color.setHex(0xfbbf24);
      handles.skyGlowLight.intensity = 1.15;
      handles.poolLight.intensity = 0.65;
      renderer.toneMappingExposure = 1.06;

      for (const m of handles.coveLedMats) {
        m.emissiveIntensity = 0.55;
      }
      // Keep deep-blue monocrystalline solar wafer texture crisp (avoid golden washout!)
      for (const m of handles.solarPanelMats) {
        m.emissive.setHex(0x0ea5e9);
        m.emissiveIntensity = solarActive
          ? Math.min(0.14, 0.03 + next.solarDcKw * 0.02)
          : 0.0;
      }
    } else {
      scene.environmentIntensity = 0.1;
      handles.starMat.opacity = 0.85;
      handles.celestialMat.color.setHex(0xe2e8f0);
      handles.celestialHaloMat.color.setHex(0x93c5fd);
      handles.celestialHaloMat.opacity = 0.28;
      handles.sunLight.position.set(5.2, 9.2, 7.2);
      handles.sunLight.color.setHex(0x60a5fa);
      handles.sunLight.intensity = 0.42;
      handles.hemiLight.intensity = 0.22;
      handles.fillLight.color.setHex(0x38bdf8);
      handles.fillLight.intensity = 0.22;
      handles.skyGlowLight.color.setHex(0x38bdf8);
      handles.skyGlowLight.intensity = 0.72;
      handles.poolLight.intensity = 1.95;
      renderer.toneMappingExposure = 1.04;

      for (const m of handles.coveLedMats) {
        m.emissiveIntensity = 3.2;
      }
      for (const m of handles.solarPanelMats) {
        m.emissive.setHex(0x0f172a);
        m.emissiveIntensity = 0.0;
      }
    }

    handles.roomLights.bedroom.intensity = next.activeRooms.bedroom
      ? isDay
        ? 1.4
        : 4.0
      : 0.08;
    handles.roomLights.living.intensity = next.activeRooms.living
      ? isDay
        ? 1.45
        : 4.2
      : 0.08;
    handles.roomLights.kitchen.intensity = next.activeRooms.kitchen
      ? isDay
        ? 1.35
        : 3.8
      : 0.08;
    handles.roomLights.garage.intensity = next.activeRooms.garage
      ? isDay
        ? 1.4
        : 3.8
      : 0.08;

    handles.acGlowLiving.visible = next.activeRooms.living;
    handles.acGlowBedroom.visible = next.activeRooms.bedroom;

    if (handles.tvScreenMat) {
      handles.tvScreenMat.emissiveIntensity = next.activeRooms.living
        ? 1.05
        : 0.04;
    }
    if (handles.livingLampMat) {
      handles.livingLampMat.emissiveIntensity = next.activeRooms.living
        ? 2.2
        : 0.1;
    }
    if (handles.lampShadeMat) {
      handles.lampShadeMat.emissiveIntensity = next.activeRooms.bedroom
        ? 2.2
        : 0.1;
    }
    if (handles.evChargeBarMat) {
      handles.evChargeBarMat.emissive.setHex(
        next.activeRooms.garage ? 0x34d399 : 0x475569,
      );
      handles.evChargeBarMat.emissiveIntensity = next.activeRooms.garage
        ? 2.8
        : 0.25;
    }
    for (const m of handles.evHeadlightMats) {
      m.emissiveIntensity = next.activeRooms.garage || !isDay ? 3.5 : 0.3;
    }
    if (handles.inverterLedMat) {
      handles.inverterLedMat.emissive.setHex(
        solarActive ? 0x22d3ee : 0x475569,
      );
      handles.inverterLedMat.emissiveIntensity = solarActive ? 2.4 : 0.25;
    }
    // Battery SoC 3D LED indicator bar
    if (handles.mdbLedMat && handles.mdbLedMesh) {
      const soc = Math.max(0.15, Math.min(1, (next.batterySocPct ?? 50) / 100));
      const chg = next.batteryChargeKw ?? 0;
      const dis = next.batteryDischargeKw ?? 0;
      if (batteryEnabled) {
        handles.mdbLedMesh.scale.y = handles.mdbLedBaseScaleY * soc;
        handles.mdbLedMat.emissive.setHex(
          chg > 0.05 ? 0x10b981 : dis > 0.05 ? 0x38bdf8 : 0xf59e0b,
        );
        handles.mdbLedMat.emissiveIntensity = chg > 0.05 || dis > 0.05 ? 3.2 : 1.5;
      } else {
        handles.mdbLedMesh.scale.y = handles.mdbLedBaseScaleY;
        const mdbOn = next.totalLoadKw > 0 || solarActive;
        handles.mdbLedMat.emissive.setHex(mdbOn ? 0x34d399 : 0x475569);
        handles.mdbLedMat.emissiveIntensity = mdbOn ? 2.0 : 0.25;
      }
    }

    handles.streams.solarToInverter.active = solarActive;
    handles.streams.solarToInverter.speed =
      0.3 + Math.min(0.65, next.solarDcKw * 0.16);

    handles.streams.inverterToMdb.active = solarEnabled && next.inverterAcKw > 0.05;
    handles.streams.inverterToMdb.speed =
      0.28 + Math.min(0.6, next.inverterAcKw * 0.16);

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

  const resetModelHandles = () => {
    handles.solarPanelMats = [];
    handles.solarPanels = [];
    handles.coveLedMats = [];
    handles.evHeadlightMats = [];
    handles.tvScreenMat = null;
    handles.lampShadeMat = null;
    handles.livingLampMat = null;
    handles.evChargeBarMat = null;
    handles.mdbLedMat = null;
    handles.mdbLedMesh = null;
    handles.inverterLedMat = null;
    handles.waterNormalTex = null;
    for (const w of handles.wallRecords) {
      w.xrayMat.dispose();
    }
    handles.wallRecords = [];
    handles.canopyRecords = [];
  };

  const loader = new GLTFLoader();

  const loadBuildingModel = (buildingType: BuildingType, customUrl?: string) => {
    currentBuildingType = buildingType;
    const token = (loadToken += 1);
    const url = customUrl ?? BUILDING_MODEL_URLS[buildingType];
    options?.onLoadStateChange?.("loading");

    loader.load(
      url,
      (gltf) => {
        if (disposed || token !== loadToken) {
          disposeObjectTree(gltf.scene);
          return;
        }

        if (gltfRoot) {
          world.remove(gltfRoot);
          disposeObjectTree(gltfRoot);
          gltfRoot = null;
        }
        resetModelHandles();

        const root = gltf.scene;
        gltfRoot = root;

        const seenSolarMats = new Set<THREE.MeshStandardMaterial>();
        const seenLedMats = new Set<THREE.MeshStandardMaterial>();
        const seenHeadlightMats = new Set<THREE.MeshStandardMaterial>();
        const panelMap = new Map<number, THREE.Mesh[]>();

        root.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;

          const mat = obj.material;
          const matName = mat instanceof THREE.Material ? mat.name : "";
          const isGlassOrWater =
            matName === "Mat_Glass_Balcony" ||
            matName === "Mat_Glass_Showcase" ||
            matName === "Mat_Pool_Water" ||
            obj.name.startsWith("Pool_Water") ||
            obj.name.startsWith("Balcony_Glass");

          obj.receiveShadow = true;
          obj.castShadow = !isGlassOrWater;

          // Register solar panel indices (Solar_Panel_1..12 + frames)
          const pIdx = parseSolarPanelIndex(obj.name);
          if (pIdx !== null) {
            const list = panelMap.get(pIdx) ?? [];
            list.push(obj);
            panelMap.set(pIdx, list);
          }

          // Register canopy breeze sway meshes
          if (obj.name.includes("_Canopy_")) {
            handles.canopyRecords.push({
              mesh: obj,
              baseRotX: obj.rotation.x,
              baseRotZ: obj.rotation.z,
              phase: handles.canopyRecords.length * 1.15,
            });
          }

          // Register walls for X-Ray translucent electrical view
          if (isXrayWallMesh(obj.name) && mat instanceof THREE.Material) {
            const xrayMat = new THREE.MeshStandardMaterial({
              color: 0x94a3b8,
              transparent: true,
              opacity: 0.16,
              roughness: 0.4,
              metalness: 0.1,
              depthWrite: false,
            });
            handles.wallRecords.push({
              mesh: obj,
              originalMat: mat,
              xrayMat,
            });
          }

          if (!(mat instanceof THREE.MeshStandardMaterial)) return;

          // Pool water gentle ripple scrolling texture
          if (
            (obj.name.startsWith("Pool_Water") || matName === "Mat_Pool_Water") &&
            mat.normalMap
          ) {
            mat.normalMap.wrapS = THREE.RepeatWrapping;
            mat.normalMap.wrapT = THREE.RepeatWrapping;
            handles.waterNormalTex = mat.normalMap;
          }

          if (matName === "Mat_Solar_Cells" && !seenSolarMats.has(mat)) {
            seenSolarMats.add(mat);
            // Slightly raise roughness so crisp navy silicon grid stays vibrant under midday sun
            mat.roughness = Math.max(mat.roughness, 0.22);
            mat.metalness = Math.min(mat.metalness, 0.28);
            handles.solarPanelMats.push(mat);
          }
          if (matName === "Mat_LED_Warm" && !seenLedMats.has(mat)) {
            seenLedMats.add(mat);
            handles.coveLedMats.push(mat);
          }

          if (obj.name === "Living_TV_Screen" || matName === "Mat_TV_Screen") {
            if (!handles.tvScreenMat) {
              handles.tvScreenMat = cloneStandardMaterial(obj);
            }
          } else if (obj.name === "Bedroom_Lamp_Shade") {
            handles.lampShadeMat = cloneStandardMaterial(obj);
          } else if (obj.name === "Living_FloorLamp_Shade") {
            handles.livingLampMat = cloneStandardMaterial(obj);
          } else if (obj.name === "EV_Charger_LED") {
            handles.evChargeBarMat = cloneStandardMaterial(obj);
          } else if (obj.name === "Battery_Unit_LED") {
            handles.mdbLedMat = cloneStandardMaterial(obj);
            handles.mdbLedMesh = obj;
            handles.mdbLedBaseScaleY = obj.scale.y;
            handles.mdbLedBasePosY = obj.position.y;
          } else if (obj.name === "Inverter_Unit_Screen") {
            handles.inverterLedMat = cloneStandardMaterial(obj);
          } else if (
            obj.name === "EV_Car_Headlight_L" ||
            obj.name === "EV_Car_Headlight_R"
          ) {
            if (!seenHeadlightMats.has(mat)) {
              seenHeadlightMats.add(mat);
              handles.evHeadlightMats.push(mat);
            }
          }
        });

        handles.solarPanels = Array.from(panelMap.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([index, meshes]) => ({ index, meshes }));

        world.add(root);
        updateState(latestState);
        options?.onLoadStateChange?.("ready");
      },
      undefined,
      (err) => {
        if (disposed || token !== loadToken) return;
        console.error("[SmartHome3D] Failed to load GLB model:", err);
        options?.onLoadStateChange?.("error");
      },
    );
  };

  // Initial load
  loadBuildingModel(currentBuildingType, options?.modelUrl);

  const captureSnapshotDataUrl = (): string => {
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL("image/png");
  };

  let rafId = 0;
  let lastTime = performance.now();
  const tempPos = new THREE.Vector3();

  const animateFlowStream = (stream: FlowStream, dt: number, boost: boolean) => {
    stream.tubeMat.opacity = stream.active ? (boost ? 0.92 : 0.6) : 0.08;
    stream.tubeMat.emissiveIntensity = stream.active
      ? boost
        ? 1.15
        : 0.55
      : 0.04;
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
    const tSec = now * 0.001;

    const damp = 1 - Math.exp(-8.0 * dt);
    currentCam.azimuth += (targetCam.azimuth - currentCam.azimuth) * damp;
    currentCam.polar += (targetCam.polar - currentCam.polar) * damp;
    currentCam.distance += (targetCam.distance - currentCam.distance) * damp;
    currentTarget.lerp(targetTarget, damp);

    const sinP = Math.sin(currentCam.polar);
    camera.position.set(
      currentTarget.x +
        currentCam.distance * sinP * Math.sin(currentCam.azimuth),
      currentTarget.y + currentCam.distance * Math.cos(currentCam.polar),
      currentTarget.z +
        currentCam.distance * sinP * Math.cos(currentCam.azimuth),
    );
    camera.lookAt(currentTarget);

    // Subtle micro-animations: tree breeze, water ripples, EV pulse, stars twinkle
    for (const c of handles.canopyRecords) {
      c.mesh.rotation.z = c.baseRotZ + Math.sin(tSec * 1.1 + c.phase) * 0.014;
      c.mesh.rotation.x = c.baseRotX + Math.cos(tSec * 0.85 + c.phase) * 0.01;
    }
    if (handles.waterNormalTex) {
      handles.waterNormalTex.offset.x = (tSec * 0.03) % 1;
      handles.waterNormalTex.offset.y = (tSec * 0.022) % 1;
    }
    if (handles.evChargeBarMat && latestState.activeRooms.garage) {
      handles.evChargeBarMat.emissiveIntensity =
        2.3 + Math.sin(tSec * 4.2) * 0.85;
    }
    if (latestState.solarDcKw > 0.05 && latestState.isDaytime) {
      handles.skyGlowLight.intensity = 1.15 + Math.sin(tSec * 2.5) * 0.14;
    }

    const boostFlow = latestState.xrayMode === true;
    animateFlowStream(handles.streams.solarToInverter, dt, boostFlow);
    animateFlowStream(handles.streams.inverterToMdb, dt, boostFlow);
    animateFlowStream(handles.streams.gridMdb, dt, boostFlow);
    (Object.keys(handles.streams.roomStreams) as RoomId[]).forEach((roomId) => {
      animateFlowStream(handles.streams.roomStreams[roomId], dt, boostFlow);
    });

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  const dispose = () => {
    disposed = true;
    loadToken += 1;
    window.cancelAnimationFrame(rafId);
    for (const w of handles.wallRecords) {
      w.xrayMat.dispose();
    }
    handles.wallRecords = [];
    if (gltfRoot) {
      disposeObjectTree(gltfRoot);
      gltfRoot = null;
    }
    disposeObjectTree(streamsGroup);
    acGlowBedroom.geometry.dispose();
    if (acGlowBedroom.material instanceof THREE.Material) {
      acGlowBedroom.material.dispose();
    }
    acGlowLiving.geometry.dispose();
    if (acGlowLiving.material instanceof THREE.Material) {
      acGlowLiving.material.dispose();
    }
    starPoints.geometry.dispose();
    starMat.dispose();
    celestialHalo.geometry.dispose();
    celestialHaloMat.dispose();
    celestialOrb.geometry.dispose();
    celestialMat.dispose();
    scene.environment = null;
    pmremRT.dispose();
    pmremGenerator.dispose();
    renderer.dispose();
  };

  return {
    setPresetCamera,
    focusHotspot,
    pickHotspotAtClientPoint,
    setBuildingType: (type: BuildingType) => {
      if (type !== currentBuildingType) loadBuildingModel(type);
    },
    captureSnapshotDataUrl,
    orbitBy,
    zoomBy,
    resize,
    updateState,
    dispose,
  };
}
