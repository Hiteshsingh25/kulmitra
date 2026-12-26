import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";

class MockDevOtpProvider {
  constructor() {
    this.isMock = true;
  }

  async sendOtp({ mobile }) {
    if (env.isProd) {
      throw new AppError(
        503,
        "OTP_PROVIDER_NOT_CONFIGURED",
        "SMS OTP is not available in production without an SMS provider. Please sign in or register using Mobile & Password."
      );
    }
    // Never log plaintext OTP. In development/test, the gated DEV_MOCK_OTP is used.
    return {
      delivered: true,
      provider: "mock",
      maskedTarget: `${mobile.slice(0, 4)}****${mobile.slice(-2)}`,
    };
  }
}

export function createOtpProvider() {
  if (env.otpProvider === "mock" && !env.isProd) {
    return new MockDevOtpProvider();
  }
  return {
    isMock: false,
    async sendOtp() {
      throw new AppError(
        503,
        "OTP_PROVIDER_NOT_CONFIGURED",
        "SMS OTP is currently unavailable because no SMS provider is configured. Please sign in or register using Mobile & Password."
      );
    },
  };
}

export const otpProvider = createOtpProvider();
