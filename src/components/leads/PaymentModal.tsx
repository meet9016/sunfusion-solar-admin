'use client';

import { useState, useEffect, useMemo } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { X, Plus, Loader2, Download } from 'lucide-react';
import axios from 'axios';
import toast from '@/utills/toast';
import { baseUrl, getAuthToken } from '@/config';
import { ApiLead } from './types';
import { numberToIndianWords, round2 } from '@/components/invoice/invoiceUtils';

type PaymentMode = 'Cash' | 'UPI' | 'GPay' | 'Bank Transfer' | 'Cheque' | 'NEFT / RTGS';

interface Payment {
  _id: string;
  slipNo?: string;
  customerName?: string;
  phone?: string;
  siteAddress?: string;
  projectRefNo?: string;
  systemSize?: string;
  paymentStage?: string;
  amount: number;
  date: string;
  mode: PaymentMode;
  txnRefNo?: string;
  bankName?: string;0
  totalProjectCost?: number;
  paidTillDate?: number;
  balanceDue?: number;
  amountInWords?: string;
  proof?: {
    originalName: string;
    filename: string;
    path: string;
  };
  createdAt: string;
}

interface LeadSummary {
  customerName?: string;
  phone?: string;
  siteAddress?: string;
  systemSize?: string;
  defaultProjectCost?: number;
  defaultProjectRefNo?: string;
  nextSlipNo?: string;
}

interface PaymentModalProps {
  isOpen: boolean;
  lead: ApiLead | null;
  onClose: () => void;
  onPaymentAdded?: () => void;
}

const PAYMENT_MODES: PaymentMode[] = [
  'Cash',
  'UPI',
  'GPay',
];

const formatRupees = (val: number) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return '0';
  const rounded = round2(num);
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.001;
  return rounded.toLocaleString('en-IN', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  });
};

const formatDisplayDate = (raw?: string) => {
  if (!raw) return '-';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-IN');
};

