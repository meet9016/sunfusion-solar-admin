'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  Zap,
  LayoutGrid,
  Sun,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Activity
} from 'lucide-react';
import { baseUrl, setAuthToken } from '../config';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import smsLogo from '../../public/logo/main-logo.png';

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Formik validation schema
  const validationSchema = Yup.object({
    email: Yup.string()
      .email('Please enter a valid email address')
      .required('Email address is required'),
    password: Yup.string()
      .min(6, 'Password must be at least 6 characters')
      .required('Password is required'),
  });

  // Formik form handling
  const formik = useFormik({
    initialValues: {
      email: '',
      password: '',
    },
    validationSchema,
    onSubmit: async (values) => {
      setLoading(true);
      try {
        const { data: result } = await axios.post(`${baseUrl.userLogin}`, {
          email: values.email,
          password: values.password,
        });

        if (result.status === 'Success') {
          setAuthToken(result.token);
          toast.success(result.message || 'Login successful');
          window.location.href = '/';
        } else {
          toast.error(result.message || 'Login failed');
        }
      } catch (error: any) {
        console.error(error);
        toast.error(
          error?.response?.data?.message ||
          error?.message ||
          'Something went wrong'
        );
      } finally {
        setLoading(false);
      }
    },
  });

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-[#090414] overflow-hidden font-sans">
      {/* Dynamic Ambient Background Glows */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-[#502486]/35 blur-[160px] animate-pulse" style={{ animationDuration: '6s' }} />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[650px] h-[650px] rounded-full bg-[#f59e0b]/20 blur-[180px] animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[#270e54]/40 blur-[140px]" />

      {/* Grid Pattern Overlay */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff0d_1px,transparent_1px)] [background-size:28px_28px] opacity-70" />

      {/* Main Glassmorphic Container */}
      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_25px_70px_rgba(0,0,0,0.6)] backdrop-blur-2xl">

        {/* Left Section - Solar Intelligence Showcase (7 cols) */}
        <div className="lg:col-span-7 bg-gradient-to-br from-[#13072c]/95 via-[#1a0a38]/90 to-[#290d54]/95 p-8 sm:p-12 lg:p-14 flex flex-col justify-between relative overflow-hidden border-b lg:border-b-0 lg:border-r border-white/10">
          
          {/* Subtle Ambient Ring & Glow inside left card */}
          <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full border border-amber-400/20 bg-amber-400/[0.02] blur-xl" />
          <div className="pointer-events-none absolute bottom-0 right-0 w-96 h-96 rounded-full border border-purple-500/20 bg-purple-500/[0.03] blur-2xl" />

          {/* Top Brand & Badge */}
          <div className="relative z-10">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.06] border border-amber-400/30 text-amber-300 text-xs font-semibold tracking-wider shadow-sm mb-8 backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
              </span>
              <span>SUN FUSION SOLAR • CRM PLATFORM</span>
            </div>

            {/* Logo Card */}
            <div className="mb-8">
              <div className="inline-block bg-white px-6 py-3.5 rounded-2xl shadow-2xl border border-white/40 ring-1 ring-black/5 hover:shadow-purple-500/10 transition-shadow">
                <img
                  src={smsLogo.src}
                  alt="Sun Fusion Solar"
                  className="h-12 sm:h-14 w-auto object-contain"
                />
              </div>
            </div>

            {/* Hero Heading & Subtitle */}
            <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-black text-white leading-[1.15] tracking-tight mb-4">
              Powering Clean Energy <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-purple-300 bg-clip-text text-transparent">
                With Next-Gen Control.
              </span>
            </h1>
            <p className="text-gray-300/90 text-sm sm:text-base leading-relaxed max-w-xl">
              Unified Solar Business Engine for lead pipeline tracking, technical survey work orders, warehouse inventory, and automated customer follow-ups.
            </p>
          </div>

          {/* Feature Highlight Cards */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3.5 my-8">
            {/* Feature 1 */}
            <div className="group bg-white/[0.04] hover:bg-white/[0.08] p-4 rounded-2xl border border-white/10 hover:border-amber-400/40 transition-all duration-300">
              <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300 mb-3 group-hover:scale-110 transition-transform">
                <Zap className="w-5 h-5" fill="currentColor" />
              </div>
              <h3 className="text-white font-bold text-sm mb-1">Smart Leads</h3>
              <p className="text-gray-400 text-xs leading-snug">Instant assignment & conversion funnel</p>
            </div>

            {/* Feature 2 */}
            <div className="group bg-white/[0.04] hover:bg-white/[0.08] p-4 rounded-2xl border border-white/10 hover:border-purple-400/40 transition-all duration-300">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 mb-3 group-hover:scale-110 transition-transform">
                <LayoutGrid className="w-5 h-5" />
              </div>
              <h3 className="text-white font-bold text-sm mb-1">Work Orders</h3>
              <p className="text-gray-400 text-xs leading-snug">Site surveys, BOM & installation track</p>
            </div>

            {/* Feature 3 */}
            <div className="group bg-white/[0.04] hover:bg-white/[0.08] p-4 rounded-2xl border border-white/10 hover:border-emerald-400/40 transition-all duration-300">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300 mb-3 group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-white font-bold text-sm mb-1">Enterprise Guard</h3>
              <p className="text-gray-400 text-xs leading-snug">Role permissions & encrypted access</p>
            </div>
          </div>

          {/* Left Footer Trust Mark */}
          <div className="relative z-10 flex items-center gap-2 pt-2 border-t border-white/10 text-xs text-gray-400">
            <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
            <span>High-efficiency solar workflows configured for maximum team velocity</span>
          </div>
        </div>

        {/* Right Section - Modern Glassmorphic Login Form (5 cols) */}
        <div className="lg:col-span-5 bg-[#100724]/90 p-8 sm:p-12 flex flex-col justify-center relative">
          
          {/* Subtle Ambient Light behind Form */}
          <div className="pointer-events-none absolute top-10 right-10 w-44 h-44 rounded-full bg-[#502486]/30 blur-3xl" />

          <div className="relative z-10 w-full max-w-sm mx-auto">
            {/* Header with Sun Icon Accent */}
            <div className="mb-8">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#502486] to-[#f59e0b] p-[1.5px] shadow-lg shadow-[#502486]/30 inline-flex items-center justify-center mb-4">
                <div className="w-full h-full bg-[#170a38] rounded-2xl flex items-center justify-center">
                  <Sun className="w-6 h-6 text-amber-300 animate-spin" style={{ animationDuration: '25s' }} />
                </div>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Welcome Back
              </h2>
              <p className="text-gray-400 text-sm mt-1.5">
                Sign in to manage your solar enterprise
              </p>
            </div>

            {/* Form */}
            <form onSubmit={formik.handleSubmit} className="space-y-5">
              {/* Email Address */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-300 tracking-wider">
                  <Mail className="w-3.5 h-3.5 text-amber-400" />
                  EMAIL ADDRESS
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-gray-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    value={formik.values.email}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="Enter your registered email"
                    className={`w-full rounded-xl py-3.5 pl-11 pr-4 text-sm text-white placeholder-gray-500 outline-none transition-all duration-200 bg-white/[0.05] border ${
                      formik.touched.email && formik.errors.email
                        ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                        : 'border-white/10 focus:border-amber-400 focus:ring-2 focus:ring-[#502486]/40 focus:bg-white/[0.08]'
                    }`}
                  />
                </div>
                {formik.touched.email && formik.errors.email && (
                  <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                    <span>⚠</span> {formik.errors.email}
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-300 tracking-wider">
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  PASSWORD
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-gray-400">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formik.values.password}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="Enter your account password"
                    className={`w-full rounded-xl py-3.5 pl-11 pr-12 text-sm text-white placeholder-gray-500 outline-none transition-all duration-200 bg-white/[0.05] border ${
                      formik.touched.password && formik.errors.password
                        ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                        : 'border-white/10 focus:border-amber-400 focus:ring-2 focus:ring-[#502486]/40 focus:bg-white/[0.08]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors duration-200 focus:outline-none p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {formik.touched.password && formik.errors.password && (
                  <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                    <span>⚠</span> {formik.errors.password}
                  </p>
                )}
              </div>

              {/* Options Row */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-gray-600 bg-white/10 text-[#502486] focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#502486]"
                  />
                  <span className="text-xs text-gray-300">Keep me logged in</span>
                </label>
                <span className="text-xs text-amber-300/80 font-medium cursor-default">
                  Secure Session
                </span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="group relative w-full cursor-pointer overflow-hidden rounded-xl bg-gradient-to-r from-[#502486] via-[#6d28d9] to-[#d97706] hover:from-[#431c72] hover:via-[#5b21b6] hover:to-[#b45309] py-3.5 px-6 text-sm font-bold tracking-wider text-white shadow-[0_10px_25px_-5px_rgba(80,36,134,0.5)] transition-all duration-300 transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed mt-2"
              >
                {/* Glow beam hover effect */}
                <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none transition-transform" />

                {loading ? (
                  <div className="flex items-center justify-center gap-2.5">
                    <div className="w-4 h-4 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                    <span>AUTHENTICATING...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <span>SIGN IN TO DASHBOARD</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </div>
                )}
              </button>
            </form>

            {/* Bottom Security Assurance */}
            <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-center gap-2 text-xs text-gray-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>256-bit SSL Protected Enterprise Access</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
