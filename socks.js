// Classic script (no CDN/importmap): the bundle calls __ISOX_SOCKS_INIT__ with its own Three.js namespace.
window.__ISOX_SOCKS_INIT__ = function (THREE) {

/**
 * Procedural 3D Knitted Sock Generator for I-SOX Christmas Tree
 * Generates a single shared BufferGeometry (with UV regions for cuff, body, heel, toe)
 * and 6 distinct PBR MeshStandardMaterials with procedural knit/jacquard textures.
 */

const SOCK_STYLES = [
  { id: 'classic', name: '经典圣诞袜', en: 'Classic Christmas' },
  { id: 'nordic', name: '北欧雪花袜', en: 'Nordic Snowflake' },
  { id: 'stripes', name: '圣诞条纹袜', en: 'Christmas Stripes' },
  { id: 'ribbed', name: '羊毛罗纹袜', en: 'Wool Ribbed' },
  { id: 'argyle', name: '菱格针织袜', en: 'Argyle Knit' },
  { id: 'star', name: '星星圣诞袜', en: 'Star Christmas' },
];

// Build a smooth, natural hanging 3D sock BufferGeometry
// Coordinate space: origin near top hanging loop, sock hangs down (-Y), foot points +Z
function createSockGeometry({ radialSegments = 24, lengthSegments = 36 } = {}) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  // Spine points from top of cuff (y=0.42) down to ankle (y=-0.05), curving into foot (+Z) to toe (z=0.38, y=-0.26)
  const spine = [];
  for (let i = 0; i <= lengthSegments; i++) {
    const t = i / lengthSegments; // 0 = top of cuff, 1 = tip of toe
    let y, z, rx, rz, tilt;

    if (t < 0.22) {
      // Cuff & upper leg (slight natural drape)
      const lt = t / 0.22;
      y = 0.42 - lt * 0.22;
      z = Math.sin(lt * Math.PI) * 0.012;
      // Cuff is slightly thicker
      const cuffBulge = t < 0.14 ? 1.18 + Math.sin((t / 0.14) * Math.PI) * 0.08 : 1.0;
      rx = 0.125 * cuffBulge;
      rz = 0.135 * cuffBulge;
      tilt = 0.05 * lt;
    } else if (t < 0.52) {
      // Leg down to heel
      const lt = (t - 0.22) / 0.30;
      y = 0.20 - lt * 0.30;
      z = 0.012 + lt * 0.02;
      rx = 0.118 - lt * 0.006;
      rz = 0.128 + Math.sin(lt * Math.PI) * 0.015;
      tilt = 0.05 + lt * 0.35;
    } else if (t < 0.72) {
      // Heel bend into foot
      const lt = (t - 0.52) / 0.20;
      const angle = lt * (Math.PI * 0.46);
      y = -0.10 - Math.sin(angle) * 0.12;
      z = 0.032 + (1 - Math.cos(angle)) * 0.14;
      rx = 0.112 + Math.sin(lt * Math.PI) * 0.012; // subtle heel fullness
      rz = 0.130 + Math.sin(lt * Math.PI) * 0.02;
      tilt = 0.40 + lt * 0.95;
    } else {
      // Foot to rounded toe
      const lt = (t - 0.72) / 0.28;
      y = -0.22 - lt * 0.035;
      z = 0.172 + lt * 0.22;
      // Smoothly taper to rounded toe
      const taper = lt < 0.65 ? 1.0 - lt * 0.12 : Math.cos(((lt - 0.65) / 0.35) * (Math.PI * 0.48));
      rx = Math.max(0.004, 0.112 * taper);
      rz = Math.max(0.004, 0.125 * taper);
      tilt = 1.35 + lt * 0.15;
    }

    spine.push({ t, y, z, rx, rz, tilt });
  }

  // Generate rings
  for (let i = 0; i <= lengthSegments; i++) {
    const p = spine[i];
    const cosT = Math.cos(p.tilt);
    const sinT = Math.sin(p.tilt);

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const cx = Math.cos(theta) * p.rx;
      const cz = Math.sin(theta) * p.rz;

      // Rotate ring by tilt around X axis
      const vx = cx;
      const vy = p.y - cz * sinT;
      const vz = p.z + cz * cosT;

      positions.push(vx, vy, vz);

      // Approximate outward normal
      const nx = Math.cos(theta);
      const ny = -Math.sin(theta) * sinT;
      const nz = Math.sin(theta) * cosT;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / nLen, ny / nLen, nz / nLen);

      // UV: u wraps around, v goes 0 (top cuff) -> 1 (toe)
      uvs.push(u, p.t);
    }
  }

  // Connect rings
  const stride = radialSegments + 1;
  for (let i = 0; i < lengthSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Add inner cuff cavity (folded rim thickness + dark interior) so top isn't open/flat
  const topRing = spine[0];
  const innerDepth = 0.14;
  const innerSteps = 4;
  const baseIdx = positions.length / 3;

  for (let k = 0; k <= innerSteps; k++) {
    const kt = k / innerSteps;
    const scale = k === 0 ? 1.0 : 0.78 - kt * 0.08;
    const yOff = k === 0 ? 0.0 : -kt * innerDepth;
    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const vx = Math.cos(theta) * topRing.rx * scale;
      const vy = topRing.y + yOff;
      const vz = topRing.z + Math.sin(theta) * topRing.rz * scale;
      positions.push(vx, vy, vz);
      normals.push(-Math.cos(theta), 0.2, -Math.sin(theta));
      uvs.push(u, 0.02); // map to cuff color
    }
  }

  for (let k = 0; k < innerSteps; k++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = baseIdx + k * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Add small hanging loop at top-back of cuff
  const loopGeo = new THREE.TorusGeometry(0.038, 0.009, 6, 14);
  loopGeo.translate(0, 0.44, -0.11);
  const loopPos = loopGeo.attributes.position.array;
  const loopNorm = loopGeo.attributes.normal.array;
  const loopUv = loopGeo.attributes.uv.array;
  const loopIdx = loopGeo.index.array;
  const loopBase = positions.length / 3;

  for (let i = 0; i < loopPos.length; i += 3) {
    positions.push(loopPos[i], loopPos[i + 1], loopPos[i + 2]);
    normals.push(loopNorm[i], loopNorm[i + 1], loopNorm[i + 2]);
  }
  for (let i = 0; i < loopUv.length; i += 2) {
    uvs.push(loopUv[i], 0.03); // cuff color
  }
  for (let i = 0; i < loopIdx.length; i++) {
    indices.push(loopBase + loopIdx[i]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Generate shared knit bump/roughness canvas
function createKnitBumpCanvas(size = 512, ribbed = false) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const cols = ribbed ? 32 : 48;
  const rows = 64;
  const cw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * rh;
      // V-stitch knit bump
      const ribBoost = ribbed ? (c % 2 === 0 ? 35 : -30) : 0;
      const val = Math.min(255, Math.max(0, 155 + ribBoost));
      ctx.strokeStyle = `rgb(${val},${val},${val})`;
      ctx.lineWidth = Math.max(1.5, cw * 0.28);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + cw * 0.15, y + rh * 0.15);
      ctx.lineTo(x + cw * 0.5, y + rh * 0.85);
      ctx.lineTo(x + cw * 0.85, y + rh * 0.15);
      ctx.stroke();
    }
  }
  return canvas;
}

