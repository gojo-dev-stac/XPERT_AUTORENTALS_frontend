import { createContext, useContext, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Phone } from 'lucide-react';
import type { EnquiryType, FormMode } from '../../shared/enquiries';
import { business } from '../content/site';
import { cn } from '../utils/cn';

export type OpenForm = (mode: Exclude<FormMode, 'message'>, type?: EnquiryType) => void;
export const FormContext = createContext<OpenForm>(() => {});

export function Logo() {
  return (
    <Link to="/" aria-label="Xpert Autorentals home" className="brand-link inline-flex shrink-0">
      <img src="/brand/xpert.svg" width="360" height="108" alt="Xpert Autorentals" />
    </Link>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="eyebrow">
      <span className="speed-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {children}
    </div>
  );
}

export function EnquireButton({
  type,
  children = 'Make an Enquiry',
  className,
}: {
  type?: EnquiryType;
  children?: ReactNode;
  className?: string;
}) {
  const openForm = useContext(FormContext);
  return (
    <button
      className={cn('btn btn-primary', className)}
      type="button"
      aria-haspopup="dialog"
      onClick={() => openForm('enquiry', type)}
    >
      {children} <ArrowRight className="go" aria-hidden="true" size={20} />
    </button>
  );
}

export function CallButton({
  className = 'btn-outline',
  beforeOpen,
  callback = false,
}: {
  className?: string;
  beforeOpen?: () => void;
  callback?: boolean;
}) {
  const openForm = useContext(FormContext);
  const classes = cn('btn call-btn', className);
  if (business.phone && !callback)
    return (
      <a className={classes} href={`tel:${business.phone.replace(/[^+\d]/g, '')}`} onClick={beforeOpen}>
        <Phone size={17} aria-hidden="true" />{' '}
        <span className="hidden min-[1200px]:inline">{business.phone}</span>
        <span className="min-[1200px]:hidden">Call Now</span>
      </a>
    );
  return (
    <button
      className={classes}
      aria-haspopup="dialog"
      type="button"
      onClick={() => {
        beforeOpen?.();
        openForm('callback');
      }}
    >
      <Phone size={17} aria-hidden="true" /> Request a Call
    </button>
  );
}

export function TextLink({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link className={cn('text-link', className)} to={to}>
      {children} <ArrowUpRight size={18} aria-hidden="true" />
    </Link>
  );
}
