/**
 * The 3D "studio" every kit scene sits in: a ThreeCanvas with a soft studio environment
 * (for metal reflections), a key light with soft shadows, a gold rim light, an optional
 * crimson alarm light, fog into the channel's dark ground, and a reflective floor.
 *
 * Camera is driven by props (pure function of the frame), so scenes stay deterministic.
 *
 * Rendering: use --gl=angle and --concurrency=1. With several parallel tabs, software WebGL
 * intermittently returns a blank/garbled canvas (seen on ~20% of frames); one tab is clean.
 */
import React, { useLayoutEffect, useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { color } from "../../../design/tokens";
import { MAT, type Vec3 } from "./materials";
import { DepthBlur, LowPolyPass, Polish, type PolishOpts } from "./Style3D";
import { ChunkyCtx } from "./Characters3D";
import { GRADES, ShotLights, type GradeName } from "./Look3D";

const Environment: React.FC<{ intensity: number }> = ({ intensity }) => {
  const { gl, scene } = useThree();
  useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    pmrem.dispose();
  }, [gl, scene, intensity]);
  return null;
};

const ray = new THREE.Raycaster();
const _p = new THREE.Vector3();
const _t = new THREE.Vector3();
const _d = new THREE.Vector3();
const _s = new THREE.Vector3();
const _s2 = new THREE.Vector3();
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _m = new THREE.Matrix4();
/** Is this ray hit something that should block the shot? Big (bounding radius ≥ 1.4 m incl. instance scale), opaque, front-facing meshes only: walls, buildings, trees — not props, characters, sky, particles or glass. */
const isBlocker = (h: THREE.Intersection): boolean => {
  const o = h.object as THREE.Mesh;
  if (!(o as any).isMesh || !o.visible || o.userData?.noOcclude) return false;
  const m = (Array.isArray(o.material) ? o.material[0] : o.material) as THREE.Material | undefined;
  if (!m || m.side === THREE.BackSide || (m.transparent && m.opacity < 0.6) || !m.depthWrite) return false;
  const g = o.geometry;
  if (!g.boundingSphere) g.computeBoundingSphere();
  o.getWorldScale(_s);
  let sc = Math.max(_s.x, _s.y, _s.z);
  if ((o as any).isInstancedMesh && h.instanceId !== undefined) {
    (o as unknown as THREE.InstancedMesh).getMatrixAt(h.instanceId, _m);
    _m.decompose(_v, _q, _s2);
    sc *= Math.max(_s2.x, _s2.y, _s2.z);
  }
  if ((g.boundingSphere?.radius ?? 0) * sc < 1.4) return false;
  // thin posts are tall but don't block a shot; clearView hides them instead of pulling the camera in
  if (!(o as any).isInstancedMesh) {
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox!;
    if (Math.max((bb.max.x - bb.min.x) * _s.x, (bb.max.z - bb.min.z) * _s.z) < 0.6) return false;
  }
  return true;
};
/**
 * Sets the camera. With `avoid`, casts a ray camera → target and, if a wall / tree / building is in the way, moves
 * the camera along that line to just past the farthest blocker (game-camera style), so shots can never be blocked.
 */
/** Props hidden last frame by `clearView` (shown again before every check). */
const cleared = new Set<THREE.Object3D>();
const _box = new THREE.Box3();
const _aim = new THREE.Vector3();
const _sph = new THREE.Sphere();
/**
 * The whole prop a hit mesh belongs to (lamp = pole + head): climb while the group stays small (< 2.2 m across)
 * and does not contain the camera target (so the set, the hero or a group holding the hero is never hidden).
 */
