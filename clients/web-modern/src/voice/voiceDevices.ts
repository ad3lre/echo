export const VOICE_INPUT_DEVICES = [
  { value: 'default', label: 'Default Microphone' },
  { value: 'blue-yeti', label: 'Blue Yeti USB' },
  { value: 'shure-mv7', label: 'Shure MV7' },
] as const;

export const VOICE_OUTPUT_DEVICES = [
  { value: 'default', label: 'Default Output' },
  { value: 'arctis', label: 'SteelSeries Arctis Nova' },
  { value: 'speakers', label: 'Built-in Speakers' },
] as const;

export const VOICE_CAMERA_DEVICES = [
  { value: 'default', label: 'FaceTime HD Camera' },
  { value: 'brio', label: 'Logitech Brio' },
  { value: 'none', label: 'No camera' },
] as const;

export type VoiceDeviceOption = { value: string; label: string };
