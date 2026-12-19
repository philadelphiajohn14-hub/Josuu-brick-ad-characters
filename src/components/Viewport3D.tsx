import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CHARACTER_LIST,
  CameraPreset,
  CharacterId,
  ExportFormat,
  LightingPreset,
  MainHeadwear,
  MainOutfit,
  MainPose,
  ViewMode,
} from '../types/characters';
import { buildCharacter } from '../three/characters';
import {
  exportAllCombinedScene,
  exportAllIndividualZip,
  exportSingleCharacter,
} from '../three/exporter';

export interface Viewport3DHandle {
  exportSelected: (format: ExportFormat) => Promise<void>;
  exportAllCombined: (format: ExportFormat) => Promise<void>;
  exportAllZip: (format: ExportFormat) => Promise<void>;
}

interface Viewport3DProps {
  selectedId: CharacterId;
  viewMode: ViewMode;
  cameraPreset: CameraPreset;
  lightingPreset: LightingPreset;
  turntable: boolean;
  mainPose: MainPose;
  mainOutfit: MainOutfit;
  mainHeadwear: MainHeadwear;
  onSelectCharacter: (id: CharacterId) => void;
  onPolyStats?: (stats: { meshes: number; triangles: number }) => void;
}

const _vec3Target = new THREE.Vector3();
const _vec3CamPos = new THREE.Vector3();

function createRadialShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    10,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Viewport3D = forwardRef<Viewport3DHandle, Viewport3DProps>(
  function Viewport3D(
    {
      selectedId,
      viewMode,
      cameraPreset,
      lightingPreset,
      turntable,
      mainPose,
      mainOutfit,
      mainHeadwear,
      onSelectCharacter,
      onPolyStats,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [webglLost, setWebglLost] = useState(false);

    const charactersMapRef = useRef<Map<CharacterId, THREE.Group>>(new Map());
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const stageGroupRef = useRef<THREE.Group | null>(null);
    const lightsRef = useRef<{
      hemi: THREE.HemisphereLight;
      key: THREE.DirectionalLight;
      rim: THREE.DirectionalLight;
      accent: THREE.PointLight;
      floorMat: THREE.MeshStandardMaterial;
    } | null>(null);

    const stateRef = useRef({
      selectedId,
      viewMode,
      cameraPreset,
      lightingPreset,
      turntable,
      mainPose,
      mainOutfit,
      mainHeadwear,
      cameraAnimating: false,
      desiredCamPos: new THREE.Vector3(0, 1.45, 3.6),
      desiredTarget: new THREE.Vector3(0, 1.12, 0),
    });

    const onSelectRef = useRef(onSelectCharacter);
    onSelectRef.current = onSelectCharacter;
    const onStatsRef = useRef(onPolyStats);
    onStatsRef.current = onPolyStats;

    const requestRenderRef = useRef<() => void>(() => {});

    // Helper to compute target camera position & orbit center
    const computeCameraGoal = (
      mode: ViewMode,
      preset: CameraPreset,
      selId: CharacterId
    ) => {
      const target = _vec3Target.set(0, 1.12, 0);
      const pos = _vec3CamPos.set(0, 1.45, 3.6);

      if (mode === 'lineup') {
        const dist = 6.2;
        target.set(0, 1.05, 0);
        switch (preset) {
          case 'front':
            pos.set(0, 1.35, dist);
            break;
          case 'side':
            pos.set(dist * 1.15, 1.45, 0.4);
            break;
          case 'back':
            pos.set(0, 1.35, -dist);
            break;
          case 'top':
            pos.set(0, 6.8, 2.2);
            break;
          case 'hero':
          default:
            pos.set(1.6, 1.75, dist);
            break;
        }
      } else {
        const charGroup = charactersMapRef.current.get(selId);
        const cx = charGroup ? charGroup.position.x : 0;
        const cz = charGroup ? charGroup.position.z : 0;
        target.set(cx, 1.14, cz);
        const dist = 3.15;
        switch (preset) {
          case 'front':
            pos.set(cx, 1.24, cz + dist);
            break;
          case 'side':
            pos.set(cx + dist, 1.26, cz);
            break;
          case 'back':
            pos.set(cx, 1.24, cz - dist);
            break;
          case 'top':
            pos.set(cx, 4.1, cz + 1.1);
            break;
          case 'hero':
          default:
            pos.set(cx + 1.15, 1.42, cz + 2.85);
            break;
        }
      }
      stateRef.current.desiredTarget.copy(target);
      stateRef.current.desiredCamPos.copy(pos);
      stateRef.current.cameraAnimating = true;
    };

    useImperativeHandle(ref, () => ({
      exportSelected: async (format) => {
        const group = charactersMapRef.current.get(stateRef.current.selectedId);
        if (!group) return;
        const meta = CHARACTER_LIST.find(
          (c) => c.id === stateRef.current.selectedId
        );
        const cleanName = (meta?.name ?? group.name)
          .replace(/[^a-zA-Z0-9_-]+/g, '_')
          .replace(/^_+|_+$/g, '');
        await exportSingleCharacter(group, `JOSUU_${cleanName}`, format);
      },
      exportAllCombined: async (format) => {
        const entries = CHARACTER_LIST.map((meta) => {
          const obj = charactersMapRef.current.get(meta.id);
          return obj ? { name: obj.name, object: obj } : null;
        }).filter((e): e is { name: string; object: THREE.Group } => e !== null);
        await exportAllCombinedScene(entries, format);
      },
      exportAllZip: async (format) => {
        const entries = CHARACTER_LIST.map((meta) => {
          const obj = charactersMapRef.current.get(meta.id);
          return obj ? { name: obj.name, object: obj } : null;
        }).filter((e): e is { name: string; object: THREE.Group } => e !== null);
        await exportAllIndividualZip(entries, format);
      },
    }));

    // Main Three.js Scene Setup (mounts once)
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const isSoftwareGl = (() => {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
      );
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      rendererRef.current = renderer;

      const canvas = renderer.domElement;
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      container.appendChild(canvas);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setWebglLost(true);
      };
      const handleContextRestored = () => {
        setWebglLost(false);
        requestRender();
      };
      canvas.addEventListener('webglcontextlost', handleContextLost);
      canvas.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x110f24);
      scene.fog = new THREE.FogExp2(0x110f24, 0.036);
      sceneRef.current = scene;

      // Mandatory Studio Environment Reflections (RoomEnvironment)
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      scene.environment = pmremGenerator.fromScene(
        new RoomEnvironment(),
        0.04
      ).texture;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(
        38,
        container.clientWidth / Math.max(1, container.clientHeight),
        0.1,
        80
      );
      camera.position.set(1.6, 1.75, 6.2);
      cameraRef.current = camera;

      const controls = new OrbitControls(camera, canvas);
      controls.target.set(0, 1.05, 0);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minDistance = 1.4;
      controls.maxDistance = 14;
      controls.maxPolarAngle = Math.PI / 2 - 0.03;
      controls.minPolarAngle = 0.15;
      controlsRef.current = controls;

      // Three-Point Studio Lighting + Softbox Highlights
      const hemi = new THREE.HemisphereLight(0xaab8ff, 0x201538, 0.85);
      scene.add(hemi);

      const key = new THREE.DirectionalLight(0xfff4e6, 1.65);
      key.position.set(4.5, 7.5, 5.5);
      key.castShadow = !isSoftwareGl;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.near = 0.5;
      key.shadow.camera.far = 22;
      key.shadow.camera.left = -6;
      key.shadow.camera.right = 6;
      key.shadow.camera.top = 5;
      key.shadow.camera.bottom = -2;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
      scene.add(key);

      const rim = new THREE.DirectionalLight(0x7c5cff, 1.25);
      rim.position.set(-4, 4.5, -5.5);
      scene.add(rim);

      const accent = new THREE.PointLight(0x3b6bff, 3.5, 14, 1.5);
      accent.position.set(-3.5, 2.2, 2.5);
      scene.add(accent);

      if (!isSoftwareGl) {
        RectAreaLightUniformsLib.init();
        const softbox = new THREE.RectAreaLight(0xffffff, 2.2, 4.5, 2.2);
        softbox.position.set(2.5, 4.2, 4.2);
        softbox.lookAt(0, 1.1, 0);
        scene.add(softbox);
      }

      // Ground stage & radial contact shadows
      const stageGroup = new THREE.Group();
      stageGroup.name = 'Studio_Stage';
      stageGroupRef.current = stageGroup;
      scene.add(stageGroup);

      const floorMat = new THREE.MeshStandardMaterial({
        color: 0x16142b,
        roughness: 0.72,
        metalness: 0.12,
      });
      const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.002;
      floor.receiveShadow = true;
      stageGroup.add(floor);

      // Subtle glowing studio ring border on floor
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x4338ca,
        emissive: 0x2554ff,
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.5,
      });
      const stageRing = new THREE.Mesh(
        new THREE.RingGeometry(4.7, 4.74, 96),
        ringMat
      );
      stageRing.rotation.x = -Math.PI / 2;
      stageRing.position.y = 0.003;
      stageGroup.add(stageRing);

      lightsRef.current = { hemi, key, rim, accent, floorMat };

      // Build all 7 characters
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const shadowTex = createRadialShadowTexture();
      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      });

      const spacing = 1.18;
      const startX = -((CHARACTER_LIST.length - 1) * spacing) / 2;
      let totalMeshes = 0;
      let totalTriangles = 0;

      CHARACTER_LIST.forEach((meta, idx) => {
        const charGroup = buildCharacter(meta.id, {
          mainPose: stateRef.current.mainPose,
          mainOutfit: stateRef.current.mainOutfit,
          mainHeadwear: stateRef.current.mainHeadwear,
          maxAniso,
        });
        const x = startX + idx * spacing;
        charGroup.position.set(x, 0, 0);
        scene.add(charGroup);
        charactersMapRef.current.set(meta.id, charGroup);

        // Soft contact shadow directly under each character's feet
        const cShadow = new THREE.Mesh(
          new THREE.PlaneGeometry(0.95, 0.95),
          shadowMat
        );
        cShadow.rotation.x = -Math.PI / 2;
        cShadow.position.set(x, 0.002, 0.03);
        cShadow.name = `ContactShadow_${meta.id}`;
        stageGroup.add(cShadow);

        charGroup.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            totalMeshes++;
            const g = (obj as THREE.Mesh).geometry;
            totalTriangles += g.index
              ? g.index.count / 3
              : g.attributes.position.count / 3;
          }
        });
      });

      onStatsRef.current?.({
        meshes: totalMeshes,
        triangles: Math.round(totalTriangles),
      });

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Render Loop & Software WebGL Pacing
      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      const clock = new THREE.Clock();

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      function stepScene(delta: number) {
        const s = stateRef.current;

        // Smooth camera preset damping
        if (s.cameraAnimating) {
          const k = 7.5;
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            s.desiredCamPos.x,
            k,
            delta
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            s.desiredCamPos.y,
            k,
            delta
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            s.desiredCamPos.z,
            k,
            delta
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            s.desiredTarget.x,
            k,
            delta
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            s.desiredTarget.y,
            k,
            delta
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            s.desiredTarget.z,
            k,
            delta
          );

          if (
            camera.position.distanceTo(s.desiredCamPos) < 0.015 &&
            controls.target.distanceTo(s.desiredTarget) < 0.015
          ) {
            camera.position.copy(s.desiredCamPos);
            controls.target.copy(s.desiredTarget);
            s.cameraAnimating = false;
          }
        }

        // Turntable gentle spin
        if (s.turntable) {
          if (s.viewMode === 'solo') {
            const grp = charactersMapRef.current.get(s.selectedId);
            if (grp) grp.rotation.y += delta * 0.65;
          } else {
            charactersMapRef.current.forEach((grp) => {
              grp.rotation.y += delta * 0.4;
            });
          }
        }

        controls.update();
      }

      function requestRender() {
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame(() => {
          renderDirty = false;
          const delta = Math.min(clock.getDelta(), 0.1);
          stepScene(delta);
          renderer.render(scene, camera);

          const done = () => {
            renderBusy = false;
            if (
              renderDirty ||
              stateRef.current.cameraAnimating ||
              stateRef.current.turntable
            ) {
              requestRender();
            }
          };

          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      }

      requestRenderRef.current = requestRender;

      // Cancel preset transition if user interacts manually
      const handleControlStart = () => {
        stateRef.current.cameraAnimating = false;
      };
      const handleControlChange = () => {
        requestRender();
      };
      controls.addEventListener('start', handleControlStart);
      controls.addEventListener('change', handleControlChange);

      // Raycasting for clicking a character in the 3D scene
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downPos = { x: 0, y: 0 };
      let lastMoveCheck = 0;

      const onPointerDown = (e: PointerEvent) => {
        downPos = { x: e.clientX, y: e.clientY };
      };

      const onPointerUp = (e: PointerEvent) => {
        const dx = e.clientX - downPos.x;
        const dy = e.clientY - downPos.y;
        if (Math.hypot(dx, dy) > 6) return; // Ignore drags

        const rect = canvas.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const targets = Array.from(charactersMapRef.current.values()).filter(
          (g) => g.visible
        );
        const hits = raycaster.intersectObjects(targets, true);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.characterId as
            | CharacterId
            | undefined;
          if (hitId) {
            onSelectRef.current(hitId);
          }
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        const now = performance.now();
        if (now - lastMoveCheck < 50) return;
        lastMoveCheck = now;

        const rect = canvas.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const targets = Array.from(charactersMapRef.current.values()).filter(
          (g) => g.visible
        );
        const hits = raycaster.intersectObjects(targets, true);
        canvas.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointermove', onPointerMove);

      // Resize handling
      const onResize = () => {
        if (!container) return;
        const w = container.clientWidth;
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      };
      window.addEventListener('resize', onResize);

      requestRender();

      return () => {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', onResize);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('webglcontextlost', handleContextLost);
        canvas.removeEventListener('webglcontextrestored', handleContextRestored);
        controls.removeEventListener('start', handleControlStart);
        controls.removeEventListener('change', handleControlChange);
        controls.dispose();
        renderer.dispose();
        if (container.contains(canvas)) {
          container.removeChild(canvas);
        }
      };
    }, []);

    // Rebuild Main Character when pose or outfit toggles
    useEffect(() => {
      const scene = sceneRef.current;
      const renderer = rendererRef.current;
      if (!scene || !renderer) return;

      const prevMain = charactersMapRef.current.get('main');
      const prevPos = prevMain
        ? prevMain.position.clone()
        : new THREE.Vector3(-3.54, 0, 0);
      const prevRotY = prevMain ? prevMain.rotation.y : 0;

      if (prevMain) {
        scene.remove(prevMain);
      }

      const freshMain = buildCharacter('main', {
        mainPose,
        mainOutfit,
        mainHeadwear,
        maxAniso: renderer.capabilities.getMaxAnisotropy(),
      });
      freshMain.position.copy(prevPos);
      freshMain.rotation.y = prevRotY;
      freshMain.visible =
        viewMode === 'lineup' || selectedId === 'main';
      scene.add(freshMain);
      charactersMapRef.current.set('main', freshMain);

      stateRef.current.mainPose = mainPose;
      stateRef.current.mainOutfit = mainOutfit;
      stateRef.current.mainHeadwear = mainHeadwear;
      requestRenderRef.current();
    }, [mainPose, mainOutfit, mainHeadwear]);

    // Sync viewMode, selectedId, cameraPreset, turntable, lightingPreset
    useEffect(() => {
      stateRef.current.selectedId = selectedId;
      stateRef.current.viewMode = viewMode;
      stateRef.current.cameraPreset = cameraPreset;
      stateRef.current.turntable = turntable;
      stateRef.current.lightingPreset = lightingPreset;

      // Update character visibility & contact shadows
      const stage = stageGroupRef.current;
      charactersMapRef.current.forEach((grp, id) => {
        const show = viewMode === 'lineup' || id === selectedId;
        grp.visible = show;
        if (!turntable) {
          grp.rotation.y = 0;
        }
        const shadowMesh = stage?.getObjectByName(`ContactShadow_${id}`);
        if (shadowMesh) shadowMesh.visible = show;
      });

      // Update lighting preset
      const scene = sceneRef.current;
      const lights = lightsRef.current;
      if (scene && lights) {
        if (lightingPreset === 'josuu') {
          scene.background = new THREE.Color(0x110f24);
          scene.fog = new THREE.FogExp2(0x110f24, 0.036);
          lights.hemi.color.setHex(0xaab8ff);
          lights.hemi.groundColor.setHex(0x201538);
          lights.hemi.intensity = 0.85;
          lights.key.intensity = 1.65;
          lights.rim.color.setHex(0x7c5cff);
          lights.rim.intensity = 1.25;
          lights.accent.intensity = 3.5;
          lights.floorMat.color.setHex(0x16142b);
        } else {
          scene.background = new THREE.Color(0x1d2029);
          scene.fog = new THREE.FogExp2(0x1d2029, 0.032);
          lights.hemi.color.setHex(0xf1f5f9);
          lights.hemi.groundColor.setHex(0x282b36);
          lights.hemi.intensity = 1.1;
          lights.key.intensity = 1.85;
          lights.rim.color.setHex(0xe2e8f0);
          lights.rim.intensity = 0.95;
          lights.accent.intensity = 0.5;
          lights.floorMat.color.setHex(0x252834);
        }
      }

      computeCameraGoal(viewMode, cameraPreset, selectedId);
      requestRenderRef.current();
    }, [selectedId, viewMode, cameraPreset, turntable, lightingPreset]);

    return (
      <div className="relative w-full h-full">
        <div
          ref={containerRef}
          className="w-full h-full"
          aria-label="Interactive 3D character viewport"
        />
        {webglLost && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0C12] text-center p-6 z-20">
            <p className="font-display text-xl font-semibold text-white">
              3D Graphics Context Paused
            </p>
            <p className="mt-2 text-sm text-slate-400 max-w-md">
              Your browser temporarily paused WebGL rendering. Reload the page to
              restore the interactive 3D studio.
            </p>
          </div>
        )}
      </div>
    );
  }
);
