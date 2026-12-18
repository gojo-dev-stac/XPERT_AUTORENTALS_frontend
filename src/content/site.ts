import type { EnquiryType } from '../../shared/enquiries';
import content from './website.json';

// Only add confirmed, public information to website.json. Never put delivery settings here.
export const business = {
  ...content.business,
  whatsapp: content.business.whatsapp.startsWith('https://') ? content.business.whatsapp : '',
  social: (content.business.social as { name: string; url: string }[]).filter((item) =>
    item.url.startsWith('https://'),
  ),
  reviews: content.business.reviews as { quote: string; attribution: string }[],
};

export const navigation = [
  ['Home', '/'],
  ['About Us', '/about-us'],
  ['Our Services', '/services'],
  ['Accident Management', '/accident-management'],
  ['Taxi & Private Hire', '/taxi-private-hire'],
  ['FAQs', '/faqs'],
  ['Insights', '/blog'],
  ['Contact Us', '/contact-us'],
];

type HeroSlide = {
  scene: string;
  headline: [string, string, string];
  intro: string;
  primary: string;
  type: EnquiryType;
  secondary: string;
  href: string;
};

export type Question = {
  question: string;
  answer: string;
  preview?: boolean;
};

export const slides = content.slides as HeroSlide[];
export const { benefits, processSteps, photos } = content;
export const faqs: { title: string; items: Question[] }[] = content.faqs;
