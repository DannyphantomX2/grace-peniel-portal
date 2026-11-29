'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const CHAPTERS = [
  { tag: 'Welcome', title: 'Learn, Dream and Succeed', text: 'Grace Peniel is a Christian school in Ajah, Lagos. For over 15 years we have joined academic rigour with strong moral foundations. Scroll to follow a child’s journey.' },
  { tag: 'Chapter 1', title: 'It starts with learning', text: 'From the Creche and Nursery, where play-based learning, Montessori and phonics build early reading, numbers and social skills, to Primary school, with the Nigerian curriculum enriched by British English, coding basics and French. Classes are small, with a maximum of 25 pupils.' },
  { tag: 'Chapter 2', title: 'Then comes room to dream', text: 'Music, drama, debate, the arts club and Jet Club, plus football, basketball and track and field, help every child discover their God-given potential beyond the classroom.' },
  { tag: 'Chapter 3', title: 'And the confidence to succeed', text: 'Secondary school brings specialist teachers, well-equipped labs, an ICT lab with 40 workstations and rigorous WAEC, NECO and JAMB preparation, so young people are ready for a globally competitive future.' },
  { tag: 'Your child’s journey', title: 'It continues here', text: 'Follow results, fees and messages from the school in this portal.', end: true },
];
const CAM = [[0, 1.2, 15], [-3.4, -0.6, 10], [3.4, 1.6, 11], [0, 1.4, 10], [0, 1, 16]];
const LOOK = [[0, 0.4, 0], [-3.2, -1.6, 0], [3.4, 1.8, -1.5], [0, 0.6, 0], [0, 0.4, 0]];
const clamp = (x) => Math.min(1, Math.max(0, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (A, B, t) => A.map((v, i) => v + (B[i] - v) * t);

export default function ScrollStory() {
  const wrap = useRef(null), mount = useRef(null);

  useEffect(() => {
    const w = wrap.current;
    w.classList.add('ready');
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('in', e.isIntersecting)), { threshold: 0.35 });
    w.querySelectorAll('.chapter-card').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = mount.current, wrapEl = wrap.current;
    if (!el) return;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }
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

    const cap = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(3, 0.14, 3), navy); board.rotation.y = Math.PI / 4;
    board.add(new THREE.LineSegments(new THREE.EdgesGeometry(board.geometry), new THREE.LineBasicMaterial({ color: 0x38bdf8 })));
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.7, 32), navy); crown.position.y = -0.4;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), gold); knob.position.y = 0.14;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 8), gold); cord.rotation.z = Math.PI / 2; cord.position.set(0.9, 0.14, 0);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.9, 12), gold); tassel.position.set(1.8, -0.3, 0);
    cap.add(board, crown, knob, cord, tassel); cap.rotation.x = 0.35; scene.add(cap);

    const books = [0x0ea5e9, 0xfbbf24, 0x1a3a6e].map((c, i) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(2.3 - i * 0.15, 0.4, 1.5), mat(c));
      b.userData.rest = -2.2 + i * 0.42; b.position.set(-3.2 + (i === 1 ? 0.15 : 0), b.userData.rest, 0); b.rotation.y = (i - 1) * 0.18; b.visible = false; scene.add(b); return b;
    });
    const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.8 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.02, 8, 90), new THREE.MeshBasicMaterial({ color: 0xfbbf24 })); ring.rotation.x = 1.2; globe.add(ring);
    globe.position.set(3.4, 1.8, -1.5); globe.scale.setScalar(0.001); scene.add(globe);
    const burst = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.04, 8, 80), new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 })); burst.rotation.x = Math.PI / 2; scene.add(burst);
    const count = window.innerWidth < 640 ? 80 : 180;
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3).map(() => (Math.random() - 0.5) * 18), 3));
    const dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.05, transparent: true, opacity: 0.8 })); scene.add(dust);

    let target = 0, f = 0, aspect = 1;
    const N = CHAPTERS.length - 1;
    const onScroll = () => { const r = wrapEl.getBoundingClientRect(); target = clamp(-r.top / Math.max(1, r.height - window.innerHeight)) * N; };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    const resize = () => { const cw = el.clientWidth || 1, ch = el.clientHeight || 1; renderer.setSize(cw, ch); aspect = cw / ch; camera.aspect = aspect; camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();

    const clock = new THREE.Clock(); let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const t = reduce ? 0 : clock.getElapsedTime();
      f += (target - f) * (reduce ? 1 : 0.07);
      const i = Math.min(Math.floor(f), N - 1), k = ss(0, 1, f - i);
      const look = mix(LOOK[i], LOOK[i + 1], k), pos = mix(CAM[i], CAM[i + 1], k), far = aspect < 1 ? 1.6 : 1;
      camera.position.set(look[0] + (pos[0] - look[0]) * far, look[1] + (pos[1] - look[1]) * far, look[2] + (pos[2] - look[2]) * far);
      camera.lookAt(look[0], look[1], look[2]);

      const up = ss(2.5, 3.2, f);
      cap.position.y = 0.2 + Math.sin(t * 0.9) * 0.12 + up * 0.9;
      cap.rotation.y = f * 1.2 + t * 0.15; cap.scale.setScalar(0.9 + 0.35 * up);
      books.forEach((b, n) => { const a = ss(0.55 + n * 0.2, 0.9 + n * 0.2, f); b.visible = a > 0.01; b.position.y = b.userData.rest + (1 - a) * 6 + Math.sin(t * 0.7 + n) * 0.04; });
      globe.scale.setScalar(Math.max(0.001, ss(1.5, 2.1, f))); globe.rotation.y = f * 2 + t * 0.2; ring.rotation.z = t * 0.3;
      const b = ss(2.7, 3.4, f); burst.position.copy(cap.position); burst.scale.setScalar(0.5 + b * 3); burst.material.opacity = b * (1 - ss(3.3, 3.9, f)) * 0.9;
      dust.rotation.y = t * 0.02 + f * 0.1;
      renderer.render(scene, camera);
    };
    frame();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('scroll', onScroll);
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => m.dispose()); });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="story" ref={wrap}>
      <div className="story-stage" aria-hidden="true"><div ref={mount} style={{ width: '100%', height: '100%' }} /></div>
      <div className="story-chapters">
        {CHAPTERS.map((c, i) => (
          <section key={c.title} className={`chapter ${i % 2 ? 'right' : ''}`}>
            <div className="chapter-card">
              <small>{c.tag}</small>
              {i === 0 ? <h1>{c.title}</h1> : <h2>{c.title}</h2>}
              <p>{c.text}</p>
              {c.end && <p><a className="btn" href="/campus">Explore the campus →</a><a className="btn" href="/">Back to my page</a></p>}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
