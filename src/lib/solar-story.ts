import * as THREE from 'three';
import { impactStart, makeImpact } from './impact';
import { bindOrbit } from './orbit';
import { makeSolarSystem } from './planets';
import { rockyGeometry, seededRandom } from './space-geometry';

function makeStars() {
  const random = seededRandom(486);
  const positions = [];
  const colors = [];
  for (let index = 0; index < 630; index++) {
    positions.push((random() - .5) * 1.45, (random() - .5) * 1.4, -480 + random() * 120);
    const brightness = .14 + Math.pow(random(), 2.5) * .64;
    colors.push(brightness, brightness * (.78 + random() * .22), brightness * (.75 + random() * .25));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({
    size: 1.43, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: .78, depthWrite: false,
  }));
}

function makeAsteroid(seed: number, clayColor: number, stoneColor: number) {
  const random = seededRandom(seed);
  const geometry = rockyGeometry(26, random);
  const positions = geometry.getAttribute('position');
  const colors = [];
  const clay = new THREE.Color(clayColor);
  const stone = new THREE.Color(stoneColor);
  const color = new THREE.Color();
  for (let index = 0; index < positions.count; index += 3) {
    const x = positions.getX(index);
    const y = positions.getY(index);
    const z = positions.getZ(index);
    const ridge = Math.sin(x * 11 - z * 17) * Math.cos(y * 14 + z * 9);
    const speckle = Math.sin(x * 46 + y * 31) * Math.cos(z * 39);
    color.copy(stone).lerp(clay, .53 + ridge * .23 + speckle * .09 + (random() - .5) * .13);
    for (let vertex = 0; vertex < 3; vertex++) colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .98, flatShading: true,
  }));
  mesh.scale.set(1.66, 1.08, .94);
  const asteroid = new THREE.Group();
  asteroid.add(mesh);
  return { asteroid, mesh };
}

