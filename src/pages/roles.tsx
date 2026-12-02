'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import DataTable, { Column } from '@/components/DataTable';
import RoleForm from '@/components/RoleForm';
import axios from 'axios';
import { baseUrl, getAuthToken } from '@/config';
import { toast } from '@/utills/toast';
import DeleteDialog from '@/components/DeleteDialog';
import { useAppSelector } from '@/redux/hooks';
import {
  Shield,
  ShieldCheck,
  Users,
  Lock,
  Unlock,
  CheckCircle2,
  Sparkles,
  Building2,
  CheckSquare,
  Package,
  Layers,
  Activity,
  UserCheck,
  FileText
} from 'lucide-react';

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Types
type CapabilityPartial = Partial<{
  create: boolean;
  readOwn: boolean;
  readAll: boolean;
  update: boolean;
  delete: boolean;
}>;

type BackendRole = {
  _id?: string;
  roleName?: string;
  name?: string;
  permissions?: Record<string, CapabilityPartial> | Array<Record<string, CapabilityPartial>>;
};

interface Role {
  id: string;
  roleName: string;
  permissions?: Record<
    string,
    {
      create?: boolean;
      readOwn?: boolean;
      readAll?: boolean;
      update?: boolean;
      delete?: boolean;
    }
  >;
}

