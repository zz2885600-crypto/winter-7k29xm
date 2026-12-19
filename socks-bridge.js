import { SOCK_STYLES, createSockGeometry, createSockMaterials } from './socks.js';

const geo = createSockGeometry({ radialSegments: 20, lengthSegments: 28 });
const matMap = createSockMaterials();
const mats = SOCK_STYLES.map((s) => matMap[s.id]);

window.__ISOX_SOCKS__ = {
  geo,
  mats,
  updateSock(group, idx, dummy, time) {
    if (!group || !group.children || group.children.length < 6) return;
    // Keep cuff up with gentle natural hanging sway
    const swayX = Math.sin(time * 1.2 + idx * 1.7) * 0.08;
    const swayZ = Math.cos(time * 1.05 + idx * 1.3) * 0.08;
    dummy.rotation.set(swayX, dummy.rotation.y, swayZ);
    const uniformScale = Math.max(dummy.scale.x, dummy.scale.y, dummy.scale.z) * 2.3;
    dummy.scale.set(uniformScale, uniformScale, uniformScale);
    dummy.updateMatrix();
    const styleIdx = idx % 6;
    const instIdx = Math.floor(idx / 6);
    const mesh = group.children[styleIdx];
    if (mesh && instIdx < mesh.count) {
      mesh.setMatrixAt(instIdx, dummy.matrix);
    }
  },
  flush(group) {
    if (!group || !group.children) return;
    for (const c of group.children) {
      if (c.instanceMatrix) c.instanceMatrix.needsUpdate = !0;
    }
  },
};
