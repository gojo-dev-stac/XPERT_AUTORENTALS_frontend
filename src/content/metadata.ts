import { services } from './services';
import { documents } from './legal';

type Metadata = { title: string; description: string };

export const pageMeta: Record<string, Metadata> = {
  '/': {
    title: 'Replacement Vehicles & Accident Management',
    description:
      'Ask Xpert Autorentals about replacement vehicles, accident management and support for taxi and private-hire drivers.',
  },
  '/about-us': {
    title: 'About Us',
    description:
      'Learn about the Xpert Autorentals approach to replacement vehicles, clear communication and practical support after an accident.',
  },
  '/services': {
    title: 'Our Services',
    description:
      'Compare replacement vehicle, like-for-like, taxi and private-hire services and get help with the next steps after an accident.',
  },
  '/faqs': {
    title: 'Frequently Asked Questions',
    description:
      'Find answers about vehicle replacement, accident enquiries, eligibility, hire costs, licensing and insurance.',
  },
  '/contact-us': {
    title: 'Contact Us',
    description:
      'Send Xpert Autorentals a message, request a call or discuss your replacement vehicle requirements with the team.',
  },
  '/blog': {
    title: 'Insights',
    description: 'Practical updates and guidance from Xpert Autorentals.',
  },
  ...Object.fromEntries(services.map(({ path, name, intro }) => [path, { title: name, description: intro }])),
  ...Object.fromEntries(
    Object.entries(documents).map(([path, { title, description }]) => [path, { title, description }]),
  ),
};

export function getMetadata(path: string): Metadata {
  const entry = pageMeta[path] ?? (path.startsWith('/blog/') ? pageMeta['/blog'] : undefined) ?? {
    title: 'Page not found',
    description: 'Find a service or contact Xpert Autorentals.',
  };
  return {
    title: path === '/' ? `Xpert Autorentals | ${entry.title}` : `${entry.title} | Xpert Autorentals`,
    description: entry.description,
  };
}
