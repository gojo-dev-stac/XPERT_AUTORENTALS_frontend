import { useId, useState, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Plus } from 'lucide-react';
import { benefits, business, faqs, processSteps, photos, type Question } from '../content/site';
import { services } from '../content/services';
import { CallButton, EnquireButton, Eyebrow, TextLink } from './ui';

function tilt(event: PointerEvent<HTMLAnchorElement>) {
  if (event.pointerType !== 'mouse') return;
  const element = event.currentTarget;
  const { x, y, width, height } = element.getBoundingClientRect();
  element.style.setProperty('--rx', `${(0.5 - (event.clientY - y) / height) * 9}deg`);
  element.style.setProperty('--ry', `${((event.clientX - x) / width - 0.5) * 10}deg`);
}

export function ServiceCards() {
  return (
    <section className="service-strip" id="services" aria-labelledby="service-title" tabIndex={-1}>
      <div className="wrap">
        <h2 className="sr-only" id="service-title">
          Our Services
        </h2>
        <div className="service-grid">
          {services.map(({ icon, path, title, short }) => (
            <Link key={path} to={path} className="service-tile group" onPointerMove={tilt}>
              <div className="service-icon">
                <img alt="" src={`/images/icon-${icon}.webp`} width="232" height="192" />
              </div>
              <h3>
                {title[0]} <br />
                {title[1]}
              </h3>
              <p>{short}</p>
              <span className="learn-link">
                Learn more <ArrowRight size={16} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Benefits() {
  return (
    <section className="benefits light-section section-pad">
      <div className="wrap">
        <div className="benefit-copy">
          <Eyebrow>Why choose Xpert</Eyebrow>
          <h2 className="section-title">Real people. Practical help.</h2>
          <ul className="benefit-list">
            {benefits.map(({ title, text }) => (
              <li key={title} className="flex items-start gap-4">
                <span className="checkmark">
                  <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <TextLink to="/about-us">More About Us</TextLink>
        </div>
      </div>
      <div className="road-image">
        <img src={`/images/${photos.benefits}.webp`} alt="" loading="lazy" width={1248} height={832} />
      </div>
    </section>
  );
}

export function Process() {
  return (
    <section className="process light-section section-pad" id="how-it-works">
      <div className="wrap">
        <h2 className="section-title">How it works</h2>
        <ol className="steps">
          {processSteps.map(([title, text], index) => (
            <li key={title}>
              <div className="step-number" aria-hidden="true">
                0{index + 1}
              </div>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Reviews() {
  const [index, setIndex] = useState(0);
  const { reviews } = business;
  if (!reviews.length) return null;
  const current = reviews[index];
  return (
    <section className="reviews section-pad text-center" aria-label="Customer reviews">
      <div className="wrap">
        <h2 className="section-title">What drivers say</h2>
        <figure className="mx-auto my-8 max-w-3xl" aria-live="polite">
          <blockquote className="text-xl leading-relaxed">&ldquo;{current.quote}&rdquo;</blockquote>
          <figcaption className="mt-4 text-slate-300">{current.attribution}</figcaption>
        </figure>
        {reviews.length > 1 && (
          <div className="flex justify-center gap-3">
            <button
              type="button"
              className="round-btn"
              aria-label="Previous review"
              onClick={() => setIndex((index + reviews.length - 1) % reviews.length)}
            >
              <ArrowLeft />
            </button>
            <button
              type="button"
              className="round-btn"
              aria-label="Next review"
              onClick={() => setIndex((index + 1) % reviews.length)}
            >
              <ArrowRight />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export function Accordion({ items }: { items: Question[] }) {
  const [active, setActive] = useState('');
  const id = useId();
  return (
    <div className="accordion">
      {items.map(({ question, answer }, index) => {
        const open = active === question;
        const panel = `${id}-${index}`;
        return (
          <div className="question" key={question}>
            <h3>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={panel}
                onClick={() => setActive(open ? '' : question)}
              >
                {question} <Plus className="shrink-0" size={21} aria-hidden="true" />
              </button>
            </h3>
            <div id={panel} className="answer" aria-hidden={!open}>
              <div>
                <p>{answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const preview = faqs.flatMap(({ items }) => items.filter((item) => item.preview));

export function FAQPreview() {
  if (!preview.length) return null;
  return (
    <section className="faq-preview light-section section-pad">
      <div className="wrap split-layout">
        <div>
          <Eyebrow>FAQs</Eyebrow>
          <h2 className="section-title">Frequently asked questions</h2>
          <TextLink to="/faqs">View All FAQs</TextLink>
        </div>
        <Accordion items={preview} />
      </div>
    </section>
  );
}

export function FinalCTA() {
  return (
    <section className="final-cta section-pad">
      <img src={`/images/${photos.enquiry}.webp`} alt="" width={1280} height={720} loading="lazy" />
      <div className="wrap relative">
        <h2 className="section-title">Need a replacement vehicle?</h2>
        <div className="mt-8 flex flex-wrap gap-3.5">
          <EnquireButton type="replacement">Request a Vehicle</EnquireButton>
          <CallButton />
        </div>
      </div>
    </section>
  );
}
