/**
 * 3D kit: comedy props for the bright "day" look — lottery ticket, sports car, sunglasses,
 * gold watch, phone, giant crypto chart, crypto coin, thought bubble, mansion, yacht, bus stop.
 * Generic objects only (no real brands, logos or people). Units: metres, origin on the floor,
 * front = +Z (the car points along +X).
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import { color } from "../../../design/tokens";
import { MAT, labelTexture, lerp, type Vec3 } from "./materials";

const mat = (c: string, roughness = 0.5, metalness = 0, emissive?: string) =>
  new THREE.MeshStandardMaterial({
    color: new THREE.Color(c),
    roughness,
    metalness,
    envMapIntensity: metalness > 0.5 ? 1 : 0.35,
    ...(emissive
      ? { emissive: new THREE.Color(emissive), emissiveIntensity: 0.9 }
      : {}),
  });

export const CM = {
  carYellow: mat("#F2B705", 0.28, 0.35),
  glassDark: mat("#16202A", 0.08, 0.6),
  tyre: mat("#151515", 0.85),
  rim: mat("#D9D9D9", 0.25, 0.9),
  headlight: mat("#FFFBEA", 0.2, 0, "#FFF4C8"),
  taillight: mat("#C8202A", 0.3, 0, "#9E141B"),
  lens: mat("#0B0B0D", 0.05, 0.8),
  white: mat("#F7F7F2", 0.55),
  navy: mat("#24324A", 0.6),
  sea: mat("#3BA7D9", 0.25, 0.1),
  board: mat("#1E2430", 0.7),
  grid: mat("#3A4458", 0.8),
  up: mat("#2FBF71", 0.4, 0, "#1E8C50"),
  down: mat("#E5383B", 0.4, 0, "#A3171A"),
  silver: mat("#BFC3C9", 0.35, 0.85),
  road: mat("#4A4D52", 0.9),
  paint: mat("#F5F5F0", 0.6),
  shelter: mat("#3F6E8C", 0.4, 0.3),
  glassBlue: new THREE.MeshStandardMaterial({
    color: new THREE.Color("#BFE6F5"),
    roughness: 0.05,
    metalness: 0.1,
    transparent: true,
    opacity: 0.35,
  }),
  cloud: mat("#FFFFFF", 0.9),
};

/* ------------------------------------------------------------------ lottery ticket */
/** Held in the hand (hand space): ticket card with a silver scratch panel that wears away. */
export const LotteryTicket: React.FC<{
  scratched?: number;
  prize?: string;
  scale?: number;
}> = ({ scratched = 0, prize = "$1,000,000", scale = 1 }) => {
  const s = Math.max(0, Math.min(1, scratched));
  return (
    <group scale={scale} rotation={[0, 0, 0]}>
      <mesh castShadow material={MAT.paper}>
        <boxGeometry args={[0.3, 0.18, 0.004]} />
      </mesh>
      <mesh position={[0, 0.062, 0.0025]}>
        <planeGeometry args={[0.28, 0.045]} />
        <meshBasicMaterial
          map={labelTexture("SCRATCH & WIN", {
            fg: "#C0392B",
            face: "sans",
            weight: 800,
            w: 512,
            h: 96,
            size: 64,
          })}
          transparent
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, -0.02, 0.0025]}>
        <planeGeometry args={[0.27, 0.09]} />
        <meshBasicMaterial
          map={labelTexture(prize, {
            fg: color.paperInk,
            bg: "#FFE27A",
            face: "sans",
            weight: 800,
            w: 512,
            h: 170,
            size: 104,
          })}
          toneMapped={false}
        />
      </mesh>
      {s < 1 ? (
        <mesh position={[(0.27 * s) / 2, -0.02, 0.004]} material={CM.silver}>
          <boxGeometry args={[0.27 * (1 - s), 0.09, 0.002]} />
        </mesh>
      ) : null}
    </group>
  );
};

