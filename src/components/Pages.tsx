import { Fragment, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, Check, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { services, type Service } from '../content/services';
import { business, faqs, photos } from '../content/site';
import type { LegalDocument } from '../content/legal';
import { Accordion, Benefits, FAQPreview, FinalCTA, Process, Reviews } from './Sections';
import { CallButton, EnquireButton, Eyebrow, TextLink } from './ui';
import { RequestForm } from './EnquiryForm';

function PageIntro({
  title,
  intro,
  image,
  children,
}: {
  title: string;
  intro: string;
  image: string;
  children?: ReactNode;
}) {
  return (
    <section className={`page-intro photo-${image}`}>
      <img alt="" src={`/images/${image}.webp`} fetchPriority="high" width={1280} height={720} />
      <div className="wrap">
        <div className="intro-copy">
          <Eyebrow>Xpert Autorentals</Eyebrow>
          <h1>
            {title.split(' ').map((word, i) => (
              <Fragment key={i}>
                {i > 0 && ' '}
                <span className="whitespace-nowrap">{word}</span>
              </Fragment>
            ))}
          </h1>
          <p>{intro}</p>
          {children && <div className="intro-actions flex flex-wrap gap-3.5">{children}</div>}
        </div>
      </div>
    </section>
  );
}

export function ServicesPage() {
  return (
    <>
      <PageIntro
        title="Our Services"
        intro="From everyday travel to licensed driving, explore how we can help when your vehicle is off the road."
        image={photos.services}
      >
        <EnquireButton />
      </PageIntro>
      <section className="service-directory">
        <div className="wrap">
          {services.map((service) => (
            <article key={service.path}>
              <img src={`/images/icon-${service.icon}.webp`} alt="" width={232} height={192} />
              <div>
                <h2>{service.name}</h2>
                <p>{service.intro}</p>
              </div>
              <Link to={service.path} className="btn btn-outline">
                Learn More <span className="sr-only">about {service.name}</span>
                <ArrowRight size={18} />
              </Link>
            </article>
          ))}
          <p className="conditions">
            Eligibility, availability and costs depend on your individual circumstances. Images are illustrative
            and do not represent a guaranteed vehicle or specification.{' '}
            <Link to="/hire-and-claims">Read about hire and claims</Link>.
          </p>
        </div>
      </section>
      <FAQPreview />
      <FinalCTA />
    </>
  );
}

export function ServicePage({ service }: { service: Service }) {
  const related =
    service.type === 'taxi' ? services[3] : service.type === 'private-hire' ? services[2] : undefined;
  return (
    <>
      <PageIntro title={service.name} intro={service.intro} image={service.image}>
        <EnquireButton type={service.type}>{service.action}</EnquireButton>
        <CallButton />
      </PageIntro>
      <section className="light-section section-pad detail-section">
        <div className="wrap">
          <h2 className="section-title">{service.heading}</h2>
          <div className="detail-grid">
            <div className="detail-copy">
              {service.details.map(([title, text]) => (
                <div key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
              <TextLink to={related?.path ?? '/hire-and-claims'}>
                {related?.name ?? 'Hire & Claims Information'}
              </TextLink>
            </div>
            <aside className="detail-aside">
              <h3>What to have ready</h3>
              <ul>
                {service.checklist.map((item) => (
                  <li key={item}>
                    <Check size={18} strokeWidth={2.5} /> {item}
                  </li>
                ))}
              </ul>
              <p>No documents are needed for an initial enquiry.</p>
              <TextLink to="/contact-us">Contact the Team</TextLink>
            </aside>
          </div>
        </div>
      </section>
      {service.type === 'accident' && <Process />}
      <FAQPreview />
      <FinalCTA />
    </>
  );
}

export function AboutPage() {
  return (
    <>
      <PageIntro
        title="About Xpert Autorentals"
        image={photos.about}
        intro="We help private and professional drivers find practical transport options after an accident."
      >
        <Link className="btn btn-primary" to="/services">
          Our Services <ArrowRight className="go" size={19} />
        </Link>
      </PageIntro>
      <section className="about-intro section-pad light-section">
        <div className="wrap split-layout">
          <div>
            <Eyebrow>Our approach</Eyebrow>
            <h2 className="section-title">It starts with your everyday journeys.</h2>
          </div>
          <div className="space-y-5">
            <p>
              When a car is off the road, a school run, a shift or a day of pre-booked fares can suddenly become
              a problem. Xpert Autorentals is built around a simple question: what do you need your vehicle to
              do?
            </p>
            <p>
              Our team takes you through the details of your accident, the journeys you need to make and any
              licensing requirements. We discuss what is possible and what you should check before committing to
              a vehicle.
            </p>
            <TextLink to="/contact-us">Talk to the Team</TextLink>
          </div>
        </div>
      </section>
      <Benefits />
      <Reviews />
      <Process />
      <FinalCTA />
    </>
  );
}

function words(text: string) {
  return text
    .toLowerCase()
    .replace(/[-,?.]/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function FAQsPage() {
  const [query, setQuery] = useState('');
  const terms = words(query).split(' ');
  const groups = faqs
    .map(({ title, items }) => ({
      title,
      items: items.filter(({ question, answer }) => {
        const text = words(`${title} ${question} ${answer}`);
        return terms.every((part) => text.includes(part));
      }),
    }))
    .filter(({ items }) => items.length);
  const count = groups.reduce((total, group) => total + group.items.length, 0);

  return (
    <>
      <PageIntro
        title="Frequently Asked Questions"
        image={photos.faqs}
        intro="Find answers about replacement vehicles, accident support, costs and licensed driving."
      />
      <section className="light-section section-pad faq-index">
        <div className="wrap">
          <aside className="faq-tools">
            <label className="search-label" htmlFor="faq-search">
              Search FAQs
            </label>
            <div className="faq-input">
              <Search size={19} aria-hidden="true" />
              <input
                id="faq-search"
                type="search"
                value={query}
                placeholder="Search questions"
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery('');
                    document.getElementById('faq-search')?.focus();
                  }}
                >
                  <X size={19} />
                </button>
              )}
            </div>
            <span className="sr-only" role="status">
              {count} matching questions
            </span>
            <nav aria-label="FAQ topics">
              {groups.map(({ title }) => (
                <Link to={`#faq-${words(title).split(' ')[0]}`} key={title}>
                  {title}
                  <ArrowDown size={16} aria-hidden="true" />
                </Link>
              ))}
            </nav>
            <TextLink to="/contact-us">Ask a Question</TextLink>
          </aside>
          <div className="faq-results">
            {groups.map(({ title, items }) => (
              <section className="faq-group" tabIndex={-1} id={`faq-${words(title).split(' ')[0]}`} key={title}>
                <h2>{title}</h2>
                <Accordion items={items} />
              </section>
            ))}
            {!count && (
              <section className="faq-group">
                <h2>No matching questions</h2>
                <p>Try a different word, or send the team your question.</p>
                <button type="button" className="text-link mt-5" onClick={() => setQuery('')}>
                  Show All FAQs <ArrowRight size={17} />
                </button>
              </section>
            )}
          </div>
        </div>
      </section>
      <FinalCTA />
    </>
  );
}

export function ContactPage() {
  return (
    <>
      <PageIntro
        title="Contact Us"
        image={photos.contact}
        intro="Send a message or ask for a call. If you need a vehicle, our guided enquiry will take you through the details."
      >
        <EnquireButton type="replacement">Request a Vehicle</EnquireButton>
        <CallButton callback />
      </PageIntro>
      <section className="light-section section-pad contact-body">
        <div className="wrap split-layout">
          <div className="contact-copy">
            <Eyebrow>Get in touch</Eyebrow>
            <h2 className="section-title">How can we help?</h2>
            <p>
              For a general question or an update on an enquiry, send us a message. If you already have a
              reference, please include it so we can find your enquiry.
            </p>
            <div className="contact-details">
              {business.phone && <a href={`tel:${business.phone.replace(/[^+\d]/g, '')}`}>{business.phone}</a>}
              {business.email && <a href={`mailto:${business.email}`}>{business.email}</a>}
              {business.whatsapp && <a href={business.whatsapp}>WhatsApp</a>}
              {business.address && <address>{business.address}</address>}
              {business.openingHours && <p>{business.openingHours}</p>}
              <p>
                <strong>Service availability</strong>
                <br />
                {business.serviceArea ||
                  'Tell us the town or area where you need a vehicle so we can check local availability.'}
              </p>
            </div>
            <TextLink to="/faqs">Browse FAQs</TextLink>
          </div>
          <RequestForm mode="message" />
        </div>
      </section>
    </>
  );
}

export function LegalPage({ doc }: { doc: LegalDocument }) {
  return (
    <article className="light-section legal-page section-pad">
      <div className="wrap">
        <Eyebrow>Xpert Autorentals</Eyebrow>
        <h1 className="section-title">{doc.title}</h1>
        <p>{doc.description}</p>
        {doc.sections.map(([title, text]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </section>
        ))}
        <TextLink to="/contact-us">Contact Us</TextLink>
      </div>
    </article>
  );
}

export function NotFound() {
  return (
    <PageIntro
      image="interior"
      title="Page not found"
      intro="We couldn't find this page. You can return home or explore our services."
    >
      <Link className="btn btn-primary" to="/">
        Back to Home <ArrowRight size={18} />
      </Link>
      <Link className="btn btn-outline" to="/services">
        Our Services
      </Link>
    </PageIntro>
  );
}
