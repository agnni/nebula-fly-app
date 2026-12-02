
export type VtxSystem =
  | 'analog'
  | 'dji'
  | 'walksnail'
  | 'hdzero'
  | 'custom';

export type VtxChannel = {
  id: string;
  system: VtxSystem;
  label: string;
  centerMHz: number | null;
  bandwidthMHz: number | null;
};

export const ANALOG_BANDS = {
  A: [5865, 5845, 5825, 5805, 5785, 5765, 5745, 5725],
  B: [5733, 5752, 5771, 5790, 5809, 5828, 5847, 5866],
  E: [5705, 5685, 5665, 5645, 5885, 5905, 5925, 5945],
  F: [5740, 5760, 5780, 5800, 5820, 5840, 5860, 5880],
  R: [5658, 5695, 5732, 5769, 5806, 5843, 5880, 5917],
} as const;

export const ANALOG_CHANNELS: VtxChannel[] =
  Object.entries(ANALOG_BANDS).flatMap(([band, frequencies]) =>
    frequencies.map((centerMHz, index) => ({
      id: `${band}${index + 1}`,
      system: 'analog' as const,
      label: `${band}${index + 1}`,
      centerMHz,
      bandwidthMHz: 30,
    }))
  );

export function getFrequencyRange(channel: VtxChannel) {
  const { centerMHz, bandwidthMHz } = channel;

  if (
    centerMHz === null ||
    bandwidthMHz === null ||
    !Number.isFinite(centerMHz) ||
    !Number.isFinite(bandwidthMHz) ||
    centerMHz <= 0 ||
    bandwidthMHz <= 0
  ) {
    return null;
  }

  return {
    min: centerMHz - bandwidthMHz / 2,
    max: centerMHz + bandwidthMHz / 2,
  };
}

export function compareChannels(
  first: VtxChannel,
  second: VtxChannel,
  guardMHz = 5
) {
  const a = getFrequencyRange(first);
  const b = getFrequencyRange(second);

  if (!a || !b) {
    return {
      status: 'unknown' as const,
      overlapMHz: null,
      separationMHz: null,
    };
  }

  const overlapMHz = Math.max(
    0,
    Math.min(a.max, b.max) - Math.max(a.min, b.min)
  );

  const separationMHz = Math.max(
    0,
    a.min - b.max,
    b.min - a.max
  );

  const status =
    first.centerMHz === second.centerMHz
      ? 'collision'
      : overlapMHz > 0
        ? 'overlap'
        : separationMHz <= guardMHz
          ? 'adjacent'
          : 'separated';

  return { status, overlapMHz, separationMHz };
}

export type DjiModel = 'O3' | 'O4' | 'O4_PRO';

export type DjiGoggles =
  | 'FPV_V2'
  | 'GOGGLES_2'
  | 'INTEGRA'
  | 'GOGGLES_3'
  | 'N3';

export const DJI_MODELS: Record<DjiModel, string> = {
  O3: 'DJI O3 Air Unit',
  O4: 'DJI O4 Air Unit',
  O4_PRO: 'DJI O4 Air Unit Pro',
};

export const DJI_GOGGLES: Record<DjiGoggles, string> = {
  FPV_V2: 'DJI FPV Goggles V2',
  GOGGLES_2: 'DJI Goggles 2',
  INTEGRA: 'DJI Goggles Integra',
  GOGGLES_3: 'DJI Goggles 3',
  N3: 'DJI Goggles N3',
};

export const DJI_COMPATIBILITY: Record<
  DjiModel,
  DjiGoggles[]
> = {
  O3: ['FPV_V2', 'GOGGLES_2', 'INTEGRA', 'GOGGLES_3'],
  O4: ['GOGGLES_2', 'INTEGRA', 'GOGGLES_3', 'N3'],
  O4_PRO: ['GOGGLES_2', 'INTEGRA', 'GOGGLES_3', 'N3'],
};

export function getDjiBandwidths(
  model: DjiModel,
  goggles: DjiGoggles
): number[] {
  if (!DJI_COMPATIBILITY[model].includes(goggles)) {
    return [];
  }

  if (
    model !== 'O3' &&
    (goggles === 'GOGGLES_3' || goggles === 'N3')
  ) {
    return [10, 20, 40, 60];
  }

  return [10, 20, 40];
}

export function getDjiChannels(
  model: DjiModel,
  goggles: DjiGoggles,
  bandwidthMHz: number
): VtxChannel[] {
  if (!getDjiBandwidths(model, goggles).includes(bandwidthMHz)) {
    return [];
  }

  const frequencies =
    bandwidthMHz >= 40
      ? [5794.5]
      : model === 'O3'
        ? [5768.5, 5804.5, 5839.5]
        : [5768.5, 5789.5, 5814.5];

  return frequencies.map((centerMHz, index) => ({
    id: `DJI_${model}_${bandwidthMHz}_CH${index + 1}`,
    system: 'dji',
    label: `${DJI_MODELS[model]} · CH${index + 1}`,
    centerMHz,
    bandwidthMHz,
  }));
}

