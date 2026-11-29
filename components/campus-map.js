'use client';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PLACES } from '@/lib/campus-data';

const box = (w, h, d, color, opts = {}) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts }));

export default function CampusMap() {
  const mount = useRef(null), labelRef = useRef(null), selRef = useRef(null);
  const [selected, setSelected] = useState(null);
  const place = PLACES.find((p) => p.id === selected);
  useEffect(() => { selRef.current = selected; }, [selected]);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { return; }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcfe8ff);
    scene.fog = new THREE.Fog(0xcfe8ff, 90, 170);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 400);
    camera.position.set(0, 40, 56);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8fbf7a, 1.0));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(-30, 55, 30); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 140 });
    scene.add(sun);

    // ground, paths, fence, gate
    const ground = box(64, 0.2, 48, 0x8fcf7a); ground.position.y = -0.1; ground.receiveShadow = true; scene.add(ground);
    const outer = box(500, 0.2, 500, 0x7fb86c); outer.position.y = -0.3; scene.add(outer);
    [[5, 0.03, 0, 2, 0.06, 48], [0, 0.03, -5.5, 62, 0.06, 1.6]].forEach(([x, y, z, w, h, d]) => { const p = box(w, h, d, 0xe5e7eb); p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); });
    [[0, -23.5, 64, 0.5], [-31.5, 0, 0.5, 48], [31.5, 0, 0.5, 48], [-14.5, 23.5, 34, 0.5], [19.5, 23.5, 24, 0.5]].forEach(([x, z, w, d]) => { const f = box(w, 1.1, d, 0xf8fafc); f.position.set(x, 0.55, z); scene.add(f); });
    [3.2, 6.8].forEach((x) => { const p = box(0.9, 4, 0.9, 0x9f1d1d); p.position.set(x, 2, 23.5); p.castShadow = true; scene.add(p); });
    const beam = box(4.6, 0.7, 0.9, 0x9f1d1d); beam.position.set(5, 4.2, 23.5); scene.add(beam);

    // places
    const pickables = [], byId = {};
    PLACES.forEach((p) => {
      const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.userData.id = p.id;
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(p.w + 2.4, p.d + 2.4), new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.7 }));
      pad.rotation.x = -Math.PI / 2; pad.position.y = 0.08; pad.visible = false; g.add(pad);
      let body = null;
      if (p.kind === 'building') {
        body = box(p.w, p.h, p.d, 0xf1f5f9, { emissive: new THREE.Color(p.color), emissiveIntensity: 0 });
        body.position.y = p.h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
        const roof = box(p.w + 0.8, 0.5, p.d + 0.8, p.color); roof.position.y = p.h + 0.25; roof.castShadow = true; g.add(roof);
        const rows = p.h > 6 ? [0.3, 0.68] : [0.55];
        rows.forEach((r) => { for (let i = 0; i < Math.floor(p.w / 2.4); i++) { const w = box(1.1, 1.2, 0.12, 0x334155); w.position.set(-p.w / 2 + 1.6 + i * 2.4, p.h * r + 0.3, p.d / 2 + 0.05); g.add(w); } });
        const door = box(1.4, 2.2, 0.14, p.color); door.position.set(0, 1.1, p.d / 2 + 0.06); g.add(door);
      } else if (p.kind === 'field') {
        const turf = box(p.w, 0.15, p.d, 0x3fa34d); turf.position.y = 0.08; turf.receiveShadow = true; g.add(turf);
        [[0, -p.d / 2 + 0.3, p.w - 1, 0.2], [0, p.d / 2 - 0.3, p.w - 1, 0.2], [-p.w / 2 + 0.3, 0, 0.2, p.d - 1], [p.w / 2 - 0.3, 0, 0.2, p.d - 1], [0, 0, 0.2, p.d - 1]]
          .forEach(([x, z, w, d]) => { const l = box(w, 0.05, d, 0xffffff); l.position.set(x, 0.18, z); g.add(l); });
        [-1, 1].forEach((s) => { const goal = box(0.2, 2.2, 4, 0xffffff); goal.position.set(s * (p.w / 2 - 0.4), 1.1, 0); g.add(goal); });
      } else {
        const sand = box(p.w, 0.15, p.d, 0xe8d9a8); sand.position.y = 0.08; sand.receiveShadow = true; g.add(sand);
        [[-3.5, 0xef4444], [0, 0x3b82f6], [3.5, 0x22c55e]].forEach(([x, c]) => {
          [-1, 1].forEach((s) => { const post = box(0.2, 3, 0.2, c); post.position.set(x + s * 1.2, 1.5, 0); post.castShadow = true; g.add(post); });
          const bar = box(2.6, 0.2, 0.2, c); bar.position.set(x, 3, 0); g.add(bar);
        });
      }
      const hit = body ?? pad; // clicking anywhere on the place selects it
      if (!body) { const proxy = new THREE.Mesh(new THREE.BoxGeometry(p.w, 2, p.d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); proxy.position.y = 1; g.add(proxy); }
      scene.add(g); pickables.push(g);
      byId[p.id] = { pad, mat: body?.material, top: new THREE.Vector3(p.x, p.kind === 'building' ? p.h + 1.5 : 3.5, p.z), center: new THREE.Vector3(p.x, 0, p.z), hit };
    });

    // trees, placed around the buildings and paths
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const free = (x, z) => !PLACES.some((p) => Math.abs(x - p.x) < p.w / 2 + 2.5 && Math.abs(z - p.z) < p.d / 2 + 2.5) && !(x > 2.5 && x < 7.5) && !(z > -7.5 && z < -3.5);
    const trunkG = new THREE.CylinderGeometry(0.25, 0.35, 1.6, 6), crownG = new THREE.SphereGeometry(1.5, 8, 6);
    const trunkM = new THREE.MeshStandardMaterial({ color: 0x7c4a21 }), crownM = new THREE.MeshStandardMaterial({ color: 0x2f8f46, roughness: 0.9 });
    for (let n = 0, placed = 0; placed < 36 && n < 400; n++) {
      const x = (rnd() - 0.5) * 58, z = (rnd() - 0.5) * 42;
      if (!free(x, z)) continue;
      const t = new THREE.Mesh(trunkG, trunkM); t.position.set(x, 0.8, z);
      const c = new THREE.Mesh(crownG, crownM); c.position.set(x, 2.5, z); c.scale.setScalar(0.8 + rnd() * 0.5); c.castShadow = true;
      scene.add(t, c); placed++;
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    Object.assign(controls, { enableDamping: true, enablePan: false, minDistance: 18, maxDistance: 95, maxPolarAngle: 1.35, autoRotate: !reduce, autoRotateSpeed: 0.4 });
    controls.addEventListener('start', () => { controls.autoRotate = false; });

    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    const pick = (e) => {
      const r = renderer.domElement.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      for (const h of ray.intersectObjects(pickables, true)) { let o = h.object; while (o && !o.userData.id) o = o.parent; if (o) return o.userData.id; }
      return null;
    };
    let down = null;
    const dom = renderer.domElement;
    const onDown = (e) => { down = [e.clientX, e.clientY]; };
    const onUp = (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) setSelected(pick(e)); down = null; };
    const onMove = (e) => { dom.style.cursor = pick(e) ? 'pointer' : 'grab'; };
    dom.addEventListener('pointerdown', onDown); dom.addEventListener('pointerup', onUp); dom.addEventListener('pointermove', onMove);

    const resize = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();

    const zero = new THREE.Vector3(), tmp = new THREE.Vector3();
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const id = selRef.current, sel = byId[id];
      controls.target.lerp(sel ? sel.center : zero, reduce ? 1 : 0.08);
      Object.entries(byId).forEach(([k, b]) => {
        const on = k === id; b.pad.visible = on;
        if (b.mat) b.mat.emissiveIntensity += ((on ? 0.45 : 0) - b.mat.emissiveIntensity) * 0.15;
      });
      controls.update();
      renderer.render(scene, camera);
      const label = labelRef.current;
      if (label) {
        if (sel) {
          tmp.copy(sel.top).project(camera);
          label.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * el.clientWidth}px, ${(-tmp.y * 0.5 + 0.5) * el.clientHeight}px) translate(-50%, -100%)`;
          label.style.opacity = tmp.z < 1 ? 1 : 0;
        } else label.style.opacity = 0;
      }
    };
    frame();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
      dom.removeEventListener('pointerdown', onDown); dom.removeEventListener('pointerup', onUp); dom.removeEventListener('pointermove', onMove);
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => m.dispose()); });
      renderer.dispose(); dom.remove();
    };
  }, []);

  return (
    <div>
      <div className="map-wrap">
        <div ref={mount} style={{ width: '100%', height: '100%' }} />
        <div ref={labelRef} className="map-label" aria-hidden="true">{place?.name}</div>
      </div>
      <p className="muted">Drag to turn, scroll or pinch to zoom, and tap a building to learn about it. The layout is illustrative, not to scale.</p>
      <div className="place-list" role="group" aria-label="Places on campus">
        {PLACES.map((p) => (
          <button type="button" key={p.id} className={`chip ${selected === p.id ? 'on' : ''}`} aria-pressed={selected === p.id} onClick={() => setSelected(selected === p.id ? null : p.id)}>{p.name}</button>
        ))}
      </div>
      <div className="card" aria-live="polite">
        {place ? <><strong>{place.name}</strong><p style={{ margin: '6px 0 0' }}>{place.desc}</p></> : <p className="muted" style={{ margin: 0 }}>Pick a place to see what it offers.</p>}
      </div>
    </div>
  );
}
