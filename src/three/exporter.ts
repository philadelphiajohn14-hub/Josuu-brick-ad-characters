import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import JSZip from 'jszip';
import { ExportFormat } from '../types/characters';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function serializeObject(
  object: THREE.Object3D,
  format: ExportFormat
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (format === 'obj') {
      try {
        const objExporter = new OBJExporter();
        const objText = objExporter.parse(object);
        resolve(new Blob([objText], { type: 'text/plain;charset=utf-8' }));
      } catch (err) {
        reject(err);
      }
      return;
    }

    const gltfExporter = new GLTFExporter();
    const isBinary = format === 'glb';
    gltfExporter.parse(
      object,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(new Blob([result], { type: 'model/gltf-binary' }));
        } else {
          const json = JSON.stringify(result, null, 2);
          resolve(new Blob([json], { type: 'model/gltf+json' }));
        }
      },
      (err) => reject(err),
      {
        binary: isBinary,
        onlyVisible: true,
        trs: false,
      }
    );
  });
}

function cloneCentered(object: THREE.Object3D): THREE.Object3D {
  const clone = object.clone(true);
  clone.position.set(0, 0, 0);
  clone.rotation.set(0, 0, 0);
  clone.scale.set(1, 1, 1);
  clone.updateMatrixWorld(true);
  return clone;
}

export async function exportSingleCharacter(
  object: THREE.Object3D,
  filenameBase: string,
  format: ExportFormat
): Promise<void> {
  const clean = cloneCentered(object);
  const blob = await serializeObject(clean, format);
  triggerDownload(blob, `${filenameBase}.${format}`);
}

export async function exportAllCombinedScene(
  entries: { name: string; object: THREE.Object3D }[],
  format: ExportFormat
): Promise<void> {
  const bundle = new THREE.Group();
  bundle.name = 'JOSUU_All_Characters';

  const spacing = 1.25;
  const startX = -((entries.length - 1) * spacing) / 2;

  entries.forEach((entry, index) => {
    const clone = cloneCentered(entry.object);
    clone.position.set(startX + index * spacing, 0, 0);
    bundle.add(clone);
  });

  bundle.updateMatrixWorld(true);
  const blob = await serializeObject(bundle, format);
  triggerDownload(blob, `JOSUU_All_Characters.${format}`);
}

export async function exportAllIndividualZip(
  entries: { name: string; object: THREE.Object3D }[],
  format: ExportFormat
): Promise<void> {
  const zip = new JSZip();
  for (const entry of entries) {
    const clean = cloneCentered(entry.object);
    const blob = await serializeObject(clean, format);
    const arrayBuffer = await blob.arrayBuffer();
    zip.file(`${entry.name}.${format}`, arrayBuffer);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(zipBlob, `JOSUU_Characters_${format.toUpperCase()}.zip`);
}
