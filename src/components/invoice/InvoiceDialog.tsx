'use client';

import { useEffect, useMemo, useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import axios from 'axios';
import Dialog from '@/components/Dialog';
import FormInput from '@/components/ui/Input';
import { baseUrl, getAuthToken } from '@/config';
import { toast } from '@/utills/toast';
import { Plus, Trash2, Copy, Loader2 } from 'lucide-react';
import {
  InvoiceItemInput,
  InvoiceRecord,
  buildHsnSummary,
  calculateInvoiceSummary,
  calculateItemValues,
  formatIndianCurrency,
} from './invoiceUtils';

interface InvoiceDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: InvoiceRecord | null;
  onSaved: () => void;
}

const emptyItem = (): InvoiceItemInput => ({
  itemName: '',
  itemCode: '',
  hsnSac: '',
  qty: '',
  unit: 'KW',
  rate: '',
  cgstPercent: '2.5',
  sgstPercent: '2.5',
});

const validationSchema = Yup.object({
  billingAddress: Yup.string()
    .trim()
    .min(5, 'Billing Address must be at least 5 characters')
    .required('Billing Address is required'),
  sameAsBilling: Yup.boolean(),
  shippingAddress: Yup.string().when('sameAsBilling', {
    is: false,
    then: (schema) =>
      schema
        .trim()
        .min(5, 'Shipping Address must be at least 5 characters')
        .required('Shipping Address is required'),
    otherwise: (schema) => schema,
  }),
  items: Yup.array()
    .of(
      Yup.object({
        itemName: Yup.string()
          .trim()
          .min(2, 'Item name must be at least 2 characters')
          .required('Item is required'),
        itemCode: Yup.string().trim().required('Item code is required'),
        hsnSac: Yup.string()
          .trim()
          .matches(/^\d{4,8}$/, 'HSN / SAC must be 4-8 digits')
          .required('HSN / SAC is required'),
        qty: Yup.number()
          .typeError('Must be a valid number')
          .moreThan(0, 'Qty must be > 0')
          .required('Qty is required'),
        unit: Yup.string().trim().required('Unit is required'),
        rate: Yup.number()
          .typeError('Must be a valid number')
          .min(0, 'Rate cannot be negative')
          .required('Rate is required'),
        cgstPercent: Yup.number()
          .typeError('Must be a valid number')
          .min(0, 'Min 0%')
          .max(50, 'Max 50%')
          .required('CGST % is required'),
        sgstPercent: Yup.number()
          .typeError('Must be a valid number')
          .min(0, 'Min 0%')
          .max(50, 'Max 50%')
          .required('SGST % is required'),
      })
    )
    .min(1, 'At least one item is required'),
});

