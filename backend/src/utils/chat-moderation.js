import { sanitizeText } from "./validators.js";

const PHONE_MASK_TOKEN = "[number hidden]";

// Matches +countrycode followed by 7-15 digits with optional spaces/dashes/dots/parens
const INTL_PHONE_REGEX =
  /(?<!\w)\+\d{1,3}[\s.-]*(?:\(?\d{1,5}\)?[\s.-]*){2,}\d(?!\w)/g;

// Matches Indian 10-digit mobile numbers (optional +91 / 91 / 0) even with spaces, hyphens, dots, or underscores
const INDIAN_MOBILE_REGEX =
  /(?<![0-9,])(?:\+?91[\s._-]*|0[\s._-]*)?[6-9](?:[\s._-]*\d){9}(?![0-9])/g;

// Matches separated landline/toll-free/phone sequences (e.g. 080-23456789, 987 654 3210, (022) 2654-3210)
const SEPARATED_PHONE_REGEX =
  /(?<![0-9,])(?:\(?\d{2,5}\)?[\s.-]+\d{3,5}(?:[\s.-]+\d{2,5}){0,2})(?![0-9])/g;

// Matches 7+ consecutive spelled-out number words used to bypass numeric filters
const NUMBER_WORD =
  "(?:zero|one|two|three|four|five|six|seven|eight|nine|oh|double|triple)";
const SPELLED_NUMBER_REGEX = new RegExp(
  `\\b${PHONE_WORD_BOUNDARY()}`,
  "gi"
);

function PHONE_WORD_BOUNDARY() {
  return `${NUMBER_WORD}(?:[\\s,.-]+${NUMBER_WORD}){6,}\\b`;
}

// Matches external direct-contact messaging links
const CONTACT_LINK_REGEX =
  /(?:https?:\/\/)?(?:wa\.me\/|api\.whatsapp\.com\/|chat\.whatsapp\.com\/|t\.me\/|telegram\.me\/|tel:)[^\s]*/gi;

function countDigits(str) {
  return (str.match(/\d/g) || []).length;
}

/**
 * Checks whether a chat message contains phone numbers (including obfuscated
 * spacing or spelled-out digits) or external messaging links.
 */
export function detectBlockedContactInfo(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) {
    return { blocked: false, reason: null };
  }

  const text = sanitizeText(rawText);

  if (CONTACT_LINK_REGEX.test(text)) {
    CONTACT_LINK_REGEX.lastIndex = 0;
    return {
      blocked: true,
      reason:
        "External contact links (WhatsApp, Telegram, or tel:) are not allowed in chat. Please use Request Callback instead.",
    };
  }
  CONTACT_LINK_REGEX.lastIndex = 0;

  if (INTL_PHONE_REGEX.test(text)) {
    INTL_PHONE_REGEX.lastIndex = 0;
    return {
      blocked: true,
      reason:
        "Phone numbers cannot be shared in chat to protect privacy. Please use Request Callback instead.",
    };
  }
  INTL_PHONE_REGEX.lastIndex = 0;

  if (INDIAN_MOBILE_REGEX.test(text)) {
    INDIAN_MOBILE_REGEX.lastIndex = 0;
    return {
      blocked: true,
      reason:
        "Phone numbers cannot be shared in chat to protect privacy. Please use Request Callback instead.",
    };
  }
  INDIAN_MOBILE_REGEX.lastIndex = 0;

  const separatedMatches = text.match(SEPARATED_PHONE_REGEX) || [];
  for (const match of separatedMatches) {
    const digitCount = countDigits(match);
    if (digitCount >= 8 && digitCount <= 15) {
      return {
        blocked: true,
        reason:
          "Phone numbers cannot be shared in chat to protect privacy. Please use Request Callback instead.",
      };
    }
  }

  if (SPELLED_NUMBER_REGEX.test(text)) {
    SPELLED_NUMBER_REGEX.lastIndex = 0;
    return {
      blocked: true,
      reason:
        "Sharing phone numbers (including spelled-out digits) in chat is not allowed. Please use Request Callback instead.",
    };
  }
  SPELLED_NUMBER_REGEX.lastIndex = 0;

  return { blocked: false, reason: null };
}

/**
 * Defense-in-depth masker that redacts any phone number or contact link
 * if present in stored/rendered chat text.
 */
export function maskPhoneNumbers(rawText) {
  if (typeof rawText !== "string") return "";
  let out = sanitizeText(rawText);
  let masked = false;

  out = out.replace(CONTACT_LINK_REGEX, () => {
    masked = true;
    return "[contact link hidden]";
  });
  out = out.replace(INTL_PHONE_REGEX, () => {
    masked = true;
    return PHONE_MASK_TOKEN;
  });
  out = out.replace(INDIAN_MOBILE_REGEX, () => {
    masked = true;
    return PHONE_MASK_TOKEN;
  });
  out = out.replace(SEPARATED_PHONE_REGEX, (match) => {
    const digits = countDigits(match);
    if (digits >= 8 && digits <= 15) {
      masked = true;
      return PHONE_MASK_TOKEN;
    }
    return match;
  });
  out = out.replace(SPELLED_NUMBER_REGEX, () => {
    masked = true;
    return PHONE_MASK_TOKEN;
  });

  return { text: out, masked };
}
