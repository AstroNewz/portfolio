import * as THREE from 'three';
import { seededRandom } from './space-geometry';

export const planets = [
  { name: 'Mercury', orbit: .13, angle: .75, size: .015, colors: [0x68524e, 0xc2a7a0], kind: 'rock' },
  { name: 'Venus', orbit: .218, angle: -.57, size: .025, colors: [0x986040, 0xffce8e], kind: 'bands' },
  { name: 'Earth', orbit: .315, angle: .46, size: .033, colors: [0x153b77, 0x318ece], kind: 'earth' },
  { name: 'Mars', orbit: .408, angle: -.54, size: .022, colors: [0x783a2f, 0xda8460], kind: 'rock' },
  { name: 'Jupiter', orbit: .52, angle: .25, size: .067, colors: [0x8e5949, 0xeed1ac], kind: 'bands' },
  { name: 'Saturn', orbit: .628, angle: -.31, size: .052, colors: [0xa08156, 0xf1d497], kind: 'bands' },
  { name: 'Uranus', orbit: .743, angle: .37, size: .032, colors: [0x557480, 0xa5d4d4], kind: 'bands' },
  { name: 'Neptune', orbit: .845, angle: -.23, size: .031, colors: [0x293f9a, 0x627de1], kind: 'bands' },
] as const;

export function surfaceTexture(colors: readonly [number, number], kind: string, seed: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(canvas.width, canvas.height);
  const random = seededRandom(seed);
  const convert = (color: number) => [(color >> 16) & 255, (color >> 8) & 255, color & 255];
  const dark = convert(colors[0]);
  const light = convert(colors[1]);
  const land = [108, 135, 90];
  const cloud = [224, 234, 245];
  for (let y = 0; y < canvas.height; y++) {
    const latitude = (y / canvas.height - .5) * Math.PI;
    const radial = Math.cos(latitude);
    const z = Math.sin(latitude);
    for (let x = 0; x < canvas.width; x++) {
      const longitude = x / canvas.width * Math.PI * 2;
      const a = Math.cos(longitude) * radial;
      const b = Math.sin(longitude) * radial;
      const grain = random() - .5;
      const terrain = Math.sin(a * 9 + b * 6) * Math.sin(b * 7 - z * 8)
        + Math.sin(a * 22 + z * 13) * Math.sin(b * 17 + z * 14) * .32
        + Math.sin(b * 43 - a * 39) * Math.cos(z * 38 + a * 17) * .12;
      const bands = Math.cos(latitude * 27 + Math.sin(longitude * 4) * .22 + terrain * .3)
        + Math.sin(latitude * 59 + terrain * .5) * .24;
      let ratio = kind === 'bands' ? .61 + bands * .26 + grain * .07 : .58 + terrain * .32 + grain * .13;
      if (kind === 'sun') ratio = .61 + terrain * .27 + Math.sin(a * 145 + b * 137 + z * 83) * .13 + grain * .30;
      const isLand = kind === 'earth' && terrain > .27;
      const isCloud = kind === 'earth' && (Math.abs(z) > .94 || bands + terrain * .5 > 1.08);
      const index = (y * canvas.width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        let value = THREE.MathUtils.lerp(dark[channel], light[channel], THREE.MathUtils.clamp(ratio, 0, 1));
        if (isLand) value = land[channel] * (.76 + terrain * .24);
        if (isCloud) value = THREE.MathUtils.lerp(value, cloud[channel], .7);
        image.data[index + channel] = value;
      }
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function makeSolarSystem() {
  const system = new THREE.Group();
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 40),
    new THREE.MeshBasicMaterial({ map: surfaceTexture([0xe47433, 0xffe2a8], 'sun', 418), toneMapped: false }),
  );
  const glowImage = document.createElement('canvas');
  glowImage.width = glowImage.height = 128;
  const glowContext = glowImage.getContext('2d')!;
  const gradient = glowContext.createRadialGradient(64, 64, 3, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255, 184, 97, .88)');
  gradient.addColorStop(.34, 'rgba(255, 147, 55, .58)');
  gradient.addColorStop(.52, 'rgba(219, 99, 46, .18)');
  gradient.addColorStop(1, 'rgba(106, 45, 32, 0)');
  glowContext.fillStyle = gradient;
  glowContext.fillRect(0, 0, 128, 128);
  const glowMap = new THREE.CanvasTexture(glowImage);
  glowMap.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  const light = new THREE.PointLight(0xffdfbd, 3, 0, 0);
  system.add(sun, glow, light);

  const circle = new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: 150 }, (_, index) => {
      const angle = Math.PI * 2 * index / 150;
      return new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
    }),
  );
  const sphere = new THREE.SphereGeometry(1, 40, 28);
  const bodies = planets.map((planet, index) => {
    const body = new THREE.Group();
    const mesh = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({
      map: surfaceTexture(planet.colors, planet.kind, 701 + index * 187),
      roughness: .93,
    }));
    body.add(mesh);
    if (planet.name === 'Saturn') {
      const rings = new THREE.Group();
      for (const [inner, outer, color, opacity] of [
        [1.28, 1.50, 0xcbb187, .48], [1.50, 1.68, 0xe3c794, .78], [1.72, 1.91, 0xd8bf89, .89],
        [1.93, 2.08, 0xa68a6c, .73], [2.1, 2.18, 0xdec492, .64],
      ]) {
        rings.add(new THREE.Mesh(new THREE.RingGeometry(inner, outer, 96), new THREE.MeshBasicMaterial({
          color, opacity, transparent: true, side: THREE.DoubleSide, depthWrite: false,
        })));
      }
      rings.rotation.set(.94, .12, -.43);
      body.add(rings);
    }
    const orbit = new THREE.LineLoop(circle, new THREE.LineBasicMaterial({
      color: index % 3 === 0 ? 0x846759 : 0x545365,
      transparent: true,
      opacity: index < 4 ? .54 : .47,
    }));
    system.add(orbit, body);
    return { ...planet, body, mesh, orbitLine: orbit };
  });

  function arrange(width: number, height: number, progress: number) {
    const portrait = width / height < .83;
    const unit = Math.min(height, width * (portrait ? 1.32 : .87));
    const sunX = width * -.36;
    const sunY = height * (portrait ? -.015 : -.035);
    const sunRadius = unit * (portrait ? .109 : .123);
    const angle = -.105;
    const flat = portrait ? .73 : .37;
    sun.position.set(sunX, sunY, 0);
    sun.scale.setScalar(sunRadius);
    glow.position.set(sunX, sunY, -sunRadius * 1.16);
    glow.scale.set(sunRadius * 5.1, sunRadius * 5.1, 1);
    light.position.set(sunX - width * .095, sunY + height * .12, unit * .55);

    for (const planet of bodies) {
      const distance = width * planet.orbit;
      const phase = planet.angle + progress * (.24 - planet.orbit * .17);
      const x = Math.cos(phase) * distance;
      const y = Math.sin(phase) * distance * flat;
      planet.orbitLine.position.set(sunX, sunY, -unit * .12);
      planet.orbitLine.scale.set(distance, distance * flat, 1);
      planet.orbitLine.rotation.z = angle;
      planet.body.position.set(
        sunX + x * Math.cos(angle) - y * Math.sin(angle),
        sunY + x * Math.sin(angle) + y * Math.cos(angle),
        Math.sin(phase) * distance * .18,
      );
      planet.body.scale.setScalar(unit * planet.size);
      planet.mesh.rotation.y = .26 + planet.orbit * 3 + progress * .53;
    }
  }
  return { system, sun, bodies, arrange };
}