/* ------------------------------------------------------------------ sports car */
const carBody = (() => {
  const s = new THREE.Shape();
  const pts: Array<[number, number]> = [
    [-2.15, 0.28],
    [2.15, 0.28],
    [2.22, 0.48],
    [1.9, 0.62],
    [0.95, 0.78],
    [0.05, 1.12],
    [-1.05, 1.14],
    [-1.95, 0.9],
    [-2.2, 0.62],
  ];
  s.moveTo(...pts[0]!);
  for (const p of pts.slice(1)) s.lineTo(...p);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 1.8,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  g.translate(0, 0, -0.9);
  return g;
})();
const carGlass = (() => {
  const s = new THREE.Shape();
  const pts: Array<[number, number]> = [
    [0.88, 0.8],
    [0.08, 1.1],
    [-0.98, 1.12],
    [-1.55, 0.88],
  ];
  s.moveTo(...pts[0]!);
  for (const p of pts.slice(1)) s.lineTo(...p);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 1.62,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  });
  g.translate(0, 0.02, -0.81);
  return g;
})();

/** Low, wedge-shaped supercar (generic, 4.4 long at scale 1). `wheelSpin` in radians; `sticker` puts a note on the windscreen; with a `driver` it becomes a convertible (the driver is not scaled). */
export const SportsCar: React.FC<{
  body?: THREE.Material;
  wheelSpin?: number;
  sticker?: string;
  driver?: React.ReactNode;
  scale?: number;
}> = ({ body = CM.carYellow, wheelSpin = 0, sticker, driver, scale = 1 }) => (
  <group>
    <group scale={scale}>
      <mesh geometry={carBody} material={body} castShadow receiveShadow />
      {driver ? (
        <mesh
          position={[0.62, 0.98, 0]}
          rotation={[0, 0, 0.95]}
          material={CM.glassBlue}
        >
          <boxGeometry args={[0.03, 0.5, 1.6]} />
        </mesh>
      ) : (
        <mesh geometry={carGlass} material={CM.glassDark} castShadow />
      )}
      {[
        [1.38, 0.86],
        [1.38, -0.86],
        [-1.38, 0.86],
        [-1.38, -0.86],
      ].map(([x, z], i) => (
        <group key={i} position={[x!, 0.36, z!]} rotation={[Math.PI / 2, 0, 0]}>
          <group rotation={[0, -wheelSpin, 0]}>
            <mesh castShadow material={CM.tyre}>
              <cylinderGeometry args={[0.36, 0.36, 0.3, 26]} />
            </mesh>
            <mesh
              position={[0, (z! > 0 ? 1 : -1) * 0.152, 0]}
              material={CM.rim}
            >
              <cylinderGeometry args={[0.22, 0.22, 0.012, 5]} />
            </mesh>
          </group>
        </group>
      ))}
      {/* lights */}
      {[0.6, -0.6].map((z) => (
        <group key={z}>
          <mesh
            position={[2.17, 0.5, z]}
            rotation={[0, 0, -0.5]}
            material={CM.headlight}
          >
            <boxGeometry args={[0.06, 0.08, 0.36]} />
          </mesh>
          <mesh position={[-2.24, 0.62, z]} material={CM.taillight}>
            <boxGeometry args={[0.04, 0.06, 0.42]} />
          </mesh>
        </group>
      ))}
      {/* rear wing */}
      <mesh position={[-1.95, 1.05, 0]} castShadow material={MAT.ink}>
        <boxGeometry args={[0.32, 0.04, 1.7]} />
      </mesh>
      {[0.55, -0.55].map((z) => (
        <mesh key={z} position={[-1.95, 0.95, z]} material={MAT.ink}>
          <boxGeometry args={[0.06, 0.18, 0.05]} />
        </mesh>
      ))}
      {sticker ? (
        <mesh position={[0.42, 0.98, 0]} rotation={[0, Math.PI / 2, 0.9]}>
          <planeGeometry args={[0.7, 0.2]} />
          <meshBasicMaterial
            map={labelTexture(sticker, {
              fg: "#C0392B",
              bg: "#FFFFFF",
              face: "sans",
              weight: 800,
              w: 512,
              h: 146,
              size: 96,
              border: "#C0392B",
            })}
            toneMapped={false}
          />
        </mesh>
      ) : null}
    </group>
    {/* the driver is not scaled with the car: seat origin, slightly left of centre */}
    {driver ? (
      <group position={[-0.35 * scale, 0.02, 0.32 * scale]}>{driver}</group>
    ) : null}
  </group>
);

