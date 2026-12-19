import { env } from "../config/env.js";

class MockDevOtpProvider {
  constructor() {
    this.isMock = true;
  }

  async sendOtp({ mobile }) {
    if (env.isProd) {
      throw new Error("Mock OTP provider cannot be used in production.");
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
      throw new Error(
        "OTP SMS provider is not configured. Set OTP_PROVIDER, OTP_API_KEY, and OTP_SENDER_ID."
      );
    },
  };
}

export const otpProvider = createOtpProvider();
