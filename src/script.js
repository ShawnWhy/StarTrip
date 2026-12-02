import * as THREE from "three";
//import the GLTFLoader
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import gsap from "gsap";
import bellMp3 from "./bell.mp3";
import songMp3 from "./song.mp3";
import carGlb from "./models/car.glb";
import globeGlb from "./models/globe.glb";
import moonGlb from "./models/moon.glb";
import starGlb from "./models/star.glb";
import tree1Glb from "./models/tree-1.glb";
import tree2Glb from "./models/tree-2.glb";
import tree3Glb from "./models/tree-3.glb";
import xmasTreeGlb from "./models/xmastree.glb";
import {
  applyOpaqueOrangeYellowEmissionMaterial,
  applyOpaqueOrangeYellowStandardMaterial,
  applyBlueIlluminationMaterialOpaque,
  applyStandardMaterialShadows,
  applyYellowIlluminationMaterial,
  getMeshMaterials,
  xmasSphereIncandescentMaterials,
} from "./materials.js";
import {
  animateXmasSpheresDropIn,
  getFirstMeshWithGeometry,
  isWorldPointVisibleToCamera,
} from "./tree-helpers.js";

const playMp3 = (source, volume = 0.65) => {
  const audio = new Audio(source);
  audio.volume = volume;
  void audio.play().catch(() => {});
};

let backgroundSongAudio;

const startBackgroundSongLoop = () => {
  if (!backgroundSongAudio) {
    backgroundSongAudio = new Audio(songMp3);
    backgroundSongAudio.loop = true;
    backgroundSongAudio.volume = 0.65;
  }
  void backgroundSongAudio.play().catch(() => {});
};

// Canvas
const canvas = document.querySelector("canvas.webgl");
const uiParticleLayer = document.querySelector(".ui-particle-layer");
const loadingOverlay = document.querySelector(".loading-overlay");
const loadingStatus = document.querySelector(".loading-overlay__status");
const startButton = document.querySelector(".loading-overlay__start-button");
const UI_SQUARE_MIN_SIZE = 10;
const UI_SQUARE_MAX_SIZE = 15;
const UI_SQUARE_SPAWN_INTERVAL_MS = 140;
const UI_SQUARE_REMOVE_DELAY_MS = 500;
const UI_SQUARE_TRAVEL_DURATION_SECONDS = 4.6;
const LOADING_OVERLAY_EXIT_DURATION_SECONDS = 0.8;
const TOUCH_DRAG_MIN_DELTA = 4;
const isPhoneScreen = window.matchMedia("(max-width: 768px) and (pointer: coarse)").matches;

const spawnFallingUiSquare = () => {
  if (!uiParticleLayer) {
    return;
  }

  const size =
    UI_SQUARE_MIN_SIZE +
    Math.random() * (UI_SQUARE_MAX_SIZE - UI_SQUARE_MIN_SIZE);
  const square = document.createElement("div");
  square.className = "ui-falling-square";
  square.style.width = `${size}px`;
  square.style.height = `${size}px`;
  const spawnFromTop = Math.random() < 0.5;
  if (spawnFromTop) {
    square.style.left = `${Math.random() * window.innerWidth}px`;
    square.style.top = `${-size}px`;
  } else {
    square.style.left = `${window.innerWidth + size}px`;
    square.style.top = `${Math.random() * window.innerHeight}px`;
  }
  uiParticleLayer.appendChild(square);

  const travelDistance = window.innerHeight + size * 2;
  gsap.to(square, {
    duration: UI_SQUARE_TRAVEL_DURATION_SECONDS,
    x: -travelDistance,
    y: travelDistance,
    ease: "none",
    onComplete: () => {
      window.setTimeout(() => {
        square.remove();
      }, UI_SQUARE_REMOVE_DELAY_MS);
    },
  });
};

// Scene
const scene = new THREE.Scene();
const globeGroup = new THREE.Group();
scene.add(globeGroup);

// Object

//impport a simple car model
//build it with generic forms
//add light to the scene
const ambientLight = new THREE.AmbientLight(0xcc8844, 0.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0x57a0ff, 5);
directionalLight.position.set(3, 2.5, -5);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.set(1024, 1024);
directionalLight.shadow.camera.near = 0.5;
directionalLight.shadow.camera.far = 30;
directionalLight.shadow.camera.left = -10;
directionalLight.shadow.camera.right = 10;
directionalLight.shadow.camera.top = 10;
directionalLight.shadow.camera.bottom = -10;
scene.add(directionalLight); 