const propOf = (o: THREE.Object3D, scene: THREE.Object3D, target: THREE.Vector3): THREE.Object3D => {
  let cur = o;
  while (cur.parent && cur.parent !== scene) {
    _box.setFromObject(cur.parent);
    if (_box.isEmpty() || _box.containsPoint(target) || _box.getBoundingSphere(_sph).radius > 2.2) break;
    cur = cur.parent;
  }
  return cur;
};
/** Mid-size solid things (props, cars, lamps, people) between the camera and the subject: hidden for this frame. */
const isClutter = (h: THREE.Intersection): boolean => {
  const o = h.object as THREE.Mesh;
  if (!(o as any).isMesh || (o as any).isInstancedMesh || !o.visible || o.userData?.noOcclude || o.userData?.keepInView) return false;
  for (let p = o.parent; p; p = p.parent) if (p.userData?.keepInView) return false; // a whole group can opt out
  const m = (Array.isArray(o.material) ? o.material[0] : o.material) as THREE.Material | undefined;
  if (!m || m.side === THREE.BackSide || (m.transparent && m.opacity < 0.6)) return false;
  const g = o.geometry;
  if (!g.boundingSphere) g.computeBoundingSphere();
  o.getWorldScale(_s);
  const r = (g.boundingSphere?.radius ?? 0) * Math.max(_s.x, _s.y, _s.z);
  if (r < 0.1) return false;
  if (r < 1.4) return true;
  // tall but thin things (lamp posts, sign poles, trees' trunks) count as clutter: judge them by their footprint
  if (!g.boundingBox) g.computeBoundingBox();
  const bb = g.boundingBox!;
  return Math.max((bb.max.x - bb.min.x) * _s.x, (bb.max.z - bb.min.z) * _s.z) < 0.6;
};

const CameraRig: React.FC<{ position: Vec3; target: Vec3; fov: number; avoid?: boolean; clearView?: boolean }> = ({
  position,
  target,
  fov,
  avoid,
  clearView,
}) => {
  const { camera, scene } = useThree();
  const apply = (check: boolean) => {
    _p.set(...position);
    _t.set(...target);
    if (clearView) {
      for (const o of cleared) o.visible = true;
      cleared.clear();
    }
    if (check && avoid) {
      scene.updateMatrixWorld();
      // Cast from the TARGET back toward the camera: a camera that sits inside a building or wall only sees that
      // mesh's back faces, which a camera→target ray misses, so the old forward ray let walls fill the frame.
      // The first big blocker hit from the subject's side is the one in the way; the camera moves to just in front of it.
      _d.copy(_p).sub(_t);
      const dist = _d.length();
      _d.normalize();
      ray.set(_t, _d);
      ray.near = 0.8;
      ray.far = dist;
      for (const h of ray.intersectObjects(scene.children, true)) {
        if (!isBlocker(h)) continue;
        _p.copy(_t).addScaledVector(_d, Math.max(0.8, h.distance - 0.35));
        break;
      }
    }
    if (check && clearView) {
      scene.updateMatrixWorld();
      // three rays (subject's head, middle, feet) from the camera; anything mid-size more than 0.9 m in front of the
      // subject is hidden for this frame, so props, cars and lamps never block the action
      for (const dy of [0.45, 0, -0.75]) {
        _aim.copy(_t).add(_v.set(0, dy, 0));
        _d.copy(_aim).sub(_p);
        const dist = _d.length();
        ray.set(_p, _d.normalize());
        ray.near = 0;
        ray.far = Math.max(0, dist - 0.9);
        for (const h of ray.intersectObjects(scene.children, true)) {
          if (!isClutter(h)) continue;
          const prop = propOf(h.object, scene, _t);
          if (prop.visible) {
            prop.visible = false;
            cleared.add(prop);
          }
        }
      }
    }
    camera.position.copy(_p);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.lookAt(_t);
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  };
  apply(false);
  useLayoutEffect(() => apply(!!avoid || !!clearView));
  return null;
};

