'use client';

import { useEffect, useState, useRef } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import axios from 'axios';
import { baseUrl, getAuthToken } from '@/config';
import { toast } from '@/utills/toast';
import FormInput from '@/components/ui/Input';
import { Building2, Upload, RotateCcw, Save, Loader2 } from 'lucide-react';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i;

const validationSchema = Yup.object({
  companyName: Yup.string()
    .trim()
    .min(2, 'Company Name must be at least 2 characters')
    .required('Company Name is required'),
  proprietorName: Yup.string()
    .trim()
    .min(2, 'Proprietor Name must be at least 2 characters')
    .required('Proprietor Name is required'),
  address: Yup.string()
    .trim()
    .min(5, 'Address must be at least 5 characters')
    .required('Address is required'),
  gstin: Yup.string()
    .trim()
    .required('GSTIN is required')
    .matches(GSTIN_REGEX, 'Valid 15-character GSTIN is required'),
  phone: Yup.string()
    .trim()
    .min(8, 'Valid Phone number is required')
    .required('Phone is required'),
  email: Yup.string()
    .trim()
    .email('Valid Email is required')
    .required('Email is required'),
  website: Yup.string()
    .trim()
    .required('Website is required'),
});

export default function EditProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [hasCustomLogo, setHasCustomLogo] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [resetLogo, setResetLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formik = useFormik({
    initialValues: {
      companyName: '',
      proprietorName: '',
      address: '',
      gstin: '',
      phone: '',
      email: '',
      website: '',
    },
    validationSchema,
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit: async (values) => {
      setSaving(true);
      try {
        const token = getAuthToken();
        const formData = new FormData();
        formData.append('companyName', values.companyName.trim());
        formData.append('proprietorName', values.proprietorName.trim());
        formData.append('address', values.address.trim());
        formData.append('gstin', values.gstin.trim().toUpperCase());
        formData.append('phone', values.phone.trim());
        formData.append('email', values.email.trim());
        formData.append('website', values.website.trim());
        if (logoFile) {
          formData.append('logo', logoFile);
        } else if (resetLogo) {
          formData.append('resetLogo', 'true');
        }

        const res = await axios.put(baseUrl.companyProfile, formData, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });

        const updated = res.data?.data;
        if (updated) {
          setLogoPreview(updated.logoDataUri || '');
          setHasCustomLogo(Boolean(updated.hasCustomLogo));
          setLogoFile(null);
          setResetLogo(false);
        }
        toast.success('Profile updated successfully. Invoice & Payment Slip PDFs will use the new details.');
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Failed to update profile');
      } finally {
        setSaving(false);
      }
    },
  });

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const res = await axios.get(baseUrl.companyProfile, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const data = res.data?.data;
      if (data) {
        formik.resetForm({
          values: {
            companyName: data.companyName || '',
            proprietorName: data.proprietorName || '',
            address: data.address || '',
            gstin: data.gstin || '',
            phone: data.phone || '',
            email: data.email || '',
            website: data.website || '',
          },
        });
        setLogoPreview(data.logoDataUri || '');
        setHasCustomLogo(Boolean(data.hasCustomLogo));
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file (PNG, JPG, WEBP)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo image must be smaller than 5MB');
      return;
    }
    setLogoFile(file);
    setResetLogo(false);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetLogo = () => {
    setLogoFile(null);
    setResetLogo(true);
    setLogoPreview('/logo/sunfusion1.png');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#502486]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 border-b border-gray-100 bg-gradient-to-r from-[#502486] to-[#2d124d] px-6 py-4 text-white">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Edit Business Profile</h2>
            <p className="text-xs text-white/80">
              Details saved here automatically appear on Invoice PDF and Payment Slip PDF.
            </p>
          </div>
        </div>

        <form onSubmit={formik.handleSubmit} className="p-6 space-y-6">
          {/* Logo Section */}
          <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4">
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Company Logo
            </label>
            <div className="flex flex-wrap items-center gap-5">
              <div className="flex h-24 w-56 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white p-2 shadow-xs">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Company Logo"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-gray-400">No Logo</span>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#502486] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 transition"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload Logo
                  </button>

                  {(hasCustomLogo || logoFile) && (
                    <button
                      type="button"
                      onClick={handleResetLogo}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Default
                    </button>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  PNG, JPG, or WEBP up to 5MB. Used in Invoice &amp; Payment Slip PDFs.
                </p>
              </div>
            </div>
          </div>

          {/* Company & Proprietor Name */}
          <div className="grid grid-cols-1 gap-x-5 sm:grid-cols-2">
            <FormInput
              label="Company Name"
              name="companyName"
              required
              placeholder="e.g. SUNFUSION"
              value={formik.values.companyName}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.companyName ? formik.errors.companyName : undefined}
            />
            <FormInput
              label="Proprietor Name"
              name="proprietorName"
              required
              placeholder="e.g. Milankumar Bhagubhai Raval (Proprietor)"
              value={formik.values.proprietorName}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.proprietorName ? formik.errors.proprietorName : undefined}
            />
          </div>

          {/* Address */}
          <FormInput
            label="Address"
            name="address"
            as="textarea"
            required
            placeholder="Enter company address (line breaks are preserved in PDFs)"
            value={formik.values.address}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.address ? formik.errors.address : undefined}
          />

          {/* GSTIN, Phone, Email, Website */}
          <div className="grid grid-cols-1 gap-x-5 sm:grid-cols-2">
            <FormInput
              label="GSTIN"
              name="gstin"
              required
              placeholder="e.g. 24FRUPR2266F1ZA"
              value={formik.values.gstin}
              onChange={(e) =>
                formik.setFieldValue('gstin', String(e.target.value || '').toUpperCase())
              }
              onBlur={formik.handleBlur}
              error={formik.touched.gstin ? formik.errors.gstin : undefined}
            />
            <FormInput
              label="Phone"
              name="phone"
              required
              placeholder="e.g. +91 8200802153"
              value={formik.values.phone}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.phone ? formik.errors.phone : undefined}
            />
            <FormInput
              label="Email"
              name="email"
              type="email"
              required
              placeholder="e.g. sunfusion17@gmail.com"
              value={formik.values.email}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.email ? formik.errors.email : undefined}
            />
            <FormInput
              label="Website"
              name="website"
              required
              placeholder="e.g. https://www.sunnfusion.in"
              value={formik.values.website}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.website ? formik.errors.website : undefined}
            />
          </div>

          <div className="flex justify-end border-t border-gray-100 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#502486] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
