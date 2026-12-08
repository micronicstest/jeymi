const hero = document.querySelector(".hero-scene");
const canvas = hero.querySelector(".hero-canvas");
const copy = hero.querySelector(".hero-copy");
const header = document.querySelector(".site-header");
const progress = document.querySelector(".scroll-progress");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

function updateProgress() {
  const page = document.scrollingElement;
  const max = Math.max(1, page.scrollHeight - page.clientHeight);
  progress.style.setProperty("--scroll-progress", Math.min(1, Math.max(0, page.scrollTop / max)));
}

function setupReveals(gsap, ScrollTrigger) {
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", context => {
    const targets = gsap.utils.toArray("[data-reveal], #featured-grid .product-card")
      .filter(item => item.getBoundingClientRect().top > window.innerHeight);
    if (!targets.length) return;
    targets.forEach(item => item.classList.add("scroll-reveal"));
    gsap.set(targets, { "--reveal-opacity": 0, "--reveal-y": "16px" });
    context.add("showBatch", batch => {
      gsap.to(batch, {
        "--reveal-opacity": 1, "--reveal-y": "0px", duration: .55, ease: "power2.out", stagger: .08
      });
    });
    ScrollTrigger.batch(targets, { start: "top bottom", once: true, onEnter: context.showBatch });
  });
}

function findObject(model, name) {
  // GLTFLoader elimina los espacios y añade sufijos a los nombres repetidos.
  const normalized = name.replaceAll(" ", "_");
  const exact = model.getObjectByName(name) ?? model.getObjectByName(normalized);
  if (exact) return exact;
  const prefix = new RegExp("^" + normalized + (/\d$/.test(normalized) ? "(?!\\d)" : ""));
  let match;
  model.traverse(object => {
    if (prefix.test(object.name.replaceAll(" ", "_")) &&
        (!match || (match.isMesh && !object.isMesh))) match = object;
  });
  return match;
}

function sceneObject(model, name) {
  const object = findObject(model, name);
  if (!object) throw new Error("Nodo glTF faltante: " + name);
  return {
    object,
    position: object.position.clone(),
    rotation: object.rotation.clone()
  };
}

function setupParallax(gsap, container, timeline, requestRender) {
  const { object, rotation } = container;
  let tiltX = 0;
  let tiltZ = 0;

  function move(event) {
    if (!finePointer.matches || event.pointerType === "touch") return;
    const rect = hero.getBoundingClientRect();
    tiltX = (.5 - (event.clientY - rect.top) / rect.height) * .12;
    tiltZ = ((event.clientX - rect.left) / rect.width - .5) * .08;
  }

  function reset() {
    tiltX = 0;
    tiltZ = 0;
  }

  function tick(time, delta) {
    if (document.hidden || !timeline.scrollTrigger.isActive) return;
    const x = rotation.x + tiltX - object.rotation.x;
    const z = rotation.z + tiltZ - object.rotation.z;
    if (Math.abs(x) + Math.abs(z) < .0001) return;
    const step = 1 - Math.exp(-delta / 110);
    object.rotation.x += x * step;
    object.rotation.z += z * step;
    requestRender();
  }

  hero.addEventListener("pointermove", move);
  hero.addEventListener("pointerleave", reset);
  finePointer.addEventListener("change", reset);
  gsap.ticker.add(tick);
  return () => {
    hero.removeEventListener("pointermove", move);
    hero.removeEventListener("pointerleave", reset);
    finePointer.removeEventListener("change", reset);
    gsap.ticker.remove(tick);
  };
}

