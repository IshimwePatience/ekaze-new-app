import React, { useState, useEffect } from "react";
import { Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useLogin, useGoogleLogin, safeSetAuthStorage } from "@/hooks/useAuth";
import { useForgotPassword, useResetPassword } from "@/hooks/useForgotPassword";
import { mfaService } from "@/api/mfaService";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ROUTES } from "@/constants/routes";
import { SixDigitPinInput } from "@/components/common/SixDigitPinInput";
import scaniaHeroTruck from "@/assets/scania_hero_new.jpg";
import tipperTruckImg from "@/assets/tipper_truck.jpg";

type ViewMode = "login" | "mfa" | "forgot_phone" | "forgot_reset";

const Hero = () => {
  const { language } = useLanguage();
  const isRw = language === "kin";
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState<ViewMode>("login");

  // Login form state
  const [loginInput, setLoginInput] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");

  // MFA Challenge state
  const [mfaChallenge, setMfaChallenge] = useState<{
    temp_token: string;
    mfa_method: "authenticator" | "sms" | "email";
    user?: any;
  } | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaError, setMfaError] = useState("");
  const [isVerifyingMfa, setIsVerifyingMfa] = useState(false);
  const [isResendingMfa, setIsResendingMfa] = useState(false);

  // Forgot password state
  const [forgotPhone, setForgotPhone] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotError, setForgotError] = useState("");

  const { mutate: login, isPending: isLoggingIn } = useLogin();
  const { isPending: isGooglePending } = useGoogleLogin();
  const { mutate: sendForgotOtp, isPending: isSendingForgotOtp } = useForgotPassword();
  const { mutate: resetPassword, isPending: isResettingPassword } = useResetPassword();

  // Preserve pending MFA challenge across refresh and Google OAuth MFA handoff
  useEffect(() => {
    const syncPendingMfa = () => {
      try {
        const saved = sessionStorage.getItem("pending_mfa_challenge");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed?.temp_token) {
            setMfaChallenge(parsed);
            setViewMode("mfa");
          }
        }
      } catch {
        // Ignore invalid sessionStorage data
      }
    };

    syncPendingMfa();
    window.addEventListener("mfa-challenge-updated", syncPendingMfa);
    return () => window.removeEventListener("mfa-challenge-updated", syncPendingMfa);
  }, []);

  const handleGoogleClick = () => {
    const searchParams = new URLSearchParams(window.location.search);
    const workerId =
      searchParams.get("workerId") ||
      searchParams.get("autoOpenWorkerId") ||
      sessionStorage.getItem("auto_open_worker_id");
    if (workerId) {
      sessionStorage.setItem("auto_open_worker_id", workerId);
    }
    const clientId =
      import.meta.env.VITE_GOOGLE_CLIENT_ID ||
      "851412910623-p7ov04uca9tqtg20f3hg17i6upqjvkua.apps.googleusercontent.com";
    const redirectUri = window.location.origin + "/auth/login";
    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=token&scope=email%20profile&prompt=select_account`;

    window.location.href = googleAuthUrl;
  };

  const handleRoleNavigation = (userObj: any) => {
    const searchParams = new URLSearchParams(window.location.search);
    const urlWorkerId =
      searchParams.get("workerId") ||
      searchParams.get("autoOpenWorkerId") ||
      searchParams.get("worker") ||
      sessionStorage.getItem("auto_open_worker_id");

    const roleRoutes: Record<string, string> = {
      admin: ROUTES.ADMIN_DASHBOARD,
      employer: ROUTES.EMPLOYER_DASHBOARD,
      worker: ROUTES.WORKER_DASHBOARD,
      police: ROUTES.POLICE_DASHBOARD,
      company: ROUTES.COMPANY_DASHBOARD,
      supervisor: ROUTES.SUPERVISOR_DASHBOARD,
    };

    if (urlWorkerId && userObj?.role === "employer") {
      sessionStorage.setItem("auto_open_worker_id", urlWorkerId);
      navigate(`/employer?workerId=${encodeURIComponent(urlWorkerId)}`, { replace: true });
      return;
    }

    navigate(roleRoutes[userObj?.role] || ROUTES.HOME, { replace: true });
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    if (!loginInput.trim() || !password) {
      setLoginError(
        isRw
          ? "Injiza Member-ID cyangwa imeri n'ijambobanga"
          : "Please enter your email or phone number and password"
      );
      return;
    }

    login(
      { login: loginInput.trim(), password },
      {
        onSuccess: (data: any) => {
          if (data?.requires_mfa && data?.temp_token) {
            const challenge = {
              temp_token: data.temp_token,
              mfa_method: data.mfa_method || "authenticator",
              user: data.user,
            };
            try {
              sessionStorage.setItem("pending_mfa_challenge", JSON.stringify(challenge));
            } catch {
              // Ignore storage quota errors
            }
            setMfaChallenge(challenge);
            setViewMode("mfa");
            setMfaCode("");
            setMfaError("");
          } else {
            sessionStorage.removeItem("pending_mfa_challenge");
            toast.success(isRw ? "Kwinjira byagenze neza!" : "Login successful!");
            handleRoleNavigation(data?.user);
          }
        },
        onError: (err: any) => {
          const msg =
            err?.response?.data?.message ||
            err?.message ||
            (isRw ? "Nomero cyangwa ijambobanga ntabwo bihuye" : "Invalid credentials");
          setLoginError(msg);
        },
      }
    );
  };

  const handleVerifyMfa = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!mfaChallenge || mfaCode.length !== 6) return;

    setIsVerifyingMfa(true);
    setMfaError("");

    try {
      const res = await mfaService.verifyLoginMfa(mfaChallenge.temp_token, mfaCode);
      const token = res.token || res.data?.token;
      const verifiedUser = res.user || res.data?.user;

      if (!token || !verifiedUser) {
        setMfaError(isRw ? "Gusuzuma byanze, ongera ugerageze." : "Verification token missing.");
        return;
      }

      sessionStorage.removeItem("pending_mfa_challenge");
      safeSetAuthStorage(token, verifiedUser);
      queryClient.invalidateQueries({ queryKey: ["user"] });
      toast.success(isRw ? "MFA yemejwe neza!" : "Two-factor verification successful!");
      handleRoleNavigation(verifiedUser);
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.message ||
        (isRw ? "Kode ntabwo ari yo. Ongera ugerageze." : "Invalid 6-digit verification code.");
      setMfaError(errorMsg);
    } finally {
      setIsVerifyingMfa(false);
    }
  };

  const handleResendMfa = async () => {
    if (!mfaChallenge?.temp_token) return;
    setIsResendingMfa(true);
    setMfaError("");
    try {
      await mfaService.resendLoginMfa(mfaChallenge.temp_token);
      toast.success(isRw ? "Kode nshya yoherejwe!" : "New verification code sent!");
    } catch (err: any) {
      setMfaError(err?.response?.data?.message || (isRw ? "Kwohereza byanze." : "Failed to resend code."));
    } finally {
      setIsResendingMfa(false);
    }
  };

  const handleForgotPhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError("");
    const trimmed = forgotPhone.trim();

    if (!trimmed) {
      setForgotError(isRw ? "Injiza imeri cyangwa numero ya telefoni" : "Enter your email or phone number");
      return;
    }

    let loginVal = trimmed;
    if (!trimmed.includes("@")) {
      let phoneNum = trimmed.replace(/\D/g, "");
      if (phoneNum.startsWith("7") && phoneNum.length === 9) phoneNum = "0" + phoneNum;
      loginVal = phoneNum;
    }

    sendForgotOtp(
      { login: loginVal },
      {
        onSuccess: () => {
          setForgotPhone(loginVal);
          setViewMode("forgot_reset");
          toast.success(
            loginVal.includes("@")
              ? isRw
                ? "Kode yoherejwe kuri imeri"
                : "Reset code sent to your email"
              : isRw
              ? "Kode ya OTP yoherejwe kuri telefoni"
              : "Reset code sent to your phone"
          );
        },
        onError: (err: any) => {
          setForgotError(err?.response?.data?.message || (isRw ? "Konti ntabwo ibonetse" : "Account not found"));
        },
      }
    );
  };

  const handleForgotResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError("");

    if (!forgotOtp || forgotOtp.length !== 6) {
      setForgotError(isRw ? "Injiza kode ya OTP y'imibare 6" : "Enter the 6-digit OTP code");
      return;
    }

    if (newPassword.length < 6) {
      setForgotError(isRw ? "Ijambobanga rigomba kugira byibuze inyuguti 6" : "Password must be at least 6 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      setForgotError(isRw ? "Amagambobanga ntabwo ahuye" : "Passwords do not match");
      return;
    }

    resetPassword(
      {
        phone: forgotPhone,
        otp_code: forgotOtp,
        password: newPassword,
        password_confirmation: confirmPassword,
      },
      {
        onSuccess: () => {
          toast.success(
            isRw ? "Ijambobanga ryahinduwe neza! Injira ubu." : "Password reset successfully! Please login."
          );
          setViewMode("login");
          setPassword("");
          setForgotOtp("");
          setNewPassword("");
          setConfirmPassword("");
        },
        onError: (err: any) => {
          setForgotError(err?.response?.data?.message || (isRw ? "Guhindura byanze" : "Reset failed"));
        },
      }
    );
  };

  return (
    <div id="hero" className="w-full relative bg-white overflow-hidden">
      <section className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 pt-8 sm:pt-12 pb-4 sm:pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">

          {/* ── LEFT COLUMN: Headline, Subtitle & Clean Inline Login Box ── */}
          <div className="lg:col-span-6 flex flex-col items-center text-center">
            <h1
              className="text-3xl sm:text-4xl lg:text-[46px] font-medium text-slate-900 tracking-tight leading-[1.14] mb-3"
              style={{ fontFamily: "'Georgia', 'Merriweather', 'Times New Roman', serif" }}
            >
              {isRw
                ? "Abashoferi b'Amakamyo n'Ubwikorezi"
                : "Commercial Fleet & Heavy Drivers"}
            </h1>

            <p className="text-slate-600 text-sm sm:text-[15.5px] leading-relaxed max-w-md mb-7">
              {isRw
                ? "Bona byoroshye abashoferi b'umwuga bagenzuwe mu gutwara imizigo mu Rwanda no mu Karere."
                : "Verified commercial drivers for freight and cargo logistics across Rwanda and East Africa."}
            </p>

            {/* Clean Inline Auth Box (White theme, no heavy borders) */}
            <div className="w-full max-w-[390px] rounded-[22px] bg-[#f8fafc] p-5 sm:p-6 text-left">

              {/* VIEW 1: LOGIN FORM */}
              {viewMode === "login" && (
                <form onSubmit={handleLoginSubmit} className="space-y-3">
                  {/* Continue with Google Button */}
                  <button
                    type="button"
                    onClick={handleGoogleClick}
                    disabled={isGooglePending}
                    className="w-full h-11 rounded-xl bg-white hover:bg-slate-100/80 text-slate-800 font-medium text-sm transition-colors cursor-pointer flex items-center justify-center gap-2.5 border border-slate-200/80"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>
                      {isGooglePending
                        ? isRw
                          ? "Birimo kwinjira..."
                          : "Signing in..."
                        : isRw
                        ? "Injira na Google"
                        : "Continue with Google"}
                    </span>
                  </button>

                  {/* OR Divider */}
                  <div className="flex items-center justify-center py-0.5">
                    <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                      {isRw ? "cyangwa" : "or"}
                    </span>
                  </div>

                  {loginError && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  {/* Email or Phone Input */}
                  <div>
                    <input
                      type="text"
                      value={loginInput}
                      onChange={(e) => setLoginInput(e.target.value)}
                      placeholder={
                        isRw ? "Injiza imeri cyangwa numero ya telefoni" : "Enter your email or phone number"
                      }
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200/80 focus:border-[#005973] focus:outline-none text-sm text-slate-900 placeholder:text-slate-400 transition-colors"
                      required
                    />
                  </div>

                  {/* Password Input */}
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isRw ? "Ijambobanga" : "Password"}
                      className="w-full h-11 px-3.5 pr-11 rounded-xl bg-white border border-slate-200/80 focus:border-[#005973] focus:outline-none text-sm text-slate-900 placeholder:text-slate-400 transition-colors"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-700 cursor-pointer"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Primary Login Button */}
                  <button
                    type="submit"
                    disabled={isLoggingIn}
                    className="w-full h-11 rounded-xl bg-[#005973] hover:bg-[#00475d] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isLoggingIn ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{isRw ? "Birimo kwinjira..." : "Logging in..."}</span>
                      </>
                    ) : (
                      <span>{isRw ? "Injira" : "Continue with account"}</span>
                    )}
                  </button>

                  {/* Forgot Password & Privacy Links */}
                  <div className="pt-1 flex items-center justify-between text-[11.5px]">
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode("forgot_phone");
                        setForgotError("");
                      }}
                      className="font-medium text-[#005973] hover:underline cursor-pointer bg-transparent border-0 p-0"
                    >
                      {isRw ? "Wibagiwe ijambobanga?" : "Forgot Password?"}
                    </button>
                    <a
                      href="/privacy-policy"
                      className="text-slate-500 hover:text-slate-800 hover:underline transition-colors"
                    >
                      {isRw ? "Amategeko y'ibanga" : "Privacy Policy"}
                    </a>
                  </div>
                </form>
              )}

              {/* VIEW 2: MFA VERIFICATION */}
              {viewMode === "mfa" && (
                <form onSubmit={handleVerifyMfa} className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 tracking-tight mb-1">
                      {mfaChallenge?.mfa_method === "email"
                        ? isRw
                          ? "Kwemeza Imeri yawe"
                          : "Email Verification"
                        : mfaChallenge?.mfa_method === "sms"
                        ? isRw
                          ? "Kwemeza Nimero ya Telefoni"
                          : "Phone Verification"
                        : isRw
                        ? "Umutekano wa MFA"
                        : "Security Verification"}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {mfaChallenge?.mfa_method === "authenticator"
                        ? isRw
                          ? "Injiza kode y'imibare 6 yo muri Google Authenticator app yawe."
                          : "Enter the 6-digit code from your Google Authenticator app."
                        : mfaChallenge?.mfa_method === "email"
                        ? isRw
                          ? `Twakwoherereje kode y'imibare 6 kuri imeri: ${mfaChallenge?.user?.email || "imeri yawe"}.`
                          : `A 6-digit verification code has been sent to ${mfaChallenge?.user?.email || "your email"}.`
                        : isRw
                        ? `Twakwoherereje kode y'imibare 6 kuri telefoni: ${mfaChallenge?.user?.phone || "telefoni yawe"}.`
                        : `A 6-digit verification code has been sent to ${mfaChallenge?.user?.phone || "your phone"}.`}
                    </p>
                  </div>

                  {mfaError && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{mfaError}</span>
                    </div>
                  )}

                  <div className="py-1 flex justify-center">
                    <SixDigitPinInput
                      value={mfaCode}
                      onChange={(val) => {
                        setMfaCode(val);
                        if (val.length === 6) {
                          setTimeout(() => handleVerifyMfa(), 200);
                        }
                      }}
                      hasError={!!mfaError}
                      autoFocus
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isVerifyingMfa || mfaCode.length !== 6}
                    className="w-full h-11 rounded-xl bg-[#005973] hover:bg-[#00475d] disabled:opacity-50 text-white font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isVerifyingMfa ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{isRw ? "Birimo gusuzumwa..." : "Verifying..."}</span>
                      </>
                    ) : (
                      <span>{isRw ? "Emeza & Injira" : "Verify & Login"}</span>
                    )}
                  </button>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        sessionStorage.removeItem("pending_mfa_challenge");
                        setMfaChallenge(null);
                        setViewMode("login");
                        setMfaCode("");
                        setMfaError("");
                      }}
                      className="font-medium text-[#005973] hover:underline cursor-pointer bg-transparent border-0 p-0"
                    >
                      {isRw ? "Subira ku Kwinjira" : "Back to Login"}
                    </button>

                    <button
                      type="button"
                      onClick={handleResendMfa}
                      disabled={isResendingMfa}
                      className="font-medium text-[#005973] hover:underline cursor-pointer bg-transparent border-0 p-0"
                    >
                      {isResendingMfa ? "Sending..." : isRw ? "Ongera wohereze" : "Resend Code"}
                    </button>
                  </div>
                </form>
              )}

              {/* VIEW 3: FORGOT PASSWORD (PHONE / EMAIL INPUT) */}
              {viewMode === "forgot_phone" && (
                <form onSubmit={handleForgotPhoneSubmit} className="space-y-3.5">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 tracking-tight mb-1">
                      {isRw ? "Hindura Ijambobanga" : "Reset Password"}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {isRw
                        ? "Injiza imeri cyangwa numero ya telefoni yakoreshejwe wiyandikisha."
                        : "Enter your registered email or phone number to receive a reset code."}
                    </p>
                  </div>

                  {forgotError && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{forgotError}</span>
                    </div>
                  )}

                  <div>
                    <input
                      type="text"
                      value={forgotPhone}
                      onChange={(e) => setForgotPhone(e.target.value)}
                      placeholder={
                        isRw ? "Injiza imeri cyangwa numero ya telefoni" : "Enter your email or phone number"
                      }
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200/80 focus:border-[#005973] focus:outline-none text-sm text-slate-900 placeholder:text-slate-400 transition-colors"
                      autoFocus
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSendingForgotOtp}
                    className="w-full h-11 rounded-xl bg-[#005973] hover:bg-[#00475d] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isSendingForgotOtp ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{isRw ? "Birimo koherezwa..." : "Sending..."}</span>
                      </>
                    ) : (
                      <span>{isRw ? "Ohereza Kode" : "Send Reset Code"}</span>
                    )}
                  </button>

                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode("login")}
                      className="text-xs font-medium text-[#005973] hover:underline cursor-pointer bg-transparent border-0 p-0"
                    >
                      {isRw ? "Subira ku Kwinjira" : "Back to Login"}
                    </button>
                  </div>
                </form>
              )}

              {/* VIEW 4: FORGOT PASSWORD (OTP + NEW PASSWORD) */}
              {viewMode === "forgot_reset" && (
                <form onSubmit={handleForgotResetSubmit} className="space-y-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 tracking-tight mb-0.5">
                      {isRw ? "Ijambobanga Rishya" : "Set New Password"}
                    </h2>
                  </div>

                  {forgotError && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{forgotError}</span>
                    </div>
                  )}

                  <div>
                    <input
                      type="text"
                      maxLength={6}
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ""))}
                      placeholder={isRw ? "Kode y'imibare 6" : "6-Digit Code"}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200/80 focus:border-[#005973] focus:outline-none text-sm text-slate-900 tracking-widest font-mono placeholder:tracking-normal placeholder:font-sans transition-colors"
                      autoFocus
                      required
                    />
                  </div>

                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={isRw ? "Ijambobanga Rishya" : "New Password"}
                      className="w-full h-11 px-3.5 pr-11 rounded-xl bg-white border border-slate-200/80 focus:border-[#005973] focus:outline-none text-sm text-slate-900 placeholder:text-slate-400 transition-colors"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-700 cursor-pointer"
                      tabIndex={-1}
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <div>
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={isRw ? "Emeza Ijambobanga" : "Confirm Password"}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200/80 focus:border-[#005973] focus:outline-none text-sm text-slate-900 placeholder:text-slate-400 transition-colors"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isResettingPassword}
                    className="w-full h-11 rounded-xl bg-[#005973] hover:bg-[#00475d] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isResettingPassword ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{isRw ? "Birimo guhindurwa..." : "Saving..."}</span>
                      </>
                    ) : (
                      <span>{isRw ? "Emeza Ijambobanga" : "Reset & Login"}</span>
                    )}
                  </button>

                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode("forgot_phone")}
                      className="text-xs font-medium text-[#005973] hover:underline cursor-pointer bg-transparent border-0 p-0"
                    >
                      {isRw ? "Subira Inyuma" : "Back"}
                    </button>
                  </div>
                </form>
              )}

            </div>
          </div>

          {/* ── RIGHT COLUMN: Clean Borderless Pictures Side-by-Side ── */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="w-full max-w-[540px]">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 h-[380px] sm:h-[440px]">

                {/* Truck 1: Long-Haul Scania Semi-Trailer */}
                <div className="rounded-[24px] overflow-hidden relative h-full group">
                  <img
                    src={scaniaHeroTruck}
                    alt="Heavy commercial semi-trailer truck"
                    className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

                {/* Truck 2: Tipper / Construction Truck */}
                <div className="rounded-[24px] overflow-hidden relative h-full group">
                  <img
                    src={tipperTruckImg}
                    alt="Heavy tipper and construction truck"
                    className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

              </div>
            </div>
          </div>

        </div>
      </section>
    </div>
  );
};

export default Hero;