/* ------------------------------------------------------------------ worn / held props */
/** Sunglasses in head space (pass as Character `headProp`). */
export const Sunglasses: React.FC = () => (
  <group position={[0, 0.02, 0.128]}>
    {[-0.052, 0.052].map((x) => (
      <mesh
        key={x}
        position={[x, 0, 0]}
        material={CM.lens}
        scale={[1, 0.72, 0.35]}
      >
        <sphereGeometry args={[0.046, 18, 12]} />
      </mesh>
    ))}
    <mesh position={[0, 0.012, 0.004]} material={MAT.gold}>
      <boxGeometry args={[0.04, 0.008, 0.008]} />
    </mesh>
    {[-1, 1].map((sd) => (
      <mesh
        key={sd}
        position={[sd * 0.1, 0.008, -0.07]}
        rotation={[0, sd * 0.25, 0]}
        material={MAT.gold}
      >
        <boxGeometry args={[0.006, 0.008, 0.15]} />
      </mesh>
    ))}
  </group>
);

/** Chunky gold watch around the wrist (hand space: −Y runs along the forearm). */
export const GoldWatch: React.FC<{ sparkle?: number }> = ({ sparkle = 0 }) => (
  <group position={[0, 0.07, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} material={MAT.gold}>
      <torusGeometry args={[0.052, 0.018, 10, 24]} />
    </mesh>
    <mesh
      position={[0, 0, 0.066]}
      rotation={[Math.PI / 2, 0, 0]}
      material={MAT.goldBright}
    >
      <cylinderGeometry args={[0.04, 0.04, 0.02, 24]} />
    </mesh>
    <mesh position={[0, 0, 0.077]} material={CM.white}>
      <circleGeometry args={[0.032, 24]} />
    </mesh>
    {sparkle > 0 ? (
      <mesh
        position={[0.05, 0.05, 0.1]}
        rotation={[0, 0, sparkle * 2]}
        scale={0.05 + 0.06 * Math.sin(sparkle * Math.PI)}
      >
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#FFF6C9" toneMapped={false} />
      </mesh>
    ) : null}
  </group>
);

/** Phone held in the hand (hand space), screen facing +Z. */
export const Phone: React.FC<{ lit?: boolean }> = ({ lit = true }) => (
  <group position={[0, -0.03, 0.03]} rotation={[0.2, 0, 0]}>
    <mesh castShadow material={MAT.ink}>
      <boxGeometry args={[0.08, 0.16, 0.01]} />
    </mesh>
    <mesh position={[0, 0, 0.0055]}>
      <planeGeometry args={[0.07, 0.145]} />
      <meshBasicMaterial color={lit ? "#9FD8FF" : "#111"} toneMapped={false} />
    </mesh>
  </group>
);

/* ------------------------------------------------------------------ chart + coin */
const Bar: React.FC<{ a: Vec3; b: Vec3; r: number; m: THREE.Material }> = ({
  a,
  b,
  r,
  m,
}) => {
  const { pos, len, rot } = useMemo(() => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const d = B.clone().sub(A);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      d.clone().normalize(),
    );
    return {
      pos: A.add(B).multiplyScalar(0.5),
      len: d.length(),
      rot: new THREE.Euler().setFromQuaternion(q),
    };
  }, [a, b]);
  return (
    <mesh position={pos} rotation={rot} material={m} castShadow>
      <cylinderGeometry args={[r, r, len, 10]} />
    </mesh>
  );
};

const RISE = [
  0.08, 0.12, 0.1, 0.2, 0.18, 0.3, 0.27, 0.42, 0.38, 0.55, 0.62, 0.58, 0.75,
  0.86, 0.95,
];
/**
 * Giant chart billboard. `progress` (0..1) draws the rising line; `crash` (0..1) turns it red and
 * sends the line plunging off the bottom of the board. `sink` lowers the whole board into the ground.
 */