export default function InvoiceDialog({
  isOpen,
  onClose,
  initialData,
  onSaved,
}: InvoiceDialogProps) {
  const [submitting, setSubmitting] = useState(false);

  const formik = useFormik({
    initialValues: {
      billingAddress: '',
      sameAsBilling: true,
      shippingAddress: '',
      items: [emptyItem()],
    },
    validationSchema,
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit: async (values) => {
      setSubmitting(true);
      try {
        const token = getAuthToken();
        const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
        const payload = {
          billingAddress: values.billingAddress.trim(),
          sameAsBilling: values.sameAsBilling,
          shippingAddress: values.sameAsBilling
            ? values.billingAddress.trim()
            : values.shippingAddress.trim(),
          items: values.items.map((item) => ({
            itemName: item.itemName.trim(),
            itemCode: item.itemCode.trim(),
            hsnSac: item.hsnSac.trim(),
            qty: Number(item.qty),
            unit: item.unit.trim(),
            rate: Number(item.rate),
            cgstPercent: Number(item.cgstPercent),
            sgstPercent: Number(item.sgstPercent),
          })),
        };

        if (initialData?._id) {
          await axios.put(`${baseUrl.invoice}/${initialData._id}`, payload, { headers });
          toast.success('Invoice updated successfully');
        } else {
          await axios.post(baseUrl.invoice, payload, { headers });
          toast.success('Invoice created successfully');
        }

        onSaved();
        onClose();
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Failed to save invoice');
      } finally {
        setSubmitting(false);
      }
    },
  });

  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      formik.resetForm({
        values: {
          billingAddress: initialData.billingAddress || '',
          sameAsBilling: Boolean(initialData.sameAsBilling),
          shippingAddress: initialData.shippingAddress || '',
          items:
            initialData.items && initialData.items.length > 0
              ? initialData.items.map((item) => ({
                  itemName: item.itemName || '',
                  itemCode: item.itemCode || '',
                  hsnSac: item.hsnSac || '',
                  qty: String(item.qty ?? ''),
                  unit: item.unit || 'KW',
                  rate: String(item.rate ?? ''),
                  cgstPercent: String(item.cgstPercent ?? '0'),
                  sgstPercent: String(item.sgstPercent ?? '0'),
                }))
              : [emptyItem()],
        },
      });
    } else {
      formik.resetForm({
        values: {
          billingAddress: '',
          sameAsBilling: true,
          shippingAddress: '',
          items: [emptyItem()],
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialData]);

  useEffect(() => {
    if (formik.values.sameAsBilling) {
      formik.setFieldValue('shippingAddress', formik.values.billingAddress, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formik.values.sameAsBilling, formik.values.billingAddress]);

  const summary = useMemo(
    () => calculateInvoiceSummary(formik.values.items),
    [formik.values.items]
  );

  const hsnSummary = useMemo(
    () => buildHsnSummary(formik.values.items),
    [formik.values.items]
  );

  const handleAddItem = () => {
    formik.setFieldValue('items', [...formik.values.items, emptyItem()]);
  };

  const handleRemoveItem = (index: number) => {
    if (formik.values.items.length <= 1) return;
    const updated = formik.values.items.filter((_, idx) => idx !== index);
    formik.setFieldValue('items', updated);
  };

  const handleCopyBillingToShipping = () => {
    formik.setFieldValue('shippingAddress', formik.values.billingAddress);
    toast.info('Billing address copied to Shipping address');
  };

  const getItemError = (index: number, field: keyof InvoiceItemInput) => {
    const touchedItems = formik.touched.items as any[] | undefined;
    const errorItems = formik.errors.items as any[] | undefined;
    if (touchedItems?.[index]?.[field] && errorItems?.[index]?.[field]) {
      return errorItems[index][field] as string;
    }
    return undefined;
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? `Edit Invoice (${initialData.invoiceNo})` : 'Create New Invoice'}
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => formik.handleSubmit()}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-secondary px-5 py-2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {initialData ? 'Update Invoice' : 'Create Invoice'}
          </button>
        </>
      }
    >
      <form onSubmit={formik.handleSubmit} className="space-y-6">
        {/* Billing & Shipping Addresses */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="mb-3 border-b border-gray-100 pb-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#502486]">
                Billing Address <span className="text-red-600">*</span>
              </h3>
            </div>
            <FormInput
              name="billingAddress"
              as="textarea"
              required
              placeholder="Enter Billing Address (Name, Street/Society, City, State - Pincode, Phone)"
              value={formik.values.billingAddress}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.billingAddress ? formik.errors.billingAddress : undefined}
            />
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#502486]">
                Shipping Address <span className="text-red-600">*</span>
              </h3>
              <div className="flex items-center gap-3">
                {!formik.values.sameAsBilling && (
                  <button
                    type="button"
                    onClick={handleCopyBillingToShipping}
                    className="inline-flex items-center gap-1 rounded-md border border-[#502486]/30 bg-[#502486]/5 px-2 py-1 text-xs font-semibold text-[#502486] hover:bg-[#502486]/10"
                  >
                    <Copy className="h-3 w-3" />
                    Copy Billing
                  </button>
                )}
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-gray-700 select-none">
                  <input
                    type="checkbox"
                    checked={formik.values.sameAsBilling}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      formik.setFieldValue('sameAsBilling', checked);
                      if (checked) {
                        formik.setFieldValue('shippingAddress', formik.values.billingAddress);
                      }
                    }}
                    className="h-4 w-4 rounded accent-[#502486]"
                  />
                  Same as Billing Address
                </label>
              </div>
            </div>
            <FormInput
              name="shippingAddress"
              as="textarea"
              required
              disabled={formik.values.sameAsBilling}
              placeholder="Enter Shipping Address (or check Same as Billing Address)"
              value={formik.values.shippingAddress}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={
                !formik.values.sameAsBilling && formik.touched.shippingAddress
                  ? formik.errors.shippingAddress
                  : undefined
              }
            />
          </div>
        </div>

        {/* Invoice Items */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#502486]">
                Items
              </h3>
              <p className="text-xs text-gray-500">
                Taxable and Amount calculate automatically from Qty, Rate, CGST %, and SGST %.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddItem}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#502486] px-3 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95"
            >
              <Plus className="h-4 w-4" />
              Create Item
            </button>
          </div>

          <datalist id="invoice-unit-options">
            <option value="KW" />
            <option value="Nos" />
            <option value="Set" />
            <option value="Pcs" />
            <option value="Mtr" />
            <option value="Kg" />
            <option value="Box" />
          </datalist>

          <div className="space-y-4">
            {formik.values.items.map((item, idx) => {
              const calc = calculateItemValues(item);
              const itemNameErr = getItemError(idx, 'itemName');
              const itemCodeErr = getItemError(idx, 'itemCode');
              const hsnErr = getItemError(idx, 'hsnSac');
              const qtyErr = getItemError(idx, 'qty');
              const unitErr = getItemError(idx, 'unit');
              const rateErr = getItemError(idx, 'rate');
              const cgstErr = getItemError(idx, 'cgstPercent');
              const sgstErr = getItemError(idx, 'sgstPercent');

              return (
                <div
                  key={idx}
                  className="rounded-xl border border-gray-200 bg-gray-50/50 p-4 transition-all"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="inline-flex items-center rounded-md bg-[#502486]/10 px-2.5 py-0.5 text-xs font-bold text-[#502486]">
                      Item #{idx + 1}
                    </span>
                    {formik.values.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>

                  {/* Row 1: Item, Item Code, HSN */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Item <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        name={`items[${idx}].itemName`}
                        value={item.itemName}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="e.g. Solar Power Generating system-on grid"
                        className={`w-full rounded-lg border px-3 py-2 text-sm ${
                          itemNameErr ? 'border-red-600' : 'border-gray-300'
                        }`}
                      />
                      {itemNameErr && <p className="mt-1 text-xs text-red-600">{itemNameErr}</p>}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Item Code <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        name={`items[${idx}].itemCode`}
                        value={item.itemCode}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="e.g. SPGS-01"
                        className={`w-full rounded-lg border px-3 py-2 text-sm ${
                          itemCodeErr ? 'border-red-600' : 'border-gray-300'
                        }`}
                      />
                      {itemCodeErr && <p className="mt-1 text-xs text-red-600">{itemCodeErr}</p>}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        HSN <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        name={`items[${idx}].hsnSac`}
                        value={item.hsnSac}
                        onChange={(e) =>
                          formik.setFieldValue(
                            `items[${idx}].hsnSac`,
                            String(e.target.value || '').replace(/\D/g, '').slice(0, 8)
                          )
                        }
                        onBlur={formik.handleBlur}
                        placeholder="e.g. 85414011"
                        className={`w-full rounded-lg border px-3 py-2 text-sm ${
                          hsnErr ? 'border-red-600' : 'border-gray-300'
                        }`}
                      />
                      {hsnErr && <p className="mt-1 text-xs text-red-600">{hsnErr}</p>}
                    </div>
                  </div>

                  {/* Row 2: Qty, Unit, Rate, Taxable, CGST, SGST, Amount */}
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Qty <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        name={`items[${idx}].qty`}
                        value={item.qty}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="0.00"
                        className={`w-full rounded-lg border px-3 py-2 text-sm ${
                          qtyErr ? 'border-red-600' : 'border-gray-300'
                        }`}
                      />
                      {qtyErr && <p className="mt-1 text-xs text-red-600">{qtyErr}</p>}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Unit <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        list="invoice-unit-options"
                        name={`items[${idx}].unit`}
                        value={item.unit}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="KW / Nos"
                        className={`w-full rounded-lg border px-3 py-2 text-sm ${
                          unitErr ? 'border-red-600' : 'border-gray-300'
                        }`}
                      />
                      {unitErr && <p className="mt-1 text-xs text-red-600">{unitErr}</p>}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Rate (₹) <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        name={`items[${idx}].rate`}
                        value={item.rate}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="0.00"
                        className={`w-full rounded-lg border px-3 py-2 text-sm ${
                          rateErr ? 'border-red-600' : 'border-gray-300'
                        }`}
                      />
                      {rateErr && <p className="mt-1 text-xs text-red-600">{rateErr}</p>}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Taxable (₹)
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={formatIndianCurrency(calc.taxable)}
                        className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-right text-sm font-semibold text-gray-800"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        CGST (%) <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        max="50"
                        name={`items[${idx}].cgstPercent`}
                        value={item.cgstPercent}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="2.5"
                        className={`w-full rounded-lg border px-3 py-2 text-sm ${
                          cgstErr ? 'border-red-600' : 'border-gray-300'
                        }`}
                      />
                      {cgstErr && <p className="mt-1 text-xs text-red-600">{cgstErr}</p>}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        SGST (%) <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        max="50"
                        name={`items[${idx}].sgstPercent`}
                        value={item.sgstPercent}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="2.5"
                        className={`w-full rounded-lg border px-3 py-2 text-sm ${
                          sgstErr ? 'border-red-600' : 'border-gray-300'
                        }`}
                      />
                      {sgstErr && <p className="mt-1 text-xs text-red-600">{sgstErr}</p>}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Amount (₹)
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={formatIndianCurrency(calc.amount)}
                        className="w-full cursor-not-allowed rounded-lg border border-[#502486]/30 bg-[#502486]/5 px-3 py-2 text-right text-sm font-bold text-[#502486]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Totals & HSN Summary */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50/60 p-4 lg:col-span-7">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Total Invoice Amount in Words
              </div>
              <div className="mt-1 text-sm font-bold text-gray-900">
                {summary.amountInWords}
              </div>
            </div>

            {hsnSummary.length > 0 && (
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  HSN / SAC Tax Summary
                </div>
                <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-100 text-gray-700">
                      <tr>
                        <th className="px-2.5 py-2 text-left font-semibold">HSN/SAC</th>
                        <th className="px-2.5 py-2 text-right font-semibold">Taxable (₹)</th>
                        <th className="px-2.5 py-2 text-right font-semibold">CGST %</th>
                        <th className="px-2.5 py-2 text-right font-semibold">CGST (₹)</th>
                        <th className="px-2.5 py-2 text-right font-semibold">SGST %</th>
                        <th className="px-2.5 py-2 text-right font-semibold">SGST (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {hsnSummary.map((row, idx) => (
                        <tr key={idx}>
                          <td className="px-2.5 py-1.5 font-medium text-gray-800">{row.hsnSac}</td>
                          <td className="px-2.5 py-1.5 text-right">{formatIndianCurrency(row.taxable)}</td>
                          <td className="px-2.5 py-1.5 text-right">{formatIndianCurrency(row.cgstPercent)}%</td>
                          <td className="px-2.5 py-1.5 text-right">{formatIndianCurrency(row.cgstAmount)}</td>
                          <td className="px-2.5 py-1.5 text-right">{formatIndianCurrency(row.sgstPercent)}%</td>
                          <td className="px-2.5 py-1.5 text-right">{formatIndianCurrency(row.sgstAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm lg:col-span-5">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#502486]">
              Invoice Summary
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-gray-600">
                <span>Total Amount before Tax (₹)</span>
                <span className="font-semibold text-gray-900">
                  {formatIndianCurrency(summary.totalBeforeTax)}
                </span>
              </div>
              <div className="flex items-center justify-between text-gray-600">
                <span>Add CGST (₹)</span>
                <span className="font-semibold text-gray-900">
                  {formatIndianCurrency(summary.totalCgst)}
                </span>
              </div>
              <div className="flex items-center justify-between text-gray-600">
                <span>Add SGST (₹)</span>
                <span className="font-semibold text-gray-900">
                  {formatIndianCurrency(summary.totalSgst)}
                </span>
              </div>
              <div className="flex items-center justify-between text-gray-600">
                <span>Round Off (₹)</span>
                <span className="font-semibold text-gray-900">
                  {formatIndianCurrency(summary.roundOff)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-gray-200 pt-2.5 text-base font-bold text-[#502486]">
                <span>Grand Total (₹)</span>
                <span>₹ {formatIndianCurrency(summary.grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
