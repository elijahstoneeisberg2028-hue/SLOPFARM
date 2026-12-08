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
import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { color } from "../../../design/tokens";
import { MAT, type Vec3 } from "./materials";
import { DepthBlur, LowPolyPass, Polish, type PolishOpts } from "./Style3D";
import { ChunkyCtx } from "./Characters3D";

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

const CameraRig: React.FC<{ position: Vec3; target: Vec3; fov: number }> = ({
  position,
  target,
  fov,
}) => {
  const { camera } = useThree();
  camera.position.set(...position);
  (camera as THREE.PerspectiveCamera).fov = fov;
  camera.lookAt(new THREE.Vector3(...target));
  (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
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
  sky = "#BFE3F2",
  ground = "#9CCB86",
  children,
  style,
  lowPoly = false,
  far = 200,
  blur = 0,
  focus,
  polish,
}) => {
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
        gl.toneMappingExposure = 0.95;
      }}
    >
      <CameraRig
        position={camera.position}
        target={camera.target}
        fov={camera.fov ?? 35}
      />
      <Environment intensity={envIntensity} />
      {day ? <color attach="background" args={[sky]} /> : null}
      <fog attach="fog" args={[day ? sky : color.charcoal, fogNear, fogFar]} />
      <hemisphereLight
        args={
          day
            ? ["#E8F6FF", "#7FA36A", 1.1 * dim]
            : ["#EFE6D2", "#0A0A0B", 0.35 * dim]
        }
      />
      <directionalLight
        position={[4, 9, 6]}
        intensity={(day ? 2.3 : 1.7) * dim}
        color={day ? "#FFF1D6" : "#FFF4DE"}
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
        intensity={(day ? 0.6 : 1.6) * dim}
        color={day ? "#FFFFFF" : color.goldBright}
      />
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
      {lowPoly ? <LowPolyPass /> : null}
      {polish ? <Polish opts={{ blur, ...polish }} focus={focusDist} /> : blur > 0 ? <DepthBlur focus={focusDist} amount={blur} /> : null}
    </ThreeCanvas>
  );
};
