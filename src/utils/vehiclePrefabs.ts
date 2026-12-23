import type { ObjectVehicleConfig, PrimitiveType, Vec3, VehicleKind } from '../types/scene';

export type VehiclePartRole = 'wheel_front' | 'wheel_rear' | 'steer' | 'seat' | 'body';

export interface VehiclePartRecipe {
  nombre: string;
  tipo: PrimitiveType;
  /** Local offset in User coordinates (X right, Y forward, Z up) relative to vehicle bottom-center */
  p: Vec3;
  d: Vec3;
  gi?: number;
  inc?: number;
  roll?: number;
  co: string;
  opacity?: number;
  shininess?: number;
  metalness?: number;
  roughness?: number;
  role: VehiclePartRole;
}

export interface VehiclePrefabSpec {
  kind: VehicleKind;
  label: string;
  groupName: string;
  /** Seat surface offset in User coords (X right, Y forward, Z up above floor y=0) */
  seatLocalUser: Vec3;
  defaultConfig: ObjectVehicleConfig;
  parts: readonly VehiclePartRecipe[];
}

export function detectVehiclePartRole(name: string): VehiclePartRole {
  const n = name.trim().toLowerCase();
  if (!n) return 'body';
  if (
    n.includes('rueda del') ||
    n.includes('rueda front') ||
    n.includes('llanta del') ||
    n.includes('front wheel')
  ) {
    return 'wheel_front';
  }
  if (
    n.includes('rueda') ||
    n.includes('llanta') ||
    n.includes('neumatico') ||
    n.includes('neumático') ||
    n.includes('wheel')
  ) {
    return 'wheel_rear';
  }
  if (
    n.includes('manubrio') ||
    n.includes('volante') ||
    n.includes('timon') ||
    n.includes('timón') ||
    n.includes('horquilla') ||
    n.includes('steer')
  ) {
    return 'steer';
  }
  if (
    n.includes('asiento') ||
    n.includes('sillin') ||
    n.includes('sillín') ||
    n.includes('butaca') ||
    n.includes('seat')
  ) {
    return 'seat';
  }
  return 'body';
}

export function getDefaultSeatOffsetUser(kind: VehicleKind): Vec3 {
  switch (kind) {
    case 'bici':
      return { x: 0, y: -0.14, z: 0.74 };
    case 'moto':
      return { x: 0, y: -0.14, z: 0.74 };
    case 'auto':
      return { x: 0, y: -0.05, z: 0.48 };
    case 'camion':
      return { x: 0, y: 0.78, z: 0.72 };
    case 'tractor':
      return { x: 0, y: -0.24, z: 0.96 };
  }
}

