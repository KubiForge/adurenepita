import { ASSETS } from '../config/assets';

interface OrganizationLogo {
  label: string;
  category: string;
  src: string;
  surface: 'dark' | 'light';
}

export const ORGANIZATION_LOGOS: OrganizationLogo[] = [
  {
    label: 'Leo emblem',
    category: 'Leo identity',
    src: ASSETS.logos.leoEmblem,
    surface: 'dark',
  },
  {
    label: 'Lions International',
    category: 'Parent organization',
    src: ASSETS.logos.lionsInternational,
    surface: 'light',
  },
  {
    label: 'Leo District 306 D2',
    category: 'District identity',
    src: ASSETS.logos.leoDistrict306D2,
    surface: 'dark',
  },
  {
    label: 'Leo Club of University of Sri Jayewardenepura',
    category: 'Organizing organization',
    src: ASSETS.logos.leoUsj,
    surface: 'dark',
  },
  {
    label: 'Leos of Sri Lanka & Maldives',
    category: 'National Leo identity',
    src: ASSETS.logos.leosSriLankaMaldives,
    surface: 'dark',
  },
  {
    label: 'Multiple District 306',
    category: 'Multiple district identity',
    src: ASSETS.logos.multipleDistrict306,
    surface: 'dark',
  },
  {
    label: 'Multiple District President 2026/27',
    category: 'Leadership identity',
    src: ASSETS.logos.multipleDistrictPresident,
    surface: 'light',
  },
  {
    label: 'University of Sri Jayewardenepura',
    category: 'University identity',
    src: ASSETS.logos.university,
    surface: 'light',
  },
];
