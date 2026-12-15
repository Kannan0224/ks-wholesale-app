import { SignupRequest } from '../models/user.model';

export interface SignupFormFields {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  address: string;
  country: string;
  state: string;
  city: string;
  pincode: string;
}

export type SignupFieldKey =
  | 'name'
  | 'email'
  | 'phone'
  | 'password'
  | 'confirmPassword'
  | 'address'
  | 'pincode'
  | 'city'
  | 'state'
  | 'country';

export type SignupFieldErrors = Partial<Record<SignupFieldKey, string>>;

export interface SignupValidationResult {
  firstError: string | null;
  firstInvalidKey: SignupFieldKey | null;
  errors: SignupFieldErrors;
}

export const SIGNUP_ACCOUNT_ORDER: SignupFieldKey[] = [
  'name',
  'email',
  'phone',
  'password',
  'confirmPassword',
];

export const SIGNUP_ADDRESS_ORDER: SignupFieldKey[] = [
  'address',
  'pincode',
  'city',
  'state',
  'country',
];

const SIGNUP_FIELD_ORDER: SignupFieldKey[] = [
  ...SIGNUP_ACCOUNT_ORDER,
  ...SIGNUP_ADDRESS_ORDER,
];

export function isValidEmail(email: string): boolean {
  const trimmed = (email || '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

/**
 * Normalizes an entered phone string to the last 10 numeric digits.
 */
export function cleanIndianPhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10);
}

/**
 * Checks whether the normalized phone value is a valid 10-digit Indian mobile number.
 */
export function isValidIndianPhone(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(cleanIndianPhone(phone));
}

/**
 * Validates a single Create Account field and returns its error message or null.
 */
export function validateSignupField(key: SignupFieldKey, fields: SignupFormFields): string | null {
  switch (key) {
    case 'name':
      return fields.name.trim().length < 4
        ? 'Enter your full name (at least 4 characters).'
        : null;
    case 'email':
      return isValidEmail(fields.email)
        ? null
        : 'Enter a valid Gmail / email address to receive your OTP.';
    case 'phone':
      return isValidIndianPhone(fields.phone)
        ? null
        : 'Enter a valid 10-digit Indian mobile number.';
    case 'password': {
      const pw = fields.password || '';
      if (pw.trim().length === 0) return 'Create a password (minimum 8 characters).';
      if (pw.length < 8) return 'Password must be at least 8 characters.';
      if (pw.length > 72) return 'Password must be 72 characters or fewer.';
      return null;
    }
    case 'confirmPassword':
      return fields.confirmPassword && fields.confirmPassword === fields.password
        ? null
        : 'Passwords do not match.';
    case 'address':
      return fields.address.trim().length < 5
        ? 'Enter your door no., street, and area or landmark.'
        : null;
    case 'country':
      return fields.country.trim().length < 2 ? 'Enter your country.' : null;
    case 'state':
      return fields.state.trim().length < 2 ? 'Enter your state.' : null;
    case 'city':
      return fields.city.trim().length < 2 ? 'Enter your city or town.' : null;
    case 'pincode': {
      const pin = fields.pincode.trim();
      const isIndia = fields.country.trim().toLowerCase() === 'india';
      return (isIndia ? /^\d{6}$/.test(pin) : /^[A-Za-z0-9 -]{4,10}$/.test(pin))
        ? null
        : isIndia
          ? 'Enter a valid 6-digit pincode.'
          : 'Enter a valid postal code.';
    }
  }
}

/**
 * Validates a subset of signup fields and returns per-field errors plus the first failing field.
 */
function validateSignupFieldsSubset(
  fields: SignupFormFields,
  keys: readonly SignupFieldKey[]
): SignupValidationResult {
  const errors: SignupFieldErrors = {};
  let firstError: string | null = null;
  let firstInvalidKey: SignupFieldKey | null = null;

  for (const key of keys) {
    const err = validateSignupField(key, fields);
    if (err) {
      errors[key] = err;
      if (!firstError) {
        firstError = err;
        firstInvalidKey = key;
      }
    }
  }

  return { firstError, firstInvalidKey, errors };
}

/**
 * Validates Step 1 (Account & Security) Create Account fields.
 */
export function validateAccountSignupFields(fields: SignupFormFields): SignupValidationResult {
  return validateSignupFieldsSubset(fields, SIGNUP_ACCOUNT_ORDER);
}

/**
 * Validates Step 2 (Delivery Address) Create Account fields.
 */
export function validateAddressSignupFields(fields: SignupFormFields): SignupValidationResult {
  return validateSignupFieldsSubset(fields, SIGNUP_ADDRESS_ORDER);
}

/**
 * Validates all Create Account fields and returns per-field errors plus the first failing field.
 */
export function validateAllSignupFields(fields: SignupFormFields): SignupValidationResult {
  return validateSignupFieldsSubset(fields, SIGNUP_FIELD_ORDER);
}

/**
 * Validates Create Account delivery & identity fields; returns an error message or null.
 */
export function validateSignupFields(fields: SignupFormFields): string | null {
  return validateAllSignupFields(fields).firstError;
}

/**
 * Builds a trimmed SignupRequest payload for the auth API.
 */
export function buildSignupRequest(fields: SignupFormFields, otp: string): SignupRequest {
  return {
    name: fields.name.trim(),
    phone: cleanIndianPhone(fields.phone),
    email: fields.email.trim().toLowerCase(),
    password: fields.password,
    address: fields.address.trim(),
    country: fields.country.trim() || 'India',
    state: fields.state.trim(),
    city: fields.city.trim(),
    pincode: fields.pincode.trim(),
    otp,
  };
}

export interface AuthFieldValidation {
  errors: Record<string, string>;
  firstKey: string | null;
}

/**
 * Validates Password sign-in inputs and returns per-field errors + first invalid field key.
 */
export function validatePasswordLoginFields(identifier: string, password: string): AuthFieldValidation {
  const errors: Record<string, string> = {};
  let firstKey: string | null = null;
  const trimmed = identifier.trim();

  if (!trimmed) {
    errors['auth-identifier'] = 'Enter your registered mobile number or Gmail address.';
    firstKey = 'auth-identifier';
  }
  if (!password) {
    errors['auth-password'] = 'Enter your password.';
    if (!firstKey) firstKey = 'auth-password';
  }
  return { errors, firstKey };
}

/**
 * Maps an API auth error message to a specific signup or login field when applicable.
 */
export function mapAuthServerErrorToField(
  context: { mode: 'login' | 'signup'; otpSent: boolean; forgotMode: boolean },
  message: string
): { signupKey?: SignupFieldKey; authKey?: string } {
  const lower = (message || '').toLowerCase();
  if (context.otpSent) {
    if (lower.includes('otp') || lower.includes('code') || lower.includes('expired')) {
      return { authKey: 'auth-otp' };
    }
    if (context.forgotMode && lower.includes('password')) {
      return { authKey: 'auth-resetPassword' };
    }
    return {};
  }

  if (context.mode === 'signup') {
    if (lower.includes('mobile') || lower.includes('phone') || lower.includes('registered')) {
      return { signupKey: 'phone' };
    }
    if (lower.includes('email') || lower.includes('gmail')) {
      return { signupKey: 'email' };
    }
    if (lower.includes('password')) {
      return { signupKey: 'password' };
    }
    return {};
  }

  if (lower.includes('mobile') || lower.includes('phone')) {
    return context.forgotMode ? { authKey: 'auth-phone' } : {};
  }
  return {};
}
