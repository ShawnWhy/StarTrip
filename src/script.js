import * as THREE from "three";
//import the GLTFLoader
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import gsap from "gsap";

// Canvas
const canvas = document.querySelector("canvas.webgl");

// Scene
const scene = new THREE.Scene();
const globeGroup = new THREE.Group();
scene.add(globeGroup);

// Object

//impport a simple car model
//build it with generic forms
//add light to the scene
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const light = new THREE.DirectionalLight(0xffffff, 5);
light.position.set(5, 5, 5);
scene.add(light); 
//import a model from src/models/globe and made them into const


// const geometry = new THREE.BoxGeometry(1, 1, 1);
// //change to material that can accept light
// const material = new THREE.MeshStandardMaterial({ color: "blue" });
// const mesh = new THREE.Mesh(geometry, material);
// scene.add(mesh);

const globeLoader = new GLTFLoader();
const treeLoader = new GLTFLoader();
let globe;
let treeTemplate;
let hasSpawnedTree = false;
const MAX_VERTEX_PICK_ATTEMPTS = 80;
const GLOBE_ROTATION_SPEED = 0.2;
const SCROLL_ROTATION_STOP_DELAY_MS = 500;
const TREE_MIN_DISTANCE = 1;
const ROAD_X_CLEARANCE = 1;
let isScrollRotating = false;
let scrollRotationDirection = 1;
let scrollRotationStopTimeoutId;
const treeCoordinates = [];
const roadVertexXCoordinates = [];
const cameraWorldPosition = new THREE.Vector3();
const globeWorldPosition = new THREE.Vector3();
const treeWorldPosition = new THREE.Vector3();
const treeOutwardNormal = new THREE.Vector3();
const treeToCamera = new THREE.Vector3();
const projectedPoint = new THREE.Vector3();
const roadWorldVertex = new THREE.Vector3();

const upAxis = new THREE.Vector3(0, 1, 0);

const getFirstMeshWithGeometry = (root) => {
  let meshWithGeometry = null;
  root.traverse((child) => {
    if (meshWithGeometry || !child.isMesh || !child.geometry?.attributes?.position) {
      return;
    }
    meshWithGeometry = child;
  });
  return meshWithGeometry;
};

const isTooCloseToExistingTree = (candidateLocalPosition) => {
  return treeCoordinates.some(({ localPosition }) => {
    return localPosition.distanceTo(candidateLocalPosition) < TREE_MIN_DISTANCE;
  });
};

const isTooCloseToRoadOnXAxis = (candidateLocalPosition) => {
  return roadVertexXCoordinates.some((roadVertexX) => {
    return Math.abs(candidateLocalPosition.x - roadVertexX) < ROAD_X_CLEARANCE;
  });
};

const collectRoadVertexXCoordinates = () => {
  roadVertexXCoordinates.length = 0;

  if (!globe) {
    return;
  }

  globe.updateMatrixWorld(true);
  const roadGroup = globe.getObjectByName("road");
  const roadMesh = roadGroup?.getObjectByName("Sphere002");
  console.log(roadGroup);
  console.log(roadMesh);
  if (!roadMesh || !roadMesh.isMesh) {
    console.log(`Skipping non-road mesh: "${roadMesh?.name}"`);
    return;
  }

  const positionAttribute = roadMesh.geometry?.attributes?.position;
  if (!positionAttribute) {
    return;
  }

  for (let vertexIndex = 0; vertexIndex < positionAttribute.count; vertexIndex++) {
    roadWorldVertex.fromBufferAttribute(positionAttribute, vertexIndex).applyMatrix4(roadMesh.matrixWorld);
    const roadVertexInGlobeSpace = globe.worldToLocal(roadWorldVertex.clone());
    roadVertexXCoordinates.push(roadVertexInGlobeSpace.x);
  }
};

const isWorldPointVisibleToCamera = (worldPoint, worldNormal) => {
  treeToCamera.copy(cameraWorldPosition).sub(worldPoint).normalize();
  if (worldNormal.dot(treeToCamera) <= 0) {
    return false;
  }

  projectedPoint.copy(worldPoint).project(camera);
  return (
    projectedPoint.z >= -1 &&
    projectedPoint.z <= 1 &&
    Math.abs(projectedPoint.x) <= 1 &&
    Math.abs(projectedPoint.y) <= 1
  );
};

const removeTreesOutOfView = () => {
  if (!globe || treeCoordinates.length === 0) {
    return;
  }

  globe.updateMatrixWorld(true);
  camera.getWorldPosition(cameraWorldPosition);
  globe.getWorldPosition(globeWorldPosition);

  for (let index = treeCoordinates.length - 1; index >= 0; index--) {
    const treeData = treeCoordinates[index];
    treeData.tree.getWorldPosition(treeWorldPosition);

    treeOutwardNormal.copy(treeWorldPosition).sub(globeWorldPosition).normalize();
    treeToCamera.copy(cameraWorldPosition).sub(treeWorldPosition).normalize();

    if (treeOutwardNormal.dot(treeToCamera) <= 0) {
      treeData.tree.removeFromParent();
      treeCoordinates.splice(index, 1);
    }
  }
};

