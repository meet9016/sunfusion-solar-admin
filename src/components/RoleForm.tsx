'use client';

import { useEffect, useState, useMemo } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import Dialog from './Dialog';
import FormInput from './ui/Input';
import {
  Shield,
  Users,
  CheckSquare,
  Activity,
  Flag,
  Megaphone,
  Tag,
  Building2,
  Layers,
  Package,
  Boxes,
  MapPin,
  FileText,
  UserCheck,
  Check,
  SlidersHorizontal,
  Sparkles,
  RotateCcw,
  Search,
  CheckCircle2,
  Lock
} from 'lucide-react';

type CapabilityKey = 'create' | 'readOwn' | 'readAll' | 'update' | 'delete';
type CapabilitySet = Record<CapabilityKey, boolean>;

type Feature =
  | 'lead'
  | 'task'
  | 'taskStatus'
  | 'staff'
  | 'role'
  | 'leadStatus'
  | 'leadSource'
  | 'leadLabel'
  | 'teams'
  | 'organizations'
  | 'category'
  | 'product'
  | 'stock'
  | 'city'
  | 'report';

interface RoleFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (role: any) => void | Promise<void>;
  initialData?: any;
}

interface FeatureMeta {
  key: Feature;
  label: string;
  category: 'crm' | 'ops' | 'inventory' | 'admin';
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

export default function RoleForm({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}: RoleFormProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const featuresList: FeatureMeta[] = useMemo(
    () => [
      {
        key: 'lead',
        label: 'Leads & Inquiries',
        category: 'crm',
        description: 'Manage solar inquiries, lead status pipeline & site surveys',
        icon: Users,
      },
      {
        key: 'leadStatus',
        label: 'Lead Statuses',
        category: 'crm',
        description: 'Configure milestone stages & funnel statuses',
        icon: Flag,
      },
      {
        key: 'leadSource',
        label: 'Lead Sources',
        category: 'crm',
        description: 'Track lead origin channels, referrals & campaigns',
        icon: Megaphone,
      },
      {
        key: 'leadLabel',
        label: 'Lead Labels',
        category: 'crm',
        description: 'Priority tags, customer category & color chips',
        icon: Tag,
      },
      {
        key: 'task',
        label: 'Tasks & Follow-ups',
        category: 'ops',
        description: 'Field tasks, site survey follow-ups & deadlines',
        icon: CheckSquare,
      },
      {
        key: 'taskStatus',
        label: 'Task Statuses',
        category: 'ops',
        description: 'Configure lifecycle statuses for operations',
        icon: Activity,
      },
      {
        key: 'teams',
        label: 'Teams & Crews',
        category: 'ops',
        description: 'Installation crews, survey teams & sales units',
        icon: Users,
      },
      {
        key: 'organizations',
        label: 'Organizations',
        category: 'ops',
        description: 'Corporate clients, EPC partners & vendors',
        icon: Building2,
      },
      {
        key: 'category',
        label: 'Product Categories',
        category: 'inventory',
        description: 'Solar equipment types, materials & classifications',
        icon: Layers,
      },
      {
        key: 'product',
        label: 'Product Catalog',
        category: 'inventory',
        description: 'Solar panels, inverters, structures & electricals',
        icon: Package,
      },
      {
        key: 'stock',
        label: 'Inventory & Stock',
        category: 'inventory',
        description: 'Warehouse inward/outward stock movement & tracking',
        icon: Boxes,
      },
      {
        key: 'city',
        label: 'City Master',
        category: 'inventory',
        description: 'Service locations, districts & geographic coverage',
        icon: MapPin,
      },
      {
        key: 'staff',
        label: 'Staff & Users',
        category: 'admin',
        description: 'User accounts, login credentials & access delegation',
        icon: UserCheck,
      },
      {
        key: 'role',
        label: 'Department & Roles',
        category: 'admin',
        description: 'Role-based access control (RBAC) & security permissions',
        icon: Shield,
      },
      {
        key: 'report',
        label: 'Reports & Analytics',
        category: 'admin',
        description: 'Business intelligence, stock reports & sales metrics',
        icon: FileText,
      },
    ],
    []
  );

  const defaultCaps: CapabilitySet = {
    create: false,
    readOwn: false,
    readAll: false,
    update: false,
    delete: false,
  };

  const sanitizeCaps = (caps?: Partial<CapabilitySet>): CapabilitySet => ({
    create: !!caps?.create,
    readOwn: !!caps?.readOwn,
    readAll: !!caps?.readAll,
    update: !!caps?.update,
    delete: !!caps?.delete,
  });

  const normalizePermissions = (data?: any) => {
    const base: Record<string, CapabilitySet> = featuresList.reduce((acc, f) => {
      acc[f.key] = { ...defaultCaps };
      return acc;
    }, {} as Record<string, CapabilitySet>);

    if (!data?.permissions) return base;

    const raw = Array.isArray(data.permissions)
      ? data.permissions[0]
      : data.permissions;

    featuresList.forEach((feature) => {
      base[feature.key] = {
        ...base[feature.key],
        ...(raw?.[feature.key] || {}),
      };
    });

    return base;
  };

  // Validation schema
  const validationSchema = Yup.object({
    roleName: Yup.string()
      .required('Department name is required')
      .min(2, 'Department name must be at least 2 characters')
      .max(50, 'Department name must be at most 50 characters')
      .matches(
        /^[a-zA-Z0-9\s_-]+$/,
        'Department name can only contain letters, numbers, spaces, underscores, and hyphens'
      ),
  });

  const formik = useFormik({
    initialValues: {
      roleName: '',
      permissions: normalizePermissions(),
    },
    validationSchema,
    onSubmit: async (values) => {
      const isAdmin = values.roleName.toLowerCase() === 'admin';
      if (isAdmin) {
        const adminPerms = {} as Record<Feature, CapabilitySet>;
        for (const feature of featuresList) {
          adminPerms[feature.key] = {
            create: true,
            readOwn: true,
            readAll: true,
            update: true,
            delete: true,
          };
        }
        await onSubmit({ ...values, permissions: adminPerms });
      } else {
        const lowerName = values.roleName.toLowerCase();
        if (lowerName === 'sales' || lowerName === 'telecalling') {
          values.permissions.role = { ...defaultCaps };
        }
        await onSubmit(values);
      }
      onClose();
    },
    enableReinitialize: true,
  });

  useEffect(() => {
    if (!initialData) {
      formik.resetForm();
      return;
    }

    const rawPerms: any = initialData.permissions;
    const perms = Array.isArray(rawPerms) ? rawPerms[0] : rawPerms || {};

    const normalizedPerms = featuresList.reduce((acc, f) => {
      acc[f.key] = sanitizeCaps(perms?.[f.key]);
      return acc;
    }, {} as Record<Feature, CapabilitySet>);

    formik.setValues({
      roleName: initialData.roleName || '',
      permissions: normalizedPerms,
    });
  }, [initialData, isOpen, featuresList]);

  const toggleCapability = (feature: Feature, capability: CapabilityKey) => {
    const current = formik.values.permissions[feature] || defaultCaps;
    const nextValue = !current[capability];
    let nextCaps: CapabilitySet = { ...current, [capability]: nextValue };

    const isWriteActive = nextCaps.create || nextCaps.update || nextCaps.delete;

    if (isWriteActive) {
      if (capability === 'readOwn' && !nextValue) {
        if (!nextCaps.readAll) {
          nextCaps.readOwn = true;
        }
      } else if (capability === 'readAll' && !nextValue) {
        nextCaps.readOwn = true;
      } else if (
        (capability === 'create' || capability === 'update' || capability === 'delete') &&
        nextValue
      ) {
        if (!nextCaps.readOwn && !nextCaps.readAll) {
          const isReadOwnDisabled =
            formik.values.roleName.toLowerCase() !== 'admin' &&
            feature !== 'lead' &&
            feature !== 'leadStatus';
          if (isReadOwnDisabled) {
            nextCaps.readAll = true;
          } else {
            nextCaps.readOwn = true;
          }
        }
      }
    }

    // Mutual exclusivity between readAll and readOwn
    if (capability === 'readAll' && nextCaps.readAll) {
      nextCaps.readOwn = false;
    }
    if (capability === 'readOwn' && nextCaps.readOwn) {
      nextCaps.readAll = false;
    }

    const newPermissions = {
      ...formik.values.permissions,
      [feature]: nextCaps,
    };

    formik.setFieldValue('permissions', newPermissions);
  };

  // Row-level quick toggle
  const toggleRowAll = (feature: Feature) => {
    const current = formik.values.permissions[feature] || defaultCaps;
    const allChecked =
      current.create &&
      current.readAll &&
      current.update &&
      current.delete;

    const newCaps: CapabilitySet = allChecked
      ? { ...defaultCaps }
      : {
          readAll: true,
          readOwn: false,
          create: true,
          update: true,
          delete: true,
        };

    formik.setFieldValue('permissions', {
      ...formik.values.permissions,
      [feature]: newCaps,
    });
  };

  // Preset: Grant Full Access to everything
  const handleGrantAll = () => {
    const allPerms: Record<string, CapabilitySet> = {};
    featuresList.forEach((f) => {
      allPerms[f.key] = {
        readAll: true,
        readOwn: false,
        create: true,
        update: true,
        delete: true,
      };
    });
    formik.setFieldValue('permissions', allPerms);
  };

  // Preset: Read-Only Access
  const handleReadOnlyAll = () => {
    const readPerms: Record<string, CapabilitySet> = {};
    featuresList.forEach((f) => {
      readPerms[f.key] = {
        readAll: true,
        readOwn: false,
        create: false,
        update: false,
        delete: false,
      };
    });
    formik.setFieldValue('permissions', readPerms);
  };

  // Preset: Clear All
  const handleClearAll = () => {
    const clearedPerms: Record<string, CapabilitySet> = {};
    featuresList.forEach((f) => {
      clearedPerms[f.key] = { ...defaultCaps };
    });
    formik.setFieldValue('permissions', clearedPerms);
  };

  const isRoleAdmin = formik.values.roleName?.toLowerCase() === 'admin';
  const isRoleProtected =
    initialData &&
    (initialData.roleName?.toLowerCase() === 'admin' ||
      initialData.roleName?.toLowerCase() === 'sales' ||
      initialData.roleName?.toLowerCase() === 'telecalling');

  // Filter features
  const filteredFeatures = useMemo(() => {
    return featuresList.filter((f) => {
      const matchesCategory =
        activeCategory === 'all' || f.category === activeCategory;
      const matchesSearch =
        !searchQuery ||
        f.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [featuresList, activeCategory, searchQuery]);

  // Count active capabilities
  const totalActiveCaps = useMemo(() => {
    let count = 0;
    Object.values(formik.values.permissions || {}).forEach((p: any) => {
      if (p.readAll || p.readOwn) count++;
      if (p.create) count++;
      if (p.update) count++;
      if (p.delete) count++;
    });
    return count;
  }, [formik.values.permissions]);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white shadow-sm border border-white/20">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              {initialData
                ? `Edit Department: ${initialData.roleName}`
                : 'Create New Department'}
            </h2>
            <p className="text-xs text-white/80">
              Configure department hierarchy and granular module permissions
            </p>
          </div>
        </div>
      }
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500">
            <span className="inline-flex h-2 w-2 rounded-full bg-[#502486]" />
            <span>
              <strong>{totalActiveCaps}</strong> capabilities granted
            </span>
          </div>
          <div className="flex items-center gap-3 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 cursor-pointer rounded-xl border border-gray-300 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="role-form"
              className="px-6 py-2.5 cursor-pointer rounded-xl bg-[#502486] hover:bg-[#3e1b69] text-white text-sm font-semibold shadow-md shadow-[#502486]/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              disabled={formik.isSubmitting}
            >
              {formik.isSubmitting ? (
                <>
                  <div className="h-4 w-4 rounded-full border-2 border-white/80 border-t-transparent animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  <span>{initialData ? 'Update Department' : 'Save Department'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      }
    >
      <form id="role-form" onSubmit={formik.handleSubmit} className="space-y-6 p-2">
        {/* Department Name Input Card */}
        <div className="rounded-2xl border border-gray-200 bg-gradient-to-r from-gray-50 via-white to-gray-50 p-5 shadow-sm">
          <div className="max-w-xl">
            <FormInput
              label="Department / Role Title"
              name="roleName"
              type="text"
              value={formik.values.roleName}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={
                formik.touched.roleName && formik.errors.roleName
                  ? formik.errors.roleName
                  : undefined
              }
              required
              placeholder="e.g. Sales Manager, Site Auditor, Warehouse Staff"
              disabled={isRoleProtected}
            />
          </div>
          {isRoleProtected && (
            <div className="mt-2.5 flex items-center gap-2 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg w-fit">
              <Lock className="h-3.5 w-3.5" />
              <span>Core system department name cannot be modified</span>
            </div>
          )}
        </div>

        {/* Permissions Matrix Container */}
        <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm">
          {/* Header Controls */}
          <div className="border-b border-gray-200 bg-slate-50/80 p-4 sm:p-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[#502486]" />
                  <h3 className="text-base font-bold text-gray-900">
                    Permissions & Access Control
                  </h3>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  Grant or revoke granular capability privileges per module
                </p>
              </div>

              {/* Quick Presets */}
              {!isRoleAdmin && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGrantAll}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#502486]/10 text-[#502486] hover:bg-[#502486]/20 transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Full Access</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReadOnlyAll}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>View Only</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              )}
            </div>

            {/* Filter Tabs & Search Bar */}
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-gray-200/80">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {[
                  { id: 'all', label: 'All Modules', count: featuresList.length },
                  { id: 'crm', label: 'CRM & Sales', count: 4 },
                  { id: 'ops', label: 'Operations', count: 4 },
                  { id: 'inventory', label: 'Inventory', count: 4 },
                  { id: 'admin', label: 'System', count: 3 },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCategory(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                      activeCategory === tab.id
                        ? 'bg-[#502486] text-white shadow-sm'
                        : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] ${
                        activeCategory === tab.id
                          ? 'bg-white/20 text-white'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="relative w-full sm:w-60">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Filter permissions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#502486] focus:ring-1 focus:ring-[#502486]"
                />
              </div>
            </div>
          </div>

          {/* Table Matrix Header */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-100/70 text-[11px] font-bold uppercase tracking-wider text-gray-600">
                  <th className="py-3 px-5 w-2/5">Module & Scope</th>
                  <th className="py-3 px-3 text-center">View (All)</th>
                  <th className="py-3 px-3 text-center">View (Own)</th>
                  <th className="py-3 px-3 text-center">Create</th>
                  <th className="py-3 px-3 text-center">Update</th>
                  <th className="py-3 px-3 text-center">Delete</th>
                  <th className="py-3 px-4 text-center">Toggle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredFeatures.map((featureMeta) => {
                  const feature = featureMeta.key;
                  const Icon = featureMeta.icon;
                  const caps = formik.values.permissions[feature] || defaultCaps;

                  const isSalesOrTele =
                    formik.values.roleName.toLowerCase() === 'sales' ||
                    formik.values.roleName.toLowerCase() === 'telecalling';

                  const isRowLocked = isRoleAdmin || (isSalesOrTele && feature === 'role');

                  const isAllRowChecked =
                    caps.readAll && caps.create && caps.update && caps.delete;

                  return (
                    <tr
                      key={feature}
                      className="hover:bg-[#502486]/[0.03] transition-colors group"
                    >
                      {/* Module Info */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#502486]/10 text-[#502486] group-hover:scale-105 transition-transform mt-0.5">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-gray-900 text-xs sm:text-sm">
                                {featureMeta.label}
                              </span>
                              {feature === 'lead' && (
                                <span className="bg-amber-100 text-amber-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                                  Core CRM
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-gray-500 leading-snug mt-0.5">
                              {featureMeta.description}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Capabilities Matrix */}
                      {(['readAll', 'readOwn', 'create', 'update', 'delete'] as CapabilityKey[]).map(
                        (cap) => {
                          const isReport = feature === 'report';
                          const isReportHidden =
                            isReport && cap !== 'readAll';

                          if (isReportHidden) {
                            return (
                              <td
                                key={cap}
                                className="py-3.5 px-3 text-center text-gray-300 text-xs"
                              >
                                —
                              </td>
                            );
                          }

                          let isCapDisabled =
                            isRoleAdmin ||
                            (cap === 'readOwn' &&
                              !isRoleAdmin &&
                              feature !== 'lead' &&
                              feature !== 'leadStatus');

                          if (isSalesOrTele && feature === 'role') {
                            isCapDisabled = true;
                          }

                          const isChecked = isRoleAdmin ? true : caps[cap];

                          return (
                            <td key={cap} className="py-3.5 px-3 text-center">
                              <label
                                className={`inline-flex items-center justify-center p-1.5 rounded-lg transition-colors ${
                                  isCapDisabled
                                    ? 'cursor-not-allowed opacity-40'
                                    : 'cursor-pointer hover:bg-gray-100'
                                }`}
                                title={
                                  isCapDisabled
                                    ? 'Not applicable for this module'
                                    : `${cap} on ${featureMeta.label}`
                                }
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  disabled={isCapDisabled}
                                  onChange={() => toggleCapability(feature, cap)}
                                  className="h-4 w-4 rounded border-gray-300 text-[#502486] focus:ring-[#502486] cursor-pointer accent-[#502486] transition-all disabled:cursor-not-allowed"
                                />
                              </label>
                            </td>
                          );
                        }
                      )}

                      {/* Row Action (Toggle All) */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => toggleRowAll(feature)}
                          disabled={isRowLocked}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-md transition-all ${
                            isRowLocked
                              ? 'text-gray-300 cursor-not-allowed'
                              : isAllRowChecked
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'bg-purple-50 text-[#502486] hover:bg-purple-100'
                          }`}
                        >
                          {isAllRowChecked ? 'Clear' : 'All'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
