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

const directionalLight = new THREE.DirectionalLight(0xffffff, 5);
directionalLight.position.set(3, 2.5, -5);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.set(2048, 2048);
directionalLight.shadow.camera.near = 0.5;
directionalLight.shadow.camera.far = 30;
directionalLight.shadow.camera.left = -10;
directionalLight.shadow.camera.right = 10;
directionalLight.shadow.camera.top = 10;
directionalLight.shadow.camera.bottom = -10;
scene.add(directionalLight); 
//import a model from src/models/globe and made them into const


// const geometry = new THREE.BoxGeometry(1, 1, 1);
// //change to material that can accept light
// const material = new THREE.MeshStandardMaterial({ color: "blue" });
// const mesh = new THREE.Mesh(geometry, material);
// scene.add(mesh);

const globeLoader = new GLTFLoader();
const treeLoader = new GLTFLoader();
const treeLoader2 = new GLTFLoader();
const xmasTreeLoader = new GLTFLoader();
const carLoader = new GLTFLoader();
const moonLoader = new GLTFLoader();
const starLoader = new GLTFLoader();
let carTrunkLid;
let carTrunkLidOriginalZ = 0;
let treeTemplate2;
let xmasTreeTemplate;
let moonModel;
let template;
let globe;
let treeTemplate;
let carModel;
let carBodyPart;
const carWheelParts = [];
const MAX_VERTEX_PICK_ATTEMPTS = 80;
const TREES_PER_SCROLL = 1;
const GLOBE_ROTATION_SPEED = 0.2;
const SCROLL_ROTATION_STOP_DELAY_MS = 500;
const TREE_CULL_AFTER_SCROLL_DELAY_MS = 200;
const CAR_WHEEL_ROTATION_PER_SCROLL = 4 * Math.PI;
const CAR_WHEEL_ROTATION_TWEEN_DURATION_SECONDS = 0.2;
const CAR_LID_ROTATION_SWING = 0.1 * Math.PI;
const CAR_LID_MAX_ROTATION_FROM_ORIGIN = 0.2 * Math.PI;
const CAR_LID_ROTATION_STEP_DURATION_SECONDS = 0.12;
const TREE_MIN_DISTANCE = .2;
const ROAD_X_CLEARANCE = .2;
const TREE_TARGET_SCALE = 0.3;
const TREE_INITIAL_SCALE = 0.0001;
const CAR_BODY_TARGET_OPACITY = 0.45;
const CAR_BODY_FADE_DURATION_SECONDS = 0.35;
let isScrollRotating = false;
let scrollRotationDirection = 1;
let scrollRotationStopTimeoutId;
let nextTreeCullAllowedAt = 0;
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

const applyStandardMaterialShadows = (root) => {
  root.traverse((child) => {
    if (!child.isMesh) {
      return;
    }

    const materials = Array.isArray(child.material) ? child.material : [child.material];
    const hasStandardMaterial = materials.some((material) => material?.isMeshStandardMaterial);
    if (!hasStandardMaterial) {
      return;
    }

    child.castShadow = true;
    child.receiveShadow = true;
  });
};
//import the moon model and star model
//give the moon the same yellow illumination material as the car body
//put the main illumination on the moon
moonLoader.load('/models/moon.glb', (gltf) => {
  moonModel = gltf.scene;
  //flip the normal of the moon so it faces the scene correctly
  moonModel.traverse((child) => {
    if (child.isMesh) {
      child.geometry.computeVertexNormals();
      child.geometry.normalizeNormals();
      applyYellowIlluminationMaterial(child);
    }
  });
  
  scene.add(moonModel);
  moonModel.position.copy(directionalLight.position);
});
const applyYellowIlluminationMaterial = (mesh) => {
  const targetOpacity = CAR_BODY_TARGET_OPACITY;

  const applyMaterial = (material) => {
    if (material?.isMeshStandardMaterial) {
      material.color.set(0xffe066);
      material.emissive.set(0xffd000);
      material.emissiveIntensity = 1.2;
      material.transparent = true;
      material.opacity = targetOpacity;
      material.needsUpdate = true;
      return;
    }

    const replacementMaterial = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffd000,
      emissiveIntensity: 1.2,
      transparent: true,
      opacity: targetOpacity,
      metalness: 0.15,
      roughness: 0.6,
    });
    mesh.material = replacementMaterial;
  };

  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map((material) => {
      if (material?.isMeshStandardMaterial) {
        material.color.set(0xffe066);
        material.emissive.set(0xffd000);
        material.emissiveIntensity = 1.2;
        material.transparent = true;
        material.opacity = targetOpacity;
        material.needsUpdate = true;
        return material;
      }

      return new THREE.MeshStandardMaterial({
        color: 0xffe066,
        emissive: 0xffd000,
        emissiveIntensity: 1.2,
        transparent: true,
        opacity: targetOpacity,
        metalness: 0.15,
        roughness: 0.6,
      });
    });
    return;
  }

  applyMaterial(mesh.material);
};

