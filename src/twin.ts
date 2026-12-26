import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
export function mountTwin(
  host: HTMLElement,
  index: number,
  plan: boolean,
  boundary: boolean,
) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  host.append(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-6, 6, 5, -5, 0.1, 100);
  const model = new T.Group();
  scene.add(model);
  model.scale.x = 1 - index * 0.045;
  const materials = new Map<number, T.MeshStandardMaterial>();
  function solid(
    shape: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
  ) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, flatShading: true }),
      );
    const m = new T.Mesh(shape, materials.get(color));
    m.position.set(x, y, z);
    model.add(m);
    return m;
  }
  function box(
    w: number,
    h: number,
    d: number,
    c: number,
    x: number,
    y: number,
    z: number,
  ) {
    return solid(new T.BoxGeometry(w, h, d), c, x, y, z);
  }
  box(8, 0.53, 6, 0x96744e, 0, -0.3, 0);
  box(8, 0.12, 6, 0xba9465, 0, -0.1, 0);
  box(8, 0.1, 6, 0x879e61, 0, 0, 0);
  const crops = [0xb5c977, 0x789958, 0xc9b670, 0x91ac65, 0x739552, 0xaab969];
  for (let i = 0; i < 6; i++) {
    const x = ((i % 3) - 1) * 2.58,
      z = (Math.floor(i / 3) - 0.5) * 2.85;
    box(2.45, 0.06, 2.64, crops[(i + index) % 6], x, 0.07, z);
    for (let j = 0; j < 10; j++)
      box(
        0.078,
        0.055,
        2.55,
        crops[(i + index + 1) % 6],
        x - 1.13 + j * 0.245,
        0.11,
        z,
      );
  }
  box(7.9, 0.05, 0.28, 0xe0c7a1, 0, 0.14, 0);
  box(0.28, 0.05, 5.9, 0xe0c7a1, 1.29, 0.14, 0);
  function tree(x: number, z: number, h: number) {
    solid(
      new T.CylinderGeometry(0.055, 0.08, h * 0.65, 6),
      0x755a40,
      x,
      h * 0.33 + 0.12,
      z,
    );
    const crown = solid(
      new T.IcosahedronGeometry(h * 0.44, 1),
      0x42744c,
      x,
      h * 0.78 + 0.13,
      z,
    );
    crown.scale.y = 1.25;
  }
  for (let i = 0; i < 12; i++) {
    tree(-3.68 + i * 0.63, -2.64, 0.65 + 0.25 * Math.sin(i * 5));
    if (i % 2 === 0) tree(-3.74, -2.2 + i * 0.43, 0.77);
  }
  box(1.05, 0.67, 0.86, 0xf6ead1, 2.4, 0.47, -1.15);
  const roof = solid(
    new T.ConeGeometry(0.9, 0.49, 4),
    0xa35a3e,
    2.4,
    1.04,
    -1.15,
  );
  roof.rotation.y = Math.PI * 0.25;
  roof.scale.z = 0.88;
  box(0.22, 0.43, 0.035, 0x536465, 2.4, 0.39, -0.71);
  tree(3.35, -1.9, 0.9);
  const outline = new T.Group();
  model.add(outline);
  const corners = [
    [-3.94, -2.94],
    [3.94, -2.94],
    [3.94, 2.94],
    [-3.94, 2.94],
  ];
  corners.forEach(([x, z], i) => {
    const [xx, zz] = corners[(i + 1) % 4];
    const bar = box(
      Math.abs(xx - x) + 0.035,
      0.045,
      Math.abs(zz - z) + 0.035,
      0x94ffe4,
      (x + xx) / 2,
      0.19,
      (z + zz) / 2,
    );
    outline.add(bar);
  });
  outline.visible = boundary;
  scene.add(new T.HemisphereLight(0xfff7e6, 0xb3cfbf, 2.2));
  const light = new T.DirectionalLight(0xffefd3, 2.3);
  light.position.set(-3, 9, 5);
  scene.add(light);
  camera.position.set(
    ...((plan ? [0, 14, 0.001] : [9, 8.1, 11]) as [number, number, number]),
  );
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableRotate = !plan;
  controls.enableZoom = false;
  controls.maxPolarAngle = 1.38;
  controls.target.set(0, 0, 0);
  controls.update();
  function render() {
    renderer.render(scene, camera);
  }
  controls.addEventListener("change", render);
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const size = Math.max(3.75, (5.35 * h) / w);
    camera.top = size;
    camera.bottom = -size;
    camera.right = (size * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    render();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  return {
    zoom(f: number) {
      camera.zoom = T.MathUtils.clamp(camera.zoom * f, 0.65, 2.5);
      camera.updateProjectionMatrix();
      render();
    },
    dispose() {
      observer.disconnect();
      controls.dispose();
      model.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose();
      });
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