export const VEHICLE_PREFAB_SPECS: Record<VehicleKind, VehiclePrefabSpec> = {
  bici: {
    kind: 'bici',
    label: 'Bicicleta',
    groupName: 'Bicicleta',
    seatLocalUser: { x: 0, y: -0.14, z: 0.74 },
    defaultConfig: {
      enabled: true,
      kind: 'bici',
      maxSpeed: 8.5,
      turnSpeedDeg: 145,
      forwardYawDeg: 0,
      seatOffset: { x: 0, y: -0.14, z: 0.74 },
    },
    parts: [
      {
        nombre: 'Rueda delantera',
        tipo: 'Cilindro',
        p: { x: 0.045, y: 0.56, z: 0.31 },
        d: { x: 0.62, y: 0.62, z: 0.09 },
        roll: 90,
        co: '#1e293b',
        roughness: 0.85,
        role: 'wheel_front',
      },
      {
        nombre: 'Llanta delantera',
        tipo: 'Cilindro',
        p: { x: 0.05, y: 0.56, z: 0.31 },
        d: { x: 0.38, y: 0.38, z: 0.1 },
        roll: 90,
        co: '#cbd5e1',
        metalness: 0.65,
        roughness: 0.3,
        role: 'wheel_front',
      },
      {
        nombre: 'Rueda trasera',
        tipo: 'Cilindro',
        p: { x: 0.045, y: -0.56, z: 0.31 },
        d: { x: 0.62, y: 0.62, z: 0.09 },
        roll: 90,
        co: '#1e293b',
        roughness: 0.85,
        role: 'wheel_rear',
      },
      {
        nombre: 'Llanta trasera',
        tipo: 'Cilindro',
        p: { x: 0.05, y: -0.56, z: 0.31 },
        d: { x: 0.38, y: 0.38, z: 0.1 },
        roll: 90,
        co: '#cbd5e1',
        metalness: 0.65,
        roughness: 0.3,
        role: 'wheel_rear',
      },
      {
        nombre: 'Cuadro superior',
        tipo: 'Cubo',
        p: { x: 0, y: 0.04, z: 0.62 },
        d: { x: 0.06, y: 0.64, z: 0.06 },
        inc: 10,
        co: '#0ea5e9',
        metalness: 0.4,
        roughness: 0.35,
        role: 'body',
      },
      {
        nombre: 'Cuadro diagonal',
        tipo: 'Cubo',
        p: { x: 0, y: 0.08, z: 0.35 },
        d: { x: 0.06, y: 0.62, z: 0.06 },
        inc: -38,
        co: '#0ea5e9',
        metalness: 0.4,
        roughness: 0.35,
        role: 'body',
      },
      {
        nombre: 'Vaina trasera',
        tipo: 'Cubo',
        p: { x: 0, y: -0.34, z: 0.36 },
        d: { x: 0.08, y: 0.56, z: 0.05 },
        inc: -18,
        co: '#0284c7',
        metalness: 0.4,
        roughness: 0.35,
        role: 'body',
      },
      {
        nombre: 'Tubo asiento',
        tipo: 'Cilindro',
        p: { x: 0, y: -0.14, z: 0.32 },
        d: { x: 0.05, y: 0.05, z: 0.42 },
        inc: -12,
        co: '#94a3b8',
        metalness: 0.7,
        roughness: 0.25,
        role: 'body',
      },
      {
        nombre: 'Asiento bici',
        tipo: 'Cubo',
        p: { x: 0, y: -0.14, z: 0.72 },
        d: { x: 0.16, y: 0.26, z: 0.06 },
        co: '#0f172a',
        roughness: 0.75,
        role: 'seat',
      },
      {
        nombre: 'Horquilla dirección',
        tipo: 'Cilindro',
        p: { x: 0, y: 0.42, z: 0.32 },
        d: { x: 0.055, y: 0.055, z: 0.56 },
        inc: 18,
        co: '#0284c7',
        metalness: 0.5,
        roughness: 0.3,
        role: 'steer',
      },
      {
        nombre: 'Manubrio bici',
        tipo: 'Cilindro',
        p: { x: 0.27, y: 0.34, z: 0.87 },
        d: { x: 0.045, y: 0.045, z: 0.54 },
        roll: 90,
        co: '#334155',
        metalness: 0.55,
        roughness: 0.35,
        role: 'steer',
      },
      {
        nombre: 'Caja pedalier',
        tipo: 'Cilindro',
        p: { x: 0.07, y: -0.1, z: 0.29 },
        d: { x: 0.18, y: 0.18, z: 0.14 },
        roll: 90,
        co: '#475569',
        metalness: 0.7,
        roughness: 0.3,
        role: 'body',
      },
    ],
  },
  moto: {
    kind: 'moto',
    label: 'Moto',
    groupName: 'Moto',
    seatLocalUser: { x: 0, y: -0.14, z: 0.74 },
    defaultConfig: {
      enabled: true,
      kind: 'moto',
      maxSpeed: 13.5,
      turnSpeedDeg: 135,
      forwardYawDeg: 0,
      seatOffset: { x: 0, y: -0.14, z: 0.74 },
    },
    parts: [
      {
        nombre: 'Rueda delantera',
        tipo: 'Cilindro',
        p: { x: 0.08, y: 0.68, z: 0.31 },
        d: { x: 0.62, y: 0.62, z: 0.16 },
        roll: 90,
        co: '#111827',
        roughness: 0.85,
        role: 'wheel_front',
      },
      {
        nombre: 'Llanta delantera',
        tipo: 'Cilindro',
        p: { x: 0.085, y: 0.68, z: 0.31 },
        d: { x: 0.36, y: 0.36, z: 0.17 },
        roll: 90,
        co: '#e2e8f0',
        metalness: 0.7,
        roughness: 0.28,
        role: 'wheel_front',
      },
      {
        nombre: 'Rueda trasera',
        tipo: 'Cilindro',
        p: { x: 0.1, y: -0.66, z: 0.32 },
        d: { x: 0.64, y: 0.64, z: 0.2 },
        roll: 90,
        co: '#111827',
        roughness: 0.85,
        role: 'wheel_rear',
      },
      {
        nombre: 'Llanta trasera',
        tipo: 'Cilindro',
        p: { x: 0.105, y: -0.66, z: 0.32 },
        d: { x: 0.36, y: 0.36, z: 0.21 },
        roll: 90,
        co: '#e2e8f0',
        metalness: 0.7,
        roughness: 0.28,
        role: 'wheel_rear',
      },
      {
        nombre: 'Motor chasis',
        tipo: 'Cubo',
        p: { x: 0, y: -0.02, z: 0.24 },
        d: { x: 0.3, y: 0.68, z: 0.36 },
        co: '#334155',
        metalness: 0.65,
        roughness: 0.38,
        role: 'body',
      },
      {
        nombre: 'Tanque moto',
        tipo: 'Cubo',
        p: { x: 0, y: 0.18, z: 0.58 },
        d: { x: 0.32, y: 0.48, z: 0.22 },
        co: '#dc2626',
        metalness: 0.45,
        roughness: 0.25,
        role: 'body',
      },
      {
        nombre: 'Carenado frontal',
        tipo: 'Cubo',
        p: { x: 0, y: 0.56, z: 0.54 },
        d: { x: 0.28, y: 0.32, z: 0.34 },
        inc: 18,
        co: '#ef4444',
        metalness: 0.4,
        roughness: 0.28,
        role: 'steer',
      },
      {
        nombre: 'Faro delantero',
        tipo: 'Cilindro',
        p: { x: 0, y: 0.74, z: 0.66 },
        d: { x: 0.14, y: 0.14, z: 0.08 },
        inc: 90,
        co: '#fef08a',
        roughness: 0.15,
        role: 'steer',
      },
      {
        nombre: 'Horquilla moto',
        tipo: 'Cubo',
        p: { x: 0, y: 0.52, z: 0.32 },
        d: { x: 0.22, y: 0.08, z: 0.52 },
        inc: 22,
        co: '#cbd5e1',
        metalness: 0.75,
        roughness: 0.25,
        role: 'steer',
      },
      {
        nombre: 'Manubrio moto',
        tipo: 'Cilindro',
        p: { x: 0.31, y: 0.35, z: 0.88 },
        d: { x: 0.055, y: 0.055, z: 0.62 },
        roll: 90,
        co: '#1e293b',
        metalness: 0.5,
        roughness: 0.35,
        role: 'steer',
      },
      {
        nombre: 'Asiento moto',
        tipo: 'Cubo',
        p: { x: 0, y: -0.2, z: 0.66 },
        d: { x: 0.28, y: 0.56, z: 0.1 },
        co: '#0f172a',
        roughness: 0.78,
        role: 'seat',
      },
      {
        nombre: 'Colín trasero',
        tipo: 'Cubo',
        p: { x: 0, y: -0.62, z: 0.68 },
        d: { x: 0.22, y: 0.34, z: 0.12 },
        inc: -14,
        co: '#dc2626',
        metalness: 0.4,
        roughness: 0.28,
        role: 'body',
      },
      {
        nombre: 'Caño de escape',
        tipo: 'Cilindro',
        p: { x: 0.18, y: -0.36, z: 0.26 },
        d: { x: 0.08, y: 0.08, z: 0.62 },
        inc: 82,
        co: '#94a3b8',
        metalness: 0.8,
        roughness: 0.22,
        role: 'body',
      },
    ],
  },
  auto: {
    kind: 'auto',
    label: 'Auto',
    groupName: 'Auto',
    seatLocalUser: { x: 0, y: -0.05, z: 0.48 },
    defaultConfig: {
      enabled: true,
      kind: 'auto',
      maxSpeed: 15.0,
      turnSpeedDeg: 112,
      forwardYawDeg: 0,
      seatOffset: { x: 0, y: -0.05, z: 0.48 },
    },
    parts: [
      {
        nombre: 'Rueda delantera izq',
        tipo: 'Cilindro',
        p: { x: -0.67, y: 0.88, z: 0.29 },
        d: { x: 0.58, y: 0.58, z: 0.22 },
        roll: 90,
        co: '#111827',
        roughness: 0.88,
        role: 'wheel_front',
      },
      {
        nombre: 'Rueda delantera der',
        tipo: 'Cilindro',
        p: { x: 0.89, y: 0.88, z: 0.29 },
        d: { x: 0.58, y: 0.58, z: 0.22 },
        roll: 90,
        co: '#111827',
        roughness: 0.88,
        role: 'wheel_front',
      },
      {
        nombre: 'Rueda trasera izq',
        tipo: 'Cilindro',
        p: { x: -0.66, y: -0.88, z: 0.3 },
        d: { x: 0.6, y: 0.6, z: 0.24 },
        roll: 90,
        co: '#111827',
        roughness: 0.88,
        role: 'wheel_rear',
      },
      {
        nombre: 'Rueda trasera der',
        tipo: 'Cilindro',
        p: { x: 0.9, y: -0.88, z: 0.3 },
        d: { x: 0.6, y: 0.6, z: 0.24 },
        roll: 90,
        co: '#111827',
        roughness: 0.88,
        role: 'wheel_rear',
      },
      {
        nombre: 'Chasis piso',
        tipo: 'Cubo',
        p: { x: 0, y: 0, z: 0.22 },
        d: { x: 1.48, y: 2.85, z: 0.18 },
        co: '#1e293b',
        metalness: 0.4,
        roughness: 0.6,
        role: 'body',
      },
      {
        nombre: 'Capó delantero',
        tipo: 'Cubo',
        p: { x: 0, y: 0.96, z: 0.4 },
        d: { x: 1.46, y: 0.92, z: 0.38 },
        co: '#2563eb',
        metalness: 0.45,
        roughness: 0.26,
        role: 'body',
      },
      {
        nombre: 'Lateral izquierdo',
        tipo: 'Cubo',
        p: { x: -0.66, y: -0.05, z: 0.4 },
        d: { x: 0.14, y: 1.28, z: 0.42 },
        co: '#2563eb',
        metalness: 0.45,
        roughness: 0.26,
        role: 'body',
      },
      {
        nombre: 'Lateral derecho',
        tipo: 'Cubo',
        p: { x: 0.66, y: -0.05, z: 0.4 },
        d: { x: 0.14, y: 1.28, z: 0.42 },
        co: '#2563eb',
        metalness: 0.45,
        roughness: 0.26,
        role: 'body',
      },
      {
        nombre: 'Baúl trasero',
        tipo: 'Cubo',
        p: { x: 0, y: -1.04, z: 0.4 },
        d: { x: 1.46, y: 0.78, z: 0.46 },
        co: '#1d4ed8',
        metalness: 0.45,
        roughness: 0.26,
        role: 'body',
      },
      {
        nombre: 'Asiento conductor',
        tipo: 'Cubo',
        p: { x: 0, y: -0.1, z: 0.36 },
        d: { x: 0.62, y: 0.56, z: 0.14 },
        co: '#0f172a',
        roughness: 0.8,
        role: 'seat',
      },
      {
        nombre: 'Respaldo conductor',
        tipo: 'Cubo',
        p: { x: 0, y: -0.34, z: 0.44 },
        d: { x: 0.58, y: 0.14, z: 0.66 },
        inc: -10,
        co: '#1e293b',
        roughness: 0.78,
        role: 'body',
      },
      {
        nombre: 'Parabrisas',
        tipo: 'Cubo',
        p: { x: 0, y: 0.54, z: 0.78 },
        d: { x: 1.32, y: 0.06, z: 0.56 },
        inc: -32,
        co: '#bae6fd',
        opacity: 0.44,
        roughness: 0.1,
        role: 'body',
      },
      {
        nombre: 'Volante auto',
        tipo: 'Cilindro',
        p: { x: 0, y: 0.32, z: 0.94 },
        d: { x: 0.32, y: 0.32, z: 0.05 },
        inc: 64,
        co: '#0f172a',
        roughness: 0.6,
        role: 'steer',
      },
      {
        nombre: 'Faro izq',
        tipo: 'Cubo',
        p: { x: -0.5, y: 1.42, z: 0.5 },
        d: { x: 0.26, y: 0.06, z: 0.14 },
        co: '#fef08a',
        roughness: 0.15,
        role: 'body',
      },
      {
        nombre: 'Faro der',
        tipo: 'Cubo',
        p: { x: 0.5, y: 1.42, z: 0.5 },
        d: { x: 0.26, y: 0.06, z: 0.14 },
        co: '#fef08a',
        roughness: 0.15,
        role: 'body',
      },
    ],
  },
  camion: {
    kind: 'camion',
    label: 'Camión',
    groupName: 'Camión',
    seatLocalUser: { x: 0, y: 0.78, z: 0.72 },
    defaultConfig: {
      enabled: true,
      kind: 'camion',
      maxSpeed: 11.5,
      turnSpeedDeg: 85,
      forwardYawDeg: 0,
      seatOffset: { x: 0, y: 0.78, z: 0.72 },
    },
    parts: [
      {
        nombre: 'Rueda delantera izq',
        tipo: 'Cilindro',
        p: { x: -0.82, y: 1.32, z: 0.39 },
        d: { x: 0.78, y: 0.78, z: 0.28 },
        roll: 90,
        co: '#111827',
        roughness: 0.88,
        role: 'wheel_front',
      },
      {
        nombre: 'Rueda delantera der',
        tipo: 'Cilindro',
        p: { x: 1.1, y: 1.32, z: 0.39 },
        d: { x: 0.78, y: 0.78, z: 0.28 },
        roll: 90,
        co: '#111827',
        roughness: 0.88,
        role: 'wheel_front',
      },
      {
        nombre: 'Rueda trasera izq',
        tipo: 'Cilindro',
        p: { x: -0.79, y: -1.18, z: 0.4 },
        d: { x: 0.8, y: 0.8, z: 0.34 },
        roll: 90,
        co: '#111827',
        roughness: 0.88,
        role: 'wheel_rear',
      },
      {
        nombre: 'Rueda trasera der',
        tipo: 'Cilindro',
        p: { x: 1.13, y: -1.18, z: 0.4 },
        d: { x: 0.8, y: 0.8, z: 0.34 },
        roll: 90,
        co: '#111827',
        roughness: 0.88,
        role: 'wheel_rear',
      },
      {
        nombre: 'Chasis camión',
        tipo: 'Cubo',
        p: { x: 0, y: 0, z: 0.34 },
        d: { x: 1.82, y: 4.1, z: 0.24 },
        co: '#334155',
        metalness: 0.5,
        roughness: 0.55,
        role: 'body',
      },
      {
        nombre: 'Cabina base',
        tipo: 'Cubo',
        p: { x: 0, y: 1.12, z: 0.58 },
        d: { x: 1.84, y: 1.56, z: 0.56 },
        co: '#ea580c',
        metalness: 0.35,
        roughness: 0.32,
        role: 'body',
      },
      {
        nombre: 'Pilar cabina izq',
        tipo: 'Cubo',
        p: { x: -0.84, y: 1.72, z: 1.14 },
        d: { x: 0.12, y: 0.12, z: 0.96 },
        co: '#c2410c',
        role: 'body',
      },
      {
        nombre: 'Pilar cabina der',
        tipo: 'Cubo',
        p: { x: 0.84, y: 1.72, z: 1.14 },
        d: { x: 0.12, y: 0.12, z: 0.96 },
        co: '#c2410c',
        role: 'body',
      },
      {
        nombre: 'Techo cabina',
        tipo: 'Cubo',
        p: { x: 0, y: 1.06, z: 2.08 },
        d: { x: 1.84, y: 1.48, z: 0.12 },
        co: '#f8fafc',
        roughness: 0.38,
        role: 'body',
      },
      {
        nombre: 'Parabrisas camión',
        tipo: 'Cubo',
        p: { x: 0, y: 1.72, z: 1.14 },
        d: { x: 1.56, y: 0.06, z: 0.94 },
        co: '#bae6fd',
        opacity: 0.42,
        roughness: 0.1,
        role: 'body',
      },
      {
        nombre: 'Asiento camión',
        tipo: 'Cubo',
        p: { x: 0, y: 0.72, z: 0.58 },
        d: { x: 0.68, y: 0.62, z: 0.18 },
        co: '#0f172a',
        roughness: 0.8,
        role: 'seat',
      },
      {
        nombre: 'Volante camión',
        tipo: 'Cilindro',
        p: { x: 0, y: 1.2, z: 1.16 },
        d: { x: 0.36, y: 0.36, z: 0.06 },
        inc: 58,
        co: '#0f172a',
        roughness: 0.6,
        role: 'steer',
      },
      {
        nombre: 'Caja de carga piso',
        tipo: 'Cubo',
        p: { x: 0, y: -0.92, z: 0.58 },
        d: { x: 1.92, y: 2.24, z: 0.18 },
        co: '#cbd5e1',
        metalness: 0.35,
        roughness: 0.5,
        role: 'body',
      },
      {
        nombre: 'Baranda izq',
        tipo: 'Cubo',
        p: { x: -0.9, y: -0.92, z: 0.76 },
        d: { x: 0.12, y: 2.24, z: 0.62 },
        co: '#e2e8f0',
        roughness: 0.45,
        role: 'body',
      },
      {
        nombre: 'Baranda der',
        tipo: 'Cubo',
        p: { x: 0.9, y: -0.92, z: 0.76 },
        d: { x: 0.12, y: 2.24, z: 0.62 },
        co: '#e2e8f0',
        roughness: 0.45,
        role: 'body',
      },
      {
        nombre: 'Compuerta trasera',
        tipo: 'Cubo',
        p: { x: 0, y: -1.98, z: 0.76 },
        d: { x: 1.68, y: 0.12, z: 0.62 },
        co: '#94a3b8',
        roughness: 0.45,
        role: 'body',
      },
    ],
  },
  tractor: {
    kind: 'tractor',
    label: 'Tractor',
    groupName: 'Tractor',
    seatLocalUser: { x: 0, y: -0.24, z: 0.96 },
    defaultConfig: {
      enabled: true,
      kind: 'tractor',
      maxSpeed: 9.5,
      turnSpeedDeg: 96,
      forwardYawDeg: 0,
      seatOffset: { x: 0, y: -0.24, z: 0.96 },
    },
    parts: [
      {
        nombre: 'Rueda delantera izq',
        tipo: 'Cilindro',
        p: { x: -0.57, y: 0.94, z: 0.29 },
        d: { x: 0.58, y: 0.58, z: 0.22 },
        roll: 90,
        co: '#111827',
        roughness: 0.9,
        role: 'wheel_front',
      },
      {
        nombre: 'Rueda delantera der',
        tipo: 'Cilindro',
        p: { x: 0.79, y: 0.94, z: 0.29 },
        d: { x: 0.58, y: 0.58, z: 0.22 },
        roll: 90,
        co: '#111827',
        roughness: 0.9,
        role: 'wheel_front',
      },
      {
        nombre: 'Rueda trasera izq',
        tipo: 'Cilindro',
        p: { x: -0.64, y: -0.52, z: 0.56 },
        d: { x: 1.12, y: 1.12, z: 0.36 },
        roll: 90,
        co: '#111827',
        roughness: 0.9,
        role: 'wheel_rear',
      },
      {
        nombre: 'Llanta trasera izq',
        tipo: 'Cilindro',
        p: { x: -0.63, y: -0.52, z: 0.56 },
        d: { x: 0.58, y: 0.58, z: 0.38 },
        roll: 90,
        co: '#facc15',
        roughness: 0.35,
        role: 'wheel_rear',
      },
      {
        nombre: 'Rueda trasera der',
        tipo: 'Cilindro',
        p: { x: 1.0, y: -0.52, z: 0.56 },
        d: { x: 1.12, y: 1.12, z: 0.36 },
        roll: 90,
        co: '#111827',
        roughness: 0.9,
        role: 'wheel_rear',
      },
      {
        nombre: 'Llanta trasera der',
        tipo: 'Cilindro',
        p: { x: 1.01, y: -0.52, z: 0.56 },
        d: { x: 0.58, y: 0.58, z: 0.38 },
        roll: 90,
        co: '#facc15',
        roughness: 0.35,
        role: 'wheel_rear',
      },
      {
        nombre: 'Capó motor tractor',
        tipo: 'Cubo',
        p: { x: 0, y: 0.56, z: 0.42 },
        d: { x: 0.86, y: 1.24, z: 0.68 },
        co: '#16a34a',
        metalness: 0.35,
        roughness: 0.35,
        role: 'body',
      },
      {
        nombre: 'Parrilla frontal',
        tipo: 'Cubo',
        p: { x: 0, y: 1.19, z: 0.48 },
        d: { x: 0.72, y: 0.06, z: 0.52 },
        co: '#facc15',
        roughness: 0.4,
        role: 'body',
      },
      {
        nombre: 'Caño escape vertical',
        tipo: 'Cilindro',
        p: { x: -0.34, y: 0.72, z: 1.06 },
        d: { x: 0.09, y: 0.09, z: 0.64 },
        co: '#334155',
        metalness: 0.7,
        roughness: 0.35,
        role: 'body',
      },
      {
        nombre: 'Plataforma cabina',
        tipo: 'Cubo',
        p: { x: 0, y: -0.34, z: 0.52 },
        d: { x: 1.12, y: 0.88, z: 0.32 },
        co: '#15803d',
        roughness: 0.45,
        role: 'body',
      },
      {
        nombre: 'Asiento tractor',
        tipo: 'Cubo',
        p: { x: 0, y: -0.28, z: 0.84 },
        d: { x: 0.54, y: 0.5, z: 0.14 },
        co: '#0f172a',
        roughness: 0.82,
        role: 'seat',
      },
      {
        nombre: 'Volante tractor',
        tipo: 'Cilindro',
        p: { x: 0, y: 0.14, z: 1.36 },
        d: { x: 0.34, y: 0.34, z: 0.06 },
        inc: 52,
        co: '#0f172a',
        roughness: 0.6,
        role: 'steer',
      },
      {
        nombre: 'Arco seguridad',
        tipo: 'Cubo',
        p: { x: -0.48, y: -0.62, z: 0.84 },
        d: { x: 0.09, y: 0.09, z: 1.22 },
        co: '#1e293b',
        roughness: 0.5,
        role: 'body',
      },
      {
        nombre: 'Arco seguridad der',
        tipo: 'Cubo',
        p: { x: 0.48, y: -0.62, z: 0.84 },
        d: { x: 0.09, y: 0.09, z: 1.22 },
        co: '#1e293b',
        roughness: 0.5,
        role: 'body',
      },
      {
        nombre: 'Techo tractor',
        tipo: 'Cubo',
        p: { x: 0, y: -0.34, z: 2.04 },
        d: { x: 1.08, y: 0.96, z: 0.09 },
        co: '#16a34a',
        roughness: 0.4,
        role: 'body',
      },
    ],
  },
};

export const VEHICLE_PRESET_BUTTONS: readonly {
  kind: VehicleKind;
  shortLabel: string;
  title: string;
}[] = [
  { kind: 'bici', shortLabel: '+ Bici', title: 'Colocar bicicleta manejable en Modo Jugar' },
  { kind: 'moto', shortLabel: '+ Moto', title: 'Colocar moto manejable en Modo Jugar' },
  { kind: 'auto', shortLabel: '+ Auto', title: 'Colocar auto manejable en Modo Jugar' },
  { kind: 'camion', shortLabel: '+ Camión', title: 'Colocar camión manejable en Modo Jugar' },
  { kind: 'tractor', shortLabel: '+ Tractor', title: 'Colocar tractor manejable en Modo Jugar' },
];
