export const enquiryTypes = {
  replacement: 'Replacement vehicle',
  taxi: 'Taxi replacement vehicle',
  'private-hire': 'Private-hire replacement vehicle',
  accident: 'Accident assistance',
  other: 'Other enquiry',
};

export type EnquiryType = keyof typeof enquiryTypes;
export type FormMode = 'enquiry' | 'callback' | 'message';
export const vehicleTypes = [
  'Hatchback',
  'Saloon',
  'Estate',
  'SUV / 4x4',
  'MPV / Minibus',
  'Van',
  'Taxi / Hackney carriage',
  'Private-hire vehicle',
  'Other',
  'Not applicable',
];
export const faultOptions = ['Not my fault', 'My fault', 'Unsure'];
export const methods = ['Phone', 'Email'];

export const emptyEnquiry = {
  mode: 'enquiry' as FormMode,
  type: '' as EnquiryType | '',
  accident: '',
  fault: '',
  date: '',
  vehicle: '',
  needs: '',
  message: '',
  name: '',
  phone: '',
  email: '',
  preferred: 'Phone',
  consent: false,
  website: '',
};

export type Enquiry = typeof emptyEnquiry;
export type Errors = Partial<Record<keyof Enquiry, string>>;

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function requiresVehicle(type: Enquiry['type']) {
  return type === 'taxi' || type === 'replacement' || type === 'private-hire';
}

const phoneValid = (s: string) =>
  /^\+?[\d(). -]+$/.test(s) && /^\d{7,15}$/.test(s.replace(/\D/g, '')) && s.length <= 30;
const emailValid = (s: string) => s.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>.]+$/.test(s);

// Both the server and the step-by-step form use these rules. Omit step to check everything.
export function validate(data: Enquiry, step?: number) {
  const errors: Errors = {};
  const at = (index: number) => step === undefined || step === index;
  if (data.mode === 'enquiry') {
    if (at(1) && !Object.prototype.hasOwnProperty.call(enquiryTypes, data.type))
      errors.type = 'Choose an enquiry type.';
    if (at(2)) {
      if (!['Yes', 'No'].includes(data.accident)) errors.accident = 'Please select yes or no.';
      if (data.accident === 'Yes') {
        if (!faultOptions.includes(data.fault)) errors.fault = 'Select an option, or choose Unsure.';
        if (data.date) {
          const parsed = new Date(`${data.date}T00:00:00Z`);
          if (
            !Number.isFinite(parsed.getTime()) ||
            parsed.toISOString().slice(0, 10) !== data.date ||
            data.date < '1900-01-01' ||
            data.date > today()
          ) {
            errors.date = 'Enter a valid date that is not in the future.';
          }
        }
      }
    }
    if (at(3) && (requiresVehicle(data.type) || data.type === 'accident')) {
      if (!vehicleTypes.includes(data.vehicle) && (data.vehicle || requiresVehicle(data.type)))
        errors.vehicle = 'Select your current vehicle type.';
      if (requiresVehicle(data.type) && !data.needs.trim())
        errors.needs = 'Tell us what you need, or enter "Not sure yet".';
      if (data.needs.length > 300) errors.needs = 'Use 300 characters or fewer.';
    }
  }
  if (at(3) || data.mode === 'message') {
    if ((data.type === 'other' || data.mode === 'message') && !data.message.trim())
      errors.message = 'Please tell us how we can help.';
    if (data.message.length > 1000) errors.message = 'Use 1,000 characters or fewer.';
  }
  if (at(4) || data.mode !== 'enquiry') {
    if (!data.name.trim() || data.name.length > 100 || !/\p{L}/u.test(data.name) || /[\r\n]/.test(data.name))
      errors.name = 'Please enter your name.';
    const needPhone = data.mode === 'callback' || (data.mode === 'enquiry' && data.preferred === 'Phone');
    const needEmail = data.mode === 'message' || (data.mode === 'enquiry' && data.preferred === 'Email');
    if ((needPhone || data.phone.trim()) && !phoneValid(data.phone.trim()))
      errors.phone = 'Enter a valid phone number with 7 to 15 digits.';
    if ((needEmail || data.email.trim()) && !emailValid(data.email.trim()))
      errors.email = 'Enter a valid email address.';
    if (data.mode === 'enquiry' && !methods.includes(data.preferred))
      errors.preferred = 'Choose how you would like us to contact you.';
    if (data.consent !== true) errors.consent = 'Please confirm we can contact you about your enquiry.';
  }
  return errors;
}

export function parseSubmission(input: unknown): Enquiry | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  if (
    raw.website ||
    raw.consent !== true ||
    typeof raw.mode !== 'string' ||
    !['enquiry', 'callback', 'message'].includes(raw.mode)
  )
    return null;
  const data = { ...emptyEnquiry };
  for (const key of Object.keys(data) as (keyof Enquiry)[]) {
    const value = raw[key];
    if (value === undefined) continue;
    if (typeof value !== typeof data[key]) return null;
    Object.assign(data, { [key]: typeof value === 'string' ? value.trim() : value });
  }
  if (data.mode !== 'enquiry') {
    data.type = '';
    data.accident = '';
    data.preferred = data.mode === 'callback' ? 'Phone' : 'Email';
    if (data.mode === 'callback') data.message = data.email = '';
    if (data.mode === 'message') data.phone = '';
  }
  if (data.accident !== 'Yes') data.date = data.fault = '';
  if (!data.type || data.type === 'other') data.vehicle = data.needs = '';
  return Object.keys(validate(data)).length ? null : data;
}
