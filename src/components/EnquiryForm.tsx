import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CarFront,
  CarTaxiFront,
  Check,
  CircleCheck,
  IdCard,
  LoaderCircle,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  emptyEnquiry,
  enquiryTypes,
  faultOptions,
  methods,
  requiresVehicle,
  today,
  validate,
  vehicleTypes,
  type Enquiry,
  type EnquiryType,
  type Errors,
  type FormMode,
} from '../../shared/enquiries';
import { Eyebrow, FormContext } from './ui';
import { cn } from '../utils/cn';
import { apiUrl } from '../utils/api';

type FormOptions = { mode: FormMode; type?: EnquiryType; onClose?: () => void };
type FieldName = keyof Enquiry;
const icons = {
  replacement: CarFront,
  taxi: CarTaxiFront,
  'private-hire': IdCard,
  accident: ShieldCheck,
  other: MessageCircle,
};
const labels = {
  enquiry: { submit: 'Send Enquiry', success: 'Enquiry received' },
  callback: { submit: 'Request a Call', success: 'Call request received' },
  message: { submit: 'Send Message', success: 'Message received' },
};

export function FormProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<FormOptions>();
  return (
    <FormContext.Provider value={(mode, type) => setForm({ mode, type })}>
      {children}
      {form && <RequestDialog {...form} onClose={() => setForm(undefined)} />}
    </FormContext.Provider>
  );
}

function RequestDialog({ onClose, ...options }: FormOptions) {
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const opener = document.activeElement;
    const dialog = modal.current!;
    dialog.showModal();
    dialog.querySelector('h2')?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={modal}
      className="request-dialog"
      aria-labelledby="request-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === modal.current) onClose?.();
      }}
    >
      <div className="dialog-content">
        <button type="button" aria-label="Close form" onClick={onClose} className="close-form">
          <X size={21} />
        </button>
        <RequestForm {...options} onClose={onClose} />
      </div>
    </dialog>
  );
}

function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p id={id} role="alert" className="field-error">
      {error}
    </p>
  ) : null;
}

const steps = ['How can we help?', 'Accident details', 'Vehicle requirements', 'Your contact details'];