const getMeshMaterials = (mesh) => {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  return materials.filter(Boolean);
};

const fadeInCarBody = () => {
  if (!carBodyPart) {
    return;
  }

  applyYellowIlluminationMaterial(carBodyPart);
  carBodyPart.visible = true;
  const materials = getMeshMaterials(carBodyPart);
  gsap.killTweensOf(materials);
  materials.forEach((material) => {
    material.transparent = true;
    material.opacity = 0;
  });
  gsap.to(materials, {
    duration: CAR_BODY_FADE_DURATION_SECONDS,
    opacity: CAR_BODY_TARGET_OPACITY,
    ease: "power2.out",
  });
};

const fadeOutCarBody = () => {
  if (!carBodyPart) {
    return;
  }

  const materials = getMeshMaterials(carBodyPart);
  gsap.killTweensOf(materials);
  gsap.to(materials, {
    duration: CAR_BODY_FADE_DURATION_SECONDS,
    opacity: 0,
    ease: "power2.in",
    onComplete: () => {
      if (carBodyPart) {
        carBodyPart.visible = false;
      }
    },
  });
};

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
  if (!roadMesh || !roadMesh.isMesh) {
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
    if (treeData.isRemoving) {
      continue;
    }

    treeData.treeRoot.getWorldPosition(treeWorldPosition);

    treeOutwardNormal.copy(treeWorldPosition).sub(globeWorldPosition).normalize();
    treeToCamera.copy(cameraWorldPosition).sub(treeWorldPosition).normalize();

    if (treeOutwardNormal.dot(treeToCamera) <= 0) {
      treeData.isRemoving = true;
      gsap.to(treeData.treeRoot.scale, {
        duration: 0.75,
        x: TREE_INITIAL_SCALE,
        y: TREE_INITIAL_SCALE,
        z: TREE_INITIAL_SCALE,
        ease: "power2.in",
        onComplete: () => {
          treeData.treeRoot.removeFromParent();
          const treeDataIndex = treeCoordinates.indexOf(treeData);
          if (treeDataIndex !== -1) {
            treeCoordinates.splice(treeDataIndex, 1);
          }
        },
      });
    }
  }
};

