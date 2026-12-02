"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import type { Mesh, Group } from "three";

/**
 * Lazy-loaded 3D hero scene. A faceted gold "gem" floats and tilts toward the
 * pointer. Kept intentionally light: low dpr, one mesh + environment, no shadows.
 * Loaded only on the landing page via dynamic import (ssr:false).
 */
function Gem() {
  const group = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);

  useFrame((state, delta) => {
    if (!group.current || !mesh.current) return;
    // Gentle idle rotation.
    mesh.current.rotation.y += delta * 0.25;
    mesh.current.rotation.x += delta * 0.08;
    // Pointer parallax (smoothed).
    const px = state.pointer.x * 0.4;
    const py = state.pointer.y * 0.3;
    group.current.rotation.y += (px - group.current.rotation.y) * 0.05;
    group.current.rotation.x += (-py - group.current.rotation.x) * 0.05;
  });

  return (
    <group ref={group}>
      <Float speed={1.4} rotationIntensity={0.5} floatIntensity={1.1}>
        <mesh ref={mesh} scale={1.35}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            color="#e4b750"
            metalness={0.9}
            roughness={0.18}
            emissive="#3a2c07"
            emissiveIntensity={0.35}
            flatShading
          />
        </mesh>
      </Float>
    </group>
  );
}

export default function HeroScene() {
  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ position: [0, 0, 4.2], fov: 45 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ width: "100%", height: "100%" }}
      frameloop="always"
    >
      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 4, 5]} intensity={1.7} color="#fff3d6" />
      <pointLight position={[-4, -2, -3]} intensity={2.2} color="#9867e1" />
      <pointLight position={[4, 3, -2]} intensity={1.4} color="#e4b750" />
      <Gem />
    </Canvas>
  );
}
