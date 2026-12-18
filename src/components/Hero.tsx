import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { Link } from 'react-router-dom';
import { slides } from '../content/site';
import { mountScene } from '../vehicleScene';
import { EnquireButton, Eyebrow } from './ui';

const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
function onMotionChange(notify: () => void) {
  preference.addEventListener('change', notify);
  return () => preference.removeEventListener('change', notify);
}

function LightTrails() {
  return (
    <svg
      className="light-trails"
      viewBox="0 0 1280 720"
      preserveAspectRatio="none"
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <linearGradient id="beam" x1=".1" y1=".9" x2=".89" y2=".55">
          <stop stopColor="#002de6" stopOpacity="0" />
          <stop offset=".58" stopColor="#005bff" />
          <stop offset=".88" stopColor="#2ec8ff" />
          <stop offset="1" stopColor="#0494ff" />
        </linearGradient>
        <path id="ribbon" d="M-110 763 C455 678 1290 609 1290 335" />
      </defs>
      <use href="#ribbon" stroke="#003cff" strokeWidth="31" className="trail-halo" />
      <use href="#ribbon" stroke="url(#beam)" strokeWidth="6" />
      <use href="#ribbon" stroke="#c5f8ff" strokeWidth="1.4" />
      <use href="#ribbon" stroke="url(#beam)" strokeWidth="2" transform="translate(0 14)" />
      <path stroke="url(#beam)" strokeWidth="2" d="M-140 747C665 642 1181 562 1231 390" />
      <path stroke="#003dff" strokeWidth="3" d="M-150 773C635 725 1181 569 1320 387" />
      <use href="#ribbon" stroke="#efffff" strokeWidth="5" className="travelling-light" />
    </svg>
  );
}

function Scene({ name, hero }: { name: string; hero: RefObject<HTMLElement | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const reduced = useSyncExternalStore(onMotionChange, () => preference.matches);
  useEffect(() => {
    if (reduced || !hero.current || !image.current || !canvas.current) return;
    return mountScene(hero.current, image.current, canvas.current, name);
  }, [name, hero, reduced]);

  return (
    <m.div
      aria-hidden="true"
      className={`scene scene-${name}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.45 }}
    >
      <div className="scene-art">
        <img
          ref={image}
          src={`/images/${name}.webp`}
          alt=""
          width={1280}
          height={720}
          fetchPriority="high"
          draggable="false"
        />
        <canvas ref={canvas} width={1280} height={720} />
        {name === 'saloon' && <LightTrails />}
      </div>
    </m.div>
  );
}

export function Hero() {
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const hero = useRef<HTMLElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const move = (amount: number) => setIndex((prev) => (prev + amount + slides.length) % slides.length);

  return (
    <section
      className="hero"
      ref={hero}
      aria-roledescription="carousel"
      aria-label="Xpert Autorentals services"
      onTouchStart={({ touches }) => {
        swipe.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
      }}
      onTouchEnd={({ changedTouches }) => {
        if (!swipe.current) return;
        const dx = changedTouches[0].clientX - swipe.current.x;
        if (Math.abs(dx) > 65 && Math.abs(dx) > 2 * Math.abs(changedTouches[0].clientY - swipe.current.y))
          move(dx < 0 ? 1 : -1);
        swipe.current = null;
      }}
    >
      <div className="hero-visual">
        <AnimatePresence initial={false}>
          <Scene name={slide.scene} hero={hero} key={slide.scene} />
        </AnimatePresence>
      </div>
      <div className="wrap hero-layout">
        <div className="hero-copy">
          <Eyebrow>Xpert Autorentals</Eyebrow>
          <div aria-live="polite" aria-atomic="true">
            <div className="slide-text" key={index}>
              <h1 className="hero-title" aria-label={slide.headline.join(' ')}>
                {slide.headline.map((line, i) => (
                  <span key={i}>{line} </span>
                ))}
              </h1>
              <p className="hero-description">{slide.intro}</p>
            </div>
          </div>
          <div className="hero-buttons flex items-center">
            <EnquireButton type={slide.type}>{slide.primary}</EnquireButton>
            {slide.href.startsWith('#') ? (
              <Link className="btn btn-outline" to={slide.href}>
                {slide.secondary} <ChevronDown size={18} aria-hidden="true" />
              </Link>
            ) : (
              <Link className="btn btn-outline" to={slide.href}>
                {slide.secondary} <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
        <div className="hero-controls flex items-center">
          <button type="button" className="round-btn" onClick={() => move(-1)} aria-label="Previous slide">
            <ArrowLeft />
          </button>
          <button type="button" className="round-btn" onClick={() => move(1)} aria-label="Next slide">
            <ArrowRight />
          </button>
          <div className="slide-counter" aria-hidden="true">
            <span>0{index + 1}</span>
            <div className="slide-progress">
              <i style={{ transform: `scaleX(${(index + 1) / slides.length})` }} />
            </div>
            <span>0{slides.length}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