export const CryptoChart: React.FC<{
  progress?: number;
  crash?: number;
  sink?: number;
  label?: string;
  width?: number;
  height?: number;
}> = ({
  progress = 1,
  crash = 0,
  sink = 0,
  label = "BTC",
  width = 4.2,
  height = 2.8,
}) => {
  const W = width;
  const H = height;
  const base = 0.6;
  const n = RISE.length;
  const crashPts = Math.round(crash * 6);
  const shown = Math.max(
    2,
    Math.round(lerp(2, n, Math.max(0, Math.min(1, progress)))),
  );
  const pts: Vec3[] = RISE.slice(0, shown).map((v, i) => [
    -W / 2 + 0.25 + (i / (n - 1 + 4)) * (W - 0.5),
    base + 0.2 + v * (H - 0.6),
    0.09,
  ]);
  const last = pts[pts.length - 1]!;
  const drop: Vec3[] = [];
  for (let k = 1; k <= crashPts; k++)
    drop.push([last[0] + k * 0.12, last[1] - k * k * 0.16, 0.09]);
  const line = [...pts, ...drop];
  const red = crash > 0;
  return (
    <group position={[0, -sink * (H + base + 0.4), 0]}>
      {/* posts + board */}
      {[-W / 2 + 0.3, W / 2 - 0.3].map((x) => (
        <mesh
          key={x}
          position={[x, base / 2, -0.05]}
          castShadow
          material={MAT.graphite}
        >
          <boxGeometry args={[0.12, base, 0.12]} />
        </mesh>
      ))}
      <mesh
        position={[0, base + H / 2, 0]}
        castShadow
        receiveShadow
        material={CM.board}
      >
        <boxGeometry args={[W, H, 0.12]} />
      </mesh>
      {[0.25, 0.5, 0.75].map((f) => (
        <mesh key={f} position={[0, base + H * f, 0.062]} material={CM.grid}>
          <boxGeometry args={[W - 0.2, 0.012, 0.004]} />
        </mesh>
      ))}
      <mesh position={[-W / 2 + 0.55, base + H - 0.28, 0.064]}>
        <planeGeometry args={[0.9, 0.3]} />
        <meshBasicMaterial
          map={labelTexture(label, {
            fg: "#F2B705",
            face: "sans",
            weight: 800,
            w: 384,
            h: 128,
            size: 96,
          })}
          transparent
          toneMapped={false}
        />
      </mesh>
      {/* the line (clipped at the bottom of the board while it crashes) */}
      {line.slice(1).map((p, i) => {
        const a = line[i]!;
        if (a[1] < base + 0.05) return null;
        const b: Vec3 =
          p[1] < base + 0.05
            ? [
                lerp(
                  a[0],
                  p[0],
                  (a[1] - base - 0.05) / Math.max(0.001, a[1] - p[1]),
                ),
                base + 0.05,
                p[2],
              ]
            : p;
        return <Bar key={i} a={a} b={b} r={0.045} m={red ? CM.down : CM.up} />;
      })}
      {!red && progress > 0.05 ? (
        <mesh position={last} material={CM.up}>
          <sphereGeometry args={[0.09, 14, 10]} />
        </mesh>
      ) : null}
    </group>
  );
};

