"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export default function HeroScene() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Check reduced motion
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.z = 24;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      container.appendChild(renderer.domElement);
    } catch {
      return; // WebGL not supported, fallback cleanly
    }

    // 2. Central Holographic Core (Icosahedron wireframe + inner glowing sphere)
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    // Inner glowing sphere
    const sphereGeo = new THREE.SphereGeometry(3.2, 32, 32);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });
    const coreSphere = new THREE.Mesh(sphereGeo, sphereMat);
    coreGroup.add(coreSphere);

    // Outer geometric crystal
    const crystalGeo = new THREE.IcosahedronGeometry(4.5, 1);
    const crystalMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      wireframe: true,
      transparent: true,
      opacity: 0.5,
    });
    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    coreGroup.add(crystal);

    // Central bright point
    const centerPointGeo = new THREE.SphereGeometry(0.8, 16, 16);
    const centerPointMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const centerPoint = new THREE.Mesh(centerPointGeo, centerPointMat);
    coreGroup.add(centerPoint);

    // 3. Orbital Technical Rings
    const ring1Geo = new THREE.RingGeometry(6.2, 6.3, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.4,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ringMat);
    ring1.rotation.x = Math.PI / 3;
    coreGroup.add(ring1);

    const ring2Geo = new THREE.RingGeometry(8.0, 8.1, 64);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.3,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.y = Math.PI / 4;
    ring2.rotation.x = -Math.PI / 6;
    coreGroup.add(ring2);

    // 4. Floating Blueprint Data Nodes
    const nodeCount = 14;
    const nodeGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true });
    const nodes: { mesh: THREE.Mesh; angle: number; radius: number; speed: number; yOffset: number }[] = [];

    for (let i = 0; i < nodeCount; i++) {
      const mesh = new THREE.Mesh(nodeGeo, nodeMat);
      const angle = (i / nodeCount) * Math.PI * 2;
      const radius = 6.5 + (i % 3) * 1.8;
      const yOffset = ((i % 5) - 2) * 1.5;
      mesh.position.set(Math.cos(angle) * radius, yOffset, Math.sin(angle) * radius);
      coreGroup.add(mesh);
      nodes.push({ mesh, angle, radius, speed: 0.005 + (i % 4) * 0.002, yOffset });
    }

    // 5. Ambient Stardust Particles
    const particleCount = 200;
    const particleGeo = new THREE.BufferGeometry();
    const particlePos = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      particlePos[i] = (Math.random() - 0.5) * 45;
      particlePos[i + 1] = (Math.random() - 0.5) * 35;
      particlePos[i + 2] = (Math.random() - 0.5) * 30;
    }

    particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x00f0ff,
      size: 0.12,
      transparent: true,
      opacity: 0.6,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // 6. Interactive Mouse Parallax
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const handleMouseMove = (event: MouseEvent) => {
      mouseX = (event.clientX / window.innerWidth) * 2 - 1;
      mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    // 7. Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener("resize", handleResize);

    // 8. Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      if (!prefersReducedMotion) {
        const delta = clock.getDelta();
        targetX += (mouseX * 0.8 - targetX) * 0.05;
        targetY += (mouseY * 0.8 - targetY) * 0.05;

        // Smooth core rotation
        coreGroup.rotation.y += 0.008;
        coreGroup.rotation.x = targetY * 0.4;
        coreGroup.rotation.z = -targetX * 0.3;

        crystal.rotation.x += 0.004;
        crystal.rotation.z += 0.006;
        ring1.rotation.z += 0.01;
        ring2.rotation.z -= 0.008;

        // Animate floating nodes
        nodes.forEach((n) => {
          n.angle += n.speed;
          n.mesh.position.x = Math.cos(n.angle) * n.radius;
          n.mesh.position.z = Math.sin(n.angle) * n.radius;
          n.mesh.rotation.x += 0.02;
          n.mesh.rotation.y += 0.02;
        });

        // Slow particle drift
        particles.rotation.y += 0.0008;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
      if (container && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-0 overflow-hidden opacity-85"
      aria-hidden="true"
    />
  );
}
