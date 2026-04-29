import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

function ParticleBrain() {
  const pointsRef = useRef();

  // Create a stylized brain-like particle cloud
  const [positions, colors] = useMemo(() => {
    const count = 4000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    
    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const u = Math.random() * Math.PI * 2;
      const v = Math.random() * Math.PI;
      
      // Brain-like abstract ellipsoid
      const x = 2.2 * Math.sin(v) * Math.cos(u) * (Math.random() * 0.3 + 0.7);
      const y = 1.6 * Math.sin(v) * Math.sin(u) * (Math.random() * 0.3 + 0.7);
      const z = 2.6 * Math.cos(v) * (Math.random() * 0.3 + 0.7);
      
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      // Cinematic neon blue/purple colors (Apple/Netflix style)
      const isBlue = Math.random() > 0.5;
      if (isBlue) {
        color.setHSL(0.55 + Math.random() * 0.1, 0.9, 0.6 + Math.random() * 0.3); // Cyan/Blue
      } else {
        color.setHSL(0.75 + Math.random() * 0.1, 0.9, 0.6 + Math.random() * 0.3); // Purple/Pink
      }
      
      col[i * 3] = color.r;
      col[i * 3 + 1] = color.g;
      col[i * 3 + 2] = color.b;
    }
    return [pos, col];
  }, []);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    if (pointsRef.current) {
      pointsRef.current.rotation.y = time * 0.1;
      pointsRef.current.rotation.z = Math.sin(time * 0.2) * 0.05;
      
      // Gentle pulsing effect
      const scale = 1 + Math.sin(time) * 0.02;
      pointsRef.current.scale.set(scale, scale, scale);
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={colors.length / 3}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.06}
        vertexColors
        transparent
        opacity={0.8}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

export default function BrainModel() {
  return (
    <div style={{ height: '600px', width: '100%', position: 'absolute', top: 0, left: 0, zIndex: 0, pointerEvents: 'none' }}>
      <Canvas camera={{ position: [0, 0, 8], fov: 50 }}>
        <fog attach="fog" args={['#000000', 5, 15]} />
        <ParticleBrain />
        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.5} />
      </Canvas>
    </div>
  );
}