function buildTimeline(gsap, requestRender, { container, left, right, boxes, opening }, { desktop, zoom, applyZoom, exitX }) {
  const render = () => {
    if (opening) opening.visible = Math.abs(left.object.rotation.y - left.rotation.y) > .001;
    requestRender();
  };
  const timeline = gsap.timeline({
    defaults: { ease: "power2.inOut" },
    onUpdate: render,
    scrollTrigger: {
      trigger: hero,
      start: () => "top " + header.offsetHeight + "px",
      end: desktop ? "+=200%" : "+=65%",
      pin: desktop,
      scrub: desktop ? 1 : .4,
      refreshPriority: 1,
      onToggle(self) {
        if (self.isActive) return;
        container.object.rotation.x = container.rotation.x;
        container.object.rotation.z = container.rotation.z;
        render();
      }
    }
  });

  timeline
    .to(container.object.rotation, { y: container.rotation.y - .4, duration: 1 }, 0)
    .to(zoom, { value: 1.06, duration: 1, onUpdate: applyZoom }, 0)
    .to(left.object.rotation, { y: left.rotation.y - 1.9, duration: .9 }, 1)
    .to(right.object.rotation, { y: right.rotation.y + 1.9, duration: .9 }, 1)
    .to(zoom, { value: zoom.open, duration: .9, onUpdate: applyZoom }, 1);

  // Las cajas interiores cruzan el umbral por +X antes de separarse.
  const boxEndX = desktop ? [330, 300] : [245, 225];
  boxes.slice(6).forEach(({ object, position, rotation }, index) => {
    const start = 1.9 + index * .16;
    timeline
      .to(object.position, { x: exitX, duration: .65, ease: "power1.in" }, start)
      .to(object.position, {
        x: boxEndX[index],
        y: position.y + 16,
        z: position.z + (index === 0 ? 25 : -20),
        duration: .62,
        ease: "power1.out"
      }, start + .65)
      .to(object.rotation, { y: rotation.y + (index === 0 ? .2 : -.2), duration: .62 }, start + .65);
  });

  boxes.slice(0, 6).forEach(({ object, position, rotation }, index) => {
    const direction = index % 2 === 0 ? 1 : -1;
    const start = 2.14 + index * .09;
    timeline
      .to(object.position, {
        x: position.x + 18 + index * 6,
        y: position.y + 30 + index * 5,
        z: position.z + direction * (18 + index * 4),
        duration: .73
      }, start)
      .to(object.rotation, { x: rotation.x + direction * .16, y: rotation.y + direction * .24, duration: .73 }, start);
  });

  return timeline
    .to(hero, { "--hero-copy-opacity": 0, duration: .65 }, 3.4)
    .set(copy, { pointerEvents: "none" });
}

function prepareModel(THREE, model) {
  const materials = {
    paint: new THREE.MeshStandardMaterial({ color: 0xc71317, roughness: .48, metalness: .2 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x8e1519, roughness: .53, metalness: .27 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x9b9da0, roughness: .37, metalness: .65 }),
    logo: new THREE.MeshBasicMaterial({ color: 0xe10600, side: THREE.DoubleSide }),
    carton: new THREE.MeshStandardMaterial({ color: 0xc58d54, roughness: .88 }),
    tape: new THREE.MeshStandardMaterial({ color: 0xe5b780, roughness: .65 }),
    interior: new THREE.MeshStandardMaterial({ color: 0x351b19, roughness: .95 })
  };

  const exportedMaterials = new Set();
  const exportedLights = [];
  model.traverse(object => {
    if (object.isLight) exportedLights.push(object);
    if (!object.isMesh) return;
    exportedMaterials.add(object.material);
    const name = object.name.replaceAll("_", " ");
    let finish = materials.paint;
    if (name.includes("Logo")) finish = materials.logo;
    else if (name.includes("Opening")) finish = materials.interior;
    else if (name.includes("Rail") || name.includes("Post")) finish = materials.trim;
    else if (name.includes("Bar") || name.includes("Handle")) finish = materials.steel;
    else if (name.includes("Carton")) finish = materials.carton;
    else if (name.includes("Tape")) finish = materials.tape;
    object.material = finish;
    object.castShadow = finish !== materials.logo;
    object.receiveShadow = finish !== materials.logo;
  });
  exportedLights.forEach(light => light.removeFromParent());
  exportedMaterials.forEach(material => material.dispose());

  const body = findObject(model, "Container Body");
  const opening = findObject(model, "Container Opening");
  if (body?.isMesh) {
    // El bloque exportado taparía las cajas. Usa sus medidas para formar el interior.
    body.geometry.computeBoundingBox();
    const size = body.geometry.boundingBox.getSize(new THREE.Vector3());
    const center = body.geometry.boundingBox.getCenter(new THREE.Vector3());
    const thickness = 2;
    const shell = new THREE.Group();
    shell.position.copy(body.position);
    shell.quaternion.copy(body.quaternion);
    shell.scale.copy(body.scale);
    function panel(width, height, depth, x, y, z, material) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
      mesh.position.copy(center).add(new THREE.Vector3(x, y, z));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      shell.add(mesh);
    }
    for (const side of [-1, 1]) {
      const finishes = Array(6).fill(materials.paint);
      finishes[side < 0 ? 4 : 5] = materials.interior;
      panel(size.x, size.y, thickness, 0, 0, side * (size.z - thickness) / 2, finishes);
    }
    panel(size.x, thickness, size.z - 2 * thickness, 0, (thickness - size.y) / 2, 0, materials.trim);
    panel(thickness, size.y, size.z, (thickness - size.x) / 2, 0, 0, materials.paint);
    if (opening) {
      opening.position.x = body.position.x + body.geometry.boundingBox.min.x + thickness + 1;
    }
    body.parent.add(shell);
    body.removeFromParent();
    body.geometry.dispose();
  }
  // El logo del costado queda bajo el texto del hero: se sube al techo como letrero.
  const roofTop = 61.5;
  const logo = findObject(model, "Container Logo");
  const logoSub = findObject(model, "Container Logo Sub");
  if (logoSub) {
    logoSub.position.set(0, roofTop + 4, -.65);
    logoSub.material = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  }
  if (logo) logo.position.set(0, roofTop + 15.5, -.65);
  const oversizedPost = findObject(model, "Container Post 3");
  const matchingPost = findObject(model, "Container Post 2");
  if (oversizedPost?.isMesh && matchingPost?.isMesh) {
    oversizedPost.geometry.dispose();
    oversizedPost.geometry = matchingPost.geometry;
  }
  return opening;
}

