import type {DensitySpec, FlowerSpec, PastelColorId, PastelColorSpec} from '../types/garden';

export const FLOWER_TYPES: FlowerSpec[] = [
  {id: 'daisy', name: '데이지', subLabel: '맑고 소박한 잎'},
  {id: 'rose', name: '장미', subLabel: '겹겹이 번지는 결'},
  {id: 'tulip', name: '튤립', subLabel: '포근히 감싼 봉오리'},
  {id: 'cosmos', name: '코스모스', subLabel: '바람에 흔들리는 선'},
  {id: 'heart', name: '하트꽃', subLabel: '다정한 마음 모양'},
  {id: 'cherry', name: '벚꽃', subLabel: '연분홍 봄빛 끝선'},
];

export const PASTEL_COLORS: PastelColorSpec[] = [
  {
    id: 'sakura',
    name: '벚꽃 분홍',
    base: '#F2B8C6',
    light: '#FCE4EA',
    deep: '#C97F93',
    wash: 'rgba(242, 184, 198, 0.28)',
    center: '#F4DA9B',
    border: '#DF9CAE',
  },
  {
    id: 'apricot',
    name: '살구 노을',
    base: '#F4C3A2',
    light: '#FDE9DA',
    deep: '#CB8C66',
    wash: 'rgba(244, 195, 162, 0.28)',
    center: '#E8B872',
    border: '#E0A985',
  },
  {
    id: 'lavender',
    name: '라벤더 안개',
    base: '#C7B8E6',
    light: '#EAE3F8',
    deep: '#8E7EB4',
    wash: 'rgba(199, 184, 230, 0.28)',
    center: '#F2DF9F',
    border: '#AE9DD2',
  },
  {
    id: 'mint',
    name: '민트 이슬',
    base: '#A9D6C5',
    light: '#DCF1E9',
    deep: '#6D9E8D',
    wash: 'rgba(169, 214, 197, 0.28)',
    center: '#F2E0A2',
    border: '#8CBFA9',
  },
  {
    id: 'butter',
    name: '버터 크림',
    base: '#F4DFA2',
    light: '#FCF4D6',
    deep: '#C8A759',
    wash: 'rgba(244, 223, 162, 0.30)',
    center: '#D99E64',
    border: '#DEC278',
  },
  {
    id: 'hydrangea',
    name: '하늘 수국',
    base: '#B3D1EA',
    light: '#E0EEF9',
    deep: '#7398B8',
    wash: 'rgba(179, 209, 234, 0.28)',
    center: '#F3E1A5',
    border: '#93B7D6',
  },
  {
    id: 'coral',
    name: '코랄 장미',
    base: '#EEA9A2',
    light: '#FBE0DD',
    deep: '#C4746D',
    wash: 'rgba(238, 169, 162, 0.28)',
    center: '#F2D694',
    border: '#DB8D85',
  },
  {
    id: 'ivory',
    name: '백합 아이보리',
    base: '#F5ECDD',
    light: '#FFFDF8',
    deep: '#BEA98E',
    wash: 'rgba(235, 220, 198, 0.34)',
    center: '#E8BC7C',
    border: '#D5C3AA',
  },
];

export const COLOR_MAP: Record<PastelColorId, PastelColorSpec> = PASTEL_COLORS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PastelColorId, PastelColorSpec>,
);

export const DENSITY_LEVELS: DensitySpec[] = [
  {
    id: 'spacious',
    label: '여유롭게',
    description: '여백을 남기며 한 송이씩 크게',
    scaleRange: [1.05, 1.3],
    dragSpacingPx: 88,
    companionCount: 0,
  },
  {
    id: 'cozy',
    label: '포근하게',
    description: '편안한 간격으로 자연스럽게',
    scaleRange: [0.85, 1.08],
    dragSpacingPx: 62,
    companionCount: 1,
  },
  {
    id: 'lush',
    label: '풍성하게',
    description: '작은 봉오리와 함께 풍성하게',
    scaleRange: [0.68, 0.94],
    dragSpacingPx: 44,
    companionCount: 2,
  },
];

export const DENSITY_MAP = DENSITY_LEVELS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<DensitySpec['id'], DensitySpec>,
);