/** Big crypto coin standing on its edge (front = +Z). */
export const CryptoCoin: React.FC<{
  radius?: number;
  spin?: number;
  text?: string;
}> = ({ radius = 0.9, spin = 0, text = "BTC" }) => (
  <group rotation={[0, spin, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow material={MAT.gold}>
      <cylinderGeometry args={[radius, radius, radius * 0.16, 48]} />
    </mesh>
    {[1, -1].map((sd) => (
      <group key={sd} rotation={[0, sd > 0 ? 0 : Math.PI, 0]}>
        <mesh position={[0, 0, radius * 0.081]} material={MAT.goldBright}>
          <ringGeometry args={[radius * 0.78, radius * 0.86, 48]} />
        </mesh>
        <mesh position={[0, 0, radius * 0.082]}>
          <planeGeometry args={[radius * 1.3, radius * 0.65]} />
          <meshBasicMaterial
            map={labelTexture(text, {
              fg: "#7A5200",
              face: "sans",
              weight: 800,
              w: 512,
              h: 256,
              size: 170,
            })}
            transparent
            toneMapped={false}
          />
        </mesh>
      </group>
    ))}
  </group>
);

/* ------------------------------------------------------------------ dreams */
/** Cartoon thought bubble: a cloud of spheres facing +Z with trailing dots towards `tail` (local). */
export const ThoughtBubble: React.FC<{
  pop?: number;
  width?: number;
  tail?: Vec3;
  children?: React.ReactNode;
}> = ({ pop = 1, width = 3, tail = [-1.4, -1.6, 0], children }) => {
  const p = Math.max(0.001, pop);
  const puffs: Array<[number, number, number]> = [
    [0, 0, 1],
    [-0.38, 0.05, 0.72],
    [0.38, 0.05, 0.72],
    [-0.2, 0.28, 0.6],
    [0.22, 0.27, 0.62],
    [-0.25, -0.2, 0.62],
    [0.25, -0.2, 0.6],
  ];
  const R = width * 0.36;
  return (
    <group scale={p}>
      {puffs.map(([x, y, r], i) => (
        <mesh
          key={i}
          position={[x * width, y * width, -0.35 * R]}
          material={CM.cloud}
          scale={[1, 0.85, 0.35]}
        >
          <sphereGeometry args={[r * R, 24, 18]} />
        </mesh>
      ))}
      {[0.32, 0.55, 0.78].map((t, i) => (
        <mesh
          key={`d${i}`}
          position={[tail[0] * t, tail[1] * t, 0]}
          material={CM.cloud}
        >
          <sphereGeometry args={[0.16 - i * 0.04, 14, 10]} />
        </mesh>
      ))}
      <group position={[0, -0.25, 0.1]}>{children}</group>
    </group>
  );
};

/** Toy mansion: white villa with columns, gold roof trim and a pool. */
export const Mansion: React.FC = () => (
  <group>
    <mesh position={[0, 0.45, 0]} castShadow material={CM.white}>
      <boxGeometry args={[2.2, 0.9, 1.1]} />
    </mesh>
    <mesh position={[0, 1.15, -0.05]} castShadow material={CM.white}>
      <boxGeometry args={[1.5, 0.5, 0.9]} />
    </mesh>
    <mesh position={[0, 0.92, 0.02]} material={MAT.gold}>
      <boxGeometry args={[2.3, 0.05, 1.2]} />
    </mesh>
    <mesh position={[0, 1.43, -0.05]} material={MAT.gold}>
      <boxGeometry args={[1.6, 0.05, 1.0]} />
    </mesh>
    {[-0.75, -0.25, 0.25, 0.75].map((x) => (
      <mesh key={x} position={[x, 0.45, 0.6]} castShadow material={CM.white}>
        <cylinderGeometry args={[0.05, 0.05, 0.9, 12]} />
      </mesh>
    ))}
    {[-0.5, 0, 0.5].map((x) => (
      <mesh key={`w${x}`} position={[x, 1.15, 0.41]} material={MAT.windowLit}>
        <boxGeometry args={[0.24, 0.26, 0.01]} />
      </mesh>
    ))}
    <mesh position={[0, 0.25, 0.555]} material={MAT.wood}>
      <boxGeometry args={[0.32, 0.5, 0.01]} />
    </mesh>
    <mesh position={[0, 0.02, 1.1]} material={CM.sea}>
      <boxGeometry args={[1.4, 0.04, 0.6]} />
    </mesh>
  </group>
);

const hullGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(-1.3, 0.35);
  s.lineTo(1.5, 0.35);
  s.quadraticCurveTo(1.1, 0, 0.6, 0);
  s.lineTo(-1.2, 0);
  s.lineTo(-1.3, 0.35);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.7,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  g.translate(0, 0, -0.35);
  return g;
})();
/** Toy yacht on a disc of sea (points along +X). */
export const Yacht: React.FC<{ bob?: number }> = ({ bob = 0 }) => (
  <group>
    <mesh position={[0, 0.02, 0]} material={CM.sea}>
      <cylinderGeometry args={[1.7, 1.7, 0.04, 40]} />
    </mesh>
    <group position={[0, 0.08 + bob * 0.04, 0]} rotation={[bob * 0.03, 0, 0]}>
      <mesh geometry={hullGeo} material={CM.white} castShadow />
      <mesh position={[-0.1, 0.36, 0]} material={CM.navy}>
        <boxGeometry args={[2.6, 0.04, 0.74]} />
      </mesh>
      <mesh position={[-0.15, 0.55, 0]} castShadow material={CM.white}>
        <boxGeometry args={[1.3, 0.34, 0.56]} />
      </mesh>
      <mesh position={[-0.3, 0.83, 0]} castShadow material={CM.white}>
        <boxGeometry args={[0.8, 0.24, 0.46]} />
      </mesh>
      <mesh position={[0.25, 0.56, 0]} material={CM.glassDark}>
        <boxGeometry args={[0.52, 0.2, 0.58]} />
      </mesh>
    </group>
  </group>
);