export function RequestForm({ mode, type, onClose }: FormOptions) {
  const isGuided = mode === 'enquiry';
  const initial: Enquiry = {
    ...emptyEnquiry,
    mode,
    type: type ?? '',
    preferred: mode === 'message' ? 'Email' : 'Phone',
  };
  const [data, setData] = useState(initial);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Errors>({});
  const [waiting, setWaiting] = useState(false);
  const [failure, setFailure] = useState('');
  const [reference, setReference] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const next = isGuided && step < 4;
  const titleId = mode === 'message' ? 'message-title' : 'request-title';

  function focusTitle() {
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      const dialog = heading.current?.closest('dialog');
      if (dialog) dialog.scrollTop = 0;
      else heading.current?.scrollIntoView({ block: 'nearest' });
    });
  }

  function update(key: FieldName, value: string | boolean) {
    setData((prev) => {
      const values = { ...prev, [key]: value };
      if (key === 'accident' && value === 'No') values.fault = values.date = '';
      if (key === 'type' && value === 'other') values.vehicle = values.needs = '';
      return values;
    });
    setErrors((prev) => ({
      ...prev,
      [key]: undefined,
      ...(key === 'preferred' && { phone: undefined, email: undefined }),
    }));
    setFailure('');
  }

  function moveStep(amount: number) {
    setStep((current) => current + amount);
    setFailure('');
    setErrors({});
    focusTitle();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (waiting) return;
    const issues = validate(data, isGuided ? step : undefined);
    setErrors(issues);
    if (Object.keys(issues).length) {
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    if (next) {
      moveStep(1);
      return;
    }

    const abort = new AbortController();
    const timeout = window.setTimeout(() => abort.abort(), 20000);
    setWaiting(true);
    setFailure('');
    try {
      const response = await fetch(apiUrl('/api/enquiries/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, website: honeypotRef.current?.value ?? '' }),
        signal: abort.signal,
      });
      if (response.status === 429) {
        setFailure('Too many requests. Please wait a few minutes before trying again.');
        return;
      }
      if (response.status === 400) {
        const result = await response.json();
        const details = Object.values(result.errors ?? {})
          .flat()
          .filter((message): message is string => typeof message === 'string');
        setFailure(details.join(' ') || 'Please check your details and try again.');
        return;
      }
      const result = await response.json();
      if (!response.ok || !result.received || typeof result.reference !== 'string')
        throw new Error('Submission not confirmed');
      setReference(result.reference);
      setData(initial);
      focusTitle();
    } catch {
      setFailure(
        'We couldn\u2019t confirm delivery. Check your connection and try again. Your answers are still here.',
      );
    } finally {
      window.clearTimeout(timeout);
      setWaiting(false);
    }
  }

  if (reference) {
    return (
      <div role="status" className="form-success">
        <CircleCheck size={58} strokeWidth={1.55} aria-hidden="true" />
        <h2 id={titleId} ref={heading} tabIndex={-1}>
          {labels[mode].success}
        </h2>
        <p>Thank you. Please keep this reference for your records.</p>
        <strong>{reference}</strong>
        {isGuided && <p>This is an enquiry, not a confirmed vehicle booking.</p>}
        <button
          className="btn btn-primary"
          type="button"
          onClick={
            onClose ??
            (() => {
              setReference('');
              focusTitle();
            })
          }
        >
          {onClose ? 'Done' : 'Send Another Message'}
        </button>
      </div>
    );
  }

  function a11y(name: FieldName) {
    return {
      'aria-invalid': !!errors[name],
      'aria-describedby': errors[name] ? `${mode}-${name}-error` : undefined,
    };
  }

  function fieldError(name: FieldName) {
    return <FieldError id={`${mode}-${name}-error`} error={errors[name]} />;
  }

  function textField(
    name: 'name' | 'email' | 'phone' | 'needs' | 'message' | 'date',
    label: string,
    options: {
      optional?: boolean;
      placeholder?: string;
      multiline?: boolean;
    } = {},
  ) {
    const { optional, placeholder, multiline } = options;
    const common = {
      ...a11y(name),
      id: `${mode}-${name}`,
      name,
      placeholder,
      value: data[name],
      required: !optional,
      maxLength: { name: 100, email: 254, phone: 30, needs: 300, message: 1000, date: 10 }[name],
    };
    const inputType = name === 'phone' ? 'tel' : name === 'email' || name === 'date' ? name : 'text';
    return (
      <div className={cn('form-group', name === 'date' && 'date-field')}>
        <label htmlFor={common.id}>
          {label}
          {optional && <span> (optional)</span>}
        </label>
        {multiline ? (
          <textarea
            rows={mode === 'message' ? 5 : 3}
            {...common}
            onChange={(e) => update(name, e.target.value)}
          />
        ) : (
          <input
            {...common}
            type={inputType}
            autoComplete={name === 'phone' ? 'tel' : ['name', 'email'].includes(name) ? name : 'off'}
            min={name === 'date' ? '1900-01-01' : undefined}
            max={name === 'date' ? today() : undefined}
            onChange={(e) => update(name, e.target.value)}
          />
        )}
        {name === 'date' && <CalendarDays size={18} aria-hidden="true" />}
        {fieldError(name)}
      </div>
    );
  }

  function choices(field: 'type' | 'accident' | 'fault' | 'preferred', label: string, options: string[]) {
    const list = field === 'type';
    return (
      <fieldset className="form-group">
        <legend className={list ? 'sr-only' : ''}>{label}</legend>
        <div className={cn('choice-set', list && 'choice-list')}>
          {options.map((value) => {
            const kind = value as EnquiryType;
            const Icon = icons[kind];
            return (
              <label key={value} className={cn('choice', data[field] === value && 'chosen')}>
                <input
                  type="radio"
                  required
                  className="sr-only"
                  {...a11y(field)}
                  name={field}
                  value={value}
                  checked={data[field] === value}
                  onChange={() => update(field, value)}
                />
                {list && <Icon size={22} strokeWidth={1.8} aria-hidden="true" />}
                {list ? enquiryTypes[kind] : value}
                {list && (
                  <span className="choice-check">
                    {data[field] === value && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                  </span>
                )}
              </label>
            );
          })}
        </div>
        {fieldError(field)}
      </fieldset>
    );
  }

  return (
    <form
      ref={formRef}
      noValidate
      className={`request-form ${mode}-form`}
      onSubmit={submit}
      aria-labelledby={titleId}
    >
      {isGuided && (
        <div className="progress-section">
          <Eyebrow>Step {step} of 4</Eyebrow>
          <div
            className="form-progress"
            role="progressbar"
            aria-label="Enquiry progress"
            aria-valuenow={step}
            aria-valuemax={4}
          >
            {[1, 2, 3, 4].map((part) => (
              <span key={part} className={cn(part <= step && 'filled')} />
            ))}
          </div>
        </div>
      )}
      {mode === 'callback' && <Eyebrow>Xpert Autorentals</Eyebrow>}
      <div key={step} className="form-part">
        <h2 id={titleId} ref={heading} tabIndex={-1}>
          {isGuided
            ? step === 3 && data.type === 'other'
              ? 'Your enquiry'
              : steps[step - 1]
            : mode === 'callback'
              ? 'Request a Call'
              : 'Send a message'}
        </h2>
        {mode === 'callback' && (
          <p className="form-info">Leave your details so the team can call you about your enquiry.</p>
        )}
        {isGuided && step === 1 && (
          <p className="form-info">Choose the option that best describes your enquiry.</p>
        )}
        <p className="sr-only">All fields are required unless marked optional.</p>
        <fieldset disabled={waiting} className="form-fields">
          {isGuided && step === 1 && choices('type', 'Enquiry type', Object.keys(enquiryTypes))}
          {isGuided && step === 2 && (
            <>
              {choices('accident', 'Has there been an accident?', ['Yes', 'No'])}
              {data.accident === 'Yes' && (
                <>
                  {choices('fault', 'Do you think the accident was your fault?', faultOptions)}
                  {textField('date', 'Approximate accident date', { optional: true })}
                </>
              )}
              <p className="form-info">
                This helps us understand your circumstances. Your answer doesn&rsquo;t determine liability or
                eligibility.
              </p>
            </>
          )}
          {isGuided && step === 3 && (
            <>
              {data.type !== 'other' && (
                <>
                  <div className="form-group">
                    <label htmlFor="current-vehicle">
                      Current vehicle type{!requiresVehicle(data.type) && <span> (optional)</span>}
                    </label>
                    <select
                      id="current-vehicle"
                      {...a11y('vehicle')}
                      name="vehicle"
                      required={requiresVehicle(data.type)}
                      value={data.vehicle}
                      onChange={(event) => update('vehicle', event.target.value)}
                    >
                      <option value="">Select a vehicle type</option>
                      {vehicleTypes.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                    {fieldError('vehicle')}
                  </div>
                  {textField('needs', 'Replacement vehicle requirements', {
                    optional: !requiresVehicle(data.type),
                    placeholder: 'e.g. Automatic, 5 seats, large boot',
                  })}
                </>
              )}
              {textField('message', data.type === 'other' ? 'How can we help?' : 'Additional notes', {
                multiline: true,
                optional: data.type !== 'other',
              })}
              <p className="form-info">Please leave out medical, financial and identity document details.</p>
            </>
          )}
          {(!isGuided || step === 4) && (
            <>
              {isGuided && choices('preferred', 'Preferred contact method', methods)}
              {textField('name', 'Full name')}
              {mode !== 'message' &&
                textField('phone', 'Telephone number', { optional: data.preferred === 'Email' })}
              {mode !== 'callback' &&
                textField('email', 'Email address', { optional: data.preferred === 'Phone' })}
              {mode === 'message' &&
                textField('message', 'Your message', {
                  multiline: true,
                  placeholder: 'How can we help? Please leave out sensitive details.',
                })}
              <div className="consent-group">
                <div className="flex items-start gap-3">
                  <input
                    id={`${mode}-consent`}
                    type="checkbox"
                    name="consent"
                    {...a11y('consent')}
                    required
                    checked={data.consent}
                    onChange={(e) => update('consent', e.target.checked)}
                  />
                  <div>
                    <label htmlFor={`${mode}-consent`}>
                      I agree to Xpert Autorentals using my details to respond to this enquiry.
                    </label>{' '}
                    <a href="/privacy" target="_blank" rel="noopener noreferrer">
                      Privacy notice<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </div>
                </div>
                {fieldError('consent')}
              </div>
            </>
          )}
        </fieldset>
      </div>
      <div className="honey-field" aria-hidden="true">
        <label>
          Leave this empty
          <input
            ref={honeypotRef}
            name="companyFax"
            type="text"
            tabIndex={-1}
            defaultValue=""
            autoComplete="off"
          />
        </label>
      </div>
      {failure && (
        <p className="submit-error" role="alert">
          {failure}
        </p>
      )}
      <div className="form-actions">
        {isGuided && step > 1 && (
          <button type="button" className="btn btn-outline" disabled={waiting} onClick={() => moveStep(-1)}>
            <ArrowLeft size={18} aria-hidden="true" />
            Back
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={waiting}>
          {waiting ? 'Sending...' : next ? 'Continue' : failure ? 'Try Again' : labels[mode].submit}
          {waiting ? (
            <LoaderCircle className="animate-spin" size={18} aria-hidden="true" />
          ) : (
            <ArrowRight size={19} className="go" aria-hidden="true" />
          )}
        </button>
      </div>
    </form>
  );
}
