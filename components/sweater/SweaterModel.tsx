"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { SWEATER_H, SWEATER_W, TEXTURE_CROP_V } from "./geometry";
import { useDragYaw } from "./useDragYaw";

/**
 * The garment.
 *
 * Two models, loaded in order:
 *
 *   sweater-placeholder.glb  230 KB. A silhouette traced from the artwork,
 *                            wearing a flat cloth shader. Renders instantly
 *                            and stands in while the real one downloads.
 *   sweater.glb              24 MB. The photogrammetry scan, rendered
 *                            STRICTLY as authored — its own PBR materials,
 *                            its own geometry, no vertex displacement.
 *
 * The scan is not decimated. Thin features are the whole point of this
 * garment — the ethernet cable looping the collar is a few thousand
 * vertices, and every simplification ratio that made a dent in the file
 * deleted it. It is cached `immutable` for a year instead (see
 * next.config.ts) and covered by a splash while it arrives.
 *
 * No cloth shader on the scan, deliberately: it already carries baked
 * normal and colour detail, and displacing its vertices would ripple the
 * tinsel and the dangling plug into noise.
 */

const SCAN = "/models/sweater.glb";
const PLACEHOLDER = "/models/sweater-placeholder.glb";
const TEXTURE = "/sweater-cutout.png";

const MODEL_SOURCE = process.env.NEXT_PUBLIC_SWEATER_MODEL ?? SCAN;

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  varying vec2 vUv;
  varying float vRipple;

  void main() {
    vUv = vec2(uv.x, uv.y);

    float ripple =
      sin(uv.x * 9.0 + uTime * 0.7) * 0.035 +
      sin(uv.y * 7.0 - uTime * 0.55) * 0.028;
    vRipple = ripple;

    vec3 p = position + normal * ripple * uReveal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uReveal;
  uniform float uTime;
  varying vec2 vUv;
  varying float vRipple;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float alpha = tex.a * uReveal;
    if (alpha < 0.01) discard;

    vec3 col = tex.rgb * (1.0 + vRipple * 3.2);
    float edge = smoothstep(0.34, 0.5, abs(vUv.x - 0.5));
    col = mix(col, col * vec3(0.55, 0.52, 0.85), edge * 0.45);

    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

/** Normalise any model into the footprint the camera path was authored for. */
function fit(source: THREE.Object3D) {
  const clone = source.clone(true);

  // The scan is exported lying in the Y-Z plane; stand it up facing camera.
  let size = new THREE.Box3().setFromObject(clone).getSize(new THREE.Vector3());
  if (size.z > size.x) {
    clone.rotation.y = -Math.PI / 2;
    clone.updateMatrixWorld(true);
    size = new THREE.Box3().setFromObject(clone).getSize(new THREE.Vector3());
  }

  clone.scale.multiplyScalar(
    Math.min(SWEATER_W / (size.x || 1), SWEATER_H / (size.y || 1)),
  );
  clone.updateMatrixWorld(true);
  const centre = new THREE.Box3().setFromObject(clone).getCenter(new THREE.Vector3());
  clone.position.sub(centre);
  return clone;
}

/**
 * Whether to pull the 24 MB scan at all.
 *
 * Someone on a metered phone connection did not ask for that, and the traced
 * placeholder is a perfectly good garment. Decided after mount so the server
 * and the client agree on the first render.
 */
function useWantsTheScan() {
  const [wants, setWants] = useState(false);

  useEffect(() => {
    const net = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    const frugal =
      net?.saveData === true || /^(slow-)?2g$/.test(net?.effectiveType ?? "");
    setWants(!frugal);
  }, []);

  return wants;
}

export default function SweaterModel({ revealRef }: { revealRef: React.RefObject<number> }) {
  const wantsScan = useWantsTheScan();

  if (MODEL_SOURCE === "placeholder" || !wantsScan) {
    return <TracedSweater src={PLACEHOLDER} revealRef={revealRef} />;
  }

  return (
    <group>
      <Lights />
      {/* The traced placeholder holds the frame until the scan arrives. */}
      <Suspense fallback={<TracedSweater src={PLACEHOLDER} revealRef={revealRef} />}>
        <ScannedSweater src={MODEL_SOURCE} revealRef={revealRef} />
      </Suspense>
    </group>
  );
}

/** The real thing: its own materials, its own geometry, nothing added. */
function ScannedSweater({
  src,
  revealRef,
}: {
  src: string;
  revealRef: React.RefObject<number>;
}) {
  const { scene: loaded } = useGLTF(src);
  const scene = useMemo(() => fit(loaded), [loaded]);
  const shown = useRef(0);
  const group = useRef<THREE.Group>(null);
  const { yaw, target } = useDragYaw();

  const materials = useMemo(() => {
    const found: THREE.Material[] = [];
    scene.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (m) found.push(m);
      }
    });
    return found;
  }, [scene]);

  useFrame((_, delta) => {
    yaw.current += (target.current - yaw.current) * Math.min(1, delta * 5);
    if (group.current) group.current.rotation.y = yaw.current;

    shown.current += (revealRef.current - shown.current) * Math.min(1, delta * 2.6);
    const opacity = shown.current;
    for (const m of materials) {
      // Only switch on transparency while actually fading: a transparent
      // 2.5M-triangle mesh sorts badly and costs a depth pre-pass for nothing.
      m.transparent = opacity < 0.985;
      m.opacity = opacity;
      m.depthWrite = !m.transparent;
    }
  });

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  );
}

/** The 230 KB stand-in, wearing the flat cloth shader. */
function TracedSweater({
  src,
  revealRef,
}: {
  src: string;
  revealRef: React.RefObject<number>;
}) {
  const { scene: loaded } = useGLTF(src);
  const texture = useLoader(THREE.TextureLoader, TEXTURE);
  const shown = useRef(0);

  const material = useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: texture },
        uTime: { value: 0 },
        uReveal: { value: 0 },
      },
    });
  }, [texture]);

  useEffect(() => () => material.dispose(), [material]);

  const scene = useMemo(() => {
    const clone = fit(loaded);
    clone.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) (node as THREE.Mesh).material = material;
    });
    return clone;
  }, [loaded, material]);

  useFrame((_, delta) => {
    material.uniforms.uTime.value += delta;
    shown.current += (revealRef.current - shown.current) * Math.min(1, delta * 2.6);
    material.uniforms.uReveal.value = shown.current;
  });

  return <primitive object={scene} />;
}

/** The scan is PBR, so it needs something to be lit by. */
function Lights() {
  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight position={[2, 3, 6]} intensity={2.4} />
      <directionalLight position={[-5, 1, 3]} intensity={1.1} color="#ff2e88" />
      <directionalLight position={[5, -2, 2]} intensity={0.9} color="#b6ff2e" />
    </>
  );
}

useGLTF.preload(PLACEHOLDER);