const spawnTreeOnGlobeVertex = () => {
  if (!globe || !treeTemplate) {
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

  const treeRoot = new THREE.Group();
  const tree = treeTemplate.clone(true);
  const treeBounds = new THREE.Box3().setFromObject(tree);
  const treeBottomOffset = treeBounds.min.y+.5;
  const localTreeNormal = worldNormal
    .clone()
    .transformDirection(new THREE.Matrix4().copy(globe.matrixWorld).invert())
    .normalize();

  treeRoot.position.copy(localTreePosition);
  treeRoot.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(upAxis, localTreeNormal));
  treeRoot.scale.setScalar(TREE_INITIAL_SCALE);
  tree.position.y -= treeBottomOffset;
  treeRoot.add(tree);

  globe.add(treeRoot);
  treeCoordinates.push({
    treeRoot,
    tree,
    localPosition: localTreePosition.clone(),
    isRemoving: false,
  });

  gsap.to(treeRoot.scale, {
    duration: 0.7,
    x: TREE_TARGET_SCALE,
    y: TREE_TARGET_SCALE,
    z: TREE_TARGET_SCALE,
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

};

globeLoader.load("./models/globe.glb", (gltf) => {
  globe = gltf.scene;
  applyStandardMaterialShadows(globe);
  globeGroup.add(globe);
  //get the size of the globeF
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
  applyStandardMaterialShadows(treeTemplate);
});

carLoader.load("./models/car.glb", (gltf) => {
  carModel = gltf.scene;
  applyStandardMaterialShadows(carModel);
  carWheelParts.length = 0;
  carModel.traverse((child) => {
    if (!carTrunkLid && child.name === "lid") {
      carTrunkLid = child;
      carTrunkLidOriginalZ = child.rotation.z;
    }

    if (child.name === "body002" && child.isMesh) {
      carBodyPart = child;
      child.castShadow = false;
      applyYellowIlluminationMaterial(carBodyPart);
      getMeshMaterials(carBodyPart).forEach((material) => {
        material.opacity = 0;
      });
      child.visible = false;
    }

    if (
      carWheelParts.length < 4 &&
      child.name &&
      child.name.toLowerCase().startsWith("wheel")
    ) {
      carWheelParts.push(child);
    }
  });
  carModel.position.y = -5;
  scene.add(carModel);
});

window.addEventListener("wheel", (event) => {
  if (event.deltaY !== 0) {
    scrollRotationDirection = Math.sign(event.deltaY);
  }

  isScrollRotating = true;
  nextTreeCullAllowedAt = performance.now() + TREE_CULL_AFTER_SCROLL_DELAY_MS;
  clearTimeout(scrollRotationStopTimeoutId);
  scrollRotationStopTimeoutId = setTimeout(() => {
    isScrollRotating = false;
    fadeOutCarBody();
  }, SCROLL_ROTATION_STOP_DELAY_MS);

  for (let treeIndex = 0; treeIndex < TREES_PER_SCROLL; treeIndex++) {
    spawnTreeOnGlobeVertex();
  }

  fadeInCarBody();
  carWheelParts.forEach((wheelPart) => {
    gsap.killTweensOf(wheelPart.rotation);
    gsap.to(wheelPart.rotation, {
      duration: CAR_WHEEL_ROTATION_TWEEN_DURATION_SECONDS,
      x: `-=${CAR_WHEEL_ROTATION_PER_SCROLL}`,
      ease: "power2.inOut",
    });
  });

  if (carTrunkLid) {
    const lidMinZ = carTrunkLidOriginalZ - CAR_LID_MAX_ROTATION_FROM_ORIGIN;
    const firstLidTargetZ = Math.max(carTrunkLid.rotation.z - CAR_LID_ROTATION_SWING, lidMinZ);
    const secondLidTargetZ = Math.max(firstLidTargetZ - CAR_LID_ROTATION_SWING, lidMinZ);

    gsap.killTweensOf(carTrunkLid.rotation);
    gsap
      .timeline()
      .to(carTrunkLid.rotation, {
        duration: CAR_LID_ROTATION_STEP_DURATION_SECONDS,
        z: firstLidTargetZ,
        ease: "power2.inOut",
      })
      .to(carTrunkLid.rotation, {
        duration: CAR_LID_ROTATION_STEP_DURATION_SECONDS,
        z: secondLidTargetZ,
        ease: "power2.inOut",
      })
      .to(carTrunkLid.rotation, {
        duration: CAR_LID_ROTATION_STEP_DURATION_SECONDS,
        z: carTrunkLidOriginalZ,
        ease: "power2.inOut",
      });
  }
 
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
camera.position.z = 5;
camera.position.y = .5;
camera.position.x = 1.5;
scene.add(camera);

// RendererM
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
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
  if (performance.now() >= nextTreeCullAllowedAt) {
    removeTreesOutOfView();
  }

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
