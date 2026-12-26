import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Parcel } from "./data";

interface TerrainGrid {
  grid: number;
  heights: number[];
  left: number;
  top: number;
  size: number;
  zoom: number;
  latitude: number;
}
export async function loadTerrain(p: Parcel) {
  const url = "/terrain/" + encodeURIComponent(p.terrain);
  const [response, texture] = await Promise.all([
    fetch(url + ".json"),
    new T.TextureLoader().loadAsync(url + ".jpg"),
  ]);
  try {
    if (!response.ok) throw Error("Elevation unavailable");
    return { grid: (await response.json()) as TerrainGrid, texture };
  } catch (error) {
    texture.dispose();
    throw error;
  }
}

export function mountTwin(
  host: HTMLElement,
  parcel: Parcel,
  plan: boolean,
  boundary: boolean,
  data: Awaited<ReturnType<typeof loadTerrain>>,
) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.append(renderer.domElement);
  const { grid, texture } = data;
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const world = 256 * 2 ** grid.zoom;
  const width = 10,
    metres =
      (grid.size * 40075016.69 * Math.cos((grid.latitude * Math.PI) / 180)) /
      world;
  const base = Math.min(...grid.heights);
  const elevation = (i: number) =>
    (((grid.heights[i] - base) * width) / metres) * 2;
  const scene = new T.Scene();
  const geometry = new T.PlaneGeometry(
    width,
    width,
    grid.grid - 1,
    grid.grid - 1,
  );
  geometry.rotateX(-Math.PI / 2);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) vertices.setY(i, elevation(i));
  geometry.computeVertexNormals();
  const surface = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ map: texture, roughness: 1 }),
  );
  scene.add(surface, new T.HemisphereLight(0xffffff, 0xd9ddce, 2));
  const sunlight = new T.DirectionalLight(0xfff5d9, 1.0);
  sunlight.position.set(-5, 9, -4);
  scene.add(sunlight);
  function position(lon: number, lat: number) {
    const u = (((lon + 180) / 360) * world - grid.left) / grid.size;
    const v =
      (((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) *
        world -
        grid.top) /
      grid.size;
    const x = T.MathUtils.clamp(u * (grid.grid - 1), 0, grid.grid - 1);
    const y = T.MathUtils.clamp(v * (grid.grid - 1), 0, grid.grid - 1);
    const ix = Math.min(Math.floor(x), grid.grid - 2),
      iy = Math.min(Math.floor(y), grid.grid - 2);
    const a = iy * grid.grid + ix;
    const h = T.MathUtils.lerp(
      T.MathUtils.lerp(elevation(a), elevation(a + 1), x - ix),
      T.MathUtils.lerp(
        elevation(a + grid.grid),
        elevation(a + grid.grid + 1),
        x - ix,
      ),
      y - iy,
    );
    return new T.Vector3((u - 0.5) * width, h + 0.018, (v - 0.5) * width);
  }
  const ring: number[][] = JSON.parse(parcel.geometry).coordinates[0];
  const corners = ring.map(([lon, lat]) => position(lon, lat));
  const target = corners
    .slice(0, -1)
    .reduce((sum, v) => sum.add(v), new T.Vector3())
    .divideScalar(corners.length - 1);
  const outline = new T.Group();
  scene.add(outline);
  outline.visible = boundary;
  for (let i = 1; i < corners.length; i++) {
    const start = corners[i - 1],
      end = corners[i];
    const bar = new T.Mesh(
      new T.CylinderGeometry(0.009, 0.009, start.distanceTo(end), 8),
      new T.MeshBasicMaterial({ color: 0x9dffcf }),
    );
    bar.position.copy(start).lerp(end, 0.5);
    bar.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      end.clone().sub(start).normalize(),
    );
    outline.add(bar);
  }
  const camera = new T.PerspectiveCamera(36, 1, 0.01, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  const home = target
    .clone()
    .add(plan ? new T.Vector3(0, 5, 0.0001) : new T.Vector3(1.35, 3.6, 4.15));
  camera.position.copy(home);
  controls.target.copy(target);
  controls.enablePan = false;
  controls.enableRotate = !plan;
  controls.minDistance = 1.4;
  controls.maxDistance = 5.7;
  controls.maxPolarAngle = Math.PI * 0.36;
  controls.update();
  function render() {
    renderer.render(scene, camera);
  }
  controls.addEventListener("change", render);
  const resize = () => {
    if (!host.clientHeight) return;
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth, host.clientHeight);
    render();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  return {
    heights: [Math.round(base), Math.round(Math.max(...grid.heights))],
    reset() {
      camera.position.copy(home);
      controls.update();
      render();
    },
    setBoundary(visible: boolean) {
      outline.visible = visible;
      render();
    },
    zoom(f: number) {
      const v = camera.position.clone().sub(target);
      v.setLength(
        T.MathUtils.clamp(
          v.length() / f,
          controls.minDistance,
          controls.maxDistance,
        ),
      );
      camera.position.copy(target).add(v);
      controls.update();
      render();
    },
    dispose() {
      observer.disconnect();
      controls.dispose();
      texture.dispose();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