export function mountSolarStory(root: HTMLElement, host: HTMLElement, context: WebGL2RenderingContext, onContextLost: () => void) {
  const canvas = context.canvas as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  host.append(canvas);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3500);
  camera.position.z = 1500;
  const scene = new THREE.Scene();
  const stars = makeStars();
  const { system, sun, bodies, arrange } = makeSolarSystem();
  const { asteroid, mesh: primary } = makeAsteroid(5293, 0xa37562, 0x342a31);
  const { asteroid: incoming, mesh: secondary } = makeAsteroid(8641, 0x83778e, 0x292033);
  secondary.scale.set(1.43, 1.16, 1.27);
  const impact = makeImpact();
  const rim = new THREE.DirectionalLight(0xffbc8b, 2.65);
  rim.position.set(-3, 4, 2);
  const fill = new THREE.DirectionalLight(0x988ece, .52);
  fill.position.set(4, -3, 2);
  scene.add(stars, system, asteroid, incoming, impact.effects, rim, fill, new THREE.HemisphereLight(0xb2a9bd, 0x2d1b26, 1.02));
  const orbit = bindOrbit(root.querySelector<HTMLElement>('[data-orbit]')!, requestRender);

  const labels = root.querySelector<HTMLElement>('[data-solar-labels]')!;
  const labeledBodies = [
    { name: 'Sun', object: sun },
    ...bodies.map(({ name, body }) => ({ name, object: body })),
  ].map(({ name, object }, index) => {
    const label = document.createElement('span');
    label.textContent = name;
    label.dataset.planet = name.toLowerCase();
    labels.append(label);
    return { label, object, above: index % 2 === 1 };
  });
  const projected = new THREE.Vector3();
  let width = 1;
  let height = 1;
  let progress = 0;
  let frame = 0;
  let disposed = false;
  let layout: { x: number; y: number; radius: number };
  let wasExploring = false;

  function placeLabels() {
    for (const { label, object, above } of labeledBodies) {
      object.getWorldPosition(projected);
      projected.y += object.scale.y * (above ? 1 : -1) + (above ? 14 : -14);
      projected.project(camera);
      label.style.left = `${(projected.x + 1) * 50}%`;
      label.style.top = `${(1 - projected.y) * 50}%`;
    }
  }

  function render() {
    frame = 0;
    const { smoothstep, lerp, clamp } = THREE.MathUtils;
    const departure = smoothstep(progress, .025, .186);
    const arrival = smoothstep(progress, .065, .235);
    const flyby = smoothstep(progress, .365, .456);
    const pullback = smoothstep(progress, .443, .573);
    const approach = smoothstep(progress, .451, impactStart);
    const rivalFocus = smoothstep(progress, .458, .546) * (1 - smoothstep(progress, .565, .643));
    const contact = smoothstep(progress, .557, impactStart);
    const age = Math.min(1, (progress - impactStart) / (.939 - impactStart));
    const settle = smoothstep(age, .13, 1);
    const reform = smoothstep(age, 0, .68);
    const portrait = width / height < .83;
    const landing = portrait ? .42 : .315;
    system.visible = progress < .193;
    if (system.visible) arrange(width, height, progress * 2.6);
    system.position.set(-width * 1.19 * departure, height * .08 * departure, 0);
    const cameraPan = flyby * (1 - pullback);
    const tracking = pullback * (1 - settle);
    const shake = Math.sin(age * 34) * (age >= 0 ? Math.exp(-age * 21) : 0);
    const cameraX = width * (-.12 * cameraPan + (portrait ? .06 : .13) * tracking + .082 * rivalFocus) + shake * 13;
    const cameraY = height * (.035 * cameraPan - .025 * tracking) + shake * 9;
    camera.zoom = 1 + flyby * .94 * (1 - pullback) - (portrait ? .17 : .21) * tracking;
    camera.position.set(cameraX + width * (.16 * tracking + .09 * rivalFocus), cameraY + height * .12 * tracking, 1500);
    camera.lookAt(cameraX, cameraY, 0);
    camera.updateProjectionMatrix();
    stars.position.x = -width * progress * .11 + cameraX * .18;
    stars.position.y = cameraY * .25;

    const asteroidSize = Math.min(width * (portrait ? .302 : .192), height * .35, 390);
    const impactX = width * (portrait ? .07 : .115);
    const impactY = height * (portrait ? .01 : -.025);
    const namedX = width * (lerp(1.43, landing, arrival) - .5);
    const flybyX = lerp(namedX, width * .036, flyby);
    const crossingX = lerp(lerp(flybyX, width * -.235, pullback), impactX - asteroidSize * .76, contact);
    const crossingY = lerp(height * lerp(-.115, portrait ? .03 : -.018, arrival) * (1 - pullback), impactY + asteroidSize * .09, contact);
    asteroid.visible = progress >= .065;
    asteroid.position.set(
      lerp(crossingX, layout.x, settle) - asteroidSize * .22 * Math.sin(reform * Math.PI),
      lerp(crossingY, layout.y, settle) + asteroidSize * .10 * Math.sin(reform * Math.PI),
      asteroidSize * (.69 * cameraPan - .09 * contact * (1 - settle)),
    );
    asteroid.scale.setScalar(lerp(
      asteroidSize * lerp(lerp(.7, 1, arrival) + flyby * .10, .56, pullback),
      layout.radius * .168,
      reform,
    ));
    asteroid.rotation.set(
      lerp(.15, .05, arrival) + .22 * flyby + settle * .13,
      lerp(-.62, .09, arrival) - flyby * .26 + contact * .45 + settle * .90,
      lerp(.53, .14, arrival) - contact * .24 + settle * .39,
    );
    const heat = Math.exp(-Math.max(0, age) * 13) * smoothstep(age, 0, .05);
    primary.material.emissive.setRGB(heat * .54, heat * .13, heat * .055);

    incoming.visible = progress >= .46;
    incoming.scale.setScalar(lerp(asteroidSize * (lerp(.45, .66, approach) + rivalFocus * .31), layout.radius * .070, reform));
    incoming.position.set(
      lerp(lerp(width * .79, impactX + asteroidSize * .75, approach), layout.x + layout.radius * .54, settle),
      lerp(lerp(height * .085, impactY - asteroidSize * .19, approach), layout.y + layout.radius * .23, settle),
      asteroidSize * (.60 * (1 - approach) + .44 * rivalFocus + .05 * (1 - settle)),
    );
    incoming.rotation.set(.44 - approach * .86, -.79 + approach * 1.17 + settle * .31, -.47 + approach * .22);
    secondary.material.emissive.setRGB(heat * .32, heat * .095, heat * .050);

    impact.burst.position.set(impactX, impactY, asteroidSize * .67);
    impact.belt.position.set(lerp(impactX, layout.x, settle), lerp(impactY, layout.y, settle), 0);
    const explosionRadius = Math.min(width * (portrait ? .72 : .49), height * .74);
    impact.belt.scale.setScalar(lerp(explosionRadius, layout.radius, settle));
    const exploring = progress >= .945;
    if (wasExploring && !exploring) orbit.reset();
    wasExploring = exploring;
    const { yaw, pitch } = exploring ? orbit.step() : { yaw: 0, pitch: 0 };
    impact.belt.rotation.set(lerp(.10, -.98, settle) + pitch, .11 * settle, -settle * .19);
    impact.belt.rotateZ(1.8 * settle + yaw);
    impact.advance(age, explosionRadius);

    if (settle > 0) {
      // The surviving bodies settle into the same coordinates as the debris.
      impact.belt.localToWorld(projected.set(.54, -.07, .02));
      incoming.position.lerp(projected, settle);
      asteroid.rotation.y += yaw * settle;
    }
    renderer.render(scene, camera);

    if (system.visible) placeLabels();
    if (progress < .46) {
      asteroid.localToWorld(projected.set(.015, .045, .65)).project(camera);
      root.style.setProperty('--name-x', `${(projected.x + 1) * 50}%`);
      root.style.setProperty('--name-y', `${(1 - projected.y) * 50}%`);
      root.style.setProperty('--name-zoom', `${1 + cameraPan * .49}`);
    }
    if (exploring) orbit.placeMarkers(impact.belt, camera, host.getBoundingClientRect(), orbit.field.getBoundingClientRect());
    root.style.setProperty('--impact-light', clamp(heat * .20, 0, .2).toFixed(3));
  }

  function requestRender() {
    if (!frame && !disposed) frame = requestAnimationFrame(render);
  }

  function resize() {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    stars.scale.set(width * 1.2, height * 1.2, 1);
    renderer.setSize(width, height, false);
    const canvasBounds = host.getBoundingClientRect();
    const field = orbit.field.getBoundingClientRect();
    layout = {
      x: field.left - canvasBounds.left + field.width / 2 - width / 2,
      y: height / 2 - (field.top - canvasBounds.top + field.height / 2),
      radius: Math.min(field.width * .465, field.height * .89),
    };
    requestRender();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  observer.observe(orbit.field);
  canvas.addEventListener('webglcontextlost', onContextLost);
  resize();

  return {
    setProgress(value: number) {
      progress = value;
      requestRender();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) {
          geometries.add(object.geometry);
          materials.add(object.material as THREE.Material);
        }
        if (object instanceof THREE.InstancedMesh) object.dispose();
        if (object instanceof THREE.Sprite) materials.add(object.material);
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => {
        if ('map' in material && material.map instanceof THREE.Texture) material.map.dispose();
        material.dispose();
      });
      renderer.dispose();
      orbit.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      labels.replaceChildren();
      root.style.removeProperty('--name-x');
      root.style.removeProperty('--name-y');
      root.style.removeProperty('--name-zoom');
      root.style.removeProperty('--impact-light');
    },
  };
}