const starLightTarget = new THREE.Object3D();
starLightTarget.position.set(0, 0, 0);
scene.add(starLightTarget);
//import a model from src/models/globe and made them into const


// const geometry = new THREE.BoxGeometry(1, 1, 1);
// //change to material that can accept light
// const material = new THREE.MeshStandardMaterial({ color: "blue" });
// const mesh = new THREE.Mesh(geometry, material);
// scene.add(mesh);

const loadingManager = new THREE.LoadingManager();
const globeLoader = new GLTFLoader(loadingManager);
const treeLoader = new GLTFLoader(loadingManager);
const treeLoader2 = new GLTFLoader(loadingManager);
const treeLoader3 = new GLTFLoader(loadingManager);
const xmasTreeLoader = new GLTFLoader(loadingManager);
const carLoader = new GLTFLoader(loadingManager);
const moonLoader = new GLTFLoader(loadingManager);
const starLoader = new GLTFLoader(loadingManager);
let carTrunkLid;
let carTrunkLidOriginalZ = 0;
let treeTemplate2;
let treeTemplate3;
let xmasTreeTemplate;
let moonModel;
let starTemplate;
let globe;
let treeTemplate;
let carModel;
let carBodyPart;
let treeSpawnInterval = 150;
let treeSpawnTimeout = "off"
const carWheelParts = [];
const xmasSphereChildren = [];
const MAX_VERTEX_PICK_ATTEMPTS = 80;
const TREES_PER_SCROLL = 3;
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
const XMAS_TREE_SCALE_MULTIPLIER = 1.5;
const TREE_INITIAL_SCALE = 0.0001;
const STAR_DIRECTIONAL_LIGHT_INTENSITY = 0.18;
const STAR_FALL_ANGLE_DEGREES = 30;
const STAR_FALL_PAST_GLOBE_MARGIN = 0.6;
const STAR_FALL_DURATION_SECONDS = 1.4;
const STAR_FALL_STAGGER_SECONDS = 0.14;
const CAR_BODY_TARGET_OPACITY = 0.45;
const CAR_BODY_FADE_DURATION_SECONDS = 0.35;
const XMAS_SPHERE_DROP_OFFSET_Y = 0.15;
const XMAS_SPHERE_DROP_STAGGER_SECONDS = 0.01;
const INITIAL_TREE_SPAWN_COUNT = 5;
const REQUIRED_INITIAL_TREE_SPAWN_ASSET_COUNT = 5;
const START_PER_CLICK = 3;
let isScrollRotating = false;
let scrollRotationDirection = 1;
let scrollRotationStopTimeoutId;
let nextTreeCullAllowedAt = 0;
let hasActiveXmasTree = false;
let loadedInitialTreeSpawnAssetCount = 0;
let hasTriggeredInitialTreeSpawns = false;
let isSceneReadyForInitialTreeSpawns = false;
let areSceneAssetsLoaded = false;
let hasExperienceStarted = false;
let hasTickStarted = false;
let isSkyStarFallCascadeActive = false;
let touchDragLastY = null;
let hasTouchDragged = false;
const treeCoordinates = [];
const skyStars = [];
const roadVertexXCoordinates = [];
const cameraWorldPosition = new THREE.Vector3();
const globeWorldPosition = new THREE.Vector3();
const treeWorldPosition = new THREE.Vector3();
const treeOutwardNormal = new THREE.Vector3();
const treeToCamera = new THREE.Vector3();
const projectedPoint = new THREE.Vector3();
const roadWorldVertex = new THREE.Vector3();
const pointer = new THREE.Vector2();
const raycaster = new THREE.Raycaster();

const upAxis = new THREE.Vector3(0, 1, 0);

