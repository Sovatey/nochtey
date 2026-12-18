/**
 * main.js - Application Entry Point & Orchestrator
 */

(function () {
  'use strict';

  // 1. Container, Scene & Camera Setup
  const container = document.getElementById('canvas-container');
  const cover = document.getElementById('wedding-cover');
  const scene = new THREE.Scene();

  const initialWidth = container.clientWidth || window.innerWidth;
  const initialHeight = container.clientHeight || window.innerHeight;

  const initialDistance = getResponsiveCameraDistance(container);
  const camera = new THREE.PerspectiveCamera(
    60,
    initialWidth / initialHeight,
    0.1,
    3000
  );
  camera.position.set(0, 0, initialDistance);

  // 2. WebGL Renderer sized to Mobile Frame Container
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
    alpha: true
  });
  renderer.setSize(initialWidth, initialHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NoToneMapping;
  container.appendChild(renderer.domElement);

  // 3. Initialize Modular Components
  const heart = createHeartSystem(renderer, initialDistance);
  scene.add(heart.mesh);

  // Position heart slightly upward for balanced aesthetic composition
  const HEART_UP_OFFSET_RATIO = 0.105;
  function updateHeartVerticalPosition() {
    const vFov = (camera.fov * Math.PI) / 180;
    const totalHeightUnits = 2 * Math.tan(vFov / 2) * camera.position.z;
    heart.mesh.position.y = totalHeightUnits * HEART_UP_OFFSET_RATIO;
  }
  updateHeartVerticalPosition();

  const calligraphy = createCalligraphy(heart.mesh);
  const rosePetals = typeof createRosePetals === 'function' ? createRosePetals(scene, camera) : null;

  // 4. Animation Loop
  const clock = new THREE.Clock();
  let lastTime = 0;
  let frameId;
  let petalsOnly = false;

  function animate() {
    if (cover.hidden && !petalsOnly) return;

    frameId = requestAnimationFrame(animate);

    const elapsedTime = clock.getElapsedTime();
    const dt = Math.min(elapsedTime - lastTime, 0.05) || 0.016;
    lastTime = elapsedTime;

    if (!petalsOnly) {
      const morphProgress = Math.min(elapsedTime / CONFIG.TIMELINE.HEART_FORM_END, 1);
      heart.update(elapsedTime, morphProgress);
      calligraphy.update(elapsedTime);

      // Autonomous gentle 3D scene sway for organic depth
      heart.mesh.rotation.y = Math.sin(elapsedTime * 0.08) * 0.09;
      heart.mesh.rotation.x = Math.cos(elapsedTime * 0.06) * 0.038;
    }

    if (rosePetals) {
      rosePetals.update(dt, elapsedTime);
    }

    renderer.render(scene, camera);
  }

  // 5. Responsive Resize & Orientation Handler
  function handleResize() {
    if (cover.hidden && !petalsOnly) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const targetDistance = getResponsiveCameraDistance(container);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    camera.position.set(0, 0, targetDistance);

    updateHeartVerticalPosition();

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const pixelRatio = renderer.getPixelRatio();
    const pointScale = 280.0 * (targetDistance / CONFIG.BASE_DESKTOP_DISTANCE);

    heart.updateScale(pointScale, pixelRatio);
    if (rosePetals) {
      rosePetals.handleResize();
    }
  }

  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => {
    setTimeout(handleResize, 120);
  });

  // Reuse the cover canvas after playback, without the heart or its lettering.
  const reveal = document.getElementById('invitation-reveal');
  reveal.addEventListener('invitation-revealed', () => {
    if (!rosePetals) return;
    cancelAnimationFrame(frameId);
    petalsOnly = true;
    rosePetals.reduceInvitationCount();
    heart.mesh.visible = false;
    reveal.prepend(renderer.domElement);
    handleResize();
    animate();
  }, { once: true });

  // Start Animation
  animate();
})();
