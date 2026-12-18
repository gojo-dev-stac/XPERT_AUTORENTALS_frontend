import type { EnquiryType } from '../../shared/enquiries';

export type PartId =
  | 'body'
  | 'bonnet'
  | 'cabin'
  | 'front-wheels'
  | 'rear-wheels'
  | 'headlights'
  | 'boot'
  | 'taxi-sign';

export interface CarModel {
  id: string;
  name: string;
  tag: string;
  image: string;
  enquiryType: EnquiryType;
  specs: [string, string][];
}

export const carModels: CarModel[] = [
  {
    id: 'executive',
    name: 'Executive Saloon',
    tag: 'Business, family & everyday replacement',
    image: '/images/saloon.webp',
    enquiryType: 'replacement',
    specs: [
      ['Body style', 'Executive 4-door saloon'],
      ['Seating', 'Up to 5 seats — vehicle dependent'],
      ['Transmission', 'Automatic or manual, subject to availability'],
      ['Luggage', 'Everyday luggage and work journeys'],
      ['Best for', 'Replacement, business and family travel'],
    ],
  },
  {
    id: 'suv',
    name: 'Premium SUV',
    tag: 'Extra space, height and practicality',
    image: '/images/suv.webp',
    enquiryType: 'replacement',
    specs: [
      ['Body style', 'Premium SUV / 4×4 style'],
      ['Seating', '5 seats as illustrated; options depend on fleet'],
      ['Space', 'Higher seating position and larger load area'],
      ['Transmission', 'Automatic options subject to availability'],
      ['Best for', 'Family use, equipment and longer journeys'],
    ],
  },
  {
    id: 'taxi',
    name: 'Licensed Taxi',
    tag: 'Hackney carriage & private-hire driver support',
    image: '/images/taxi.webp',
    enquiryType: 'taxi',
    specs: [
      ['Body style', 'Licensed taxi / private-hire saloon style'],
      ['Driver use', 'Taxi, hackney carriage and private-hire enquiries'],
      ['Equipment', 'Roof sign and checker styling shown in concept'],
      ['Compliance', 'Licensing, insurance and specification must be confirmed'],
      ['Best for', 'Drivers who need to keep licensed work moving'],
    ],
  },
];

export const partContent: Record<
  PartId,
  { label: string; title: string; description: string; details: string[] }
> = {
  body: {
    label: 'Exterior',
    title: 'Sculpted exterior & paintwork',
    description:
      'Explore the metallic finish, dark glass, chrome details and road-ready stance. Drag the view or choose a highlighted part.',
    details: [
      'Metallic paint with clear-coat style reflections',
      'Rounded body panels and detailed front grille',
      'Brand plate and premium lighting signature',
      'Illustrative model — exact replacement vehicle varies',
    ],
  },
  bonnet: {
    label: 'Bonnet',
    title: 'Bonnet & front body',
    description:
      'Zoom in on the front body area. If your vehicle is damaged, do not open the bonnet if doing so may be unsafe.',
    details: [
      'Select Exterior to return to the full view',
      'Note visible damage or warning lights',
      'Photograph the front, sides and close-up damage',
      'Do not attempt mechanical repairs after a collision',
    ],
  },
  cabin: {
    label: 'Cabin / Interior',
    title: 'Cabin, seats & controls',
    description:
      'Explore the cabin and consider seating, access, storage and any equipment your journeys depend on.',
    details: [
      'Interior view of seating and dashboard styling',
      'Consider seat count, accessibility and storage needs',
      'Tell the team if you need an automatic or specific operator spec',
      'For taxi work, confirm licensing and operator acceptance',
    ],
  },
  'front-wheels': {
    label: 'Front wheels',
    title: 'Front wheels, tyres & steering',
    description:
      'Focus on the front wheel area. Steering, suspension and tyre damage can make a vehicle unsafe after an incident.',
    details: [
      'Inspect tyres, kerbing and wheel alignment concerns',
      'Note steering pull, vibration or warning messages',
      'Vehicle suitability depends on availability and your requirements',
      'The wheel view is illustrative, not a manufacturer part diagram',
    ],
  },
  'rear-wheels': {
    label: 'Rear wheels',
    title: 'Rear wheels & road holding',
    description:
      'Inspect the rear wheel area. Rear-impact damage can affect wheels, suspension, exhaust and boot alignment.',
    details: [
      'Look for tyre damage or wheel arch contact',
      'Record rear-quarter and bumper damage',
      'Tell the team your passenger and luggage requirements',
      'The view zooms toward the rear wheel',
    ],
  },
  headlights: {
    label: 'Lights',
    title: 'Lighting & front signature',
    description:
      'Inspect the front lighting detail. In a real enquiry, mention damaged lamps, cracked lenses or dashboard warnings.',
    details: [
      'Headlamp and daytime-light styling',
      'Check indicators, brake lights and fog lights after an accident',
      'Retain any repair or insurer reference numbers',
      'Lighting design in this viewer is illustrative',
    ],
  },
  boot: {
    label: 'Boot',
    title: 'Boot / luggage area',
    description:
      'Explore the rear load area. Practical boot space matters for luggage, work equipment and passenger journeys.',
    details: [
      'Select Exterior to return to the full view',
      'Describe bulky equipment when making an enquiry',
      'Note rear-impact damage or latch faults',
      'Ask about other vehicle styles if you need more space',
    ],
  },
  'taxi-sign': {
    label: 'Taxi sign',
    title: 'Taxi roof sign & licensed-work details',
    description:
      'The roof sign identifies the taxi-style concept. A replacement used for paid journeys must meet relevant local requirements.',
    details: [
      'Hackney carriage and private-hire rules vary by authority',
      'Confirm vehicle, accessibility and emissions requirements',
      'Confirm insurance covers hire-and-reward use',
      'Do not use a replacement for fares until approved',
    ],
  },
};

export function partOptions(modelId: string): PartId[] {
  return [
    'body',
    'bonnet',
    'cabin',
    'headlights',
    'front-wheels',
    'rear-wheels',
    // 'boot', // Temporarily hidden from the showroom controls.
    ...(modelId === 'taxi' ? (['taxi-sign'] as PartId[]) : []),
  ];
}
