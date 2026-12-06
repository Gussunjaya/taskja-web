export interface MotionConfigType {
  enabled: boolean;
  reducedMotion: boolean;
  introShown: boolean;
  forceShowIntro: boolean;
  sliceIntervalMs: number;
  magneticRadius: number;
  tiltMax: number;
  auraLerp: number;
}

export const motionConfig: MotionConfigType = {
  enabled: true,
  reducedMotion: false,
  introShown: false,
  forceShowIntro: false,
  sliceIntervalMs: 10000,
  magneticRadius: 80,
  tiltMax: 12,
  auraLerp: 0.1,
};
