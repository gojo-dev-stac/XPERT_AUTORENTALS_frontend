import type { EnquiryType } from '../../shared/enquiries';

export type Service = {
  icon: string;
  path: string;
  type: EnquiryType;
  title: [string, string];
  short: string;
  name: string;
  intro: string;
  image: string;
  action: string;
  heading: string;
  details: [string, string][];
  checklist: string[];
};

export const services: Service[] = [
  {
    icon: 'replacement',
    path: '/services/non-fault-replacement',
    type: 'replacement',
    title: ['Non-Fault', 'Replacement'],
    short: 'Temporary transport after a non-fault accident.',
    name: 'Non-Fault Replacement Vehicles',
    intro: 'If another driver has left you without a usable vehicle, talk to us about temporary transport.',
    image: 'saloon',
    action: 'Request a Vehicle',
    heading: 'When your car is off the road',
    details: [
      [
        'Start with the incident',
        'You can enquire even if you are unsure about fault. Tell us roughly when the incident took place, whether the car can be driven and what you need it for.',
      ],
      [
        'Check your options',
        'We consider the circumstances of the accident, whether you have access to another suitable vehicle and what is available. Not every accident qualifies.',
      ],
      [
        'Review the terms',
        'Ask about charges, insurance, excess and the hire period before accepting a vehicle. Do not assume that another insurer will pay every cost.',
      ],
    ],
    checklist: [
      'The approximate accident date',
      'Whether your car is driveable',
      'What you normally use it for',
      'When you may need a replacement',
    ],
  },
  {
    icon: 'like-for-like',
    path: '/services/like-for-like',
    type: 'replacement',
    title: ['Like-for-Like', 'Vehicles'],
    short: 'Seats, space and features to suit your routine.',
    name: 'Like-for-Like Vehicles',
    intro: 'Tell us what makes your usual car work for you, so we can look for a comparable replacement.',
    image: 'suv',
    action: 'Request a Vehicle',
    heading: 'What makes a good match?',
    details: [
      [
        'Space for your routine',
        'A school run, frequent work trips or carrying equipment can all affect the type of vehicle you need. Let us know how many seats and how much luggage space matter.',
      ],
      [
        'Features you rely on',
        'Tell us if you need an automatic, a particular body style or an essential accessibility feature. No personal medical information is needed.',
      ],
      [
        'Availability and suitability',
        'We compare your requirements with suitable vehicles. A like-for-like replacement does not guarantee an identical make, model or specification. Eligibility and availability apply.',
      ],
    ],
    checklist: [
      'Current vehicle type',
      'Manual or automatic transmission',
      'Seats and luggage space',
      'Essential features and intended use',
    ],
  },
  {
    icon: 'taxi-hire',
    path: '/taxi-private-hire',
    type: 'taxi',
    title: ['Taxi', 'Replacement'],
    short: 'Vehicle options for licensed taxi drivers.',
    name: 'Taxi & Private Hire',
    intro:
      'When your vehicle is your livelihood, the right licence and specification matter as much as availability.',
    image: 'taxi',
    action: 'Request a Taxi',
    heading: 'Support for professional drivers',
    details: [
      [
        'Taxi and hackney carriage drivers',
        'Tell us your licensing authority and how you work. A hackney carriage may need specific markings, a meter, accessibility features or other local fittings.',
      ],
      [
        'Private-hire drivers',
        'For pre-booked work, share the requirements of your operator and local authority. The vehicle must be acceptable for that work, not just similar in size.',
      ],
      [
        'Before you take a fare',
        'A replacement depends on eligibility, availability, licensing and appropriate insurance. Confirm permissions and operator acceptance before using any vehicle for hire or reward.',
      ],
    ],
    checklist: [
      'Taxi or private-hire work',
      'Your licensing authority',
      'Operator and vehicle requirements',
      'Passenger capacity and equipment',
    ],
  },
  {
    icon: 'private-hire',
    path: '/services/private-hire',
    type: 'private-hire',
    title: ['Hackney &', 'Private Hire'],
    short: 'Support for licensed drivers and operators.',
    name: 'Hackney Carriage & Private Hire',
    intro: 'Discuss the local vehicle and operator requirements for your licensed work.',
    image: 'interior',
    action: 'Enquire About Private Hire',
    heading: 'The right vehicle for your licence',
    details: [
      [
        'Tell us about your work',
        'A hackney carriage and a private-hire vehicle have different permissions. Tell us whether you work from a rank, take street hires or carry passengers on pre-booked journeys.',
      ],
      [
        'Check local requirements',
        'We consider vehicle size, age, emissions, accessibility and licensing restrictions alongside your operator\u2019s requirements. Local rules vary.',
      ],
      [
        'Confirm before driving',
        'Availability and eligibility are assessed individually. Confirm the licence, insurance, plates and any operator approvals for the specific vehicle before using it commercially.',
      ],
    ],
    checklist: [
      'The type of licence you hold',
      'Local vehicle rules',
      'Operator specifications',
      'Any essential seating or access features',
    ],
  },
  {
    icon: 'claims',
    path: '/accident-management',
    type: 'accident',
    title: ['Accident Claims', 'Assistance'],
    short: 'What to record and who to contact next.',
    name: 'Accident Management',
    intro:
      'Get help organising the facts after an accident and explore your options while your vehicle is off the road.',
    image: 'support',
    action: 'Get Accident Support',
    heading: 'What happens after an accident?',
    details: [
      [
        'Put safety first',
        'If anyone is in immediate danger, contact the emergency services. Follow any reporting requirements and notify your insurer in line with your policy. Contacting us does not notify them.',
      ],
      [
        'Tell us what you know',
        'Start with a brief account, the approximate date and whether your vehicle can be driven. It is fine to be unsure about fault. Keep photographs and any reference numbers for later.',
      ],
      [
        'Discuss practical next steps',
        'We can help you identify the information you may need, discuss replacement transport and explain the next steps for your enquiry. We do not determine liability, give legal advice or decide an insurer\u2019s response.',
      ],
    ],
    checklist: [
      'Approximate date of the incident',
      'A brief description of what happened',
      'Condition of your vehicle',
      'Any transport you need in the meantime',
    ],
  },
];
