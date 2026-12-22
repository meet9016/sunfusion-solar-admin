import Head from 'next/head';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Globe,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  Share2,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import smsLogo from '../../public/logo/sunfusion1.png';

export default function PrivacyPolicyPage() {
  return (
    <>
      <Head>
        <title>Privacy Policy | SunFusion Energy</title>
        <meta
          name="description"
          content="Privacy Policy for SunFusion Energy mobile application, website, and services."
        />
      </Head>

      <div className="relative min-h-screen w-full bg-slate-100/90 text-slate-800 font-sans">
        {/* Subtle Background Pattern */}
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:24px_24px] opacity-25" />

        {/* Sticky Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200/90">
          <div className="max-w-4xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
            <Link href="/login" className="flex items-center shrink-0">
              <img
                src={smsLogo.src}
                alt="SunFusion Energy"
                className="h-9 sm:h-10 w-auto object-contain"
              />
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:text-[#502486] hover:border-[#502486]/40 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Login</span>
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 py-6 sm:py-8">
          {/* Hero Banner */}
          <div className="rounded-xl bg-gradient-to-br from-[#180a34] via-[#2f1157] to-[#502486] p-5 sm:p-7 text-white shadow-[0_12px_30px_rgba(15,23,42,0.12)] relative overflow-hidden mb-5">
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:32px_32px]" />
            <div className="pointer-events-none absolute top-0 right-0 w-72 h-72 rounded-full bg-amber-400/10 blur-3xl" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-semibold tracking-wide mb-4">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Legal &amp; Privacy</span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-3">
                Privacy Policy
              </h1>

              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-200 font-medium">
                <Calendar className="h-4 w-4 text-amber-300 shrink-0" />
                <span>
                  <strong className="text-white">Effective Date:</strong> December 17, 2026
                </span>
              </div>
            </div>
          </div>

          {/* Policy Document */}
          <article className="w-full rounded-xl bg-white border border-slate-200/90 shadow-[0_8px_24px_rgba(15,23,42,0.06)] p-5 sm:p-7 space-y-6 text-sm sm:text-[15px] leading-relaxed text-slate-700">
              {/* Introduction */}
              <div className="space-y-4 pb-6 border-b border-slate-100">
                <p>
                  At <strong className="text-slate-900">SunFusion Energy</strong> (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;), we value your privacy and are committed to protecting the personal information you share with us. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use the <strong className="text-slate-900">SunFusion Energy</strong> mobile application, visit our website, or use our services.
                </p>
                <p>
                  By using our mobile application or website, you agree to the practices described in this Privacy Policy.
                </p>
              </div>

              {/* Section 1 */}
              <section id="information-we-collect" className="scroll-mt-24 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-lg bg-[#502486]/10 text-[#502486] shrink-0">
                    <Database className="h-4 w-4" />
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    1. Information We Collect
                  </h2>
                </div>
                <p>
                  We may collect the following information when you interact with our mobile application or website:
                </p>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 pt-1">
                  Personal &amp; Project Information
                </h3>
                <ul className="list-disc pl-6 space-y-1.5 marker:text-[#502486]">
                  <li>Full Name</li>
                  <li>Mobile Number</li>
                  <li>Email Address</li>
                  <li>Property Address</li>
                  <li>City &amp; State</li>
                  <li>Monthly Electricity Bill (if provided)</li>
                  <li>Roof Area Details</li>
                  <li>Any information, documents, or images submitted through enquiry, lead, quotation, payment, or contact forms</li>
                </ul>
              </section>

              <hr className="border-slate-100" />

              {/* Section 2 */}
              <section id="how-we-use" className="scroll-mt-24 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-lg bg-[#502486]/10 text-[#502486] shrink-0">
                    <FileText className="h-4 w-4" />
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    2. How We Use Your Information
                  </h2>
                </div>
                <p>We use the information collected to:</p>
                <ul className="list-disc pl-6 space-y-1.5 marker:text-[#502486]">
                  <li>Respond to your enquiries.</li>
                  <li>Provide solar consultation and generate quotations.</li>
                  <li>Schedule site visits and installations.</li>
                  <li>Track project progress, payments, and documentation.</li>
                  <li>Improve our products and services.</li>
                  <li>Send important service updates and notifications.</li>
                  <li>Contact you regarding your request.</li>
                  <li>Comply with legal obligations.</li>
                  <li>Enhance app and website performance and user experience.</li>
                </ul>
              </section>

              <hr className="border-slate-100" />

              {/* Section 3 */}
              <section id="information-sharing" className="scroll-mt-24 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-lg bg-[#502486]/10 text-[#502486] shrink-0">
                    <Share2 className="h-4 w-4" />
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    3. Information Sharing
                  </h2>
                </div>
                <p>
                  We respect your privacy. We <strong className="text-slate-900">do not</strong> sell, rent, or trade your personal information to third parties.
                </p>
                <p>Your information may only be shared with:</p>
                <ul className="list-disc pl-6 space-y-1.5 marker:text-[#502486]">
                  <li>Our authorized employees and team members.</li>
                  <li>Installation partners (only when required for your project).</li>
                  <li>Government authorities if legally required.</li>
                  <li>Trusted service providers assisting in app and website operations.</li>
                </ul>
                <p>
                  All partners are expected to maintain the confidentiality of your information.
                </p>
              </section>

              <hr className="border-slate-100" />

              {/* Section 4 */}
              <section id="data-security" className="scroll-mt-24 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-lg bg-[#502486]/10 text-[#502486] shrink-0">
                    <Lock className="h-4 w-4" />
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    4. Data Security
                  </h2>
                </div>
                <p>
                  We implement reasonable administrative, technical, and physical security measures to protect your personal information against unauthorized access, misuse, alteration, or disclosure.
                </p>
                <p>
                  Although we strive to protect your data, no method of internet transmission is 100% secure.
                </p>
              </section>

              <hr className="border-slate-100" />

              {/* Section 5 */}
              <section id="external-links" className="scroll-mt-24 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-lg bg-[#502486]/10 text-[#502486] shrink-0">
                    <ExternalLink className="h-4 w-4" />
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    5. External Links
                  </h2>
                </div>
                <p>
                  Our mobile application or website may contain links to external websites or third-party services (such as WhatsApp or external documents). We are not responsible for the privacy practices or content of those external websites.
                </p>
              </section>

              <hr className="border-slate-100" />

              {/* Section 6 */}
              <section id="your-rights" className="scroll-mt-24 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-lg bg-[#502486]/10 text-[#502486] shrink-0">
                    <UserCheck className="h-4 w-4" />
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    6. Your Rights
                  </h2>
                </div>
                <p>You may request to:</p>
                <ul className="list-disc pl-6 space-y-1.5 marker:text-[#502486]">
                  <li>Access your personal information.</li>
                  <li>Correct inaccurate information.</li>
                  <li>Delete your personal data (subject to legal obligations).</li>
                  <li>Withdraw consent for marketing communications.</li>
                  <li>Request details regarding how your data is used.</li>
                </ul>
              </section>

              <hr className="border-slate-100" />

              {/* Section 7 */}
              <section id="policy-updates" className="scroll-mt-24 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-lg bg-[#502486]/10 text-[#502486] shrink-0">
                    <RefreshCw className="h-4 w-4" />
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    7. Policy Updates
                  </h2>
                </div>
                <p>
                  We may update this Privacy Policy from time to time. Any changes will be published on this page with the revised effective date.
                </p>
              </section>

              <hr className="border-slate-100" />

              {/* Section 8 */}
              <section id="contact-us" className="scroll-mt-24 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-lg bg-[#502486]/10 text-[#502486] shrink-0">
                    <Mail className="h-4 w-4" />
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    8. Contact Us
                  </h2>
                </div>
                <p>
                  If you have any questions regarding this Privacy Policy, please contact us:
                </p>
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-5 space-y-2.5">
                  <p className="font-bold text-slate-900 text-base">SunFusion Energy</p>
                  <div className="flex items-center gap-2.5 text-sm">
                    <Mail className="h-4 w-4 text-[#502486] shrink-0" />
                    <span>
                      <strong className="text-slate-900">Email:</strong>{' '}
                      <a
                        href="mailto:contact@shopno.in"
                        className="text-[#502486] hover:underline font-medium"
                      >
                        contact@shopno.in
                      </a>
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-sm">
                    <Phone className="h-4 w-4 text-[#502486] shrink-0" />
                    <span>
                      <strong className="text-slate-900">Phone:</strong>{' '}
                      <a
                        href="tel:+919909929293"
                        className="text-[#502486] hover:underline font-medium"
                      >
                        +91 9909929293
                      </a>
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-sm">
                    <Globe className="h-4 w-4 text-[#502486] shrink-0" />
                    <span className="break-all">
                      <strong className="text-slate-900">Website:</strong>{' '}
                      <a
                        href="https://sunfusion.digitalks.co.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#502486] hover:underline font-medium"
                      >
                        https://sunfusion.digitalks.co.in/
                      </a>
                    </span>
                  </div>
                </div>
              </section>

              <hr className="border-slate-100" />

              {/* Consent */}
              <section
                id="consent"
                className="scroll-mt-24 rounded-xl bg-[#502486]/[0.04] border border-[#502486]/15 p-5 sm:p-6 space-y-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-[#502486] shrink-0" />
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    Consent
                  </h2>
                </div>
                <p className="text-slate-700">
                  By using the <strong className="text-slate-900">SunFusion Energy</strong> mobile application or website, submitting an enquiry, requesting a quotation, or contacting <strong className="text-slate-900">SunFusion Energy</strong> through any available channel, you acknowledge that you have read, understood, and agreed to this Privacy Policy.
                </p>
              </section>
          </article>

          {/* Footer */}
          <footer className="mt-6 pb-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <span>&copy; {new Date().getFullYear()} SunFusion Energy. All rights reserved.</span>
            <Link
              href="/login"
              className="font-semibold text-[#502486] hover:underline"
            >
              Return to Sign In
            </Link>
          </footer>
        </main>
      </div>
    </>
  );
}