/* ------------------------------------------------------------------ street */
/** Bus stop: glass shelter, bench and a round BUS sign (front = +Z, about 2.6 wide). */
export const BusStop: React.FC = () => (
  <group>
    <mesh position={[0, 1.15, -0.5]} material={CM.glassBlue}>
      <boxGeometry args={[2.4, 2.1, 0.03]} />
    </mesh>
    {[-1.2, 1.2].map((x) =>
      [-0.5, 0.45].map((z) => (
        <mesh
          key={`${x}${z}`}
          position={[x, 1.15, z]}
          castShadow
          material={CM.shelter}
        >
          <boxGeometry args={[0.07, 2.3, 0.07]} />
        </mesh>
      )),
    )}
    <mesh position={[0, 2.32, 0]} castShadow material={CM.shelter}>
      <boxGeometry args={[2.6, 0.08, 1.2]} />
    </mesh>
    {/* bench */}
    <mesh
      position={[0, 0.44, -0.25]}
      castShadow
      receiveShadow
      material={MAT.wood}
    >
      <boxGeometry args={[1.8, 0.06, 0.4]} />
    </mesh>
    {[-0.8, 0.8].map((x) => (
      <mesh key={x} position={[x, 0.21, -0.25]} material={MAT.graphite}>
        <boxGeometry args={[0.06, 0.42, 0.35]} />
      </mesh>
    ))}
    {/* sign */}
    <mesh position={[1.75, 1.3, 0.2]} castShadow material={MAT.graphite}>
      <cylinderGeometry args={[0.04, 0.04, 2.6, 10]} />
    </mesh>
    <mesh
      position={[1.75, 2.5, 0.25]}
      rotation={[Math.PI / 2, 0, 0]}
      material={CM.shelter}
    >
      <cylinderGeometry args={[0.32, 0.32, 0.04, 32]} />
    </mesh>
    <mesh position={[1.75, 2.5, 0.275]}>
      <planeGeometry args={[0.5, 0.25]} />
      <meshBasicMaterial
        map={labelTexture("BUS", {
          fg: "#FFFFFF",
          face: "sans",
          weight: 800,
          w: 256,
          h: 128,
          size: 96,
        })}
        transparent
        toneMapped={false}
      />
    </mesh>
  </group>
);

/** A stretch of road along X with dashed centre line (z from −w/2 to w/2). */
export const Road: React.FC<{ length?: number; width?: number }> = ({
  length = 40,
  width = 4,
}) => (
  <group>
    <mesh
      position={[0, 0.01, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
      material={CM.road}
    >
      <planeGeometry args={[length, width]} />
    </mesh>
    {Array.from({ length: Math.floor(length / 2) }, (_, i) => (
      <mesh
        key={i}
        position={[-length / 2 + 1 + i * 2, 0.015, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={CM.paint}
      >
        <planeGeometry args={[0.9, 0.12]} />
      </mesh>
    ))}
    {[-1, 1].map((sd) => (
      <mesh
        key={sd}
        position={[0, 0.06, sd * (width / 2 + 0.6)]}
        receiveShadow
        material={MAT.stone}
      >
        <boxGeometry args={[length, 0.12, 1.2]} />
      </mesh>
    ))}
  </group>
);
