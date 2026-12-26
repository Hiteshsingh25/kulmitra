"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
  Smartphone,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import {
  ApiError,
  fetchCurrentUser,
  loginWithPassword,
  logoutUser,
  registerWithPassword,
  sendOtp,
  verifyOtp,
} from "@/lib/api-client";
import {
  SUPPORTED_COUNTRY_CODES,
  validateMobileNumber,
} from "@/lib/phone";
import { UserProfile } from "@/types/marketplace";

interface MobileAuthFlowProps {
  initialMode: "login" | "register";
}

const OTP_LENGTH = 6;

export function MobileAuthFlow({ initialMode }: MobileAuthFlowProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/dashboard";

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [authMethod, setAuthMethod] = useState<"password" | "otp">("password");
  const [step, setStep] = useState<"checking" | "mobile" | "otp" | "verified">(
    "checking"
  );
  const [countryCode, setCountryCode] = useState("+91");
  const [mobileNumber, setMobileNumber] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [challengeId, setChallengeId] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(
    Array(OTP_LENGTH).fill("")
  );
  const [resendTimer, setResendTimer] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((u) => {
        if (!active) return;
        setUser(u);
        setStep("verified");
      })
      .catch(() => {
        if (active) setStep("mobile");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendTimer]);

  const normalizedFullMobile = `${countryCode}${mobileNumber.replace(/\D/g, "")}`;

  const completeSignIn = (signedInUser: UserProfile, msg: string) => {
    setUser(signedInUser);
    setInfoMsg(msg);
    setStep("verified");
    router.push(redirectTarget.startsWith("/") ? redirectTarget : "/dashboard");
    router.refresh();
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setErrorCode(null);
    setInfoMsg(null);

    const validationError = validateMobileNumber(mobileNumber, countryCode);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    if (mode === "register") {
      if (displayName.trim().length > 0 && displayName.trim().length < 2) {
        setErrorMsg("Name must be at least 2 characters, or leave it blank.");
        return;
      }
      if (password.length < 6) {
        setErrorMsg("Password must be at least 6 characters.");
        return;
      }
    } else if (!password) {
      setErrorMsg("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "register") {
        const res = await registerWithPassword({
          mobile: normalizedFullMobile,
          password,
          name: displayName.trim() || undefined,
          email: email.trim() || undefined,
        });
        completeSignIn(res.data.user, res.message);
      } else {
        const res = await loginWithPassword({
          mobile: normalizedFullMobile,
          password,
        });
        completeSignIn(res.data.user, res.message);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorCode(err.code);
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to sign in right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setErrorCode(null);
    setInfoMsg(null);

    const validationError = validateMobileNumber(mobileNumber, countryCode);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    if (
      mode === "register" &&
      displayName.trim().length > 0 &&
      displayName.trim().length < 2
    ) {
      setErrorMsg("Name must be at least 2 characters, or leave it blank.");
      return;
    }

    setLoading(true);
    try {
      const res = await sendOtp(normalizedFullMobile);
      setChallengeId(res.data.challengeId);
      setOtpDigits(Array(OTP_LENGTH).fill(""));
      setInfoMsg(res.data.devNote || res.message);
      setResendTimer(res.data.resendAfter || 30);
      setStep("otp");
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorCode(err.code);
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to send OTP right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || loading) return;
    setErrorMsg(null);
    setErrorCode(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await sendOtp(normalizedFullMobile);
      setChallengeId(res.data.challengeId);
      setOtpDigits(Array(OTP_LENGTH).fill(""));
      setInfoMsg(res.data.devNote || "A new verification code was sent.");
      setResendTimer(res.data.resendAfter || 30);
      otpRefs.current[0]?.focus();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to resend OTP right now."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    setErrorMsg(null);
    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill("");
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    otpRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const code = otpDigits.join("");
    if (code.length !== OTP_LENGTH) {
      setErrorMsg("Please enter all 6 digits of the verification code.");
      return;
    }

    setLoading(true);
    try {
      const res = await verifyOtp({
        challengeId,
        mobile: normalizedFullMobile,
        otp: code,
        name: displayName.trim() || undefined,
      });
      completeSignIn(res.data.user, res.message);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Verification failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutUser();
    } catch {
      // Ignore error
    }
    setUser(null);
    setStep("mobile");
    setPassword("");
    setOtpDigits(Array(OTP_LENGTH).fill(""));
    setErrorMsg(null);
    setErrorCode(null);
    setInfoMsg(null);
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-md border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <BrandMark />
        </div>

        {step === "checking" && (
          <div className="flex items-center justify-center py-12 text-sm text-stone-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Checking session...</span>
          </div>
        )}

        {step === "mobile" && (
          <>
            <h1 className="font-serif text-3xl font-semibold text-stone-900">
              Welcome to KulMitra
            </h1>
            <p className="mt-2 text-sm text-stone-600">
              {mode === "register"
                ? "Create your account to list, share, and manage properties."
                : "Sign in to manage your properties, chats, and callbacks."}
            </p>

            {/* Login vs Register */}
            <div className="mt-5 grid grid-cols-2 gap-1 rounded bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMsg(null);
                  setErrorCode(null);
                }}
                className={`rounded py-2 text-xs font-semibold transition-colors ${
                  mode === "login"
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setErrorMsg(null);
                  setErrorCode(null);
                }}
                className={`rounded py-2 text-xs font-semibold transition-colors ${
                  mode === "register"
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Register
              </button>
            </div>

            {/* Password vs OTP method toggle */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setAuthMethod("password");
                  setErrorMsg(null);
                  setErrorCode(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded border px-3 py-2 text-xs font-medium transition-colors ${
                  authMethod === "password"
                    ? "border-forest-700 bg-forest-50 text-forest-800"
                    : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Password</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMethod("otp");
                  setErrorMsg(null);
                  setErrorCode(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded border px-3 py-2 text-xs font-medium transition-colors ${
                  authMethod === "otp"
                    ? "border-forest-700 bg-forest-50 text-forest-800"
                    : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mobile OTP</span>
              </button>
            </div>

            <form
              onSubmit={
                authMethod === "password" ? handlePasswordSubmit : handleSendOtp
              }
              noValidate
              className="mt-5 space-y-4"
            >
              {mode === "register" && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-medium text-stone-700"
                  >
                    Your Name{" "}
                    <span className="font-normal text-stone-500">
                      (Optional)
                    </span>
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your name"
                    className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-mobile"
                  className="block text-xs font-medium text-stone-700"
                >
                  Mobile Number <span className="text-terracotta-600">*</span>
                </label>
                <div className="mt-1.5 flex gap-2">
                  <select
                    aria-label="Country code"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="w-32 shrink-0 rounded border border-stone-300 bg-stone-50/50 px-2.5 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
                  >
                    {SUPPORTED_COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    id="auth-mobile"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={mobileNumber}
                    onChange={(e) => {
                      setMobileNumber(e.target.value);
                      setErrorMsg(null);
                      setErrorCode(null);
                    }}
                    placeholder="Enter mobile number"
                    className="w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
                  />
                </div>
              </div>

              {mode === "register" && authMethod === "password" && (
                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-stone-700"
                  >
                    Email Address{" "}
                    <span className="font-normal text-stone-500">
                      (Optional)
                    </span>
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
                  />
                </div>
              )}

              {authMethod === "password" && (
                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-stone-700"
                  >
                    Password <span className="text-terracotta-600">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={mode === "register" ? 6 : 1}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrorMsg(null);
                      }}
                      placeholder={
                        mode === "register"
                          ? "Create password (min 6 characters)"
                          : "Enter your password"
                      }
                      className="w-full rounded border border-stone-300 bg-stone-50/50 py-2.5 pr-10 pl-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-stone-500 hover:text-stone-800"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="space-y-2 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{errorMsg}</span>
                  </div>
                  {errorCode === "OTP_PROVIDER_NOT_CONFIGURED" && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMethod("password");
                        setErrorMsg(null);
                        setErrorCode(null);
                      }}
                      className="font-semibold text-forest-800 underline underline-offset-2"
                    >
                      Switch to Password {mode === "register" ? "Registration" : "Login"}
                    </button>
                  )}
                  {errorCode === "ACCOUNT_EXISTS" && mode === "register" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("login");
                        setErrorMsg(null);
                        setErrorCode(null);
                      }}
                      className="font-semibold text-forest-800 underline underline-offset-2"
                    >
                      Go to Login
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded bg-forest-700 px-5 py-3 text-sm font-medium text-stone-50 transition-colors hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {loading
                    ? authMethod === "password"
                      ? mode === "register"
                        ? "Creating Account..."
                        : "Signing In..."
                      : "Sending OTP..."
                    : authMethod === "password"
                      ? mode === "register"
                        ? "Create Account"
                        : "Sign In"
                      : "Send OTP"}
                </span>
              </button>

              <p className="text-center text-xs leading-relaxed text-stone-500">
                By continuing, you agree to KulMitra&apos;s{" "}
                <Link
                  href="/terms"
                  className="text-stone-700 underline underline-offset-2 hover:text-forest-700"
                >
                  Terms of Use
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy"
                  className="text-stone-700 underline underline-offset-2 hover:text-forest-700"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </form>
          </>
        )}

        {step === "otp" && (
          <>
            <button
              type="button"
              onClick={() => {
                setStep("mobile");
                setErrorMsg(null);
                setErrorCode(null);
                setInfoMsg(null);
              }}
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Change mobile number</span>
            </button>

            <h1 className="font-serif text-3xl font-semibold text-stone-900">
              Verify mobile number
            </h1>
            <p className="mt-2 text-sm text-stone-600">
              Enter the 6-digit verification code sent to{" "}
              <span className="font-semibold text-stone-900 tabular-nums">
                {countryCode} {mobileNumber.replace(/\D/g, "")}
              </span>
              .
            </p>

            {infoMsg && (
              <div className="mt-4 flex items-start gap-2 rounded border border-forest-200 bg-forest-50 p-3 text-xs text-forest-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{infoMsg}</span>
              </div>
            )}

            <form onSubmit={handleVerifyOtp} noValidate className="mt-6 space-y-5">
              <div>
                <span className="block text-xs font-medium text-stone-700">
                  Verification Code
                </span>
                <div
                  className="mt-2 grid grid-cols-6 gap-2"
                  role="group"
                  aria-label="6-digit OTP input"
                >
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        otpRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      onPaste={handleOtpPaste}
                      className="h-12 w-full rounded border border-stone-300 bg-stone-50/50 text-center text-lg font-semibold text-stone-900 tabular-nums focus:border-forest-700 focus:bg-white"
                    />
                  ))}
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded bg-forest-700 px-5 py-3 text-sm font-medium text-stone-50 transition-colors hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>{loading ? "Verifying..." : "Verify & Continue"}</span>
              </button>

              <div className="flex items-center justify-between text-xs text-stone-600">
                <span>Didn&apos;t receive a code?</span>
                {resendTimer > 0 ? (
                  <span className="font-medium text-stone-500 tabular-nums">
                    Resend in {resendTimer}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={loading}
                    className="font-semibold text-forest-700 underline-offset-2 hover:underline"
                  >
                    Resend OTP
                  </button>
                )}
              </div>
            </form>
          </>
        )}

        {step === "verified" && user && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded border border-forest-200 bg-forest-50 p-4 text-forest-900">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-forest-700"
                aria-hidden="true"
              />
              <div>
                <h1 className="font-serif text-2xl font-semibold text-stone-900">
                  Signed in to KulMitra
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-forest-800">
                  {infoMsg || "Your mobile session is active."}
                </p>
              </div>
            </div>

            <div className="rounded border border-stone-200 bg-stone-50 p-4 text-sm">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                Account
              </p>
              <p className="mt-1 font-semibold text-stone-900 tabular-nums">
                {user.mobile}
              </p>
              {user.name && (
                <p className="mt-0.5 text-xs text-stone-600">{user.name}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded bg-forest-700 px-4 py-2.5 text-sm font-medium text-stone-50 hover:bg-forest-800"
              >
                My Properties
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center justify-center rounded border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100"
              >
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
