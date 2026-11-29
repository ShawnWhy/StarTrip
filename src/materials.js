import * as THREE from "three";

export const createIncandescentMaterial = (emissiveColor) => {
  return new THREE.MeshStandardMaterial({
    color: emissiveColor,
    emissive: emissiveColor,
    emissiveIntensity: 2,
    metalness: 0.05,
    roughness: 0.35,
    toneMapped: false,
  });
};

const greenLightIncandescentMaterial = createIncandescentMaterial(0x5aff64);
const redLightIncandescentMaterial = createIncandescentMaterial(0xff4a4a);
const yellowLightIncandescentMaterial = createIncandescentMaterial(0xffe066);
const blueLightIncandescentMaterial = createIncandescentMaterial(0x57a0ff);
const orangeLightIncandescentMaterial = createIncandescentMaterial(0xff9b42);

export const xmasSphereIncandescentMaterials = [
  greenLightIncandescentMaterial,
  redLightIncandescentMaterial,
  yellowLightIncandescentMaterial,
  blueLightIncandescentMaterial,
  orangeLightIncandescentMaterial,
];

export const applyStandardMaterialShadows = (root) => {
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

export const applyYellowIlluminationMaterial = (mesh, targetOpacity) => {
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

export const applyBlueIlluminationMaterialOpaque = (mesh) => {
  const applyMaterial = (material) => {
    if (material?.isMeshStandardMaterial) {
      material.color.set(0x57a0ff);
      material.emissive.set(0x3f7de0);
      material.emissiveIntensity = 1.3;
      material.transparent = false;
      material.opacity = 1;
      material.needsUpdate = true;
      return;
    }

    const replacementMaterial = new THREE.MeshStandardMaterial({
      color: 0x57a0ff,
      emissive: 0x3f7de0,
      emissiveIntensity: 1.3,
      transparent: false,
      opacity: 1,
      metalness: 0.1,
      roughness: 0.55,
    });
    mesh.material = replacementMaterial;
  };

  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map((material) => {
      if (material?.isMeshStandardMaterial) {
        material.color.set(0x57a0ff);
        material.emissive.set(0x3f7de0);
        material.emissiveIntensity = 1.3;
        material.transparent = false;
        material.opacity = 1;
        material.needsUpdate = true;
        return material;
      }

      return new THREE.MeshStandardMaterial({
        color: 0x57a0ff,
        emissive: 0x3f7de0,
        emissiveIntensity: 1.3,
        transparent: false,
        opacity: 1,
        metalness: 0.1,
        roughness: 0.55,
      });
    });
    return;
  }

  applyMaterial(mesh.material);
};

export const applyOpaqueOrangeYellowEmissionMaterial = (mesh) => {
  const applyMaterial = (material) => {
    if (material?.isMeshStandardMaterial) {
      material.color.set(0xffc24a);
      material.emissive.set(0xff9a1f);
      material.emissiveIntensity = 1.5;
      material.transparent = false;
      material.opacity = 1;
      material.needsUpdate = true;
      return;
    }

    const replacementMaterial = new THREE.MeshStandardMaterial({
      color: 0xffc24a,
      emissive: 0xff9a1f,
      emissiveIntensity: 1.5,
      transparent: false,
      opacity: 1,
      metalness: 0.08,
      roughness: 0.5,
    });
    mesh.material = replacementMaterial;
  };

  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map((material) => {
      if (material?.isMeshStandardMaterial) {
        material.color.set(0xffc24a);
        material.emissive.set(0xff9a1f);
        material.emissiveIntensity = 1.5;
        material.transparent = false;
        material.opacity = 1;
        material.needsUpdate = true;
        return material;
      }

      return new THREE.MeshStandardMaterial({
        color: 0xffc24a,
        emissive: 0xff9a1f,
        emissiveIntensity: 1.5,
        transparent: false,
        opacity: 1,
        metalness: 0.08,
        roughness: 0.5,
      });
    });
    return;
  }

  applyMaterial(mesh.material);
};

export const applyOpaqueOrangeYellowStandardMaterial = (mesh) => {
  const applyMaterial = (material) => {
    if (material?.isMeshStandardMaterial) {
      material.color.set(0xffc24a);
      material.emissive.set(0x000000);
      material.emissiveIntensity = 0;
      material.transparent = false;
      material.opacity = 1;
      material.needsUpdate = true;
      return;
    }

    const replacementMaterial = new THREE.MeshStandardMaterial({
      color: 0xffc24a,
      emissive: 0x000000,
      emissiveIntensity: 0,
      transparent: false,
      opacity: 1,
      metalness: 0.08,
      roughness: 0.5,
    });
    mesh.material = replacementMaterial;
  };

  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map((material) => {
      if (material?.isMeshStandardMaterial) {
        material.color.set(0xffc24a);
        material.emissive.set(0x000000);
        material.emissiveIntensity = 0;
        material.transparent = false;
        material.opacity = 1;
        material.needsUpdate = true;
        return material;
      }

      return new THREE.MeshStandardMaterial({
        color: 0xffc24a,
        emissive: 0x000000,
        emissiveIntensity: 0,
        transparent: false,
        opacity: 1,
        metalness: 0.08,
        roughness: 0.5,
      });
    });
    return;
  }

  applyMaterial(mesh.material);
};

export const getMeshMaterials = (mesh) => {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  return materials.filter(Boolean);
};
