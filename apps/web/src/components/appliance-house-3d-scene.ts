import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  APPLIANCE_3D_CATALOG,
  HOUSE_STORY_MODELS,
  type Appliance3DId,
  type HouseStoryMode,
  type PlacedApplianceSlot,
} from "@/lib/appliance-house-3d-map";

export type CameraAngleId = "iso" | "iso_r" | "front" | "top";
export type HouseViewMode = "iso_f1" | "iso_f2" | "exterior";
export type SceneLoadState = "loading" | "ready" | "error";

export type ApplianceHouseSceneOptions = {
  initialStoryMode?: HouseStoryMode;
  initialViewMode?: HouseViewMode;
  initialSimulatedHour?: number;
  onLoadStateChange?: (state: SceneLoadState) => void;
  onSlotSelect?: (slotName: string | null) => void;
};

type CamPose = {
  azimuth: number;
  polar: number;
  distance: number;
  fov: number;
  target: [number, number, number];
};

function getPose(
  story: HouseStoryMode,
  view: HouseViewMode,
  angle: CameraAngleId,
): CamPose {
  const isExterior = view === "exterior";
  const targetY =
    story === "1story"
      ? isExterior
        ? 2.0
        : 1.0
      : view === "iso_f1"
        ? 1.05
        : view === "iso_f2"
          ? 3.85
          : 3.35;

  if (isExterior) {
    const d = story === "1story" ? 21.5 : 23.8;
    const base: Record<CameraAngleId, [number, number, number]> = {
      iso: [-0.46, 1.28, d],
      iso_r: [0.46, 1.28, d],
      front: [0.0, 1.32, d + 0.5],
      top: [-0.35, 0.72, d + 2.0],
    };
    const [azimuth, polar, distance] = base[angle];
    return { azimuth, polar, distance, fov: 32, target: [0.15, targetY, -0.2] };
  }

  // Crisp Isometric Interior Top View (low telephoto FOV for near-orthographic look)
  const d = story === "1story" ? 26.0 : view === "iso_f2" ? 27.0 : 26.5;
  const isoAngles: Record<CameraAngleId, [number, number, number]> = {
    iso: [-0.52, 0.76, d],
    iso_r: [0.56, 0.76, d],
    front: [0.0, 0.72, d - 1.0],
    top: [0.0, 0.28, d - 1.5],
  };
  const [azimuth, polar, distance] = isoAngles[angle];
  return { azimuth, polar, distance, fov: 26, target: [0.15, targetY, 0.25] };
}

type MountedEntry = {
  slotName: string;
  applianceId: Appliance3DId;
  floor: 1 | 2;
  isActive: boolean;
  wrapper: THREE.Group;
  modelRoot: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  popProgress: number;
};

const WALL_MOUNTED_IDS = new Set<Appliance3DId>([
  "air_conditioner",
  "water_heater",
]);

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if (m instanceof THREE.MeshStandardMaterial) {
          m.map?.dispose();
          m.normalMap?.dispose();
          m.roughnessMap?.dispose();
          m.metalnessMap?.dispose();
          m.emissiveMap?.dispose();
        }
        m.dispose();
      }
    }
  });
}

function cloneApplianceInstance(
  template: THREE.Group,
  slotName: string,
): THREE.Group {
  const clone = template.clone(true);
  clone.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData.slotName = slotName;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => m.clone());
      } else if (obj.material) {
        obj.material = obj.material.clone();
      }
    }
  });
  return clone;
}

function applyApplianceActiveTint(root: THREE.Group, active: boolean) {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (m instanceof THREE.MeshStandardMaterial) {
        if (m.userData.origEmissive === undefined) {
          m.userData.origEmissive = m.emissive.getHex();
          m.userData.origEmissiveIntensity = m.emissiveIntensity;
        }
        if (m.userData.origTransparent === undefined) {
          m.userData.origTransparent = m.transparent;
        }
        if (active) {
          m.emissive.setHex(m.userData.origEmissive as number);
          m.emissiveIntensity = m.userData.origEmissiveIntensity as number;
          m.opacity = 1;
          m.transparent = Boolean(m.userData.origTransparent);
        } else {
          m.emissive.setHex(0x000000);
          m.emissiveIntensity = 0;
          m.opacity = 0.72;
          m.transparent = true;
        }
      }
    }
  });
}

