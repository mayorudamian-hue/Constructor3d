import * as THREE from 'three';
import { jsPDF } from 'jspdf';
import type { SceneObject, SheetOrientation } from '../types/scene';

const CRCT = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(b: Uint8Array): number {
  let c = -1;
  for (let i = 0; i < b.length; i++) {
    c = CRCT[(c ^ b[i]) & 255] ^ (c >>> 8);
  }
  return (c ^ -1) >>> 0;
}

export function zipar(files: { name: string; data: Uint8Array }[]): Blob {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const cd: Uint8Array[] = [];
  let off = 0;

  for (const f of files) {
    const nm = enc.encode(f.name);
    const crc = crc32(f.data);
    const sz = f.data.length;
    const h = new DataView(new ArrayBuffer(30));
    const c = new DataView(new ArrayBuffer(46));

    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x0800, true);
    h.setUint16(12, 0x21, true);
    h.setUint32(14, crc, true);
    h.setUint32(18, sz, true);
    h.setUint32(22, sz, true);
    h.setUint16(26, nm.length, true);

    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 0x0800, true);
    c.setUint16(14, 0x21, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, sz, true);
    c.setUint32(24, sz, true);
    c.setUint16(28, nm.length, true);
    c.setUint32(42, off, true);

    parts.push(new Uint8Array(h.buffer), nm, f.data);
    cd.push(new Uint8Array(c.buffer), nm);
    off += 30 + nm.length + sz;
  }

  const cds = cd.reduce((a, b) => a + b.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.length, true);
  e.setUint16(10, files.length, true);
  e.setUint32(12, cds, true);
  e.setUint32(16, off, true);

  const blobParts: BlobPart[] = [
    ...parts.map((p) => p.slice().buffer),
    ...cd.map((p) => p.slice().buffer),
    new Uint8Array(e.buffer).slice().buffer,
  ];
  return new Blob(blobParts, { type: 'application/zip' });
}

export const nombreArch = (n: string): string =>
  String(n || '')
    .trim()
    .replace(/[\\/:*?"<>|\s]+/g, '_')
    .replace(/\.(json|obj|mtl|zip|pdf)$/i, '') || 'escena';

export const ascii = (s: string): string =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9_-]+/g, '_');

const MIMES: Record<string, string> = {
  '.json': 'application/json',
  '.obj': 'text/plain',
  '.zip': 'application/zip',
  '.png': 'image/png',
  '.pdf': 'application/pdf',
};

export async function downloadBlob(blob: Blob, name: string): Promise<boolean> {
  const ext = (name.match(/\.[A-Za-z0-9]+$/) || [''])[0].toLowerCase();
  const win = window as unknown as {
    showSaveFilePicker?: (opts: unknown) => Promise<{
      createWritable: () => Promise<{ write: (b: Blob) => Promise<void>; close: () => Promise<void> }>;
    }>;
  };
  if (win.showSaveFilePicker && MIMES[ext]) {
    try {
      const h = await win.showSaveFilePicker({
        id: ext === '.png' ? 'capturas3d' : 'escenas3d',
        startIn: ext === '.png' ? 'pictures' : 'documents',
        suggestedName: name,
        types: [
          {
            description: 'Archivo ' + ext,
            accept: { [MIMES[ext]]: [ext] },
          },
        ],
      });
      const w = await h.createWritable();
      await w.write(blob);
      await w.close();
      return true;
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'name' in err && (err as { name: string }).name === 'AbortError') {
        return false;
      }
    }
  }
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return true;
}

