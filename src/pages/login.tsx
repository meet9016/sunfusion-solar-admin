'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Sun,
  Zap,
  TrendingUp,
  Building2,
  Layers,
  HelpCircle
} from 'lucide-react';
import { baseUrl, setAuthToken } from '../config';
import axios from 'axios';
import { toast } from '@/utills/toast';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import smsLogo from '../../public/logo/sunfusion1.png';

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Formik validation schema
  const validationSchema = Yup.object({
    email: Yup.string()
      .email('Please enter a valid work email')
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
          'Invalid credentials. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    },
  });

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-slate-100/90 font-sans overflow-hidden">
      {/* Background Architectural Patterns */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:24px_24px] opacity-30" />
      <div className="pointer-events-none absolute -top-40 -right-40 w-[550px] h-[550px] rounded-full bg-[#502486]/10 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 w-[500px] h-[500px] rounded-full bg-[#f59e0b]/10 blur-[130px]" />

      {/* Main Enterprise Container */}
      <div className="relative z-10 w-full max-w-5xl rounded-2xl bg-white shadow-[0_20px_50px_rgba(15,23,42,0.12)] border border-slate-200/90 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[620px]">

        {/* Left Side: Enterprise Brand Canvas (5 columns) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#180a34] via-[#2f1157] to-[#502486] p-8 sm:p-10 lg:p-12 text-white flex flex-col justify-between relative overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-200/10">
          {/* Subtle Geometric Overlay */}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:32px_32px]" />
          <div className="pointer-events-none absolute top-0 right-0 w-72 h-72 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 left-0 w-80 h-80 rounded-full bg-[#502486]/40 blur-3xl" />

          {/* Top Brand Tag */}
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-semibold tracking-wide backdrop-blur-xs mb-8">
              <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
              <span>Enterprise Solar Management Portal</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight tracking-tight mb-3">
              Powering Clean Energy Infrastructure
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-sm">
              Unified platform for lead acquisition, technical survey validation, field team dispatch, and inventory operations.
            </p>
          </div>

          {/* Middle Feature Highlights */}
          <div className="relative z-10 space-y-4 my-8">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.06] border border-white/10 backdrop-blur-xs">
              <div className="p-2 rounded-lg bg-amber-400/20 text-amber-300 shrink-0 mt-0.5">
                <Zap className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white tracking-wide">High-Velocity Lead Pipeline</h4>
                <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                  Automated stage transitions, visit tracking, and sales velocity metrics.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.06] border border-white/10 backdrop-blur-xs">
              <div className="p-2 rounded-lg bg-purple-400/20 text-purple-300 shrink-0 mt-0.5">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white tracking-wide">Work Orders & Inventory</h4>
                <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                  Real-time stock dispatch, site BOM verification, and technician allocation.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.06] border border-white/10 backdrop-blur-xs">
              <div className="p-2 rounded-lg bg-emerald-400/20 text-emerald-300 shrink-0 mt-0.5">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white tracking-wide">Role-Based Access Governance</h4>
                <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                  Granular administrative permissions and audit-ready data tracking.
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Accreditation Badge */}
          <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              ISO 9001 Certified Workflows
            </span>
            <span className="text-slate-400/70 font-mono text-[11px]">v2.4 Enterprise</span>
          </div>
        </div>

        {/* Right Side: Clean Professional Sign-In Form (7 columns) */}
        <div className="lg:col-span-7 bg-white p-8 sm:p-12 lg:p-14 flex flex-col justify-center relative">
          <div className="w-full max-w-md mx-auto">

            {/* Header with Logo */}
            <div className="mb-8 flex flex-col items-center text-center">
              <div className="mb-5 flex items-center justify-center w-full">
                <img
                  src={smsLogo.src}
                  alt="Sun Fusion Solar"
                  className="h-16 sm:h-20 max-w-[280px] sm:max-w-[340px] w-auto object-contain transition-transform hover:scale-102"
                />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                Sign In to Portal
              </h2>
            </div>

            {/* Form */}
            <form onSubmit={formik.handleSubmit} className="space-y-4.5">

              {/* Email Address */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Work Email <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={formik.values.email}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="Enter email"
                    className={`w-full rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white border transition-all duration-200 outline-none ${formik.touched.email && formik.errors.email
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15'
                      : 'border-slate-300 focus:border-[#502486] focus:ring-2 focus:ring-[#502486]/15 hover:border-slate-400'
                      }`}
                  />
                </div>
                {formik.touched.email && formik.errors.email && (
                  <p className="text-xs text-rose-600 mt-1 font-medium">
                    {formik.errors.email}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    value={formik.values.password}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="Enter password"
                    className={`w-full rounded-lg pl-10 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white border transition-all duration-200 outline-none ${formik.touched.password && formik.errors.password
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15'
                      : 'border-slate-300 focus:border-[#502486] focus:ring-2 focus:ring-[#502486]/15 hover:border-slate-400'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition-colors focus:outline-none"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {formik.touched.password && formik.errors.password && (
                  <p className="text-xs text-rose-600 mt-1 font-medium">
                    {formik.errors.password}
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
                    className="h-4 w-4 rounded border-slate-300 text-[#502486] focus:ring-[#502486]/20 cursor-pointer accent-[#502486]"
                  />
                  <span className="text-xs font-medium text-slate-600">
                    Remember this device
                  </span>
                </label>

                <span
                  title="Contact IT administrator to reset access credentials"
                  className="text-xs font-semibold text-[#502486] hover:text-[#3f1b6a] cursor-pointer"
                >
                  Need help?
                </span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 rounded-lg bg-[#502486] hover:bg-[#401a6e] text-white font-semibold py-2.5 px-4 text-sm shadow-sm hover:shadow transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="h-4 w-4 rounded-full border-2 border-white/80 border-t-transparent animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Dashboard</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Bottom Security Footer */}
            <div className="mt-8 pt-5 border-t border-slate-100 flex flex-col items-center gap-2 text-xs text-slate-400">
              <div className="flex items-center justify-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Protected by 256-bit SSL encryption & corporate IAM</span>
              </div>
              <Link
                href="/privacy-policy"
                className="text-xs font-medium text-[#502486] hover:text-[#3f1b6a] hover:underline transition-colors"
              >
                Privacy Policy
              </Link>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
