// Minimal GLB (glTF 2.0 binary) loader for the static meshes this page uses.
// Written in-house so the page needs no extra downloaded dependency.
// Supports: node hierarchy (TRS or matrix), indexed/non-indexed triangle
// primitives, POSITION / NORMAL / TEXCOORD_0, PBR metallic-roughness factors,
// base-colour + emissive textures embedded in the binary chunk, alpha modes.
// Not supported (not needed here): skins, morph targets, animations, sparse
// accessors, cameras, KHR extensions.
import * as THREE from 'three';

const COMPONENT = {
  5120: Int8Array, 5121: Uint8Array, 5122: Int16Array,
  5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array,
};
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

export async function loadGLB(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url} (HTTP ${res.status})`);
  const buf = await res.arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error(`${url} is not a GLB file`);

  let json = null, bin = null, off = 12;
  while (off < buf.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    const start = off + 8;
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, start, len)));
    else if (type === 0x004e4942) bin = buf.slice(start, start + len);
    off = start + len;
  }
  if (!json) throw new Error(`${url} has no JSON chunk`);

  const bufferView = (i) => {
    const bv = json.bufferViews[i];
    return { data: bin, byteOffset: bv.byteOffset || 0, byteLength: bv.byteLength, byteStride: bv.byteStride };
  };

  const accessorCache = new Map();
  function accessor(i) {
    if (accessorCache.has(i)) return accessorCache.get(i);
    const a = json.accessors[i];
    const Typed = COMPONENT[a.componentType];
    const itemSize = SIZE[a.type];
    const bv = bufferView(a.bufferView);
    const elemBytes = Typed.BYTES_PER_ELEMENT * itemSize;
    const start = bv.byteOffset + (a.byteOffset || 0);
    let array;
    if (bv.byteStride && bv.byteStride !== elemBytes) {
      // Interleaved: de-interleave into a tight array.
      array = new Typed(a.count * itemSize);
      const src = new DataView(bv.data);
      const getter = {
        5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16',
        5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32',
      }[a.componentType];
      for (let e = 0; e < a.count; e++) {
        for (let c = 0; c < itemSize; c++) {
          array[e * itemSize + c] = src[getter](start + e * bv.byteStride + c * Typed.BYTES_PER_ELEMENT, true);
        }
      }
    } else {
      array = new Typed(bv.data.slice(start, start + a.count * elemBytes));
    }
    const attr = new THREE.BufferAttribute(array, itemSize, !!a.normalized);
    accessorCache.set(i, attr);
    return attr;
  }

  const textureCache = new Map();
  async function texture(info, srgb) {
    if (!info) return null;
    const key = `${info.index}:${srgb}`;
    if (textureCache.has(key)) return textureCache.get(key);
    const tex = json.textures[info.index];
    // WebP textures live under the EXT_texture_webp extension.
    const src = tex.extensions?.EXT_texture_webp?.source ?? tex.source;
    const img = src !== undefined ? json.images[src] : undefined;
    if (!img || img.bufferView === undefined) return null;
    const bv = bufferView(img.bufferView);
    const blob = new Blob([new Uint8Array(bv.data, bv.byteOffset, bv.byteLength)], { type: img.mimeType });
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'none' });
    const t = new THREE.Texture(bitmap);
    t.flipY = false;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
    textureCache.set(key, t);
    return t;
  }

  const materials = await Promise.all((json.materials || []).map(async (m) => {
    const pbr = m.pbrMetallicRoughness || {};
    const c = pbr.baseColorFactor || [1, 1, 1, 1];
    const mat = new THREE.MeshStandardMaterial({
      name: m.name || '',
      color: new THREE.Color().setRGB(c[0], c[1], c[2], THREE.LinearSRGBColorSpace),
      opacity: c[3],
      metalness: pbr.metallicFactor ?? 1,
      roughness: pbr.roughnessFactor ?? 1,
      side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    });
    mat.map = await texture(pbr.baseColorTexture, true);
    mat.metalnessMap = mat.roughnessMap = await texture(pbr.metallicRoughnessTexture, false);
    mat.normalMap = await texture(m.normalTexture, false);
    if (m.emissiveFactor) mat.emissive.setRGB(...m.emissiveFactor, THREE.LinearSRGBColorSpace);
    mat.emissiveMap = await texture(m.emissiveTexture, true);
    if (m.alphaMode === 'BLEND') { mat.transparent = true; mat.depthWrite = false; }
    else if (m.alphaMode === 'MASK') mat.alphaTest = m.alphaCutoff ?? 0.5;
    return mat;
  }));
  const defaultMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.6 });

  function buildMesh(i, name) {
    const def = json.meshes[i];
    const parts = def.primitives.filter((p) => p.mode === undefined || p.mode === 4).map((p) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', accessor(p.attributes.POSITION));
      if (p.attributes.NORMAL !== undefined) g.setAttribute('normal', accessor(p.attributes.NORMAL));
      if (p.attributes.TEXCOORD_0 !== undefined) g.setAttribute('uv', accessor(p.attributes.TEXCOORD_0));
      if (p.indices !== undefined) g.setIndex(accessor(p.indices));
      if (p.attributes.NORMAL === undefined) g.computeVertexNormals();
      const mat = p.material !== undefined ? materials[p.material] : defaultMat;
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    });
    if (parts.length === 1) { parts[0].name = name; return parts[0]; }
    const grp = new THREE.Group();
    grp.name = name;
    parts.forEach((m, k) => { m.name = `${name}_${k}`; grp.add(m); });
    return grp;
  }

  function buildNode(i) {
    const n = json.nodes[i];
    const name = n.name || `node${i}`;
    const obj = n.mesh !== undefined ? buildMesh(n.mesh, name) : new THREE.Group();
    obj.name = name;
    if (n.matrix) {
      new THREE.Matrix4().fromArray(n.matrix).decompose(obj.position, obj.quaternion, obj.scale);
    } else {
      if (n.translation) obj.position.fromArray(n.translation);
      if (n.rotation) obj.quaternion.fromArray(n.rotation);
      if (n.scale) obj.scale.fromArray(n.scale);
    }
    (n.children || []).forEach((c) => obj.add(buildNode(c)));
    return obj;
  }

  const sceneDef = json.scenes[json.scene || 0];
  const root = new THREE.Group();
  root.name = url;
  sceneDef.nodes.forEach((i) => root.add(buildNode(i)));
  return root;
}