export type Stage3DProps = {
  width: number;
  height: number;
  camera: { position: Vec3; target: Vec3; fov?: number };
  /** 0..1 crimson alarm light from the front-right (collapses, crashes). */
  alarm?: number;
  /** 0..1 overall key-light dimmer (e.g. lights failing). */
  dim?: number;
  /** Strength of the studio reflections (metal needs them). */
  envIntensity?: number;
  /** Floor size; set 0 to hide. */
  floor?: number;
  fogNear?: number;
  fogFar?: number;
  /** 'studio' (default): the channel's dark documentary set. 'day': bright daylight, sky-coloured fog and a light ground (comedy shorts). */
  look?: "studio" | "day";
  /** Sky/background colour for the 'day' look. */
  sky?: string;
  /** Ground colour for the 'day' look. */
  ground?: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
  /** Faceted low-poly look (flat shading, low-segment round shapes). */
  lowPoly?: boolean;
  /** Camera far plane (default 200). */
  far?: number;
  /** Background blur 0..1 (depth of field focused on the camera target). Use on close-ups; 0/undefined = sharp. */
  blur?: number;
  /** Premium post stack (bloom, motion blur, grade, vignette, grain); see POLISH in Style3D. Replaces `blur` when set. */
  polish?: PolishOpts;
  /** Override the sharp distance (default: camera position → target). */
  focus?: number;
  /** Auto-unblock: if something solid sits between camera and target, move the camera in front of it. */
  avoid?: boolean;
  /** Clear view: props, cars, lamps and passers-by between the camera and its target are hidden for that frame
   *  (big walls/buildings are still handled by `avoid`). Mark a mesh or a group `userData.keepInView` to keep it. */
  clearView?: boolean;
  /** Key (sun) light override: colour, position (direction), intensity. Used by golden hour. */
  sun?: { color?: string; position?: Vec3; intensity?: number };
  /** Hemisphere (sky, ground, intensity) override for the 'day' look. */
  hemi?: [string, string, number];
  /** LOOK OVERHAUL (opt-in): per-scene colour grade (Look3D GRADES): light colours, blue-purple shadows, haze colour,
   *  post grade with a soft white cap. Adds the Polish post stack (grade only) when `polish` is not given. */
  grade?: GradeName;
  /** 'even' (default, the old all-round light) or 'shot': one warm key from `keySide`, a cool fill and a rim (Look3D ShotLights). */
  lighting?: "even" | "shot";
  keySide?: "left" | "right";
  /** Where the shot lights aim (default: the camera target). */
  lightTarget?: Vec3;
  /** Distance haze 0..1 in the grade's haze colour (replaces the linear fog). Capped (fix 4.1): at most 25% haze at
   *  100 m (reached at haze 0.35 and above), fully hazed only at 400 m and beyond; less from far-off cameras. */
  haze?: number;
};

const dayFloor = new Map<string, THREE.Material>();
const dayFloorMat = (c: string) => {
  if (!dayFloor.has(c))
    dayFloor.set(
      c,
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(c),
        roughness: 0.95,
        envMapIntensity: 0.2,
      }),
    );
  return dayFloor.get(c)!;
};

/**
 * Linear haze range for `haze` (0..1) (fix 4.1). At haze 0.35 and above: clear to 20 m, 25% of the haze colour at
 * 100 m, fully hazed only at 400 m and beyond. Lower haze stretches the range. Wide shots seen from far off (an
 * aerial at 300 m) get proportionally less haze, so the city under them never washes out: `dist` is the camera's
 * distance to its target, and past 120 m the haze scales down by 120 / dist. Continuous in its inputs, so a moving
 * camera never makes the haze jump.
 */