const setRayFromEvent = (event) => {
  if (!canvas || !camera) {
    return false;
  }

  const pointSource = event.changedTouches?.[0] ?? event.touches?.[0] ?? event;
  if (
    typeof pointSource.clientX !== "number" ||
    typeof pointSource.clientY !== "number"
  ) {
    return false;
  }

  const canvasRect = canvas.getBoundingClientRect();
  pointer.x = ((pointSource.clientX - canvasRect.left) / canvasRect.width) * 2 - 1;
  pointer.y = -((pointSource.clientY - canvasRect.top) / canvasRect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  return true;
};

const updateLoadingUi = () => {
  if (!loadingStatus || !startButton) {
    return;
  }

  if (areSceneAssetsLoaded) {
    loadingStatus.textContent = "Ready to start";
    startButton.disabled = false;
    return;
  }

  loadingStatus.textContent = "Loading scene...";
  startButton.disabled = true;
};

const tryTriggerInitialTreeSpawns = () => {
  if (
    hasTriggeredInitialTreeSpawns ||
    !hasExperienceStarted ||
    !isSceneReadyForInitialTreeSpawns ||
    loadedInitialTreeSpawnAssetCount < REQUIRED_INITIAL_TREE_SPAWN_ASSET_COUNT
  ) {
    return;
  }

  hasTriggeredInitialTreeSpawns = true;
  for (let spawnIndex = 0; spawnIndex < INITIAL_TREE_SPAWN_COUNT; spawnIndex++) {
    spawnTreeOnGlobeVertex();
  }
};

const markInitialTreeSpawnAssetLoaded = () => {
  loadedInitialTreeSpawnAssetCount += 1;
  tryTriggerInitialTreeSpawns();
};
//import the moon model and star model
//give the moon the same yellow illumination material as the car body
//put the main illumination on the moon
moonLoader.load(moonGlb, (gltf) => {
  moonModel = gltf.scene;
  //flip the normal of the moon so it faces the scene correctly
  moonModel.traverse((child) => {
    if (child.isMesh) {
      child.geometry.computeVertexNormals();
      child.geometry.normalizeNormals();
      applyBlueIlluminationMaterialOpaque(child);
    }
  });
  
  scene.add(moonModel);
  moonModel.position.copy(directionalLight.position);
});

const fadeInCarBody = () => {
  if (!carBodyPart) {
    return;
  }

  applyYellowIlluminationMaterial(carBodyPart, CAR_BODY_TARGET_OPACITY);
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
          if (treeData.isXmasTree && treeData.planeMesh?.isMesh) {
            applyOpaqueOrangeYellowStandardMaterial(treeData.planeMesh);
          }
          treeData.treeRoot.removeFromParent();
          if (treeData.isXmasTree) {
            hasActiveXmasTree = false;
          }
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
  const availableTreeTemplates = [treeTemplate, treeTemplate2, treeTemplate3].filter(Boolean);
  if (xmasTreeTemplate && !hasActiveXmasTree) {
    availableTreeTemplates.push(xmasTreeTemplate);
  }
  if (!globe || availableTreeTemplates.length === 0) {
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

    if (
      isWorldPointVisibleToCamera(
        candidateWorldVertex,
        candidateWorldNormal,
        cameraWorldPosition,
        projectedPoint,
        treeToCamera,
        camera
      )
    ) {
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

  const randomTreeTemplateIndex = Math.floor(Math.random() * availableTreeTemplates.length);
  const selectedTreeTemplate = availableTreeTemplates[randomTreeTemplateIndex];
  const isXmasTree = selectedTreeTemplate === xmasTreeTemplate;
  const treeRoot = new THREE.Group();
  const tree = selectedTreeTemplate.clone(true);
  const planeMesh = isXmasTree ? tree.getObjectByName("Plane") : null;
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
    isXmasTree,
    planeMesh,
  });

  const treeTargetScale = isXmasTree
    ? TREE_TARGET_SCALE * XMAS_TREE_SCALE_MULTIPLIER
    : TREE_TARGET_SCALE;

  gsap.to(treeRoot.scale, {
    duration: 0.7,
    x: treeTargetScale,
    y: treeTargetScale,
    z: treeTargetScale,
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

  if (isXmasTree) {
    hasActiveXmasTree = true;
    animateXmasSpheresDropIn(
      tree,
      gsap,
      XMAS_SPHERE_DROP_OFFSET_Y,
      XMAS_SPHERE_DROP_STAGGER_SECONDS
    );
  }

};
const findStarCoordinates = () => {
  const starCoordinates = [];
  const moonAnchorZ = moonModel ? moonModel.position.z : directionalLight.position.z;
  const moonAnchorY = moonModel ? moonModel.position.y : directionalLight.position.y;

  for (let i = 0; i < START_PER_CLICK; i++) {
    const x = (Math.random() - 0.5) * 18;
    const y = moonAnchorY + 1 + Math.random() * 2;
    const z = moonAnchorZ;
    starCoordinates.push(new THREE.Vector3(x, y, z));
  }
  return starCoordinates;

}
const addStarToSky = (starPosition) => {
  //clone from star template if available, otherwise create a new star
  const star = starTemplate ? starTemplate.clone(true) : new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );

  const randomMaterialIndex = Math.floor(
    Math.random() * xmasSphereIncandescentMaterials.length
  );
  const starMaterial = xmasSphereIncandescentMaterials[randomMaterialIndex];
  const starColor = new THREE.Color(starMaterial.color);

  const newLight = new THREE.DirectionalLight(
    starColor,
    STAR_DIRECTIONAL_LIGHT_INTENSITY
  );
  newLight.position.copy(starPosition);
  newLight.target = starLightTarget;
  scene.add(newLight);

  const skyStarData = {
    starRoot: star,
    light: newLight,
    isMoving: false,
  };
  star.userData.skyStarData = skyStarData;
  star.traverse((child) => {
    child.userData.skyStarData = skyStarData;
  });

  star.children.forEach((child) => {
    if (child.isMesh) {
      child.material = starMaterial;
    }
  });
  star.position.copy(starPosition);
  scene.add(star);
  skyStars.push(skyStarData);
};

const createStarsInSky = () => {
  const starCoordinates = findStarCoordinates();
  starCoordinates.forEach((starPosition) => {
    addStarToSky(starPosition);
  });
};

const removeSkyStar = (skyStarData) => {
  const skyStarIndex = skyStars.indexOf(skyStarData);
  if (skyStarIndex !== -1) {
    skyStars.splice(skyStarIndex, 1);
  }

  if (skyStarData.starRoot?.parent) {
    skyStarData.starRoot.parent.remove(skyStarData.starRoot);
  }
  if (skyStarData.light?.parent) {
    skyStarData.light.parent.remove(skyStarData.light);
  }
};

const moveStarPastGlobe = (skyStarData) => {
  if (!skyStarData || skyStarData.isMoving || !skyStarData.starRoot) {
    return;
  }

  const starRoot = skyStarData.starRoot;
  const light = skyStarData.light;
  const globeBounds = new THREE.Box3().setFromObject(globeGroup);
  if (globeBounds.isEmpty()) {
    skyStarData.isMoving = true;
    gsap.to(starRoot.position, {
      duration: STAR_FALL_DURATION_SECONDS,
      y: starRoot.position.y - 5,
      ease: "power1.in",
      onUpdate: () => {
        if (light) {
          light.position.copy(starRoot.position);
        }
      },
      onComplete: () => {
        removeSkyStar(skyStarData);
      },
    });
    return;
  }

  const globeCenter = new THREE.Vector3();
  globeBounds.getCenter(globeCenter);
  const targetY = globeBounds.min.y - STAR_FALL_PAST_GLOBE_MARGIN;
  const fallDistance = Math.max(0.5, starRoot.position.y - targetY);
  const horizontalDistance = Math.tan(THREE.MathUtils.degToRad(STAR_FALL_ANGLE_DEGREES)) * fallDistance;

  const horizontalDirection = new THREE.Vector3(
    globeCenter.x - starRoot.position.x,
    0,
    globeCenter.z - starRoot.position.z
  );
  if (horizontalDirection.lengthSq() < 0.000001) {
    horizontalDirection.set(1, 0, 0);
  }
  horizontalDirection.normalize();

  const targetX = starRoot.position.x + horizontalDirection.x * horizontalDistance;
  const targetZ = starRoot.position.z + horizontalDirection.z * horizontalDistance;

  skyStarData.isMoving = true;
  gsap.to(starRoot.position, {
    duration: STAR_FALL_DURATION_SECONDS,
    x: targetX,
    y: targetY,
    z: targetZ,
    ease: "power1.in",
    onUpdate: () => {
      if (light) {
        light.position.copy(starRoot.position);
      }
    },
    onComplete: () => {
      removeSkyStar(skyStarData);
    },
  });
};

const removeAllSkyStarLights = () => {
  skyStars.forEach((skyStarData) => {
    if (skyStarData.light?.parent) {
      skyStarData.light.parent.remove(skyStarData.light);
    }
    skyStarData.light = null;
  });
};

const triggerSkyStarsFallOneByOne = () => {
  if (isSkyStarFallCascadeActive || skyStars.length === 0) {
    return false;
  }

  const starsToFall = skyStars.filter((skyStarData) => {
    return skyStarData.starRoot && !skyStarData.isMoving;
  });
  if (starsToFall.length === 0) {
    return false;
  }

  isSkyStarFallCascadeActive = true;
  removeAllSkyStarLights();
  starsToFall.forEach((skyStarData, index) => {
    gsap.delayedCall(index * STAR_FALL_STAGGER_SECONDS, () => {
      playMp3(bellMp3);
      moveStarPastGlobe(skyStarData);
    });
  });
  gsap.delayedCall(starsToFall.length * STAR_FALL_STAGGER_SECONDS + STAR_FALL_DURATION_SECONDS, () => {
    isSkyStarFallCascadeActive = false;
  });
  return true;
};

const applyXmasPlaneMaterialOnClick = (event) => {
  if (!setRayFromEvent(event)) {
    return;
  }

  const activeXmasTree = treeCoordinates.find(
    (treeData) => treeData.isXmasTree && !treeData.isRemoving
  );
  if (!activeXmasTree) {
    return;
  }

  const intersects = raycaster.intersectObject(activeXmasTree.treeRoot, true);
  if (intersects.length === 0) {
    return;
  }

  playMp3(bellMp3);
  if (activeXmasTree.planeMesh?.isMesh) {
    applyOpaqueOrangeYellowEmissionMaterial(activeXmasTree.planeMesh);
  }

  createStarsInSky();
};

const handleSceneClick = (event) => {
  applyXmasPlaneMaterialOnClick(event);
};

globeLoader.load(globeGlb, (gltf) => {
  globe = gltf.scene;
  applyStandardMaterialShadows(globe);
  globeGroup.add(globe);
  //get the size of the globeF
  const globeBox = new THREE.Box3().setFromObject(globe);
  const globeSize = new THREE.Vector3();
  globeBox.getSize(globeSize);
  globe.position.y = -5;
  collectRoadVertexXCoordinates();
  markInitialTreeSpawnAssetLoaded();
});
//push globe to the bottom

//same for tree
treeLoader.load(tree1Glb, (gltf) => {
  treeTemplate = gltf.scene;
  applyStandardMaterialShadows(treeTemplate);
  markInitialTreeSpawnAssetLoaded();
});

treeLoader2.load(tree2Glb, (gltf) => {
  treeTemplate2 = gltf.scene;
  applyStandardMaterialShadows(treeTemplate2);
  markInitialTreeSpawnAssetLoaded();
});

treeLoader3.load(tree3Glb, (gltf) => {
  treeTemplate3 = gltf.scene;
  applyStandardMaterialShadows(treeTemplate3);
  markInitialTreeSpawnAssetLoaded();
});

starLoader.load(starGlb, (gltf) => {
  starTemplate = gltf.scene;
});

xmasTreeLoader.load(xmasTreeGlb, (gltf) => {
  xmasTreeTemplate = gltf.scene;
  xmasSphereChildren.length = 0;

  xmasTreeTemplate.traverse((child) => {
    if (child.name && child.name.startsWith("Sphere")) {
      child.visible = false;
      if (child.isMesh) {
        const randomMaterialIndex = Math.floor(Math.random() * xmasSphereIncandescentMaterials.length);
        child.material = xmasSphereIncandescentMaterials[randomMaterialIndex];
      }
      xmasSphereChildren.push(child);
    }
  });
  markInitialTreeSpawnAssetLoaded();
});

carLoader.load(carGlb, (gltf) => {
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
      applyYellowIlluminationMaterial(carBodyPart, CAR_BODY_TARGET_OPACITY);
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

const runScrollInteraction = (deltaY) => {
  triggerSkyStarsFallOneByOne();

  if (deltaY !== 0) {
    scrollRotationDirection = Math.sign(deltaY);
  }

  isScrollRotating = true;
  nextTreeCullAllowedAt = performance.now() + TREE_CULL_AFTER_SCROLL_DELAY_MS;
  clearTimeout(scrollRotationStopTimeoutId);
  scrollRotationStopTimeoutId = setTimeout(() => {
    isScrollRotating = false;
    fadeOutCarBody();
  }, SCROLL_ROTATION_STOP_DELAY_MS);

  //can only spawn one tree per .15 seconds, so if the user scrolls too fast, we can spawn multiple trees at once
  
  for (let treeIndex = 0; treeIndex < TREES_PER_SCROLL; treeIndex++) {
    if (treeSpawnTimeout === "off") {
      spawnTreeOnGlobeVertex();
      treeSpawnTimeout = "on";
      setTimeout(() => {  
        treeSpawnTimeout = "off";
      }, treeSpawnInterval);
  }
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
};

const handleWheel = (event) => {
  runScrollInteraction(event.deltaY);
};

const handleTouchStart = (event) => {
  const firstTouch = event.touches[0];
  if (!firstTouch) {
    return;
  }
  hasTouchDragged = false;
  touchDragLastY = firstTouch.clientY;
};

const handleTouchMove = (event) => {
  const firstTouch = event.touches[0];
  if (!firstTouch || touchDragLastY === null) {
    return;
  }

  const deltaY = touchDragLastY - firstTouch.clientY;
  if (Math.abs(deltaY) < TOUCH_DRAG_MIN_DELTA) {
    return;
  }

  hasTouchDragged = true;
  touchDragLastY = firstTouch.clientY;
  runScrollInteraction(deltaY);
  event.preventDefault();
};

const handleTouchEnd = (event) => {
  if (!hasTouchDragged) {
    handleSceneClick(event);
  }
  hasTouchDragged = false;
  touchDragLastY = null;
};

const beginExperience = () => {
  isSceneReadyForInitialTreeSpawns = true;
  tryTriggerInitialTreeSpawns();

  if (uiParticleLayer) {
    window.setInterval(spawnFallingUiSquare, UI_SQUARE_SPAWN_INTERVAL_MS);
  }

  if (isPhoneScreen) {
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("touchcancel", handleTouchEnd, { passive: true });
  } else {
    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("click", handleSceneClick);
  }

  if (!hasTickStarted) {
    hasTickStarted = true;
    tick();
  }
};

const startExperience = () => {
  if (hasExperienceStarted || !areSceneAssetsLoaded) {
    return;
  }

  hasExperienceStarted = true;
  if (startButton) {
    startButton.disabled = true;
  }
  beginExperience();

  if (!loadingOverlay) {
    startBackgroundSongLoop();
    return;
  }

  gsap.to(".loading-overlay__start-button", {
    duration: 0.2,
    autoAlpha: 0,
  });
  gsap.to(".loading-overlay__status", {
    duration: 0.2,
    autoAlpha: 0,
  });
  gsap.to(loadingOverlay, {
    duration: LOADING_OVERLAY_EXIT_DURATION_SECONDS,
    yPercent: -100,
    ease: "power2.inOut",
    onComplete: () => {
      loadingOverlay.classList.add("is-hidden");
      startBackgroundSongLoop();
    },
  });
};

loadingManager.onProgress = (_url, loaded, total) => {
  if (!loadingStatus) {
    return;
  }
  loadingStatus.textContent = `Loading scene... ${loaded}/${total}`;
};

loadingManager.onLoad = () => {
  areSceneAssetsLoaded = true;
  updateLoadingUi();
  if (!startButton || !loadingOverlay) {
    startExperience();
  }
};

startButton?.addEventListener("click", startExperience);
updateLoadingUi();
// Sizes
const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
};
const RENDER_PIXEL_RATIO = .5;

window.addEventListener("resize", () => {
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();

  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(RENDER_PIXEL_RATIO);
});

// Camera
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height);
camera.position.z = 5;
camera.position.y = .5;
camera.position.x = 1.5;
if (isPhoneScreen) {
  camera.position.z *= 1.05;
  camera.position.x *= 0.5;
  const phoneLookAtX = camera.position.x - camera.position.x * 0.375;
  camera.lookAt(phoneLookAtX, camera.position.y, 0);
}
scene.add(camera);

// RendererM
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(RENDER_PIXEL_RATIO);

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