export function buildObjExport(
  objs: SceneObject[],
  rawName: string,
  conMat: boolean
): { filename: string; blob: Blob } {
  const nom = nombreArch(rawName);
  const L: string[] = [
    '# Constructor 3D de Matemática · unidades: metros · eje Y hacia arriba',
  ];
  const mats = new Map<THREE.Material, string>();
  const texs = new Map<THREE.Texture, string | null>();
  const files: { name: string; data: Uint8Array }[] = [];
  const mtl: string[] = [];
  let mc = 0;
  let tc = 0;
  let ov = 0;
  let ot = 0;
  let on = 0;

  if (conMat) L.push(`mtllib ${nom}.mtl`);
  const fx = (n: number) => String(Math.round(n * 1e5) / 1e5);

  const textura = (m: THREE.Material & { map?: THREE.Texture | null }): string | null => {
    const mp = m.map;
    if (!mp || !mp.image) return null;
    if (texs.has(mp)) return texs.get(mp) ?? null;
    let fn: string | null = null;
    try {
      const im = mp.image as HTMLImageElement | HTMLCanvasElement;
      const c = document.createElement('canvas');
      c.width = (im as HTMLCanvasElement).width || (im as HTMLImageElement).naturalWidth;
      c.height = (im as HTMLCanvasElement).height || (im as HTMLImageElement).naturalHeight;
      c.getContext('2d')!.drawImage(im, 0, 0);
      const b = atob(c.toDataURL('image/png').split(',')[1]);
      const u = new Uint8Array(b.length);
      for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      fn = `${nom}_tex${++tc}.png`;
      files.push({ name: fn, data: u });
    } catch {
      fn = null;
    }
    texs.set(mp, fn);
    return fn;
  };

  const matNom = (m: THREE.Material): string => {
    if (mats.has(m)) return mats.get(m)!;
    const n = `mat${++mc}`;
    mats.set(m, n);
    const std = m as THREE.MeshStandardMaterial;
    const h = std.color ? std.color.getHex() : 0xcccccc;
    const fn = textura(std);
    const c = fn
      ? ['1', '1', '1']
      : [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => fx(v / 255));
    mtl.push(`newmtl ${n}`, 'Ka 1 1 1', `Kd ${c.join(' ')}`, 'Ks 0.1 0.1 0.1', 'd 1', 'illum 2');
    if (fn) {
      mtl.push(`map_Kd ${fn}`);
      if (std.transparent) mtl.push(`map_d ${fn}`);
    }
    mtl.push('');
    return n;
  };

  objs.forEach((o, oi) => {
    o.h.updateMatrixWorld(true);
    let k = 0;
    o.h.traverseVisible((obj3d) => {
      const me = obj3d as THREE.Mesh;
      if (o.tm && obj3d === o.tm) return;
      if (!me.isMesh || !me.geometry || !me.geometry.attributes.position) return;
      const g = me.geometry;
      const P = g.attributes.position;
      if (!P.count) return;
      const UV = g.attributes.uv;
      const N = g.attributes.normal;
      const hasUV = !!UV && UV.count === P.count;
      const hasN = !!N && N.count === P.count;
      const ix = g.index;
      const mw = me.matrixWorld;
      const nm = new THREE.Matrix3().getNormalMatrix(mw);
      const v = new THREE.Vector3();
      const baseObjName = ascii(o.nombre) || 'objeto';
      L.push(`o ${oi + 1}_${baseObjName}${k++ ? `_${k}` : ''}`);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(mw);
        L.push(`v ${fx(v.x)} ${fx(v.y)} ${fx(v.z)}`);
      }
      if (hasUV) {
        for (let i = 0; i < UV.count; i++) {
          L.push(`vt ${fx(UV.getX(i))} ${fx(UV.getY(i))}`);
        }
      }
      if (hasN) {
        for (let i = 0; i < N.count; i++) {
          v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
          L.push(`vn ${fx(v.x)} ${fx(v.y)} ${fx(v.z)}`);
        }
      }
      const totalIdx = ix ? ix.count : P.count;
      const gr = g.groups.length
        ? g.groups
        : [{ start: 0, count: totalIdx, materialIndex: 0 }];
      const ref = (j: number) =>
        `${ov + j + 1}${hasUV ? `/${ot + j + 1}` : ''}${hasN ? `${hasUV ? '/' : '//'}${on + j + 1}` : ''}`;

      for (const q of gr) {
        if (conMat) {
          const mat = Array.isArray(me.material)
            ? me.material[q.materialIndex ?? 0]
            : me.material;
          if (mat) L.push(`usemtl ${matNom(mat)}`);
        }
        const end = Math.min(q.start + q.count, totalIdx);
        for (let i = q.start; i + 2 < end; i += 3) {
          const a = ix ? ix.getX(i) : i;
          const b = ix ? ix.getX(i + 1) : i + 1;
          const c = ix ? ix.getX(i + 2) : i + 2;
          L.push(`f ${ref(a)} ${ref(b)} ${ref(c)}`);
        }
      }
      ov += P.count;
      if (hasUV) ot += UV.count;
      if (hasN) on += N.count;
    });
  });

  const enc = new TextEncoder();
  const obj = L.join('\n') + '\n';
  if (!conMat) {
    return {
      filename: `${nom}.obj`,
      blob: new Blob([obj], { type: 'text/plain' }),
    };
  }
  files.unshift(
    { name: `${nom}.obj`, data: enc.encode(obj) },
    { name: `${nom}.mtl`, data: enc.encode('# Materiales\n' + mtl.join('\n')) }
  );
  return {
    filename: `${nom}.zip`,
    blob: zipar(files),
  };
}

export interface PdfPageExportInput {
  dataUrl: string;
  orientation: SheetOrientation;
}

export async function exportPdfDocument(
  pages: PdfPageExportInput[],
  rawName: string
): Promise<boolean> {
  if (!pages.length) return false;
  const nom = nombreArch(rawName || 'hojas_a4');
  const first = pages[0];
  const pdf = new jsPDF({
    orientation: first.orientation === 'landscape' ? 'l' : 'p',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pages.forEach((page, index) => {
    const orient = page.orientation === 'landscape' ? 'l' : 'p';
    const wMm = orient === 'l' ? 297 : 210;
    const hMm = orient === 'l' ? 210 : 297;
    if (index > 0) {
      pdf.addPage('a4', orient);
    }
    pdf.addImage(page.dataUrl, 'PNG', 0, 0, wMm, hMm, undefined, 'FAST');
  });

  const blob = pdf.output('blob');
  return downloadBlob(blob, `${nom}.pdf`);
}
