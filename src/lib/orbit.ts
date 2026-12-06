import * as THREE from 'three';

const destinations = {
  discoveries: new THREE.Vector3(-.69, .54, .02),
  braket: new THREE.Vector3(.57, .63, .04),
  prabal: new THREE.Vector3(.67, -.49, .04),
  orqis: new THREE.Vector3(-.62, -.52, .03),
};

export function bindOrbit(root: HTMLElement, requestRender: () => void) {
  const field = root.querySelector<HTMLElement>('[data-orbit-field]')!;
  const markers = [...root.querySelectorAll<HTMLAnchorElement>('[data-marker]')];
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const projected = new THREE.Vector3();
  let yaw = 0;
  let pitch = 0;
  let targetYaw = 0;
  let targetPitch = 0;
  let drag: { id: number; x: number; y: number } | undefined;

  field.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest('a')) return;
    targetYaw = yaw;
    targetPitch = pitch;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    field.setPointerCapture(event.pointerId);
    root.classList.add('is-dragging');
  }, options);
  field.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    yaw += (event.clientX - drag.x) * .009;
    pitch = THREE.MathUtils.clamp(pitch + (event.clientY - drag.y) * .004, -.32, .32);
    targetYaw = yaw;
    targetPitch = pitch;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    requestRender();
  }, options);
  field.addEventListener('lostpointercapture', () => {
    drag = undefined;
    root.classList.remove('is-dragging');
  }, options);

  for (const marker of markers) {
    let start: Touch | undefined;
    marker.addEventListener('touchstart', (event) => {
      start = event.touches.length === 1 ? event.changedTouches[0] : undefined;
    }, options);
    marker.addEventListener('touchcancel', () => { start = undefined; }, options);
    marker.addEventListener('touchend', (event) => {
      const first = start;
      start = undefined;
      const end = event.changedTouches[0];
      if (!first || end?.identifier !== first.identifier) return;
      const distance = Math.hypot(end.clientX - first.clientX, end.clientY - first.clientY);
      if (distance > 10 || !marker.contains(document.elementFromPoint(end.clientX, end.clientY))) return;
      // Keep taps reliable after a canvas swipe when the browser suppresses its click.
      event.preventDefault();
      marker.click();
    }, { ...options, passive: false });
  }

  root.querySelectorAll<HTMLButtonElement>('[data-rotate]').forEach((button) => {
    button.addEventListener('click', () => {
      targetYaw += Number(button.dataset.rotate) * Math.PI / 4;
      requestRender();
    }, options);
  });
  root.querySelector('[data-orbit-reset]')?.addEventListener('click', () => {
    targetYaw = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2;
    targetPitch = 0;
    requestRender();
  }, options);

  return {
    field,
    step() {
      yaw += (targetYaw - yaw) * .19;
      pitch += (targetPitch - pitch) * .19;
      if (Math.abs(targetYaw - yaw) + Math.abs(targetPitch - pitch) > .001) requestRender();
      return { yaw, pitch };
    },
    reset() {
      targetYaw = yaw = targetPitch = pitch = 0;
    },
    placeMarkers(belt: THREE.Group, camera: THREE.Camera, canvasBounds: DOMRect, fieldBounds: DOMRect) {
      const boxes: { x: number; y: number; width: number }[] = [];
      for (const marker of markers) {
        projected.copy(destinations[marker.dataset.marker as keyof typeof destinations]);
        belt.localToWorld(projected).project(camera);
        const x = canvasBounds.left - fieldBounds.left + (projected.x + 1) * canvasBounds.width / 2;
        const y = canvasBounds.top - fieldBounds.top + (1 - projected.y) * canvasBounds.height / 2;
        const labelWidth = marker.offsetWidth;
        const pointsRight = x < fieldBounds.width / 2;
        const left = THREE.MathUtils.clamp(x - (pointsRight ? labelWidth - 12 : 12), 4, fieldBounds.width - labelWidth - 4);
        let top = THREE.MathUtils.clamp(y - 17, 4, fieldBounds.height - 38);
        const overlapping = boxes.filter((box) => left < box.x + box.width && left + labelWidth > box.x);
        for (const box of overlapping.sort((a, b) => a.y - b.y)) {
          if (Math.abs(top - box.y) < 33) top = box.y + 33;
        }
        if (top > fieldBounds.height - 38) {
          top = THREE.MathUtils.clamp(y - 17, 4, fieldBounds.height - 38);
          for (const box of overlapping.reverse()) {
            if (Math.abs(top - box.y) < 33) top = box.y - 33;
          }
        }
        boxes.push({ x: left, y: top, width: labelWidth });
        marker.style.setProperty('--marker-x', `${left}px`);
        marker.style.setProperty('--marker-y', `${top}px`);
        marker.classList.toggle('points-right', pointsRight);
      }
    },
    dispose() {
      listeners.abort();
      root.classList.remove('is-dragging');
    },
  };
}
