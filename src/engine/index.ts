export {
  MAX_DELTA_SECONDS,
  SCROLL_EPSILON,
  SCROLL_MAX_RATE,
  SCROLL_SETTLE,
  clamp,
  easeInOutCubic,
  frameBus,
  runEntranceSequence,
  smoothstep,
  useFrameBus,
  useScrollProgress,
  windowProgress,
} from './frameBus';
export type { FrameState, FrameSubscriber } from './frameBus';

export {
  CalmZoneTracker,
  DESKTOP_PARTICLE_COUNT,
  MOBILE_PARTICLE_COUNT,
  PARKED_CALM_RECT,
  QUANTUM_CLOUD_FRAGMENT_SHADER,
  QUANTUM_CLOUD_VERTEX_SHADER,
  createQuantumCloudBuffers,
  createQuantumCloudMaterial,
} from './shaders';
export type { QuantumCloudBuffers, QuantumCloudUniforms } from './shaders';

export {
  QuantumStageCanvas,
  applyQuantumGate,
  computeQuantumReadout,
} from './QuantumStageCanvas';
export type {
  QuantumGateOperator,
  QuantumReadout,
  QuantumStageCanvasProps,
} from './QuantumStageCanvas';

export { useReducedMotion } from './useReducedMotion';