export function getDjiAutoChannel(
  model: DjiModel
): VtxChannel {
  return {
    id: `DJI_${model}_AUTO`,
    system: 'dji',
    label: `${DJI_MODELS[model]} · Auto`,
    centerMHz: null,
    bandwidthMHz: null,
  };
}

export const DJI_RACING_SUPPORTED = (
  model: DjiModel,
  goggles: DjiGoggles
): boolean =>
  model !== 'O3' &&
  (goggles === 'GOGGLES_3' || goggles === 'N3');

export const VTX_TECHNICAL_SOURCES = {
  djiO3: 'https://www.dji.com/o3-air-unit',
  djiO4: 'https://www.dji.com/o4-air-unit/specs',
};


export type LegacyRegion = 'FCC' | 'CE_SRRC' | 'MIC';

type FrequencyEntry = [string, number];

const LEGACY_FCC: FrequencyEntry[] = [
  ['CH1', 5660],
  ['CH2', 5695],
  ['CH3', 5735],
  ['CH4', 5770],
  ['CH5', 5805],
  ['CH6', 5878],
  ['CH7', 5914],
  ['P', 5839],
];

const LEGACY_CE: FrequencyEntry[] = [
  ['CH1', 5735],
  ['CH2', 5770],
  ['CH3', 5805],
  ['P', 5839],
];

export function getLegacyDigitalChannels(
  system: 'dji' | 'walksnail',
  region: LegacyRegion
): VtxChannel[] {
  const frequencies: FrequencyEntry[] =
    region === 'FCC'
      ? LEGACY_FCC
      : region === 'CE_SRRC'
        ? LEGACY_CE
        : system === 'dji'
          ? [
              ['CH1', 5660],
              ['CH2', 5700],
              ['P', 5745],
            ]
          : [
              ['CH1', 5665],
              ['CH2', 5705],
              ['P', 5750],
            ];

  const prefix =
    system === 'dji' ? 'DJI_V1' : 'WS_STANDARD';

  return frequencies.map(([channel, centerMHz]) => ({
    id: `${prefix}_${region}_20_${channel}`,
    system,
    label:
      channel === 'P'
        ? 'Canal publico'
        : channel,
    centerMHz,
    bandwidthMHz: 20,
  }));
}

export const WALKSNAIL_RACING_CHANNELS: VtxChannel[] = [
  ...ANALOG_BANDS.R.map((centerMHz, index) => ({
    id: `WS_RACING_R${index + 1}`,
    system: 'walksnail' as const,
    label: `R${index + 1}`,
    centerMHz,
    bandwidthMHz: null,
  })),
  {
    id: 'WS_RACING_RP',
    system: 'walksnail',
    label: 'RP - Canal publico Racing',
    centerMHz: 5500,
    bandwidthMHz: null,
  },
];

export const HDZERO_CHANNELS: VtxChannel[] =
  ANALOG_BANDS.R.map((centerMHz, index) => ({
    id: `HDZERO_R${index + 1}`,
    system: 'hdzero',
    label: `R${index + 1}`,
    centerMHz,
    bandwidthMHz: null,
  }));

export const ANALOG_LOWBAND_CHANNELS: VtxChannel[] =
  [5362, 5399, 5436, 5473, 5510, 5547, 5584, 5621]
    .map((centerMHz, index) => ({
      id: `L${index + 1}`,
      system: 'analog' as const,
      label: `L${index + 1}`,
      centerMHz,
      bandwidthMHz: 30,
    }));

export function getCustomChannel(
  centerMHz: number,
  bandwidthMHz: number
): VtxChannel | null {
  if (
    !Number.isFinite(centerMHz) ||
    !Number.isFinite(bandwidthMHz) ||
    centerMHz < 5000 ||
    centerMHz > 6000 ||
    bandwidthMHz < 1 ||
    bandwidthMHz > 100
  ) {
    return null;
  }

  return {
    id: `CUSTOM_${centerMHz}_${bandwidthMHz}`,
    system: 'custom',
    label: `${centerMHz} MHz`,
    centerMHz,
    bandwidthMHz,
  };
}

export const VTX_SYSTEM_LABELS: Record<VtxSystem, string> = {
  analog: 'Analogico',
  dji: 'DJI Digital FPV',
  walksnail: 'Walksnail Avatar',
  hdzero: 'HDZero',
  custom: 'Personalizado',
};
