import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js";

const container = document.getElementById("scene-container");
document.getElementById("loading").style.display = "none";

const scene = new THREE.Scene();
scene.background = new THREE.Color("#dceef0");

const camera = new THREE.PerspectiveCamera(
  55,
  container.clientWidth / container.clientHeight,
  0.1,
  1000
);
camera.position.set(9, 9, 12);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0, 0);

scene.add(new THREE.HemisphereLight(0xffffff, 0x71836b, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(8, 15, 10);
sunlight.castShadow = true;
scene.add(sunlight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  new THREE.MeshStandardMaterial({ color: "#e9e5d8" })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.08;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(30, 30, "#78947c", "#c4d3c4");
scene.add(grid);

let currentFloor = 0;
let selected = null;
let objects = [];
let gridVisible = true;
let walkMode = false;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const intersection = new THREE.Vector3();
let dragging = false;

function makeMaterial(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.8
  });
}

function addObject(type, x = 0, z = 0, y = currentFloor * 3) {
  const color = document.getElementById("materialColor").value;
  let geometry;
  let height = 1;

  switch (type) {
    case "wall":
      geometry = new THREE.BoxGeometry(3, 2.5, 0.25);
      height = 1.25;
      break;
    case "floor":
      geometry = new THREE.BoxGeometry(3, 0.2, 3);
      height = 0.1;
      break;
    case "roof":
      geometry = new THREE.ConeGeometry(2.2, 1.5, 4);
      height = 0.75;
      break;
    case "door":
      geometry = new THREE.BoxGeometry(1, 2, 0.15);
      height = 1;
      break;
    case "window":
      geometry = new THREE.BoxGeometry(1.3, 1, 0.12);
      height = 1;
      break;
    case "table":
      geometry = new THREE.BoxGeometry(1.8, 0.2, 1.2);
      height = 0.8;
      break;
    case "chair":
      geometry = new THREE.BoxGeometry(0.8, 1, 0.8);
      height = 0.5;
      break;
    case "bed":
      geometry = new THREE.BoxGeometry(2, 0.5, 2.5);
      height = 0.25;
      break;
    case "tree":
      geometry = new THREE.ConeGeometry(0.8, 2.5, 8);
      height = 1.25;
      break;
    default:
      return;
  }

  const materialColor =
    type === "tree" ? "#438b55" :
    type === "door" ? "#98603d" :
    type === "window" ? "#8bcbdc" : color;

  const mesh = new THREE.Mesh(geometry, makeMaterial(materialColor));
  mesh.position.set(x, y + height, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.type = type;
  mesh.userData.floor = currentFloor;

  scene.add(mesh);
  objects.push(mesh);
  selectObject(mesh);
  return mesh;
}

function selectObject(object) {
  if (selected && selected.material.emissive) {
    selected.material.emissive.setHex(0x000000);
  }

  selected = object;

  if (selected && selected.material.emissive) {
    selected.material.emissive.setHex(0x333333);
  }
}

function getPointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

renderer.domElement.addEventListener("pointerdown", (event) => {
  getPointer(event);
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(objects, false);

  if (hits.length) {
    selectObject(hits[0].object);
    dragging = true;
    controls.enabled = false;
  } else {
    selectObject(null);
  }
});

renderer.domElement.addEventListener("pointermove", (event) => {
  if (!dragging || !selected) return;

  getPointer(event);
  raycaster.setFromCamera(pointer, camera);

  dragPlane.constant = selected.position.y -
    (selected.geometry.parameters?.height || 1) / 2;

  if (raycaster.ray.intersectPlane(dragPlane, intersection)) {
    selected.position.x = intersection.x;
    selected.position.z = intersection.z;
  }
});

function stopDragging() {
  dragging = false;
  controls.enabled = !walkMode;
}

window.addEventListener("pointerup", stopDragging);
window.addEventListener("pointercancel", stopDragging);

document.querySelectorAll(".tool").forEach(button => {
  button.addEventListener("click", () => {
    addObject(button.dataset.object);
  });
});

document.getElementById("deleteBtn").addEventListener("click", () => {
  if (!selected) return;
  scene.remove(selected);
  objects = objects.filter(object => object !== selected);
  selected = null;
});

document.getElementById("rotateBtn").addEventListener("click", () => {
  if (selected) selected.rotation.y += Math.PI / 2;
});

document.getElementById("gridBtn").addEventListener("click", () => {
  gridVisible = !gridVisible;
  grid.visible = gridVisible;
});

document.getElementById("addFloorBtn").addEventListener("click", () => {
  currentFloor++;
  document.getElementById("floorLabel").textContent =
    "Floor " + (currentFloor + 1);
  camera.position.y += 1;
  controls.target.y = currentFloor * 3;
  addObject("floor", 0, 0, currentFloor * 3);
});

document.getElementById("materialColor").addEventListener("input", event => {
  if (selected) selected.material.color.set(event.target.value);
});

function saveProject() {
  const data = objects.map(object => ({
    type: object.userData.type,
    floor: object.userData.floor,
    position: object.position.toArray(),
    rotation: object.rotation.y,
    color: "#" + object.material.color.getHexString()
  }));

  localStorage.setItem("dreamBuildProject", JSON.stringify(data));
  alert("Your DreamBuild project has been saved!");
}

function loadProject() {
  const saved = localStorage.getItem("dreamBuildProject");
  if (!saved) {
    alert("No saved project found on this device yet.");
    return;
  }

  objects.forEach(object => scene.remove(object));
  objects = [];
  selected = null;

  const data = JSON.parse(saved);

  data.forEach(item => {
    currentFloor = item.floor || 0;
    const object = addObject(
      item.type,
      item.position[0],
      item.position[2],
      item.position[1] - 1
    );
    object.position.fromArray(item.position);
    object.rotation.y = item.rotation;
    object.material.color.set(item.color);
  });

  currentFloor = Math.max(0, ...data.map(item => item.floor || 0));
  document.getElementById("floorLabel").textContent =
    "Floor " + (currentFloor + 1);
}

document.getElementById("saveBtn").addEventListener("click", saveProject);
document.getElementById("loadBtn").addEventListener("click", loadProject);

document.getElementById("walkBtn").addEventListener("click", () => {
  walkMode = true;
  controls.enabled = false;
});

document.getElementById("orbitBtn").addEventListener("click", () => {
  walkMode = false;
  controls.enabled = true;
});

document.getElementById("resetCameraBtn").addEventListener("click", () => {
  camera.position.set(9, 9, 12);
  controls.target.set(0, 0, 0);
  controls.update();
});

const keys = {};

window.addEventListener("keydown", event => {
  keys[event.key.toLowerCase()] = true;
});

window.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

function animate() {
  requestAnimationFrame(animate);

  if (walkMode) {
    const speed = 0.12;
    if (keys["w"]) camera.translateZ(-speed);
    if (keys["s"]) camera.translateZ(speed);
    if (keys["a"]) camera.translateX(-speed);
    if (keys["d"]) camera.translateX(speed);
  }

  controls.update();
  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
});

addObject("floor", 0, 0, 0);
animate();