const spawnTreeOnGlobeVertex = () => {
  if (hasSpawnedTree || !globe || !treeTemplate) {
    return;
  }

  const globeMesh = getFirstMeshWithGeometry(globe);
  if (!globeMesh) {
    return;
  }

  const positionAttribute = globeMesh.geometry.attributes.position;
  const normalAttribute = globeMesh.geometry.attributes.normal;
  if (!positionAttribute) {
    return;
  }

  globe.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  camera.getWorldPosition(cameraWorldPosition);
  const visibleVertexCandidates = [];
  let worldVertex;
  let worldNormal;
  let localTreePosition;

  for (let vertexIndex = 0; vertexIndex < positionAttribute.count; vertexIndex++) {
    const localVertex = new THREE.Vector3().fromBufferAttribute(positionAttribute, vertexIndex);
    const localNormal = normalAttribute
      ? new THREE.Vector3().fromBufferAttribute(normalAttribute, vertexIndex).normalize()
      : localVertex.clone().normalize();

    const candidateWorldVertex = localVertex.applyMatrix4(globeMesh.matrixWorld);
    const candidateWorldNormal = localNormal.transformDirection(globeMesh.matrixWorld).normalize();

    if (isWorldPointVisibleToCamera(candidateWorldVertex, candidateWorldNormal)) {
      visibleVertexCandidates.push({
        worldVertex: candidateWorldVertex,
        worldNormal: candidateWorldNormal,
      });
    }
  }

  if (visibleVertexCandidates.length === 0) {
    return;
  }

  const maxPickAttempts = Math.min(MAX_VERTEX_PICK_ATTEMPTS, visibleVertexCandidates.length);
  for (let attempt = 0; attempt < maxPickAttempts; attempt++) {
    const randomVisibleIndex = Math.floor(Math.random() * visibleVertexCandidates.length);
    const candidate = visibleVertexCandidates.splice(randomVisibleIndex, 1)[0];
    const candidateLocalTreePosition = globe.worldToLocal(
      candidate.worldVertex.clone().addScaledVector(candidate.worldNormal, 0.03)
    );

    if (isTooCloseToExistingTree(candidateLocalTreePosition)) {
      continue;
    }
    if (isTooCloseToRoadOnXAxis(candidateLocalTreePosition)) {
      continue;
    }

    worldVertex = candidate.worldVertex;
    worldNormal = candidate.worldNormal;
    localTreePosition = candidateLocalTreePosition;
    break;
  }

  if (!worldVertex || !worldNormal || !localTreePosition) {
    return;
  }

  const tree = treeTemplate.clone(true);
  const localTreeNormal = worldNormal
    .clone()
    .transformDirection(new THREE.Matrix4().copy(globe.matrixWorld).invert())
    .normalize();

  tree.position.copy(localTreePosition);
  tree.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(upAxis, localTreeNormal));
  tree.scale.setScalar(0.0001);
  
  globe.add(tree);
  treeCoordinates.push({
    tree,
    localPosition: localTreePosition.clone(),
  });

  gsap.to(tree.scale, {
    duration: 0.7,
    x: .3,
    y: .3,
    z: .3,
    ease: "back.out(2.5)",
  });

  //traverse throught the tree and find a object called snow
  tree.traverse((child) => {
    //starts with snow
    if (child.name && child.name.startsWith("snow") ) {
      // Do something with the snow object, animate the snow upwards and drop int into its original position
      gsap.to(child.position, {
        duration: 0.5,
        y: child.position.y + 0.15,
        yoyo: true,
        repeat: 1,
        ease: "power1.inOut",
      });
      
      
    }
  });

  hasSpawnedTree = true;
  setTimeout(() => {
    hasSpawnedTree = false;
  }, 500); // Reset after 1 second (adjust as needed)
};

globeLoader.load("./models/globe.glb", (gltf) => {
  globe = gltf.scene;
  globeGroup.add(globe);
  //get the size of the globe
  const globeBox = new THREE.Box3().setFromObject(globe);
  const globeSize = new THREE.Vector3();
  globeBox.getSize(globeSize);
  globe.position.y = -5;
  collectRoadVertexXCoordinates();
});
//push globe to the bottom

//same for tree
treeLoader.load("./models/tree-1.glb", (gltf) => {
  treeTemplate = gltf.scene;
});

window.addEventListener("wheel", (event) => {
  if (event.deltaY !== 0) {
    scrollRotationDirection = Math.sign(event.deltaY);
  }

  isScrollRotating = true;
  clearTimeout(scrollRotationStopTimeoutId);
  scrollRotationStopTimeoutId = setTimeout(() => {
    isScrollRotating = false;
  }, SCROLL_ROTATION_STOP_DELAY_MS);

  spawnTreeOnGlobeVertex();
}, { passive: true });
// Sizes
const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
};

window.addEventListener("resize", () => {
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();

  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// Camera
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height);
camera.position.z = 3;
scene.add(camera);

// RendererM
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// Clock
const clock = new THREE.Clock();

// GSAP


// Animations
const tick = () => {
  const deltaTime = clock.getDelta();

  if (isScrollRotating && globe) {
    globe.rotation.x += scrollRotationDirection * GLOBE_ROTATION_SPEED * deltaTime;
  }
  removeTreesOutOfView();

  // Update objects
  // One rotation per second
  // mesh.rotation.y = elapsedTime;

  // mesh.position.y = Math.sin(elapsedTime);
  // mesh.position.x = Math.cos(elapsedTime);

  // Updating camera will yield visually the same result, but it's because the camera is looking at the object
  // camera.position.y = Math.sin(elapsedTime);
  // camera.position.x = Math.cos(elapsedTime);
  // camera.lookAt(mesh.position);

  // Render
  renderer.render(scene, camera);

  window.requestAnimationFrame(tick);
};

tick();
