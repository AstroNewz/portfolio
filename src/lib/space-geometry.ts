import * as THREE from 'three';

export function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function rockyGeometry(detail: number, random: () => number) {
  const geometry = new THREE.IcosahedronGeometry(1, detail);
  const positions = geometry.getAttribute('position');
  const outcrop = new THREE.Vector3(0.72, 0.29, -0.54).normalize();
  const pit = new THREE.Vector3(-0.3, 0.67, 0.68).normalize();
  const point = new THREE.Vector3();
  const grain = new Map<string, number>();
  const grainSize = detail > 12 ? 0.034 : detail > 1 ? 0.14 : 0.32;

  for (let index = 0; index < positions.count; index++) {
    point.fromBufferAttribute(positions, index);
    const key = [point.x, point.y, point.z].map((axis) => Math.round(axis * 10000)).join(',');
    if (!grain.has(key)) grain.set(key, random());
    const texture = (grain.get(key)! - 0.5) * grainSize;
    const radius = 1 + texture
      + 0.12 * Math.sin(point.x * 9 + point.z * 2) * Math.sin(point.y * 7)
      + 0.22 * Math.pow(Math.max(0, point.dot(outcrop)), 5)
      - 0.21 * Math.pow(Math.max(0, point.dot(pit)), 17);
    positions.setXYZ(index, point.x * radius, point.y * radius, point.z * radius);
  }
  geometry.computeVertexNormals();
  return geometry;
}
