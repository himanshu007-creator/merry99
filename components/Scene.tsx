"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef } from "react";
import * as THREE from "three";
import SweaterModel from "./sweater/SweaterModel";
import Hotspots from "./sweater/Hotspots";
import { resolveStation, type CamKey } from "@/data/camera-path";

/** A measured `data-cam` marker: where it sits in the page, and where to look. */
type Station = { center: number; key: CamKey };

function useStations() {
  const stations = useRef<Station[]>([]);

  useEffect(() => {
    const measure = () => {
      const found: Station[] = [];
      document.querySelectorAll<HTMLElement>("[data-cam]").forEach((el) => {
        const key = resolveStation(el.dataset.cam ?? "");
        if (!key) return;
        const box = el.getBoundingClientRect();
        found.push({ center: box.top + window.scrollY + box.height / 2, key });
      });
      found.sort((a, b) => a.center - b.center);
      stations.current = found;
    };

    measure();
    // Content reflows (fonts, images, the drawer opening) move the markers.
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return stations;
}

const smoothstep = (t: number) => t * t * (3 - 2 * t);

function CameraRig({ revealRef }: { revealRef: React.RefObject<number> }) {
  const { camera, size } = useThree();
  const stations = useStations();
  const pos = useRef(new THREE.Vector3(0, 1.45, 9.4));
  const target = useRef(new THREE.Vector3());
  const wanted = useRef({ pos: new THREE.Vector3(0, 1.45, 9.4), target: new THREE.Vector3() });
  const zoomOut = useRef(1);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useFrame((_, delta) => {
    const list = stations.current;
    if (list.length) {
      const focus = window.scrollY + window.innerHeight / 2;

      // Find the pair of markers the viewport centre currently sits between.
      let i = 0;
      while (i < list.length - 1 && list[i + 1].center < focus) i++;
      const a = list[i];
      const b = list[Math.min(i + 1, list.length - 1)];
      const span = b.center - a.center;
      const t = span > 0 ? smoothstep(THREE.MathUtils.clamp((focus - a.center) / span, 0, 1)) : 0;

      wanted.current.pos.set(...a.key.pos).lerp(new THREE.Vector3(...b.key.pos), t);
      wanted.current.target.set(...a.key.target).lerp(new THREE.Vector3(...b.key.target), t);
      revealRef.current = THREE.MathUtils.lerp(a.key.reveal ?? 1, b.key.reveal ?? 1, t);

      // Narrow viewport: back off along the view direction so roughly the
      // same slice of garment stays in frame. 1.45 is the aspect the station
      // distances were authored against.
      const aspect = size.width / Math.max(1, size.height);
      const allowed = THREE.MathUtils.lerp(a.key.maxZoomOut ?? 1, b.key.maxZoomOut ?? 1, t);
      zoomOut.current = THREE.MathUtils.clamp(1.45 / aspect, 1, allowed);

      wanted.current.pos.sub(wanted.current.target)
        .multiplyScalar(zoomOut.current)
        .add(wanted.current.target);

      // On a phone the card is pinned to the bottom of the screen, so pan the
      // whole rig down: the subject then sits in the upper third, above the
      // card, instead of directly behind it.
      if (aspect < 1) {
        const fov = (camera as THREE.PerspectiveCamera).fov ?? 38;
        const distance = wanted.current.pos.distanceTo(wanted.current.target);
        const visibleH = 2 * distance * Math.tan((fov * Math.PI) / 360);
        const pan = visibleH * 0.17;
        wanted.current.pos.y -= pan;
        wanted.current.target.y -= pan;
      }
    }

    // Critically-damped-ish follow. Frame-rate independent, so a 120Hz display
    // doesn't arrive twice as fast as a 60Hz one.
    const ease = reduced.current ? 1 : 1 - Math.pow(0.0015, delta);
    pos.current.lerp(wanted.current.pos, ease);
    target.current.lerp(wanted.current.target, ease);

    camera.position.copy(pos.current);
    camera.lookAt(target.current);
  });

  return null;
}

/** Inside-out sphere. Always fills frame, never needs resizing. */
function Backdrop() {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  useFrame((_, delta) => {
    if (matRef.current) matRef.current.uniforms.uTime.value += delta;
  });

  return (
    <mesh>
      <sphereGeometry args={[40, 32, 32]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={{ uTime: { value: 0 } }}
        vertexShader={/* glsl */ `
          varying vec3 vPos;
          void main() {
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={/* glsl */ `
          uniform float uTime;
          varying vec3 vPos;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }

          void main() {
            vec3 dir = normalize(vPos);

            // Deep violet floor up to a cranberry horizon.
            vec3 col = mix(vec3(0.027, 0.016, 0.055), vec3(0.14, 0.05, 0.18), dir.y * 0.5 + 0.5);

            // Two slow auras, one pink one lime, drifting past each other.
            float a = exp(-length(dir.xy - vec2(sin(uTime * 0.09) * 0.6, 0.35)) * 2.4);
            float b = exp(-length(dir.xy - vec2(cos(uTime * 0.07) * -0.7, -0.4)) * 2.8);
            col += vec3(1.0, 0.18, 0.53) * a * 0.22;
            col += vec3(0.71, 1.0, 0.18) * b * 0.12;

            // Dither, or the gradient bands badly on cheap panels.
            col += (hash(gl_FragCoord.xy) - 0.5) * 0.015;

            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
}

export default function Scene() {
  // Written by the rig each frame, read by the garment. A ref rather than
  // state: this changes every frame and must not re-render the tree.
  const revealRef = useRef(1);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
      data-scene-root
    >
      <Canvas
        camera={{ fov: 38, near: 0.1, far: 120, position: [0, 1.45, 9.4] }}
        // Capped below 2: a phone at dpr 3 renders 9x the pixels for no
        // visible gain on a shader this soft.
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      >
        <Backdrop />
        <CameraRig revealRef={revealRef} />
        <Suspense fallback={null}>
          <SweaterModel revealRef={revealRef} />
          <Hotspots revealRef={revealRef} />
        </Suspense>
      </Canvas>
    </div>
  );
}