export default function PaymentModal({
  isOpen,
  lead,
  onClose,
  onPaymentAdded,
}: PaymentModalProps) {
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [totalReceived, setTotalReceived] = useState(0);
  const [leadSummary, setLeadSummary] = useState<LeadSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloadingPaymentId, setDownloadingPaymentId] = useState<string | null>(null);
  const [downloadAfterSave, setDownloadAfterSave] = useState(false);
  const [proofFile, setProofFile] = useState<File | null>(null);

  const validationSchema = useMemo(
    () =>
      Yup.object({
        date: Yup.string().required('Payment Date is required'),
        mode: Yup.string().required('Payment Mode is required'),
        totalProjectCost: Yup.number()
          .typeError('Must be a valid number')
          .min(0, 'Total Project Cost cannot be negative')
          .required('Total Project Cost is required'),
        amount: Yup.number()
          .typeError('Must be a valid number')
          .moreThan(0, 'Amount Received must be greater than 0')
          .required('Amount Received is required')
          .test(
            'max-balance-due',
            function (value) {
              const cost = Number(this.parent.totalProjectCost);
              if (!Number.isFinite(cost) || cost <= 0 || value === undefined) return true;
              const maxAllowed = round2(Math.max(0, cost - totalReceived));
              if (Number(value) > maxAllowed) {
                return this.createError({
                  message:
                    maxAllowed <= 0
                      ? 'Balance Due is ₹ 0. Increase Total Project Cost to add more payment.'
                      : `Amount cannot exceed Balance Due (₹ ${formatRupees(maxAllowed)})`,
                });
              }
              return true;
            }
          ),
      }),
    [totalReceived]
  );

  const buildInitialValues = (
    summary?: LeadSummary | null,
    existingPayments: Payment[] = payments,
    receivedSoFar: number = totalReceived
  ) => {
    const lastPayment = existingPayments.length > 0 ? existingPayments[existingPayments.length - 1] : null;
    const resolvedCost =
      lastPayment?.totalProjectCost !== undefined && lastPayment?.totalProjectCost !== null
        ? Number(lastPayment.totalProjectCost)
        : Number(summary?.defaultProjectCost ?? lead?.amount ?? 0);
    const safeCost = Number.isFinite(resolvedCost) && resolvedCost > 0 ? round2(resolvedCost) : 0;
    const remainingDue = safeCost > 0 ? round2(Math.max(0, safeCost - receivedSoFar)) : 0;

    return {
      date: new Date().toISOString().split('T')[0],
      mode: 'UPI' as PaymentMode,
      amount: existingPayments.length > 0 && remainingDue > 0 ? String(remainingDue) : '',
      totalProjectCost: String(safeCost),
    };
  };

  const formik = useFormik({
    initialValues: buildInitialValues(),
    validationSchema,
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit: async (values) => {
      if (!lead) return;
      setSaving(true);
      try {
        const token = getAuthToken();
        const formData = new FormData();
        formData.append('date', values.date);
        formData.append('mode', values.mode);
        formData.append('amount', String(Number(values.amount)));
        formData.append('totalProjectCost', String(Number(values.totalProjectCost)));
        if (proofFile) {
          formData.append('proof', proofFile);
        }

        const res = await axios.post(`${baseUrl.leadPayments}/${lead._id}/payments`, formData, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const createdPayment: Payment | undefined = res.data?.payment;
        toast.success('Payment added successfully!');
        setShowAddPayment(false);
        setProofFile(null);
        await fetchPayments();
        onPaymentAdded?.();

        if (downloadAfterSave && createdPayment?._id) {
          await handleDownloadSlip(createdPayment);
        }
      } catch (err: any) {
        console.error('Failed to add payment:', err);
        toast.error(err?.response?.data?.message || 'Failed to add payment');
      } finally {
        setSaving(false);
        setDownloadAfterSave(false);
      }
    },
  });

  useEffect(() => {
    if (isOpen && lead) {
      setShowAddPayment(false);
      setProofFile(null);
      fetchPayments();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, lead]);

  const fetchPayments = async () => {
    if (!lead) return;
    setLoading(true);
    try {
      const token = getAuthToken();
      const res = await axios.get(`${baseUrl.leadPayments}/${lead._id}/payments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const fetchedPayments: Payment[] = res.data?.data?.payments || [];
      const fetchedTotal: number = res.data?.data?.totalReceived || 0;
      const summary: LeadSummary | null = res.data?.data?.leadSummary || null;

      setPayments(fetchedPayments);
      setTotalReceived(fetchedTotal);
      setLeadSummary(summary);
    } catch (err) {
      console.error('Failed to fetch payments:', err);
      toast.error('Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddForm = () => {
    setProofFile(null);
    formik.resetForm({ values: buildInitialValues(leadSummary, payments, totalReceived) });
    setShowAddPayment(true);
  };

  const handleDownloadSlip = async (payment: Payment) => {
    if (!lead?._id || !payment?._id) return;
    if (downloadingPaymentId === payment._id) return;

    setDownloadingPaymentId(payment._id);
    const slipLabel = payment.slipNo || 'Payment_Slip';
    const toastId = toast.loading(`Generating Payment Slip (${slipLabel})...`);
    try {
      const token = getAuthToken();
      const response = await axios.get(
        `${baseUrl.leadPayments}/${lead._id}/payments/${payment._id}/pdf`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          responseType: 'blob',
        }
      );

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      const safeName = String(slipLabel).replace(/[^a-zA-Z0-9_-]/g, '_');
      link.download = `Payment_Slip_${safeName}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);

      toast.update(toastId, {
        render: `Downloaded Payment_Slip_${safeName}.pdf`,
        type: 'success',
        isLoading: false,
        autoClose: 3000,
      });
    } catch (err: any) {
      console.error('Failed to download payment slip PDF:', err);
      toast.update(toastId, {
        render: err?.response?.data?.message || 'Failed to generate payment slip PDF',
        type: 'error',
        isLoading: false,
        autoClose: 4000,
      });
    } finally {
      setDownloadingPaymentId(null);
    }
  };

  const liveAmount = Number(formik.values.amount) || 0;
  const liveProjectCost = Number(formik.values.totalProjectCost) || 0;
  const maxAllowedAmount = liveProjectCost > 0 ? round2(Math.max(0, liveProjectCost - totalReceived)) : null;
  const livePaidTillDate = round2(totalReceived + liveAmount);
  const liveBalanceDue = round2(Math.max(0, liveProjectCost - livePaidTillDate));
  const liveAmountInWords = useMemo(
    () => numberToIndianWords(liveAmount).replace(/\bonly$/, 'Only'),
    [liveAmount]
  );

  const latestProjectCost = useMemo(() => {
    if (payments.length > 0) {
      const last = payments[payments.length - 1];
      if (last.totalProjectCost !== undefined && last.totalProjectCost !== null) {
        return last.totalProjectCost;
      }
    }
    return leadSummary?.defaultProjectCost || lead?.amount || 0;
  }, [payments, leadSummary, lead]);

  const currentBalanceDue = round2(Math.max(0, latestProjectCost - totalReceived));

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-[#502486] px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">
              {showAddPayment ? 'Add Payment Slip' : 'Payment History'}
            </h2>
            {lead?.fullName && (
              <p className="text-xs text-white/80 mt-0.5">
                {lead.fullName} {lead.contact ? `• ${lead.contact}` : ''}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (showAddPayment) {
                setShowAddPayment(false);
              } else {
                onClose();
              }
            }}
            className="p-2 hover:bg-white/20 rounded-lg text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {showAddPayment ? (
            <form onSubmit={formik.handleSubmit} className="space-y-4">
              {/* Payment Date */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Payment Date <span className="text-red-600">*</span>
                </label>
                <input
                  type="date"
                  name="date"
                  value={formik.values.date}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={`w-full px-3 py-2 border rounded-lg text-sm ${formik.touched.date && formik.errors.date
                    ? 'border-red-600'
                    : 'border-gray-300'
                    }`}
                />
                {formik.touched.date && formik.errors.date && (
                  <p className="mt-1 text-xs text-red-600">{formik.errors.date}</p>
                )}
              </div>

              {/* Payment Mode */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Payment Mode <span className="text-red-600">*</span>
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {PAYMENT_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => formik.setFieldValue('mode', mode)}
                      className={`px-2.5 py-2.5 rounded-lg border-2 text-xs font-semibold transition ${formik.values.mode === mode
                        ? 'border-[#502486] bg-[#502486]/10 text-[#502486]'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                        }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 7: Amount Received & Total Project Cost */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-gray-700">
                      Amount Received (₹) <span className="text-red-600">*</span>
                    </label>
                    {maxAllowedAmount !== null && (
                      <span className="text-[11px] font-medium text-gray-500">
                        Max: ₹ {formatRupees(maxAllowedAmount)}
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    max={maxAllowedAmount !== null ? maxAllowedAmount : undefined}
                    name="amount"
                    value={formik.values.amount}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/-/g, '');
                      if (raw === '') {
                        formik.setFieldValue('amount', '');
                        return;
                      }
                      const num = Number(raw);
                      if (maxAllowedAmount !== null && Number.isFinite(num) && num > maxAllowedAmount) {
                        formik.setFieldValue('amount', String(maxAllowedAmount));
                        formik.setFieldTouched('amount', true, false);
                        return;
                      }
                      formik.setFieldValue('amount', raw);
                    }}
                    onBlur={formik.handleBlur}
                    placeholder="Enter amount received"
                    className={`w-full px-3 py-2 border rounded-lg text-sm ${formik.touched.amount && formik.errors.amount
                      ? 'border-red-600'
                      : 'border-gray-300'
                      }`}
                  />
                  {formik.touched.amount && formik.errors.amount && (
                    <p className="mt-1 text-xs text-red-600">{formik.errors.amount}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Total Project Cost (₹) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    name="totalProjectCost"
                    value={formik.values.totalProjectCost}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="Enter total project cost"
                    className={`w-full px-3 py-2 border rounded-lg text-sm ${formik.touched.totalProjectCost && formik.errors.totalProjectCost
                      ? 'border-red-600'
                      : 'border-gray-300'
                      }`}
                  />
                  {formik.touched.totalProjectCost && formik.errors.totalProjectCost && (
                    <p className="mt-1 text-xs text-red-600">{formik.errors.totalProjectCost}</p>
                  )}
                </div>
              </div>

              {/* Live Calculation Preview */}
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5 space-y-2 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-gray-500 block">Paid Till Date</span>
                    <span className="text-sm font-bold text-gray-900">
                      ₹ {formatRupees(livePaidTillDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Balance Due</span>
                    <span className="text-sm font-bold text-red-600">
                      ₹ {formatRupees(liveBalanceDue)}
                    </span>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className="text-gray-500 block">Previous Received</span>
                    <span className="text-sm font-semibold text-gray-700">
                      ₹ {formatRupees(totalReceived)}
                    </span>
                  </div>
                </div>
                <div className="border-t border-gray-200 pt-2">
                  <span className="text-gray-500">Amount in Words: </span>
                  <span className="font-semibold text-gray-900">{liveAmountInWords}</span>
                </div>
              </div>

              {/* Payment Proof */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Payment Proof (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
                {proofFile && <p className="text-xs text-gray-600 mt-1">{proofFile.name}</p>}
                <p className="text-xs text-gray-500 mt-1">JPG, PNG, WEBP, PDF — Max 2MB</p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddPayment(false)}
                  disabled={saving}
                  className="px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  onClick={() => setDownloadAfterSave(false)}
                  className="px-5 py-2.5 bg-[#502486] text-white rounded-lg text-sm font-semibold hover:opacity-90 transition inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {saving && !downloadAfterSave && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Payment
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  onClick={() => setDownloadAfterSave(true)}
                  className="px-5 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 transition inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {saving && downloadAfterSave ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  Save &amp; Download Slip
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Summary Bar */}
              <div className="bg-[#502486] text-white px-4 py-3.5 rounded-xl flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-5">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-white/75">
                      Total Received
                    </div>
                    <div className="text-lg font-bold">₹ {formatRupees(totalReceived)}</div>
                  </div>
                  {latestProjectCost > 0 && (
                    <>
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-white/75">
                          Project Cost
                        </div>
                        <div className="text-sm font-semibold">
                          ₹ {formatRupees(latestProjectCost)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-white/75">
                          Balance Due
                        </div>
                        <div className="text-sm font-semibold text-amber-300">
                          ₹ {formatRupees(currentBalanceDue)}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleOpenAddForm}
                  className="bg-white text-[#502486] hover:bg-gray-100 font-bold px-3.5 py-2 rounded-lg text-sm flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Add Payment
                </button>
              </div>

              {/* Loading / List */}
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-[#502486]" />
                </div>
              ) : payments.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <p className="text-lg font-medium">No payments yet</p>
                  <p className="text-sm mt-1">Click &ldquo;Add Payment&rdquo; above to create a payment slip</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {payments.map((payment, idx) => {
                    const isDownloading = downloadingPaymentId === payment._id;
                    return (
                      <div
                        key={payment._id}
                        className="border border-gray-200 rounded-xl p-4 hover:border-[#502486]/30 transition"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center rounded-md bg-[#502486]/10 px-2 py-0.5 text-xs font-bold text-[#502486]">
                                {payment.slipNo || `SF/${String(idx + 1).padStart(4, '0')}`}
                              </span>
                              {payment.paymentStage && (
                                <span className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                  {payment.paymentStage}
                                </span>
                              )}
                              <span className="text-lg font-bold text-gray-900">
                                ₹ {formatRupees(payment.amount)}
                              </span>
                            </div>

                            <p className="text-xs text-gray-600">
                              {formatDisplayDate(payment.date)} • {payment.mode}
                              {payment.txnRefNo ? ` • Ref: ${payment.txnRefNo}` : ''}
                              {payment.bankName ? ` • ${payment.bankName}` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {payment.proof && (
                              <a
                                href={payment.proof.path}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                              >
                                View Proof
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDownloadSlip(payment)}
                              disabled={isDownloading}
                              title="Download Payment Slip PDF"
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#502486] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                            >
                              {isDownloading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                              Download
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {!showAddPayment && (
          <div className="border-t border-gray-200 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="w-full px-4 py-2 bg-[#502486] text-white rounded-lg font-medium hover:bg-[#502486]/80 transition"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