const hazeRange = (haze: number, dist: number): [number, number] => {
  const h = Math.max(0, haze) * Math.min(1, 120 / Math.max(1, dist));
  const s = Math.max(0.002, Math.min(1, h / 0.35));
  return [20, 20 + 380 / s];
};
export const Stage3D: React.FC<Stage3DProps> = ({
  width,
  height,
  camera,
  alarm = 0,
  dim = 1,
  envIntensity = 1,
  floor = 60,
  fogNear = 14,
  fogFar = 34,
  look = "studio",
  sky: skyProp,
  ground = "#9CCB86",
  children,
  style,
  lowPoly = false,
  far = 200,
  blur = 0,
  focus,
  polish,
  avoid = false,
  clearView = false,
  sun,
  hemi,
  grade,
  lighting = "even",
  keySide = "left",
  lightTarget,
  haze,
}) => {
  const G = grade ? GRADES[grade] : undefined;
  const sky = skyProp ?? (G ? G.sky : "#BFE3F2");
  const shot = lighting === "shot";
  const polishOpts = polish ?? (G ? { grade: 0 } : undefined);
  const lookPost = G ? { ...(polishOpts ?? {}), look: G.post } : polishOpts;
  const focusDist =
    focus ??
    Math.hypot(
      camera.position[0] - camera.target[0],
      camera.position[1] - camera.target[1],
      camera.position[2] - camera.target[2],
    );
  const day = look === "day";
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      dpr={1}
      gl={{
        antialias: true,
        preserveDrawingBuffer: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      camera={{
        position: camera.position,
        fov: camera.fov ?? 35,
        near: 0.1,
        far,
      }}
      style={{ background: "transparent", ...style }}
      onCreated={({ gl }) => {
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
        gl.toneMappingExposure = G ? G.exposure : 0.95;
      }}
    >
      <Environment intensity={G && envIntensity === 1 ? G.env : envIntensity} />
      {day ? <color attach="background" args={[sky]} /> : null}
      {haze !== undefined && haze > 0 ? (
        <fog attach="fog" args={[G ? G.haze : day ? sky : color.charcoal, ...hazeRange(haze, Math.hypot(camera.position[0] - camera.target[0], camera.position[1] - camera.target[1], camera.position[2] - camera.target[2]))]} />
      ) : (
        <fog attach="fog" args={[day ? sky : G ? G.haze : color.charcoal, fogNear, fogFar]} />
      )}
      {shot ? (
        <>
          <hemisphereLight args={G ? [G.hemi[0], G.hemi[1], G.hemi[2] * dim] : ["#E6EEF8", "#6E6488", 0.45 * dim]} />
          <ShotLights grade={grade ?? "neutral"} keySide={keySide} target={lightTarget ?? camera.target} dim={dim} />
        </>
      ) : (
        <>
          <hemisphereLight
            args={
              G
                ? [G.hemi[0], G.hemi[1], (day ? 1.1 : 0.6) * dim]
                : day
                  ? hemi ? [hemi[0], hemi[1], hemi[2] * dim] : ["#E8F6FF", "#7FA36A", 1.1 * dim]
                  : ["#EFE6D2", "#0A0A0B", 0.35 * dim]
            }
          />
          <directionalLight
            position={sun?.position ?? [4, 9, 6]}
            intensity={(sun?.intensity ?? (G ? G.key[1] : day ? 2.3 : 1.7)) * dim}
            color={sun?.color ?? (G ? G.key[0] : day ? "#FFF1D6" : "#FFF4DE")}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-left={-12}
            shadow-camera-right={12}
            shadow-camera-top={12}
            shadow-camera-bottom={-12}
            shadow-camera-near={1}
            shadow-camera-far={40}
            shadow-bias={-0.0004}
            shadow-radius={4}
          />
          {/* gold rim light from behind */}
          <directionalLight
            position={[-6, 5, -8]}
            intensity={(G ? G.rim[1] * 0.6 : day ? 0.6 : 1.6) * dim}
            color={G ? G.rim[0] : day ? "#FFFFFF" : color.goldBright}
          />
        </>
      )}
      {alarm > 0 ? (
        <pointLight
          position={[3, 4, 5]}
          intensity={60 * alarm}
          distance={30}
          decay={1.6}
          color={color.crimsonBright}
        />
      ) : null}
      {floor > 0 ? (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          material={day ? dayFloorMat(ground) : MAT.floor}
        >
          <planeGeometry args={[floor, floor]} />
        </mesh>
      ) : null}
      <ChunkyCtx.Provider value={lowPoly}>{children}</ChunkyCtx.Provider>
      <CameraRig position={camera.position} target={camera.target} fov={camera.fov ?? 35} avoid={avoid} clearView={clearView} />
      {lowPoly ? <LowPolyPass /> : null}
      {lookPost ? <Polish opts={{ blur, ...lookPost }} focus={focusDist} /> : blur > 0 ? <DepthBlur focus={focusDist} amount={blur} /> : null}
    </ThreeCanvas>
  );
};