export type ApplianceHouseSceneController = {
  setStoryMode: (mode: HouseStoryMode, viewMode?: HouseViewMode) => void;
  setViewMode: (view: HouseViewMode) => void;
  syncAppliances: (slots: PlacedApplianceSlot[]) => void;
  setSimulatedHour: (hour: number) => void;
  setSelectedSlot: (slotName: string | null) => void;
  setCameraAngle: (angle: CameraAngleId) => void;
  zoomBy: (delta: number) => void;
  focusSlot: (slotName: string | null) => void;
  resetCamera: () => void;
  dispose: () => void;
};

export function createApplianceHouseScene(
  container: HTMLElement,
  options: ApplianceHouseSceneOptions = {},
): ApplianceHouseSceneController {
  let disposed = false;
  let currentStory: HouseStoryMode = options.initialStoryMode ?? "1story";
  let currentView: HouseViewMode = options.initialViewMode ?? "iso_f1";
  let currentAngle: CameraAngleId = "iso";
  let simulatedHour: number = options.initialSimulatedHour ?? 13;
  let selectedSlotName: string | null = null;
  let hoveredSlotName: string | null = null;
  let desiredSlots: PlacedApplianceSlot[] = [];
  let loadToken = 0;

  // Renderer
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.86;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  renderer.domElement.style.touchAction = "none";
  renderer.domElement.style.cursor = "grab";
  container.appendChild(renderer.domElement);

  // Scene & Environment IBL
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.28;
  pmrem.dispose();

  // Dynamic daylight / night lighting rig
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.42);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.95);
  keyLight.position.set(-8.0, 14.0, 12.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 48;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -8;
  keyLight.shadow.bias = -0.0003;
  keyLight.shadow.normalBias = 0.035;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xc2dcff, 0.42);
  fillLight.position.set(11.0, 9.0, 9.0);
  scene.add(fillLight);

  const topFill = new THREE.DirectionalLight(0xffffff, 0.12);
  topFill.position.set(0.0, 16.0, -4.0);
  scene.add(topFill);

  // Warm interior point lights that glow gently at dusk / night
  const interiorLightGroup = new THREE.Group();
  interiorLightGroup.name = "InteriorLights_Group";
  const interiorLights: Array<{ light: THREE.PointLight; floor: 1 | 2 }> = [];
  const makeRoomLight = (x: number, y: number, z: number, floor: 1 | 2) => {
    const pt = new THREE.PointLight(0xffd08a, 0, 8.5, 1.8);
    pt.position.set(x, y, z);
    interiorLightGroup.add(pt);
    interiorLights.push({ light: pt, floor });
  };
  makeRoomLight(-2.4, 2.3, -1.6, 1);
  makeRoomLight(2.0, 2.3, -0.6, 1);
  makeRoomLight(-1.5, 2.3, 1.2, 1);
  makeRoomLight(-2.4, 5.1, -0.8, 2);
  makeRoomLight(2.4, 5.1, -1.0, 2);
  makeRoomLight(2.2, 5.1, 1.4, 2);
  scene.add(interiorLightGroup);

  // Sky Sun & Moon Orbs moving on distant east->west arc behind the house
  const skyOrbGroup = new THREE.Group();
  skyOrbGroup.name = "SkyOrb_Group";
  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfde047 }),
  );
  sunMesh.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(1.02, 24, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    ),
  );
  skyOrbGroup.add(sunMesh);

  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }),
  );
  moonMesh.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.76, 24, 24),
      new THREE.MeshBasicMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    ),
  );
  skyOrbGroup.add(moonMesh);
  scene.add(skyOrbGroup);

  function updateLightingForHour() {
    const h = ((simulatedHour % 24) + 24) % 24;
    const isDay = h >= 6.0 && h <= 18.5;
    const sunPhase = isDay ? (h - 6.0) / 12.5 : 0;
    const elev = isDay ? Math.sin(sunPhase * Math.PI) : 0;

    // Show sky orbs only in exterior view or distant backdrop so they never block rooms
    sunMesh.visible = isDay && currentView === "exterior";
    moonMesh.visible = !isDay && currentView === "exterior";
    const heightBase = currentStory === "1story" ? 6.4 : 9.2;
    if (isDay) {
      const x = Math.cos(sunPhase * Math.PI) * 11.0;
      const y = heightBase + elev * 4.5;
      sunMesh.position.set(x, y, -10.5);
      keyLight.position.set(x - 3.5, Math.max(7.5, y + 2.0), 10.5);
    } else {
      const nightPhase = h > 18.5 ? (h - 18.5) / 11.5 : (h + 5.5) / 11.5;
      const mx = Math.cos(nightPhase * Math.PI) * 10.5;
      const my = heightBase + Math.sin(nightPhase * Math.PI) * 3.8;
      moonMesh.position.set(mx, my, -10.5);
      keyLight.position.set(mx, my + 2.0, 9.0);
    }

    if (isDay) {
      const dawnDusk = 1 - Math.min(1, elev * 2.2);
      const colNoon = new THREE.Color(0xfff6e5);
      const colWarm = new THREE.Color(0xff9e5e);
      keyLight.color.copy(colNoon).lerp(colWarm, dawnDusk * 0.72);
      keyLight.intensity = 1.40 + elev * 0.75;
      hemi.intensity = 0.30 + elev * 0.18;
      fillLight.intensity = 0.28 + elev * 0.18;
      topFill.intensity = 0.08 + elev * 0.07;
      scene.environmentIntensity = 0.18 + elev * 0.12;
      renderer.toneMappingExposure = 0.82 + elev * 0.06;
    } else {
      keyLight.color.setHex(0x7aa7f5);
      keyLight.intensity = 0.55;
      hemi.intensity = 0.26;
      fillLight.intensity = 0.22;
      topFill.intensity = 0.06;
      scene.environmentIntensity = 0.16;
      renderer.toneMappingExposure = 0.86;
    }

    const nightWeight = isDay ? Math.max(0, 1 - elev * 3.0) : 1.0;
    const anyActive = Array.from(mountedBySlot.values()).some((e) => e.isActive);
    const roomIntensity = nightWeight * (anyActive ? 5.6 : 2.0);
    for (const entry of interiorLights) {
      entry.light.intensity =
        currentView === "iso_f1" && entry.floor === 2 ? 0 : roomIntensity;
    }
  }

  // Camera & smooth orbit state
  const initPose = getPose(currentStory, currentView, currentAngle);
  const camera = new THREE.PerspectiveCamera(initPose.fov, 16 / 9, 0.2, 140);
  const curTarget = new THREE.Vector3(...initPose.target);
  const tgtTarget = new THREE.Vector3(...initPose.target);
  let curAz = initPose.azimuth;
  let curPol = initPose.polar;
  let curDist = initPose.distance;
  let curFov = initPose.fov;
  let tgtAz = curAz;
  let tgtPol = curPol;
  let tgtDist = curDist;
  let tgtFov = curFov;

  // House root & group toggles
  const loader = new GLTFLoader();
  let houseGroup: THREE.Group | null = null;
  let floor2Node: THREE.Object3D | null = null;
  let roofNode: THREE.Object3D | null = null;
  const slotAnchors = new Map<string, THREE.Object3D>();
  const mountedBySlot = new Map<string, MountedEntry>();
  const templateCache = new Map<Appliance3DId, Promise<THREE.Group>>();
  let activeSyncId = 0;

  function applyPose(pose: CamPose) {
    tgtTarget.set(...pose.target);
    tgtAz = pose.azimuth;
    tgtPol = pose.polar;
    tgtDist = pose.distance;
    tgtFov = pose.fov;
  }

  function applyLayerVisibility() {
    if (roofNode) {
      roofNode.visible = currentView === "exterior";
    }
    if (floor2Node) {
      floor2Node.visible = currentView !== "iso_f1";
    }
    updateLightingForHour();
  }

  function loadTemplate(id: Appliance3DId): Promise<THREE.Group> {
    let p = templateCache.get(id);
    if (!p) {
      p = loader
        .loadAsync(APPLIANCE_3D_CATALOG[id].modelUrl)
        .then((gltf) => gltf.scene);
      templateCache.set(id, p);
    }
    return p;
  }

  function clearMountedAppliances() {
    for (const entry of mountedBySlot.values()) {
      entry.wrapper.parent?.remove(entry.wrapper);
      disposeObject3D(entry.wrapper);
    }
    mountedBySlot.clear();
  }

  function updateEntryVisuals(entry: MountedEntry) {
    const isSelected = entry.slotName === selectedSlotName;
    const isHovered = entry.slotName === hoveredSlotName;
    applyApplianceActiveTint(entry.modelRoot, entry.isActive || isSelected);

    if (isSelected) {
      entry.ring.visible = true;
      entry.ringMat.color.setHex(0xf17837);
      entry.ringMat.opacity = 0.92;
    } else if (isHovered) {
      entry.ring.visible = true;
      entry.ringMat.color.setHex(0x38bdf8);
      entry.ringMat.opacity = 0.78;
    } else if (entry.isActive) {
      entry.ring.visible = true;
      entry.ringMat.color.setHex(0x34d399);
      entry.ringMat.opacity = 0.55;
    } else {
      entry.ring.visible = false;
    }
  }

  function applySlotsToCurrentHouse(slots: PlacedApplianceSlot[]) {
    desiredSlots = slots;
    const syncId = ++activeSyncId;
    if (!houseGroup) return;

    const wantedNames = new Set(slots.map((s) => s.slotName));
    for (const [slotName, entry] of Array.from(mountedBySlot.entries())) {
      if (!wantedNames.has(slotName)) {
        entry.wrapper.parent?.remove(entry.wrapper);
        disposeObject3D(entry.wrapper);
        mountedBySlot.delete(slotName);
      }
    }

    for (const slot of slots) {
      const anchor = slotAnchors.get(slot.slotName);
      if (!anchor) continue;
      const existing = mountedBySlot.get(slot.slotName);
      if (existing && existing.applianceId === slot.applianceId) {
        existing.floor = slot.floor;
        existing.isActive = slot.isActiveAtHour ?? true;
        updateEntryVisuals(existing);
        continue;
      }
      if (existing) {
        existing.wrapper.parent?.remove(existing.wrapper);
        disposeObject3D(existing.wrapper);
        mountedBySlot.delete(slot.slotName);
      }

      loadTemplate(slot.applianceId)
        .then((template) => {
          if (disposed || syncId !== activeSyncId) return;
          const liveAnchor = slotAnchors.get(slot.slotName);
          if (!liveAnchor) return;
          const wrapper = new THREE.Group();
          wrapper.name = `Mounted_${slot.slotName}`;
          wrapper.scale.setScalar(0.05);

          const modelRoot = cloneApplianceInstance(template, slot.slotName);
          wrapper.add(modelRoot);

          const isWallMounted = WALL_MOUNTED_IDS.has(slot.applianceId);
          const ringGeo = isWallMounted
            ? new THREE.RingGeometry(0.32, 0.42, 32)
            : new THREE.RingGeometry(0.46, 0.6, 32);
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0x34d399,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
          });
          const ring = new THREE.Mesh(ringGeo, ringMat);
          if (isWallMounted) {
            // Stand parallel to the wall so it frames AC / water heater cleanly
            ring.position.set(0, 0.02, 0.14);
          } else {
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = 0.03;
          }
          wrapper.add(ring);

          liveAnchor.add(wrapper);
          const entry: MountedEntry = {
            slotName: slot.slotName,
            applianceId: slot.applianceId,
            floor: slot.floor,
            isActive: slot.isActiveAtHour ?? true,
            wrapper,
            modelRoot,
            ring,
            ringMat,
            popProgress: 0,
          };
          updateEntryVisuals(entry);
          mountedBySlot.set(slot.slotName, entry);
          updateLightingForHour();
        })
        .catch(() => undefined);
    }

    updateLightingForHour();
  }

  function loadHouse(mode: HouseStoryMode, viewMode: HouseViewMode) {
    currentStory = mode;
    currentView =
      mode === "1story" && viewMode === "iso_f2" ? "iso_f1" : viewMode;
    currentAngle = "iso";
    const token = ++loadToken;
    options.onLoadStateChange?.("loading");
    applyPose(getPose(currentStory, currentView, currentAngle));

    loader
      .loadAsync(HOUSE_STORY_MODELS[mode])
      .then((gltf) => {
        if (disposed || token !== loadToken) return;
        clearMountedAppliances();
        slotAnchors.clear();
        floor2Node = null;
        roofNode = null;
        if (houseGroup) {
          scene.remove(houseGroup);
          disposeObject3D(houseGroup);
          houseGroup = null;
        }

        const nextHouse = gltf.scene;
        nextHouse.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
          if (obj.name === "Floor2_Group") floor2Node = obj;
          if (obj.name === "Roof_Group") roofNode = obj;
          if (obj.name.startsWith("Slot_")) slotAnchors.set(obj.name, obj);
        });

        houseGroup = nextHouse;
        scene.add(nextHouse);
        nextHouse.updateMatrixWorld(true);
        applyLayerVisibility();
        applySlotsToCurrentHouse(desiredSlots);
        options.onLoadStateChange?.("ready");
      })
      .catch(() => {
        if (disposed || token !== loadToken) return;
        options.onLoadStateChange?.("error");
      });
  }

  // Raycaster for direct 3D click & hover (The Sims style)
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  function pickSlotAtClient(clientX: number, clientY: number): string | null {
    if (currentView === "exterior" || mountedBySlot.size === 0) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    const targets: THREE.Object3D[] = [];
    for (const entry of mountedBySlot.values()) {
      if (currentView === "iso_f1" && entry.floor === 2) continue;
      targets.push(entry.modelRoot);
    }
    if (targets.length === 0) return null;
    const hits = raycaster.intersectObjects(targets, true);
    for (const hit of hits) {
      const slotName = hit.object.userData?.slotName;
      if (typeof slotName === "string" && mountedBySlot.has(slotName)) {
        return slotName;
      }
    }
    return null;
  }

  let dragging = false;
  let movedDist = 0;
  let lastX = 0;
  let lastY = 0;

  const onPointerDown = (e: PointerEvent) => {
    dragging = true;
    movedDist = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    renderer.domElement.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) {
      const hitSlot = pickSlotAtClient(e.clientX, e.clientY);
      if (hitSlot !== hoveredSlotName) {
        const prev = hoveredSlotName
          ? mountedBySlot.get(hoveredSlotName)
          : undefined;
        hoveredSlotName = hitSlot;
        if (prev) updateEntryVisuals(prev);
        const next = hitSlot ? mountedBySlot.get(hitSlot) : undefined;
        if (next) updateEntryVisuals(next);
        renderer.domElement.style.cursor = hitSlot ? "pointer" : "grab";
      }
      return;
    }
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    movedDist += Math.hypot(dx, dy);
    lastX = e.clientX;
    lastY = e.clientY;
    tgtAz -= dx * 0.0075;
    tgtPol = THREE.MathUtils.clamp(tgtPol - dy * 0.006, 0.22, 1.48);
  };
  const onPointerUp = (e: PointerEvent) => {
    const wasClick = dragging && movedDist < 6;
    dragging = false;
    renderer.domElement.releasePointerCapture?.(e.pointerId);
    if (wasClick) {
      const hitSlot = pickSlotAtClient(e.clientX, e.clientY);
      if (hitSlot) {
        options.onSlotSelect?.(hitSlot);
      } else if (selectedSlotName) {
        options.onSlotSelect?.(null);
      }
    }
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    tgtDist = THREE.MathUtils.clamp(tgtDist + e.deltaY * 0.012, 6.0, 40.0);
  };

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("pointercancel", onPointerUp);
  renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

  const resize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  let rafId = 0;
  let prevTime = performance.now();
  let elapsedSec = 0;

  const tick = (now: number) => {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
    prevTime = now;
    elapsedSec += dt;

    for (const entry of mountedBySlot.values()) {
      if (entry.popProgress < 1) {
        entry.popProgress = Math.min(1, entry.popProgress + dt / 0.28);
        const t = entry.popProgress;
        const s = 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
        entry.wrapper.scale.setScalar(Math.max(0.05, s));
      }
      if (entry.slotName === selectedSlotName && entry.ring.visible) {
        const pulse = 1 + Math.sin(elapsedSec * 6.0) * 0.14;
        entry.ring.scale.setScalar(pulse);
      } else {
        entry.ring.scale.setScalar(1);
      }
    }

    const lerp = 1 - Math.exp(-8 * dt);
    curAz += (tgtAz - curAz) * lerp;
    curPol += (tgtPol - curPol) * lerp;
    curDist += (tgtDist - curDist) * lerp;
    curFov += (tgtFov - curFov) * lerp;
    curTarget.lerp(tgtTarget, lerp);

    if (Math.abs(camera.fov - curFov) > 0.02) {
      camera.fov = curFov;
      camera.updateProjectionMatrix();
    }

    const sinP = Math.sin(curPol);
    camera.position.set(
      curTarget.x + curDist * sinP * Math.sin(curAz),
      curTarget.y + curDist * Math.cos(curPol),
      curTarget.z + curDist * sinP * Math.cos(curAz),
    );
    camera.lookAt(curTarget);

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(tick);
  };

  loadHouse(currentStory, currentView);
  rafId = window.requestAnimationFrame(tick);

  return {
    setStoryMode(mode, viewMode) {
      const nextView = viewMode ?? "iso_f1";
      if (mode === currentStory) {
        this.setViewMode(nextView);
        return;
      }
      loadHouse(mode, nextView);
    },
    setViewMode(view) {
      currentView =
        currentStory === "1story" && view === "iso_f2" ? "iso_f1" : view;
      applyLayerVisibility();
      applyPose(getPose(currentStory, currentView, currentAngle));
    },
    syncAppliances(slots) {
      applySlotsToCurrentHouse(slots);
    },
    setSimulatedHour(hour) {
      simulatedHour = hour;
      updateLightingForHour();
    },
    setSelectedSlot(slotName) {
      const prev = selectedSlotName
        ? mountedBySlot.get(selectedSlotName)
        : undefined;
      selectedSlotName = slotName;
      if (prev) updateEntryVisuals(prev);
      const next = slotName ? mountedBySlot.get(slotName) : undefined;
      if (next) updateEntryVisuals(next);
    },
    setCameraAngle(angle) {
      currentAngle = angle;
      applyPose(getPose(currentStory, currentView, angle));
    },
    zoomBy(delta) {
      tgtDist = THREE.MathUtils.clamp(tgtDist + delta, 6.0, 40.0);
    },
    focusSlot(slotName) {
      if (!slotName) {
        applyPose(getPose(currentStory, currentView, currentAngle));
        return;
      }
      const anchor = slotAnchors.get(slotName);
      if (!anchor) return;
      anchor.updateWorldMatrix(true, false);
      const worldPos = new THREE.Vector3();
      anchor.getWorldPosition(worldPos);
      tgtTarget.set(worldPos.x + 0.65, worldPos.y + 0.3, worldPos.z);
      tgtAz = -0.5;
      tgtPol = 0.78;
      tgtDist = 9.6;
      tgtFov = 26;
    },
    resetCamera() {
      currentAngle = "iso";
      applyPose(getPose(currentStory, currentView, "iso"));
    },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      clearMountedAppliances();
      disposeObject3D(skyOrbGroup);
      if (houseGroup) disposeObject3D(houseGroup);
      for (const promise of templateCache.values()) {
        promise.then((tpl) => disposeObject3D(tpl)).catch(() => undefined);
      }
      templateCache.clear();
      envTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