function disposeMeshes(root) {
  const geometries = new Set();
  const materials = new Set();
  root.traverse(object => {
    if (!object.isMesh) return;
    geometries.add(object.geometry);
    for (const material of [object.material].flat()) materials.add(material);
  });
  geometries.forEach(geometry => geometry.dispose());
  materials.forEach(material => material.dispose());
}

function frameContainer(THREE, camera, bounds) {
  const target = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3()).length();
  const direction = new THREE.Vector3(.72, .20, 1).normalize();
  camera.position.copy(target).addScaledVector(direction, size * 2.1);
  camera.lookAt(target);
  camera.updateMatrixWorld();

  const corners = [];
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) corners.push(new THREE.Vector3(x, y, z));
    }
  }
  const projected = new THREE.Box3().setFromPoints(corners.map(point => point.project(camera)));
  const center = projected.getCenter(new THREE.Vector3());
  const span = projected.getSize(new THREE.Vector3());

  return (width, height, desktop, zoom) => {
    camera.clearViewOffset();
    camera.aspect = width / height;
    camera.zoom = Math.min((desktop ? 1.46 : 1.94) * camera.aspect / span.x, 1.47 / span.y) * zoom;
    const lookAhead = Math.max(0, 1 - zoom);
    const centerX = center.x * camera.zoom / camera.aspect + (desktop ? .2 : lookAhead * .85);
    const centerY = center.y * camera.zoom;
    const verticalOffset = desktop ? .12 - lookAhead * .4 : .33;
    camera.setViewOffset(width, height, centerX * width / 2,
      -(centerY + verticalOffset) * height / 2, width, height);
  };
}

