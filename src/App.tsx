import { useLayoutEffect, useRef } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { BackToTop, Footer, Header } from './components/Navigation';
import { Hero } from './components/Hero';
import { ShowroomSection } from './components/Showroom3D';
import { FormProvider } from './components/EnquiryForm';
import { Benefits, FAQPreview, FinalCTA, Process, Reviews, ServiceCards } from './components/Sections';
import {
  AboutPage,
  ContactPage,
  FAQsPage,
  LegalPage,
  NotFound,
  ServicePage,
  ServicesPage,
} from './components/Pages';
import { services } from './content/services';
import { documents } from './content/legal';
import { getMetadata } from './content/metadata';
import { AdminPortal } from './components/AdminPortal';
import { BlogDetailPage, BlogIndexPage } from './components/BlogPages';

function PageNavigation() {
  const location = useLocation();
  const action = useNavigationType();
  const previous = useRef('');
  useLayoutEffect(() => {
    const path = location.pathname.replace(/\/$/, '') || '/';
    const { title, description } = getMetadata(path);
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description);
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.append(canonical);
    }
    canonical.href = new URL(path, window.location.origin).href;

    const anchor = location.hash && document.getElementById(location.hash.slice(1));
    if (anchor) {
      anchor.focus({ preventScroll: true });
      anchor.scrollIntoView({ behavior: previous.current === path ? 'auto' : 'instant' });
    } else if (action !== 'POP') {
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.getElementById('main')?.focus({ preventScroll: true });
    }
    previous.current = path;
  }, [location, action]);
  return null;
}

function Home() {
  return (
    <>
      <Hero />
      <ServiceCards />
      <ShowroomSection />
      <Benefits />
      <Process />
      <Reviews />
      <FAQPreview />
      <FinalCTA />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <LazyMotion features={domAnimation}>
          <AppShell />
        </LazyMotion>
      </MotionConfig>
    </BrowserRouter>
  );
}

function AppShell() {
  const { pathname } = useLocation();
  if (pathname === '/admin') {
    return (
      <Routes>
        <Route path="/admin" element={<AdminPortal />} />
      </Routes>
    );
  }
  return (
    <FormProvider>
      <PageNavigation />
      <Header />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about-us" element={<AboutPage />} />
          <Route path="/services" element={<ServicesPage />} />
          {services.map((service) => (
            <Route
              key={service.path}
              path={service.path}
              element={<ServicePage key={service.path} service={service} />}
            />
          ))}
          <Route path="/faqs" element={<FAQsPage />} />
          <Route path="/blog" element={<BlogIndexPage />} />
          <Route path="/blog/:slug" element={<BlogDetailPage />} />
          <Route path="/contact-us" element={<ContactPage />} />
          {Object.entries(documents).map(([path, doc]) => (
            <Route key={path} path={path} element={<LegalPage doc={doc} />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <BackToTop />
    </FormProvider>
  );
}
