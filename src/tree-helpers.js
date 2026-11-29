export const getFirstMeshWithGeometry = (root) => {
  let meshWithGeometry = null;
  root.traverse((child) => {
    if (meshWithGeometry || !child.isMesh || !child.geometry?.attributes?.position) {
      return;
    }
    meshWithGeometry = child;
  });
  return meshWithGeometry;
};

export const isWorldPointVisibleToCamera = (
  worldPoint,
  worldNormal,
  cameraWorldPosition,
  projectedPoint,
  treeToCamera,
  camera
) => {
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

export const animateXmasSpheresDropIn = (treeRoot, gsap, dropOffsetY, staggerSeconds) => {
  const xmasCloneSpheres = [];

  treeRoot.traverse((child) => {
    if (child.name && child.name.startsWith("Sphere")) {
      xmasCloneSpheres.push(child);
    }
  });

  xmasCloneSpheres.forEach((sphereChild, sphereIndex) => {
    sphereChild.visible = true;
    const targetY = sphereChild.position.y;
    sphereChild.position.y = targetY + dropOffsetY;
    gsap.to(sphereChild.position, {
      duration: 0.25,
      y: targetY,
      delay: sphereIndex * staggerSeconds,
      ease: "power2.out",
    });
  });
};