const FEATURE_NAMES: Record<string, { label: string; short: string; color: string }> = {
  lead: { label: 'Leads & Inquiries', short: 'Leads', color: 'bg-purple-50 text-[#502486] border-purple-200' },
  leadStatus: { label: 'Lead Statuses', short: 'Lead Status', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  leadSource: { label: 'Lead Sources', short: 'Sources', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  leadLabel: { label: 'Lead Labels', short: 'Labels', color: 'bg-sky-50 text-sky-700 border-sky-200' },
  task: { label: 'Tasks', short: 'Tasks', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  taskStatus: { label: 'Task Statuses', short: 'Task Status', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  teams: { label: 'Teams', short: 'Teams', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  organizations: { label: 'Organizations', short: 'Orgs', color: 'bg-violet-50 text-violet-700 border-violet-200' },
  category: { label: 'Categories', short: 'Category', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  product: { label: 'Products', short: 'Products', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  stock: { label: 'Stock & Inventory', short: 'Stock', color: 'bg-yellow-50 text-yellow-800 border-yellow-200' },
  city: { label: 'Cities', short: 'Cities', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  staff: { label: 'Staff & Users', short: 'Staff', color: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200' },
  role: { label: 'Roles & Depts', short: 'Roles', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  report: { label: 'Reports', short: 'Reports', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
};

const ALL_FEATURES = Object.keys(FEATURE_NAMES);

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Helper functions
const normalizeCaps = (caps?: CapabilityPartial) => ({
  create: !!caps?.create,
  readOwn: !!caps?.readOwn,
  readAll: !!caps?.readAll,
  update: !!caps?.update,
  delete: !!caps?.delete,
});

const normalizeRole = (r: BackendRole): Role => {
  const rawPerms = r?.permissions;
  const srcPerms = Array.isArray(rawPerms) ? rawPerms[0] : rawPerms || {};

  const normalizedPerms: Record<string, ReturnType<typeof normalizeCaps>> = {};
  for (const f of ALL_FEATURES) {
    normalizedPerms[f] = normalizeCaps(srcPerms[f]);
  }

  return {
    id: r?._id || '',
    roleName: r?.roleName ?? r?.name ?? '',
    permissions: normalizedPerms,
  };
};

const serializeCaps = (caps?: {
  create?: boolean;
  readOwn?: boolean;
  readAll?: boolean;
  update?: boolean;
  delete?: boolean;
}) => ({
  create: !!caps?.create,
  readOwn: !!caps?.readOwn,
  readAll: !!caps?.readAll,
  update: !!caps?.update,
  delete: !!caps?.delete,
});

const toBackendRole = (r: Role): BackendRole => {
  const permissionsObj: Record<string, any> = {};
  for (const f of ALL_FEATURES) {
    permissionsObj[f] = serializeCaps(r.permissions?.[f]);
  }

  return {
    roleName: r.roleName,
    permissions: [permissionsObj],
  };
};

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Debounce hook
function useDebounce<T>(value: T, delay: number = 500): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Main component
export function RolesContent({ fullHeight = true }: { fullHeight?: boolean } = {}) {
  const [rolesData, setRolesData] = useState<Role[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Delete confirmation dialog state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);

  // Pagination + search state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');

  const debouncedSearch = useDebounce(searchTerm, 500);

  const token = getAuthToken();
  const [setupPermissions, setSetupPermissions] = useState<{
    create?: boolean;
    readAll?: boolean;
    update?: boolean;
    delete?: boolean;
  } | null>(null);

  const currentStaff = useAppSelector((state) => state.auth.currentStaff);

  useEffect(() => {
    const token = getAuthToken();
    if (!token || !currentStaff) return;
    const role: any = currentStaff.role || {};
    const isAdmin = role.roleName?.toLowerCase() === 'admin';
    const rawPerms = Array.isArray(role.permissions)
      ? role.permissions[0]
      : role.permissions || {};
    setSetupPermissions(
      isAdmin
        ? { create: true, readAll: true, update: true, delete: true }
        : rawPerms.role || null
    );
  }, [currentStaff]);

  const fetchRoles = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: pageSize,
        search: debouncedSearch.trim(),
      };

      const res = await axios.get(baseUrl.getAllRoles, {
        params,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      const payload = res.data?.data ?? res.data?.roles ?? [];
      const pagination = res.data?.pagination ?? {};

      const normalized = Array.isArray(payload) ? payload.map(normalizeRole) : [];

      setRolesData(normalized);
      setTotalRecords(pagination.totalRecords || 0);
      setTotalPages(pagination.totalPages || 1);
      if (currentPage > (pagination.totalPages || 1)) {
        setCurrentPage(pagination.totalPages || 1);
      }
    } catch (err) {
      if (axios.isCancel(err)) return;
      console.error('Failed to fetch roles:', err);
      setRolesData([]);
      setTotalRecords(0);
      setTotalPages(1);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, debouncedSearch, token]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  const refreshAfterMutation = () => {
    fetchRoles();
  };

  // Modern Columns Definition
  const columns: Column<Role>[] = useMemo(
    () => [
      {
        key: 'roleName',
        label: 'DEPARTMENT & ROLE',
        render: (value, row) => {
          const lower = String(value || '').toLowerCase();
          const isAdmin = lower === 'admin';
          const isSales = lower === 'sales' || lower === 'telecalling';

          return (
            <div className="flex items-center gap-3.5 py-1">
              {/* Avatar Icon */}
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm border ${isAdmin
                  ?    'bg-gradient-to-tr from-[#502486] to-[#7e3af2] text-white border-purple-300'
                  : isSales
                    ? 'bg-gradient-to-tr from-amber-500 to-amber-600 text-white border-amber-300'
                    : 'bg-gradient-to-tr from-slate-700 to-slate-800 text-white border-slate-600'
                  }`}
              >
                {isAdmin ? (
                  <ShieldCheck className="h-5 w-5" />
                ) : isSales ? (
                  <Users className="h-5 w-5" />
                ) : (
                  <Building2 className="h-5 w-5" />
                )}
              </div>

              {/* Title & Badge */}
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-900 text-sm sm:text-base tracking-tight">
                    {value}
                  </span>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-[#502486] border border-purple-200">
                      <Sparkles className="h-3 w-3" />
                      Super Admin
                    </span>
                  )}
                  {isSales && (
                    <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                      Core Pipeline
                    </span>
                  )}
                </div>
                {/* <p className="text-xs text-gray-500 mt-0.5">
                  {isAdmin
                    ? 'Unrestricted administrative access to all modules'
                    : isSales
                      ? 'Sales, lead tracking & customer conversion scope'
                      : 'Custom departmental access permissions'}
                </p> */}
              </div>
            </div>
          );
        },
      },
      {
        key: 'accessScope',
        label: 'MODULE COVERAGE',
        render: (_, row) => {
          const perms = row.permissions || {};
          const isAdm = row.roleName?.toLowerCase() === 'admin';

          const activeCount = isAdm
            ? ALL_FEATURES.length
            : ALL_FEATURES.filter((f) => {
              const c = perms[f];
              return c && (c.readAll || c.readOwn || c.create || c.update || c.delete);
            }).length;

          const percentage = Math.round((activeCount / ALL_FEATURES.length) * 100);

          return (
            <div className="min-w-[170px] space-y-1.5 py-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-gray-800">
                  {activeCount} of {ALL_FEATURES.length} Modules
                </span>
                <span
                  className={`font-semibold ${percentage === 100
                    ? 'text-[#502486]'
                    : percentage > 50
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                    }`}
                >
                  {percentage}%
                </span>
              </div>
              {/* Progress bar */}
              <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 border border-gray-200/80">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${percentage === 100
                    ? 'bg-gradient-to-r from-[#502486] to-[#7e3af2]'
                    : percentage > 50
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                      : 'bg-gradient-to-r from-amber-400 to-orange-500'
                    }`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        },
      },
      {
        key: 'permittedModules',
        label: 'ACTIVE MODULES',
        render: (_, row) => {
          const isAdm = row.roleName?.toLowerCase() === 'admin';
          const perms = row.permissions || {};

          const activeFeatures = isAdm
            ? ALL_FEATURES
            : ALL_FEATURES.filter((f) => {
              const c = perms[f];
              return c && (c.readAll || c.readOwn || c.create || c.update || c.delete);
            });

          if (activeFeatures.length === 0) {
            return (
              <span className="text-xs text-gray-400 italic">No modules granted</span>
            );
          }

          if (isAdm) {
            return (
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-lg bg-purple-50 px-2.5 py-1 text-xs font-semibold text-[#502486] border border-purple-200">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#502486]" />
                  Full Access (All 15 Modules)
                </span>
              </div>
            );
          }

          const visible = activeFeatures.slice(0, 3);
          const remaining = activeFeatures.length - visible.length;

          return (
            <div className="flex flex-wrap items-center gap-1.5 py-1 max-w-[280px]">
              {visible.map((feat) => {
                const meta = FEATURE_NAMES[feat];
                if (!meta) return null;
                return (
                  <span
                    key={feat}
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold border ${meta.color}`}
                  >
                    {meta.short}
                  </span>
                );
              })}
              {remaining > 0 && (
                <span
                  className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-600 border border-gray-200"
                  title={activeFeatures.slice(3).map((f) => FEATURE_NAMES[f]?.label).join(', ')}
                >
                  +{remaining} more
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'security',
        label: 'SECURITY STATUS',
        render: (_, row) => {
          const lower = row.roleName?.toLowerCase();
          const isProtected = lower === 'admin' || lower === 'sales';

          return (
            <div className="flex items-center gap-1.5 py-1">
              {isProtected ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
                  <Lock className="h-3.5 w-3.5 text-amber-600" />
                  Protected Role
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                  <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                  Custom Department
                </span>
              )}
            </div>
          );
        },
      },
    ],
    []
  );

  const handleEdit = async (row: Role) => {
    try {
      const res = await axios.get(`${baseUrl.findRoleById}/${row.id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      const backendRole = res.data?.data ?? res.data;
      const normalized = normalizeRole(backendRole);

      setEditingRole(normalized);
      setIsFormOpen(true);
    } catch (err) {
      console.error('Error fetching role by ID:', err);
      toast.error('Failed to load role details');
    }
  };

  const handleAdd = () => {
    setEditingRole(null);
    setIsFormOpen(true);
  };

  const handleSubmit = async (role: Role) => {
    try {
      const payload = toBackendRole(role);

      if (editingRole) {
        await axios.put(`${baseUrl.updateRole}/${editingRole.id}`, payload, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        toast.success('Department updated successfully');
      } else {
        await axios.post(baseUrl.addRole, payload, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        toast.success('Department created successfully');
      }

      refreshAfterMutation();
    } catch (err) {
      console.error('Failed to save role:', err);
      toast.error('Failed to save role');
    } finally {
      setIsFormOpen(false);
      setEditingRole(null);
    }
  };

  const handleDeleteClick = (role: Role) => {
    setRoleToDelete(role);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (!roleToDelete) return;

    try {
      await axios.delete(`${baseUrl.deleteRole}/${roleToDelete.id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      refreshAfterMutation();
      toast.success('Department deleted successfully');
      setShowDeleteDialog(false);
      setRoleToDelete(null);
    } catch (err) {
      console.error('Failed to delete role:', err);
      toast.error('Failed to delete department');
    }
  };

  const canCreate = !!setupPermissions?.create;
  const canUpdate = !!setupPermissions?.update;
  const canDelete = !!setupPermissions?.delete;

  const canEditRole = (_row: Role) => true;

  const canDeleteRole = (row: Role) => {
    const name = row.roleName?.toLowerCase();
    if (name === 'admin' || name === 'sales') return false;
    return true;
  };

  // KPI calculations
  const totalRolesCount = rolesData.length;
  const adminRolesCount = rolesData.filter(
    (r) => r.roleName?.toLowerCase() === 'admin'
  ).length;
  const customRolesCount = rolesData.filter(
    (r) => r.roleName?.toLowerCase() !== 'admin' && r.roleName?.toLowerCase() !== 'sales'
  ).length;

  return (
    <>
      <div className={`${fullHeight ? 'h-[calc(100vh-112px)] md:h-[calc(100vh-128px)] flex flex-col' : 'space-y-6'} animate-in fade-in slide-in-from-bottom-4 duration-500`}>
        {/* Modern DataTable */}
        <DataTable
          fullHeight={fullHeight}
          data={rolesData}
          columns={columns}
          title="Departments & Permissions"
          subtitle=""
          searchable={true}
          pagination={true}
          currentPage={currentPage}
          totalPages={totalPages}
          totalRecords={totalRecords}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          loading={isLoading}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          onSearch={(value) => {
            setSearchTerm(value);
            setCurrentPage(1);
          }}
          onEdit={canUpdate ? handleEdit : undefined}
          onDelete={canDelete ? handleDeleteClick : undefined}
          canEdit={canEditRole}
          canDelete={canDeleteRole}
          actions={true}
          addButton={
            canCreate
              ? {
                label: 'Add Department',
                onClick: handleAdd,
              }
              : undefined
          }
        />
      </div>

      {/* Delete Confirmation Dialog */}
      <DeleteDialog
        isOpen={showDeleteDialog}
        onClose={() => {
          setShowDeleteDialog(false);
          setRoleToDelete(null);
        }}
        title="Delete Department"
        size="md"
        footer={
          <>
            <button
              onClick={() => {
                setShowDeleteDialog(false);
                setRoleToDelete(null);
              }}
              className="rounded-xl cursor-pointer border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmDelete}
              className="rounded-xl cursor-pointer bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 shadow-sm transition-colors"
            >
              Delete Department
            </button>
          </>
        }
      >
        <div className="py-4">
          <p className="text-gray-700 text-sm leading-relaxed">
            Are you sure you want to delete the department{' '}
            <strong className="text-gray-900 font-bold">"{roleToDelete?.roleName}"</strong>?
            This will permanently remove this role and its assigned permission matrix from the system.
          </p>
        </div>
      </DeleteDialog>

      {/* Modern Role Form Dialog */}
      <RoleForm
        key={isFormOpen ? (editingRole ? `edit-${editingRole.id}` : 'add') : 'closed'}
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingRole(null);
        }}
        onSubmit={handleSubmit}
        initialData={editingRole}
      />
    </>
  );
}

export default function Roles() {
  return <RolesContent />;
}