// Draw procedural color texture for each of the 6 styles
function createStyleColorCanvas(styleId, size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // UV v=0 is top (cuff), v=1 is bottom (toe)
  // Note: Canvas y=0 is top, which corresponds to v=1 in Three.js unless flipY=false.
  // We'll set texture.flipY = false so y=0 is v=0 (cuff) and y=size is v=1 (toe).
  const cuffY = size * 0.15;
  const heelY0 = size * 0.48;
  const heelY1 = size * 0.68;
  const toeY = size * 0.84;

  const addWoolNoise = (alpha = 0.06) => {
    const img = ctx.getImageData(0, 0, size, size);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * 255 * alpha;
      d[i] = Math.min(255, Math.max(0, d[i] + n));
      d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n));
      d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n));
    }
    ctx.putImageData(img, 0, 0);
  };

  if (styleId === 'classic') {
    // Christmas red body, ivory white cuff, heel & toe
    ctx.fillStyle = '#b81d24';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(0, 0, size, cuffY);
    // Heel patch (back side around u=0.75)
    ctx.beginPath();
    ctx.ellipse(size * 0.75, (heelY0 + heelY1) / 2, size * 0.18, (heelY1 - heelY0) * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    // Toe
    ctx.fillRect(0, toeY, size, size - toeY);
  } else if (styleId === 'nordic') {
    // Deep forest green + off-white snowflake jacquard
    ctx.fillStyle = '#184a32';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#f0ead8';
    ctx.fillRect(0, 0, size, cuffY * 0.9);
    // Snowflake bands
    const drawSnowflake = (cx, cy, r) => {
      ctx.strokeStyle = '#f0ead8';
      ctx.lineWidth = 3;
      for (let a = 0; a < 6; a++) {
        const ang = (a * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
        ctx.stroke();
      }
    };
    for (let row = 0; row < 3; row++) {
      const y = size * (0.26 + row * 0.20);
      for (let col = 0; col < 6; col++) {
        drawSnowflake((col + (row % 2) * 0.5) * (size / 6), y, 16);
      }
    }
    ctx.fillStyle = '#f0ead8';
    ctx.fillRect(0, toeY + 15, size, size - toeY);
  } else if (styleId === 'stripes') {
    // Alternating red & white horizontal stripes
    const stripes = 14;
    const sh = size / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f4efe6' : '#c41e26';
      ctx.fillRect(0, i * sh, size, sh + 1);
    }
  } else if (styleId === 'ribbed') {
    // Warm beige body with subtle vertical rib shading
    ctx.fillStyle = '#dfd0b8';
    ctx.fillRect(0, 0, size, size);
    const ribs = 32;
    const rw = size / ribs;
    for (let i = 0; i < ribs; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,240,0.22)' : 'rgba(120,95,65,0.16)';
      ctx.fillRect(i * rw, 0, rw, size);
    }
  } else if (styleId === 'argyle') {
    // Burgundy & dark green argyle diamonds + off-white cross lines
    ctx.fillStyle = '#6b1625';
    ctx.fillRect(0, 0, size, size);
    const cols = 6;
    const rows = 8;
    const dw = size / cols;
    const dh = size / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + 0.5) * dw;
        const cy = (r + 0.5) * dh;
        ctx.fillStyle = (r + c) % 2 === 0 ? '#1b422e' : '#821d2f';
        ctx.beginPath();
        ctx.moveTo(cx, cy - dh * 0.5);
        ctx.lineTo(cx + dw * 0.5, cy);
        ctx.lineTo(cx, cy + dh * 0.5);
        ctx.lineTo(cx - dw * 0.5, cy);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(239,232,216,0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.fillStyle = '#1b422e';
    ctx.fillRect(0, 0, size, cuffY * 0.85);
  } else if (styleId === 'star') {
    // Deep navy blue + golden stars + off-white cuff
    ctx.fillStyle = '#16264c';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#f3ede0';
    ctx.fillRect(0, 0, size, cuffY);
    const drawStar = (cx, cy, r) => {
      ctx.fillStyle = '#e6b84c';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.42;
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const x = cx + Math.cos(ang) * rad;
        const y = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    };
    for (let row = 0; row < 4; row++) {
      const y = size * (0.24 + row * 0.17);
      for (let col = 0; col < 5; col++) {
        drawStar((col + (row % 2) * 0.5) * (size / 5), y, 13);
      }
    }
  }

  addWoolNoise(0.07);
  return canvas;
}

