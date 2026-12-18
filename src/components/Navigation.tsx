import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUp, ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';
import { CallButton, Logo } from './ui';
import { business, navigation } from '../content/site';
import { services } from '../content/services';
import { cn } from '../utils/cn';

export function Header() {
  const [menu, setMenu] = useState(false);
  const [dropdown, setDropdown] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const serviceToggle = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const closeMenus = () => {
    setMenu(false);
    setDropdown(false);
  };

  useEffect(closeMenus, [location]);
  useEffect(() => {
    if (!menu && !dropdown) return;
    const outside = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) closeMenus();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (dropdown) {
        setDropdown(false);
        serviceToggle.current?.focus();
      } else {
        setMenu(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    window.addEventListener('resize', closeMenus);
    return () => {
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      window.removeEventListener('resize', closeMenus);
    };
  }, [menu, dropdown]);

  return (
    <header className="site-header" ref={header}>
      <Link className="skip" to="#main">
        Skip to content
      </Link>
      <div className="wrap nav-layout">
        <Logo />
        <div className="nav-actions">
          <CallButton className="btn-primary" beforeOpen={closeMenus} />
          <button
            type="button"
            className="menu-button"
            ref={toggle}
            aria-label={menu ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menu}
            aria-controls="main-nav"
            onClick={() => {
              setMenu(!menu);
              setDropdown(false);
            }}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        <nav aria-label="Main" className={cn('main-nav', menu && 'menu-open')} id="main-nav">
          {navigation.map(([name, path]) => (
            <div
              key={path}
              className="nav-item"
              onBlur={(event) => {
                if (path === '/services' && !event.currentTarget.contains(event.relatedTarget))
                  setDropdown(false);
              }}
            >
              <NavLink to={path} className="nav-link" onClick={closeMenus}>
                {name}
              </NavLink>
              {path === '/services' && (
                <>
                  <button
                    className="dropdown-toggle"
                    type="button"
                    ref={serviceToggle}
                    aria-label="Show service links"
                    aria-expanded={dropdown}
                    aria-controls="service-links"
                    onClick={() => setDropdown(!dropdown)}
                  >
                    <ChevronDown size={14} aria-hidden="true" />
                  </button>
                  <div className="service-links" hidden={!dropdown} id="service-links">
                    {services.map((service) => (
                      <Link key={service.path} to={service.path} onClick={closeMenus}>
                        {service.title.join(' ')} <ArrowUpRight size={16} aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>
          ))}
        </nav>
      </div>
    </header>
  );
}

const legalLinks = [
  ['Privacy Notice', '/privacy'],
  ['Cookie Policy', '/cookies'],
  ['Website Terms', '/terms'],
  ['Hire & Claims', '/hire-and-claims'],
];

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-links">
          <div className="footer-intro">
            <Logo />
            <p>
              Drive Forward.
              <br />
              We&rsquo;ll Handle the Rest.
            </p>
          </div>
          <nav aria-label="Quick links">
            <h2>Explore</h2>
            {navigation
              .filter(([, path]) => !['/accident-management', '/taxi-private-hire'].includes(path))
              .map(([name, path]) => (
                <Link key={path} to={path}>
                  {name}
                </Link>
              ))}
          </nav>
          <nav aria-label="Services">
            <h2>Services</h2>
            {services.map(({ path, title }) => (
              <Link key={path} to={path}>
                {title.join(' ')}
              </Link>
            ))}
          </nav>
          <div className="footer-contact">
            <h2>Get in touch</h2>
            <Link to="/contact-us">
              Send a message <ArrowUpRight aria-hidden="true" size={15} />
            </Link>
            {business.email && <a href={`mailto:${business.email}`}>{business.email}</a>}
            {business.whatsapp && <a href={business.whatsapp}>WhatsApp</a>}
            {business.social.map(({ url, name }) => (
              <a key={name} href={url} rel="noreferrer">
                {name}
              </a>
            ))}
            <CallButton />
          </div>
        </div>
        <div className="footer-bottom">
          <p>
            &copy; {new Date().getFullYear()} Xpert Autorentals.{' '}
            {business.companyDetails || 'All rights reserved.'}
          </p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2">
            {legalLinks.map(([name, path]) => (
              <Link key={path} to={path}>
                {name}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const update = () => setShow(window.scrollY > Math.max(700, window.innerHeight));
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  if (!show) return null;
  return (
    <button
      type="button"
      className="back-top round-btn"
      aria-label="Back to top"
      onClick={() => {
        window.scrollTo({ top: 0 });
        document.getElementById('main')?.focus({ preventScroll: true });
      }}
    >
      <ArrowUp size={19} />
    </button>
  );
}
