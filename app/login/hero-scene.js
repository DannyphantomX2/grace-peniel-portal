'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Decorative 3D scene: floating graduation cap, books, wireframe globe and drifting particles.
export default function HeroScene() {
  const mount = useRef(null);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; } // no WebGL: CSS background stays
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    scene.add(new THREE.AmbientLight(0xbcd4ff, 0.8));
    const key = new THREE.DirectionalLight(0xffffff, 1.8); key.position.set(4, 6, 5); scene.add(key);
    const glow = new THREE.PointLight(0x38bdf8, 60, 25); glow.position.set(-4, -1, 3); scene.add(glow);

    const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.45, ...extra });
    const navy = mat(0x1a3a6e), gold = mat(0xfbbf24, { metalness: 0.6, roughness: 0.3 });

    // graduation cap
    const cap = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(3, 0.14, 3), navy);
    board.rotation.y = Math.PI / 4;
    board.add(new THREE.LineSegments(new THREE.EdgesGeometry(board.geometry), new THREE.LineBasicMaterial({ color: 0x38bdf8 })));
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.7, 32), navy); crown.position.y = -0.4;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), gold); knob.position.y = 0.14;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 8), gold); cord.rotation.z = Math.PI / 2; cord.position.set(0.9, 0.14, 0);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.9, 12), gold); tassel.position.set(1.8, -0.3, 0);
    cap.add(board, crown, knob, cord, tassel);
    cap.rotation.set(0.35, 0, -0.15);
    scene.add(cap);

    // stack of books
    const books = new THREE.Group();
    [[0x0ea5e9, 2.3, 0.4, 0], [0xfbbf24, 2.0, 0.34, 0.4], [0x1a3a6e, 2.2, 0.38, 0.78]].forEach(([c, w, h, y], i) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.5), mat(c));
      b.position.set(i === 1 ? 0.15 : 0, y, 0); b.rotation.y = (i - 1) * 0.18;
      books.add(b);
    });
    books.position.set(-3.2, -2, 0.5);
    scene.add(books);

    // wireframe globe with ring
    const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), new THREE.MeshBasicMaterial({ color: 0x0284c7, wireframe: true, transparent: true, opacity: 0.7 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.02, 8, 90), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    ring.rotation.x = 1.2;
    globe.add(ring);
    globe.position.set(3.2, 1.8, -1.5);
    scene.add(globe);

    // particles
    const count = window.innerWidth < 640 ? 70 : 160;
    const pos = new Float32Array(count * 3).map(() => (Math.random() - 0.5) * 16);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x0284c7, size: 0.06, transparent: true, opacity: 0.55 }));
    scene.add(dust);

    const pointer = { x: 0, y: 0 };
    const onMove = (e) => { pointer.x = (e.clientX / window.innerWidth) * 2 - 1; pointer.y = (e.clientY / window.innerHeight) * 2 - 1; };
    window.addEventListener('pointermove', onMove);

    const clock = new THREE.Clock();
    let raf = 0;
    const draw = () => {
      const t = clock.getElapsedTime();
      cap.position.y = 0.5 + Math.sin(t * 0.9) * 0.25;
      cap.rotation.y += (t * 0.2 + pointer.x * 0.6 - cap.rotation.y) * 0.05;
      cap.rotation.x = 0.35 + pointer.y * 0.15;
      books.position.y = -2 + Math.sin(t * 0.7 + 1) * 0.15; books.rotation.y = Math.sin(t * 0.4) * 0.3 + pointer.x * 0.3;
      globe.rotation.y = t * 0.2; ring.rotation.z = t * 0.3;
      dust.rotation.y = t * 0.02 + pointer.x * 0.05;
      renderer.render(scene, camera);
      if (!reduce) raf = requestAnimationFrame(draw);
    };

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.set(0, 0.6, Math.max(9.9, 14.3 / (w / h))); // keeps globe, books and cap inside any screen shape
      camera.updateProjectionMatrix();
      if (reduce) draw(); // static frame for people who prefer reduced motion
    };
    const ro = new ResizeObserver(resize); ro.observe(el);
    resize();
    if (!reduce) draw();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('pointermove', onMove);
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => m.dispose()); });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  return <div ref={mount} style={{ width: '100%', height: '100%' }} />;
}