function createSockMaterials() {
  const normalBump = new THREE.CanvasTexture(createKnitBumpCanvas(512, false));
  normalBump.wrapS = THREE.RepeatWrapping;
  normalBump.wrapT = THREE.RepeatWrapping;

  const ribbedBump = new THREE.CanvasTexture(createKnitBumpCanvas(512, true));
  ribbedBump.wrapS = THREE.RepeatWrapping;
  ribbedBump.wrapT = THREE.RepeatWrapping;

  const materials = {};
  for (const style of SOCK_STYLES) {
    const colorCanvas = createStyleColorCanvas(style.id, 512);
    const map = new THREE.CanvasTexture(colorCanvas);
    map.flipY = false;
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;

    materials[style.id] = new THREE.MeshStandardMaterial({
      map,
      bumpMap: style.id === 'ribbed' ? ribbedBump : normalBump,
      bumpScale: style.id === 'ribbed' ? 0.025 : 0.015,
      roughness: 0.9,
      metalness: 0.0,
    });
  }
  return materials;
}

const geo = createSockGeometry({ radialSegments: 20, lengthSegments: 28 });
const matMap = createSockMaterials();
const mats = SOCK_STYLES.map((s) => matMap[s.id]);

return (window.__ISOX_SOCKS__ = {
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
    const mesh = group.children[idx % 6];
    const instIdx = Math.floor(idx / 6);
    if (mesh && instIdx < mesh.count) mesh.setMatrixAt(instIdx, dummy.matrix);
  },
  flush(group) {
    if (!group || !group.children) return;
    for (const c of group.children) if (c.instanceMatrix) c.instanceMatrix.needsUpdate = true;
  },
});
};
