import * as THREE from 'three';
import { rockyGeometry, seededRandom } from './space-geometry';

export const impactStart = .675;

function radialTexture(stops: [number, string][]) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function radiantSprite(stops: [number, string][]) {
  return new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture(stops), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
}

export function makeImpact() {
  const random = seededRandom(3985);
  const effects = new THREE.Group();
  const belt = new THREE.Group();
  const burst = new THREE.Group();
  const flash = radiantSprite([
    [0, '#fff6d7'], [.07, '#fff0c9'], [.19, '#ffc987eb'], [.35, '#ff884d98'], [.64, '#a6444328'], [1, '#683b4a00'],
  ]);
  const gas = radiantSprite([
    [0, '#e5997a7a'], [.19, '#c974666c'], [.45, '#8a586949'], [.72, '#6f455323'], [1, '#61314000'],
  ]);
  gas.material.depthTest = false;
  const flare = radiantSprite([
    [0, '#fff2d4'], [.1, '#ffd8aebc'], [.43, '#f09b665f'], [1, '#d5845300'],
  ]);
  const impactLight = new THREE.PointLight(0xffb36e, 0, 0, 0);
  const shockMaterial = new THREE.MeshBasicMaterial({
    color: 0xffbd84, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const shock = new THREE.Mesh(new THREE.RingGeometry(.984, 1, 128), shockMaterial);
  shock.rotation.set(-.34, .15, .1);
  burst.add(shock, gas, flash, flare, impactLight);
  effects.add(belt, burst);

  const ringPath = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 140 }, (_, index) => {
    const angle = index / 140 * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
  }));
  const rings = [.46, .61, .73, .88, .99].map((radius, index) => {
    const material = new THREE.LineBasicMaterial({
      color: index === 3 ? 0xbd8265 : 0x7b626f, transparent: true, depthWrite: false,
    });
    const ring = new THREE.LineLoop(ringPath, material);
    ring.scale.setScalar(radius);
    belt.add(ring);
    return ring;
  });

  function trajectory() {
    const angle = random() * Math.PI * 2;
    const launch = random() * Math.PI * 2;
    const spread = .62 + random() * 1.03;
    return {
      angle,
      radius: .32 + Math.pow(random(), .56) * .69,
      orbitZ: (random() - .5) * .12,
      launchX: Math.cos(launch) * spread,
      launchY: Math.sin(launch) * spread,
      launchZ: (random() - .5) * 1.25,
      spin: .8 + random() * .75,
      speed: .8 + random() * .48,
    };
  }

  const stoneMaterial = new THREE.MeshStandardMaterial({ roughness: .94, flatShading: true });
  const shades = [0x635058, 0x957465, 0x9d684d, 0xc99b80, 0x6b596c, 0x826453, 0x523a35];
  const color = new THREE.Color();
  const batches = Array.from({ length: 3 }, () => {
    const rocks = new THREE.InstancedMesh(rockyGeometry(0, random), stoneMaterial, 90);
    rocks.frustumCulled = false;
    const elements = Array.from({ length: rocks.count }, (_, index) => {
      rocks.setColorAt(index, color.setHex(shades[Math.floor(random() * shades.length)]));
      return {
        ...trajectory(),
        size: .0055 + Math.pow(random(), 5) * .046,
        shape: .60 + random() * .8,
        roll: random() * Math.PI * 2,
      };
    });
    belt.add(rocks);
    return { rocks, elements };
  });
  const dust = Array.from({ length: 660 }, trajectory);
  const dustPositions = new Float32Array(dust.length * 3);
  const dustColors = new Float32Array(dustPositions.length);
  dust.forEach((_, index) => {
    color.setHex(shades[index % shades.length]).lerp(new THREE.Color(0xffad72), .61);
    color.toArray(dustColors, index * 3);
  });
  const dustGeometry = new THREE.BufferGeometry();
  const dustAttribute = new THREE.BufferAttribute(dustPositions, 3);
  dustGeometry.setAttribute('position', dustAttribute);
  dustGeometry.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
  const dustMaterial = new THREE.PointsMaterial({
    vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: false, size: 2,
    blending: THREE.AdditiveBlending,
  });
  const dustCloud = new THREE.Points(dustGeometry, dustMaterial);
  dustCloud.frustumCulled = false;
  belt.add(dustCloud);

  const streaks = Array.from({ length: 36 }, trajectory);
  const streakPositions = new Float32Array(streaks.length * 6);
  const streakGeometry = new THREE.BufferGeometry();
  const streakAttribute = new THREE.BufferAttribute(streakPositions, 3);
  streakGeometry.setAttribute('position', streakAttribute);
  const streakMaterial = new THREE.LineBasicMaterial({ color: 0xffb481, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const trails = new THREE.LineSegments(streakGeometry, streakMaterial);
  trails.frustumCulled = false;
  burst.add(trails);

  const part = new THREE.Object3D();
  const point = new THREE.Vector3();
  const { lerp, smoothstep } = THREE.MathUtils;
  const cool = new THREE.Color(0x000000);
  const hot = new THREE.Color(0xd06132);
  let previousAge = -1;

  function advance(age: number, radius: number) {
    effects.visible = age >= 0;
    if (!effects.visible) return;
    const bloom = smoothstep(age, 0, .042) * (1 - smoothstep(age, .065, .37));
    const travel = .026 + (1 - Math.exp(-age * 10.4)) * .91;
    const settle = smoothstep(age, .16, 1);
    const halo = smoothstep(age, .011, .12) * (1 - smoothstep(age, .22, .79));
    const wave = smoothstep(age, .017, .105) * (1 - smoothstep(age, .118, .49));
    flash.material.opacity = bloom;
    flash.scale.setScalar(radius * lerp(.86, 1.75, age));
    flare.material.opacity = bloom * .66;
    flare.scale.set(radius * lerp(.4, 3.4, smoothstep(age, 0, .24)), radius * .145, 1);
    gas.material.opacity = halo * .68;
    gas.scale.set(radius * lerp(.55, 2.9, age), radius * lerp(.33, 1.68, age), 1);
    shock.material.opacity = wave * .64;
    shock.scale.setScalar(radius * lerp(.10, 1.69, smoothstep(age, 0, .61)));
    impactLight.intensity = bloom * 7.5;
    impactLight.position.z = radius * .23;
    trails.visible = age < .57;
    streakMaterial.opacity = smoothstep(age, .008, .09) * (1 - smoothstep(age, .14, .56)) * .63;
    dustMaterial.opacity = lerp(.91, .53, settle);
    dustMaterial.size = lerp(2.65, 1.57, settle);
    stoneMaterial.emissive.copy(cool).lerp(hot, (1 - smoothstep(age, .14, .78)) * .44);
    rings.forEach((ring, index) => { ring.material.opacity = smoothstep(age, .47 + index * .03, 1) * (index === 3 ? .70 : .39); });
    if (age === previousAge) return;
    previousAge = age;

    function position(element: ReturnType<typeof trajectory>) {
      const orbitAngle = element.angle - (1 - settle) * element.spin * 1.9;
      point.set(
        lerp(element.launchX * travel * element.speed, Math.cos(orbitAngle) * element.radius, settle),
        lerp(element.launchY * travel * element.speed, Math.sin(orbitAngle) * element.radius, settle),
        lerp(element.launchZ * travel, element.orbitZ, settle),
      );
    }

    for (const { rocks, elements } of batches) {
      elements.forEach((element, index) => {
        position(element);
        part.position.copy(point);
        part.rotation.set(element.roll + age * 4.4, element.roll * .46 - age * 5.1, element.angle - age * 2.6);
        const size = element.size * lerp(.27, 1, smoothstep(age, 0, .14));
        part.scale.set(size * element.shape, size, size * .73);
        part.updateMatrix();
        rocks.setMatrixAt(index, part.matrix);
      });
      rocks.instanceMatrix.needsUpdate = true;
    }
    dust.forEach((element, index) => {
      position(element);
      point.toArray(dustPositions, index * 3);
    });
    dustAttribute.needsUpdate = true;
    if (trails.visible) {
      streaks.forEach((element, index) => {
        const head = travel * element.speed * radius;
        const tail = head * lerp(.19, .83, age);
        streakPositions.set([element.launchX * tail, element.launchY * tail, element.launchZ * tail, element.launchX * head, element.launchY * head, element.launchZ * head], index * 6);
      });
      streakAttribute.needsUpdate = true;
    }
  }

  return { effects, belt, burst, advance };
}