async function setupScene(gsap, ScrollTrigger) {
  let renderer;
  let scene;
  let camera;
  let environment;
  let light;
  let media;
  let observer;
  let visible = false;
  let frame = 0;
  const loading = new AbortController();
  const nextSection = hero.nextElementSibling;

  function refreshLayout(change) {
    const top = nextSection.getBoundingClientRect().top;
    change();
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    if (top < header.offsetHeight) {
      window.scrollBy({ top: nextSection.getBoundingClientRect().top - top, behavior: "instant" });
      ScrollTrigger.update();
    }
  }

  function requestRender() {
    if (!visible || document.hidden || frame || loading.signal.aborted) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (visible && !document.hidden) renderer.render(scene, camera);
    });
  }

  function syncPlayback() {
    if (visible && !document.hidden) requestRender();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function dispose() {
    if (loading.signal.aborted) return;
    loading.abort();
    observer?.disconnect();
    document.removeEventListener("visibilitychange", syncPlayback);
    canvas.removeEventListener("webglcontextlost", showFallback);
    window.removeEventListener("pagehide", pageHide);
    cancelAnimationFrame(frame);
    media?.revert();
    hero.classList.remove("is-three-ready");
    if (scene) disposeMeshes(scene);
    environment?.dispose();
    light?.shadow.dispose();
    renderer?.dispose();
  }

  function pageHide(event) {
    dispose();
    if (event.persisted) {
      window.addEventListener("pageshow", () => void setupScene(gsap, ScrollTrigger), { once: true });
    }
  }

  function showFallback(event) {
    event?.preventDefault?.();
    if (hero.classList.contains("is-three-ready")) refreshLayout(dispose);
    else dispose();
    if (event instanceof Error) console.warn("No se pudo cargar el hero 3D.", event);
  }

  window.addEventListener("pagehide", pageHide);
  try {
    const [THREE, { GLTFLoader }, { RoomEnvironment }] = await Promise.all([
      import("three"), import("three/addons/loaders/GLTFLoader.js"),
      import("three/addons/environments/RoomEnvironment.js")
    ]);
    if (loading.signal.aborted) return;
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvas.addEventListener("webglcontextlost", showFallback);

    const response = await fetch(new URL("./jeymi_contenedor_hero.gltf", import.meta.url), {
      signal: AbortSignal.any([loading.signal, AbortSignal.timeout(15000)])
    });
    if (!response.ok) throw new Error("glTF: HTTP " + response.status);
    const { scene: model } = await new GLTFLoader().parseAsync(await response.text(), "");
    if (loading.signal.aborted) {
      disposeMeshes(model);
      return;
    }

    scene = new THREE.Scene();
    scene.add(model);
    const opening = prepareModel(THREE, model);
    const container = sceneObject(model, "Container");
    const left = sceneObject(model, "Door Pivot L");
    const right = sceneObject(model, "Door Pivot R");
    const boxes = Array.from({ length: 8 }, (_, index) => sceneObject(model, "Box " + (index + 1)));
    // Los pivotes y las cajas interiores comparten el giro del contenedor.
    boxes.slice(6).forEach(box => {
      container.object.attach(box.object);
      box.position.copy(box.object.position);
      box.rotation.copy(box.object.rotation);
    });
    if (opening) opening.visible = false;

    const bounds = new THREE.Box3().setFromObject(container.object);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30),
      new THREE.ShadowMaterial({ color: 0x452b26, opacity: .15 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = bounds.min.y - .015;
    ground.receiveShadow = true;
    scene.add(ground, new THREE.HemisphereLight(0xfff5ee, 0xb3a29b, 1.15));

    light = new THREE.DirectionalLight(0xfff4e8, 2.1);
    light.position.set(3, 7, 5);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    Object.assign(light.shadow.camera, { left: -5, right: 5, top: 4, bottom: -4, near: .1, far: 18 });
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.normalBias = .015;
    scene.add(light);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    try {
      environment = pmrem.fromScene(room, .04);
      scene.environment = environment.texture;
    } finally {
      room.dispose();
      pmrem.dispose();
    }

    camera = new THREE.PerspectiveCamera(36, 1, .05, 50);
    const applyFraming = frameContainer(THREE, camera, bounds);
    media = gsap.matchMedia();
    refreshLayout(() => {
      hero.classList.add("is-three-ready");
      media.add({
        desktop: "(min-width: 768px)",
        mobile: "(width < 768px)",
        reduced: "(prefers-reduced-motion: reduce)"
      }, ({ conditions: { desktop, reduced } }) => {
        const framedBoxes = boxes.map((box, index) => {
          if (index >= 6) return box;
          const position = box.position.clone();
          position.x -= desktop ? 15 : 65;
          position.z = desktop ? position.z + 10 : Math.max(105, position.z + 76);
          return { ...box, position };
        });
        for (const { object, position, rotation } of [container, left, right, ...framedBoxes]) {
          object.position.copy(position);
          object.rotation.copy(rotation);
        }

        const open = desktop ? .74 : .64;
        const zoom = { value: reduced ? open : 1, open };
        let width;
        let height;
        function applyZoom() {
          applyFraming(width, height, desktop, zoom.value);
          requestRender();
        }
        function resize() {
          width = canvas.clientWidth;
          height = canvas.clientHeight;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          renderer.setSize(width, height, false);
          applyZoom();
        }
        window.addEventListener("resize", resize);
        resize();
        if (opening) opening.visible = reduced;
        let removeParallax;
        if (reduced) {
          left.object.rotation.y = left.rotation.y - 1.9;
          right.object.rotation.y = right.rotation.y + 1.9;
        } else {
          const exitX = desktop ? 265 : 215;
          const timeline = buildTimeline(gsap, requestRender, { container, left, right, boxes: framedBoxes, opening },
            { desktop, zoom, applyZoom, exitX });
          if (desktop) removeParallax = setupParallax(gsap, container, timeline, requestRender);
        }
        requestRender();
        return () => {
          window.removeEventListener("resize", resize);
          removeParallax?.();
        };
      });
    });

    observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(hero);
    document.addEventListener("visibilitychange", syncPlayback);
  } catch (error) {
    if (!loading.signal.aborted) showFallback(error);
  }
}


async function init() {
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  window.addEventListener("load", updateProgress, { once: true });
  const syncVisibility = () => document.documentElement.classList.toggle("tab-hidden", document.hidden);
  document.addEventListener("visibilitychange", syncVisibility);
  updateProgress();
  syncVisibility();

  let gsap;
  let ScrollTrigger;
  try {
    const [core, plugin] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
    gsap = core.gsap;
    ScrollTrigger = plugin.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
  } catch {
    return;
  }

  function syncTicker() {
    if (document.hidden) gsap.ticker.sleep();
    else {
      gsap.ticker.wake();
      ScrollTrigger.update();
    }
  }

  ScrollTrigger.addEventListener("refresh", updateProgress);
  document.addEventListener("visibilitychange", syncTicker);
  setupReveals(gsap, ScrollTrigger);
  syncTicker();
  await setupScene(gsap, ScrollTrigger);
  syncTicker();
}

void init();
