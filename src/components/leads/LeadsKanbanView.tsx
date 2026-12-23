// components/leads/LeadsKanbanView.tsx
// Professional Kanban board with Board / Lost / Won sub-views + drag-and-drop

import { useState, useCallback, useEffect, useMemo } from 'react';
import axios from 'axios';
import toast from '@/utills/toast';
import { baseUrl, getAuthToken } from '@/config';
import { ApiLead, ApiUser } from './types';
import {
  RefreshCw,
  Plus,
  FileText,
  Calendar,
  X,
  Kanban,
  CheckCircle2,
  XCircle,
  Inbox,
  Award,
  Package
} from 'lucide-react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import DataTable, { Column } from '@/components/DataTable';
import KanbanCard from './KanbanCard';
import ProjectDetailDrawer from './ProjectDetailDrawer';
import PaymentModal from './PaymentModal';
import LeadDocumentsModal from './LeadDocumentsModal';
import LeadAssignStockDialog from './LeadAssignStockDialog';
import FollowUpNoteCell, { getLatestFollowUpNote } from './FollowUpNoteCell';
import FormInput from '@/components/ui/Input';

type PaginationData = {
  currentPage: number;
  rowsPerPage: number;
  totalPages: number;
  totalItems: number;
  handlePageChange: (page: number) => void;
  handleRowsPerPageChange: (rows: number) => void;
};

interface Props {
  leads: ApiLead[];
  lostLeads: ApiLead[];
  wonLeads: ApiLead[];
  statuses: any[];
  staffMembers?: any[];
  onEdit?: (lead: ApiLead) => void;
  onView?: (lead: ApiLead) => void;
  onRefresh: () => void;
  counts?: Record<string, number>;
  permissions?: {
    create: boolean;
    update: boolean;
    delete: boolean;
    readAll?: boolean;
    readOwn?: boolean;
    assign?: boolean;
    transfer?: boolean;
    convert?: boolean;
  };
  scope?: 'all' | 'my';
  filters: {
    search: string;
    status: string;
    staff: string;
    source: string;
    from?: Date | null;
    to?: Date | null;
  };
  lostPagination?: PaginationData;
  wonPagination?: PaginationData;
  onSubViewChange?: (view: SubView) => void;
  refreshKey?: number;
  currentUser?: ApiUser | null;
  isAdmin?: boolean;
  onSearch?: (value: string) => void;
  loading?: boolean;
}

type SubView = 'board' | 'lost' | 'won';

// Clean, professional stage color indicator
const getStageColor = (title: string, index: number) => {
  const t = title.toLowerCase();
  if (t.includes('new') || t.includes('inquiry')) return { dot: 'bg-sky-500', bar: 'bg-sky-500' };
  if (t.includes('schedule') || t.includes('shedule')) return { dot: 'bg-amber-500', bar: 'bg-amber-500' };
  if (t.includes('visit') && (t.includes('done') || t.includes('complete'))) return { dot: 'bg-emerald-500', bar: 'bg-emerald-500' };
  if (t.includes('quot') || t.includes('proposal')) return { dot: 'bg-indigo-500', bar: 'bg-indigo-500' };
  if (t.includes('follow') || t.includes('discuss') || t.includes('negotiat')) return { dot: 'bg-[#502486]', bar: 'bg-[#502486]' };
  if (t.includes('won')) return { dot: 'bg-emerald-600', bar: 'bg-emerald-600' };
  if (t.includes('lost')) return { dot: 'bg-rose-500', bar: 'bg-rose-500' };

  const fallbacks = [
    { dot: 'bg-[#502486]', bar: 'bg-[#502486]' },
    { dot: 'bg-sky-500', bar: 'bg-sky-500' },
    { dot: 'bg-amber-500', bar: 'bg-amber-500' },
    { dot: 'bg-emerald-500', bar: 'bg-emerald-500' },
    { dot: 'bg-indigo-500', bar: 'bg-indigo-500' },
  ];
  return fallbacks[index % fallbacks.length];
};

export default function LeadsKanbanView({
  leads,
  lostLeads,
  wonLeads,
  statuses,
  staffMembers,
  onEdit,
  onView,
  onRefresh,
  counts,
  permissions,
  scope = 'all',
  filters,
  lostPagination,
  wonPagination,
  onSubViewChange,
  refreshKey = 0,
  currentUser,
  isAdmin,
  onSearch,
  loading = false,
}: Props) {
  const [subView, setSubView] = useState<SubView>('board');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);
  const [justDroppedId, setJustDroppedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [projectDetailLead, setProjectDetailLead] = useState<ApiLead | null>(null);
  const [paymentLead, setPaymentLead] = useState<ApiLead | null>(null);
  const [documentLead, setDocumentLead] = useState<ApiLead | null>(null);
  const [stockLead, setStockLead] = useState<ApiLead | null>(null);

  // Custom Modal for Mark Lost
  const [lostModalLeadId, setLostModalLeadId] = useState<string | null>(null);
  const [lostModalData, setLostModalData] = useState({ reason: '', date: '' });
  const [pendingStatusId, setPendingStatusId] = useState<string | null>(null);
  const [pendingSourceStatusId, setPendingSourceStatusId] = useState<string | null>(null);

  // Custom Modal for Visit Schedule
  const [visitScheduleLeadId, setVisitScheduleLeadId] = useState<string | null>(null);
  const [visitScheduleDate, setVisitScheduleDate] = useState<string>('');
  const [visitScheduleNote, setVisitScheduleNote] = useState<string>('');

  const canEditLead = (lead: ApiLead) => {
    if (isAdmin) return true;
    if (!permissions?.update) return false;
    if (permissions.readAll) return true;
    if (permissions.readOwn) {
      const userId = currentUser?._id;
      if (!userId) return false;
      const assignedId =
        typeof lead?.assignedTo === 'object'
          ? lead?.assignedTo?._id
          : lead?.assignedTo;
      const createdById =
        typeof lead?.createdBy === 'object'
          ? lead?.createdBy?._id
          : lead?.createdBy;
      return (
        String(assignedId) === String(userId) ||
        String(createdById) === String(userId)
      );
    }
    return false;
  };

  // Board state
  const [boardLeads, setBoardLeads] = useState<Record<string, ApiLead[]>>({});
  const [columnLoading, setColumnLoading] = useState<Record<string, boolean>>({});
  const [pageMap, setPageMap] = useState<Record<string, number>>({});
  const [hasMoreMap, setHasMoreMap] = useState<Record<string, boolean>>({});
  const [loadingMoreMap, setLoadingMoreMap] = useState<Record<string, boolean>>({});
  const [columnCounts, setColumnCounts] = useState<Record<string, number>>({});

  const [kanbanVisibleStatusNames, setKanbanVisibleStatusNames] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('kanbanVisibleStatusNames');
      if (stored) {
        const parsed = JSON.parse(stored);
        setKanbanVisibleStatusNames(Array.isArray(parsed) ? parsed : []);
      }
    } catch {
      setKanbanVisibleStatusNames([]);
    }
  }, []);

  const token = () => getAuthToken();

  const handleSubViewChange = (v: SubView) => {
    setSubView(v);
    onSubViewChange?.(v);
  };

  // Fetch leads for a specific status
  const fetchStatusLeads = useCallback(
    async (statusId: string, page = 1, isLoadMore = false, isSilent = false) => {
      if (isLoadMore) {
        setLoadingMoreMap((p) => ({ ...p, [statusId]: true }));
      } else if (!isSilent) {
        setColumnLoading((p) => ({ ...p, [statusId]: true }));
      }

      try {
        const res = await axios.get(baseUrl.getKanbanStatusLeads, {
          headers: { Authorization: `Bearer ${token()}` },
          params: {
            statusId,
            page,
            limit: 10,
            my: scope === 'my' || undefined,
            search: filters.search || undefined,
            source: filters.source || undefined,
            staff: filters.staff || undefined,
            from: filters.from || undefined,
            to: filters.to || undefined,
          },
        });

        const newData: ApiLead[] = res.data?.data || [];
        const pagination = res.data?.pagination || {};

        setBoardLeads((prev) => ({
          ...prev,
          [statusId]: isLoadMore
            ? [...(prev[statusId] || []), ...newData]
            : newData,
        }));

        const totalRecords =
          pagination.totalRecords ??
          pagination.total ??
          pagination.count ??
          (isLoadMore ? columnCounts[statusId] || 0 : newData.length);
        setColumnCounts((prev) => ({ ...prev, [statusId]: totalRecords }));

        setPageMap((prev) => ({ ...prev, [statusId]: page }));
        setHasMoreMap((prev) => ({
          ...prev,
          [statusId]: page < (pagination.totalPages || 1),
        }));
      } catch (error) {
        console.error(`Failed to fetch leads for status ${statusId}:`, error);
      } finally {
        setColumnLoading((p) => ({ ...p, [statusId]: false }));
        setLoadingMoreMap((p) => ({ ...p, [statusId]: false }));
      }
    },
    [scope, filters]
  );

  // Initial fetch and re-fetch on filter/scope/refreshKey change
  useEffect(() => {
    if (subView !== 'board') return;
    statuses.forEach((s) => {
      const isVisible =
        kanbanVisibleStatusNames.length === 0 ||
        kanbanVisibleStatusNames.includes(s.name);
      const isFiltered = filters.status
        ? filters.status.split(',').includes(s._id)
        : true;
      if (isVisible && isFiltered) {
        fetchStatusLeads(s._id, 1);
      }
    });
  }, [
    subView,
    statuses,
    kanbanVisibleStatusNames,
    scope,
    filters,
    fetchStatusLeads,
    refreshKey,
  ]);

  const loadMore = useCallback(
    async (statusId: string) => {
      if (loadingMoreMap[statusId] || hasMoreMap[statusId] === false) return;
      const nextPage = (pageMap[statusId] || 1) + 1;
      fetchStatusLeads(statusId, nextPage, true);
    },
    [loadingMoreMap, hasMoreMap, pageMap, fetchStatusLeads]
  );

  const handleDrop = async (newStatusId: string) => {
    setDragOverColumnId(null);
    if (!draggingId) return;

    let sourceStatusId = '';
    let draggingLead: ApiLead | null = null;
    const entries = Object.entries(boardLeads);
    for (let i = 0; i < entries.length; i++) {
      const [sId, leadsArr] = entries[i];
      const found = leadsArr.find((l) => l._id === draggingId);
      if (found) {
        sourceStatusId = sId;
        draggingLead = found;
        break;
      }
    }

    if (
      !draggingLead ||
      !canEditLead(draggingLead) ||
      sourceStatusId === newStatusId ||
      !sourceStatusId
    ) {
      setDraggingId(null);
      return;
    }

    const targetStatus = statuses.find((s) => s._id === newStatusId);
    if (!targetStatus) return;

    const targetNameLower = targetStatus.name.toLowerCase();

    // 1. Visit Done Validation
    if (
      targetNameLower === 'visit complete' ||
      targetNameLower === 'visit done'
    ) {
      if (!draggingLead.isVisitCompleted) {
        toast.error('Visit must be completed before moving to Visit Done status.');
        setDraggingId(null);
        return;
      }
    }

    // 2. Lost Status: Prompt for lost reason
    if (targetNameLower.includes('lost')) {
      setPendingSourceStatusId(sourceStatusId);
      setPendingStatusId(newStatusId);
      setLostModalData({
        reason: '',
        date: new Date().toISOString().split('T')[0],
      });
      setLostModalLeadId(draggingId);
      setDraggingId(null);
      return;
    }

    // 3. Visit Scheduled Status: Prompt for visit date if not done
    if (
      (targetNameLower.includes('visit schedule') ||
        targetNameLower.includes('visit shedule')) &&
      !draggingLead.isVisitCompleted
    ) {
      setPendingSourceStatusId(sourceStatusId);
      setPendingStatusId(newStatusId);
      setVisitScheduleDate(new Date().toISOString().split('T')[0]);
      setVisitScheduleLeadId(draggingId);
      setDraggingId(null);
      return;
    }

    const currentDropId = draggingId;
    setDraggingId(null);
    setUpdatingId(currentDropId);
    setJustDroppedId(currentDropId);
    setTimeout(() => {
      setJustDroppedId((id) => (id === currentDropId ? null : id));
    }, 1500);

    // Optimistic UI update
    setBoardLeads((prev) => {
      const next = { ...prev };
      const sourceLeads = [...(next[sourceStatusId] || [])];
      const leadIndex = sourceLeads.findIndex((l) => l._id === currentDropId);
      if (leadIndex > -1) {
        const [lead] = sourceLeads.splice(leadIndex, 1);
        next[sourceStatusId] = sourceLeads;
        next[newStatusId] = [lead, ...(next[newStatusId] || [])];
        lead.leadStatus = targetStatus;
      }
      return next;
    });

    try {
      await axios.put(
        `${baseUrl.updateKanbanStatus}/${currentDropId}/kanban-status`,
        { leadStatus: newStatusId },
        { headers: { Authorization: `Bearer ${token()}` } }
      );
      toast.success(`Moved to ${targetStatus.name}`);

      fetchStatusLeads(sourceStatusId, 1, false, true);
      fetchStatusLeads(newStatusId, 1, false, true);
      onRefresh();
    } catch {
      toast.error('Failed to update status');
      fetchStatusLeads(sourceStatusId, 1);
      fetchStatusLeads(newStatusId, 1);
    } finally {
      setUpdatingId(null);
    }
  };

  const statusGroups = statuses
    .map((s) => ({
      id: s._id,
      title: s.name,
      leads: boardLeads[s._id] || [],
      count: columnCounts[s._id] ?? (counts ? counts[s._id] || 0 : 0),
      isLoading: columnLoading[s._id],
    }))
    .filter((group) => {
      if (
        kanbanVisibleStatusNames.length > 0 &&
        !kanbanVisibleStatusNames.includes(group.title)
      )
        return false;
      if (filters.status && !filters.status.split(',').includes(group.id))
        return false;
      return true;
    });

  const removeLeadFromBoard = (id: string) => {
    setBoardLeads((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((statusId) => {
        next[statusId] = next[statusId].filter((l) => l._id !== id);
      });
      return next;
    });
  };

  const markLost = (id: string) => {
    setLostModalData({ reason: '', date: '' });
    setLostModalLeadId(id);
  };

  const confirmMarkLost = async () => {
    if (!lostModalLeadId || !lostModalData.reason || !lostModalData.date) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      const targetLostStatusId =
        pendingStatusId ||
        statuses.find((s) => s.name.toLowerCase().includes('lost'))?._id;

      if (!targetLostStatusId) {
        toast.error('Lost status not found');
        return;
      }

      await axios.put(
        `${baseUrl.updateKanbanStatus}/${lostModalLeadId}/kanban-status`,
        {
          leadStatus: targetLostStatusId,
          removeReason: lostModalData.reason,
          removeDate: lostModalData.date,
        },
        { headers: { Authorization: `Bearer ${token()}` } }
      );

      toast.success('Lead marked as lost');
      removeLeadFromBoard(lostModalLeadId);
      onRefresh();
    } catch {
      toast.error('Failed to mark lead as lost');
    } finally {
      setLostModalLeadId(null);
      setPendingStatusId(null);
      setPendingSourceStatusId(null);
    }
  };

  const confirmVisitSchedule = async () => {
    if (!visitScheduleLeadId || !visitScheduleDate || !visitScheduleNote.trim()) {
      toast.error('Please enter visit date and note');
      return;
    }

    try {
      const targetStatusId =
        pendingStatusId ||
        statuses.find(
          (s) =>
            s.name.toLowerCase().includes('visit schedule') ||
            s.name.toLowerCase().includes('visit shedule')
        )?._id;

      if (!targetStatusId) {
        toast.error('Visit Schedule status not found');
        return;
      }

      await axios.put(
        `${baseUrl.updateKanbanStatus}/${visitScheduleLeadId}/kanban-status`,
        {
          leadStatus: targetStatusId,
          visitDate: visitScheduleDate,
          visitNote: visitScheduleNote,
        },
        { headers: { Authorization: `Bearer ${token()}` } }
      );

      toast.success('Visit scheduled successfully');
      if (pendingSourceStatusId) fetchStatusLeads(pendingSourceStatusId, 1, false, true);
      fetchStatusLeads(targetStatusId, 1, false, true);
      onRefresh();
    } catch {
      toast.error('Failed to schedule visit');
    } finally {
      setVisitScheduleLeadId(null);
      setVisitScheduleDate('');
      setVisitScheduleNote('');
      setPendingStatusId(null);
      setPendingSourceStatusId(null);
    }
  };

  const markWon = async (id: string) => {
    try {
      const wonStatus = statuses.find((s) => s.name.toLowerCase() === 'won');
      if (!wonStatus) {
        toast.error('Won status not found');
        return;
      }
      await axios.put(
        `${baseUrl.updateKanbanStatus}/${id}/kanban-status`,
        { leadStatus: wonStatus._id },
        { headers: { Authorization: `Bearer ${token()}` } }
      );
      toast.success('Lead marked as won');
      removeLeadFromBoard(id);
      onRefresh();
    } catch {
      toast.error('Failed to mark lead as won');
    }
  };

  const reactivate = async (id: string) => {
    try {
      const newStatus =
        statuses.find((s) => s.name.toLowerCase() === 'new') || statuses[0];
      if (!newStatus) return;
      await axios.put(
        `${baseUrl.updateKanbanStatus}/${id}/kanban-status`,
        { leadStatus: newStatus._id },
        { headers: { Authorization: `Bearer ${token()}` } }
      );
      toast.success('Lead reactivated');
      onRefresh();
    } catch {
      toast.error('Failed to reactivate lead');
    }
  };

  const createSerialColumn = (paginationData?: PaginationData): Column<ApiLead> => ({
    key: 'srNo',
    label: 'NO.',
    className: 'w-14 text-center',
    render: (_, row, index = 0) => {
      const page = paginationData?.currentPage ?? 1;
      const size = paginationData?.rowsPerPage ?? 10;
      const displayNum = row.leadNumber ?? (page - 1) * size + index + 1;
      return (
        <span className="inline-flex items-center justify-center font-semibold text-slate-700 text-xs">
          {displayNum}
        </span>
      );
    },
  });

  // Lost leads columns
  const lostLeadsColumns: Column<ApiLead>[] = [
    createSerialColumn(lostPagination),
    {
      key: 'fullName',
      label: 'NAME',
      render: (v, row) => (
        <span
          className="font-semibold text-slate-900 cursor-pointer hover:text-[#502486]"
          onClick={() => onView?.(row)}
        >
          {v}
        </span>
      ),
    },
    { key: 'contact', label: 'CONTACT', render: (v) => <span className="text-slate-700 font-medium">{v || '-'}</span> },
    {
      key: 'removeReason',
      label: 'LOST REASON',
      render: (v) => <span className="text-sm font-medium text-rose-600">{v || '-'}</span>,
    },
    {
      key: 'removeDate',
      label: 'LOST DATE',
      render: (v) => (
        <span className="text-sm text-slate-500">
          {v ? new Date(v).toLocaleDateString() : '-'}
        </span>
      ),
    },
    {
      key: 'assignedTo',
      label: 'ASSIGNED TO',
      render: (v) => (
        <span className="text-sm font-medium text-slate-700">
          {typeof v === 'object' ? v?.fullName : '-'}
        </span>
      ),
    },
    {
      key: 'followUpNote',
      label: 'NOTE',
      className: 'max-w-[200px]',
      render: (_v, row) => <FollowUpNoteCell note={getLatestFollowUpNote(row)} />,
    },
  ];

  // Won leads columns
  const wonLeadsColumns: Column<ApiLead>[] = [
    createSerialColumn(wonPagination),
    {
      key: 'fullName',
      label: 'NAME',
      render: (v, row) => (
        <span
          className="font-semibold text-slate-900 cursor-pointer hover:text-[#502486]"
          onClick={() => onView?.(row)}
        >
          {v}
        </span>
      ),
    },
    { key: 'contact', label: 'CONTACT', render: (v) => <span className="text-slate-700 font-medium">{v || '-'}</span> },
    {
      key: 'assignedTo',
      label: 'ASSIGNED TO',
      render: (v) => (
        <span className="text-sm font-medium text-slate-700">
          {typeof v === 'object' ? v?.fullName : '-'}
        </span>
      ),
    },
    {
      key: 'followUpNote',
      label: 'NOTE',
      className: 'max-w-[200px]',
      render: (_v, row) => <FollowUpNoteCell note={getLatestFollowUpNote(row)} />,
    },
    {
      key: 'docs',
      label: 'DOCS',
      render: (_v, row) => {
        const roleName = currentUser?.role?.roleName?.toLowerCase() || '';
        const isDocDept =
          currentUser?.department?.toLowerCase().includes('document') ||
          roleName.includes('document');
        const isAdm = roleName.includes('admin');
        return isDocDept || isAdm ? (
          <button
            onClick={() => setDocumentLead(row)}
            className="p-1.5 text-[#502486] hover:bg-[#502486]/10 rounded-md transition-colors cursor-pointer"
            title="View Documents"
          >
            <FileText className="w-4 h-4" />
          </button>
        ) : (
          <span className="text-slate-400">-</span>
        );
      },
    },
  ];

  const totalBoardLeads = useMemo(
    () => statusGroups.reduce((acc, g) => acc + (g.count || 0), 0),
    [statusGroups]
  );

  const lostStatusGrp = statusGroups.find(
    (g) => g.title.toLowerCase() === 'lost' || g.title.toLowerCase() === 'lost leads'
  );
  const wonStatusGrp = statusGroups.find(
    (g) => g.title.toLowerCase() === 'won' || g.title.toLowerCase() === 'won leads'
  );
  const lostCount =
    lostPagination?.totalItems ||
    lostLeads.length ||
    Math.max(lostStatusGrp?.count || 0, lostStatusGrp?.leads?.length || 0);
  const wonCount =
    wonPagination?.totalItems ||
    wonLeads.length ||
    Math.max(wonStatusGrp?.count || 0, wonStatusGrp?.leads?.length || 0);

  return (
    <div className="flex h-full flex-col gap-3.5">
      {/* â”€â”€ Top Bar: Segmented Switcher & Pipeline Stats â”€â”€ */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Clean Segmented Tabs */}
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 shadow-2xs">
          <button
            type="button"
            onClick={() => handleSubViewChange('board')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${subView === 'board'
              ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <Kanban className="h-3.5 w-3.5 text-[#502486]" />
            <span>Active Board</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
              {totalBoardLeads}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSubViewChange('won')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${subView === 'won'
              ? 'bg-white text-emerald-800 shadow-xs border border-emerald-200'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <Award className="h-3.5 w-3.5 text-emerald-600" />
            <span>Won Deals</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              {wonCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSubViewChange('lost')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${subView === 'lost'
              ? 'bg-white text-rose-800 shadow-xs border border-rose-200'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <XCircle className="h-3.5 w-3.5 text-rose-600" />
            <span>Lost Leads</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
              {lostCount}
            </span>
          </button>
        </div>

        {/* Clean Pipeline Status Indicator */}
        {subView === 'board' && (
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>
              <strong>{statusGroups.length}</strong> Stages
            </span>
        
            <span>
              <strong>{totalBoardLeads}</strong> Active Opportunities
            </span>
          </div>
        )}
      </div>

      {/* â”€â”€ Main Kanban Columns Board â”€â”€ */}
      {subView === 'board' && (
        <div className="overflow-x-auto w-full pb-3">
          <div className="flex gap-3.5 h-[calc(100vh-270px)] min-w-max p-0.5">
            {statusGroups.map((group, idx) => {
              const theme = getStageColor(group.title, idx);
              const isDragTarget = dragOverColumnId === group.id;

              return (
                <div
                  key={group.id}
                  className={`w-[305px] flex-shrink-0 flex flex-col rounded-xl border transition-all duration-300 ease-out shadow-xs ${isDragTarget
                    ? 'border-[#502486] ring-2 ring-[#502486]/40 bg-purple-50/25 scale-[1.01] shadow-md'
                    : 'border-slate-200/90 bg-slate-100/60'
                    }`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverColumnId !== group.id) {
                      setDragOverColumnId(group.id);
                    }
                  }}
                  onDragLeave={(e) => {
                    const related = e.relatedTarget as Node | null;
                    if (!e.currentTarget.contains(related)) {
                      if (dragOverColumnId === group.id) {
                        setDragOverColumnId(null);
                      }
                    }
                  }}
                  onDrop={() => handleDrop(group.id)}
                >
                  {/* Clean Column Header */}
                  <div className="px-3.5 py-2.5 bg-white border-b border-slate-200/80 rounded-t-xl flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      {/* Crisp Stage Dot */}
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${theme.dot}`} />
                      <h3 className="font-semibold text-slate-800 text-xs sm:text-sm tracking-tight capitalize truncate">
                        {group.title.toLowerCase() === 'visit complete'
                          ? 'Visit Done'
                          : group.title}
                      </h3>
                    </div>

                    {/* Count Pill */}
                    <span className="text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200/70 px-2 py-0.5 rounded-full">
                      {group.count}
                    </span>
                  </div>

                  {/* Top 2px Subtle Stage Line */}
                  <div className={`h-0.5 w-full ${theme.bar}`} />

                  {/* Cards Scroll Container */}
                  <div
                    className="flex-1 overflow-y-auto p-2.5 space-y-2.5 scrollbar-thin scrollbar-thumb-slate-300 scroll-smooth"
                    onScroll={(e) => {
                      const t = e.target as HTMLDivElement;
                      if (
                        Math.ceil(t.scrollTop + t.clientHeight) >=
                        t.scrollHeight - 20
                      ) {
                        loadMore(group.id);
                      }
                    }}
                  >
                    {/* Animated Drop Target Indicator */}
                    {isDragTarget && draggingId && (
                      <div className="rounded-xl border-2 border-dashed border-[#502486] bg-[#502486]/5 py-3.5 px-3 flex items-center justify-center gap-2 text-xs font-semibold text-[#502486] animate-kanban-pulse transition-all shadow-inner">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#502486] opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#502486]"></span>
                        </span>
                        <span>Drop lead here to change stage</span>
                      </div>
                    )}

                    {group.isLoading ? (
                      <div className="flex h-36 flex-col items-center justify-center gap-2">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#502486] border-t-transparent" />
                        <span className="text-xs text-slate-400">Loading...</span>
                      </div>
                    ) : group.leads.length === 0 ? (
                      <div className="flex h-36 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 p-4 text-center">
                        <p className="text-xs font-medium text-slate-400">
                          {filters.search ? 'No matching leads in this stage' : 'No leads in this stage'}
                        </p>
                      </div>
                    ) : (
                      group.leads.map((lead: ApiLead, leadIdx: number) => (
                        <KanbanCard
                          key={lead._id}
                          lead={lead}
                          serialNumber={lead.leadNumber ?? leadIdx + 1}
                          isUpdating={updatingId === lead._id}
                          isDragging={draggingId === lead._id}
                          isJustDropped={justDroppedId === lead._id}
                          onDragStart={
                            canEditLead(lead) &&
                              lead.leadStatus?.name?.toLowerCase() !== 'won' &&
                              !lead.leadStatus?.name?.toLowerCase().includes('lost')
                              ? () => setDraggingId(lead._id)
                              : undefined
                          }
                          onDragEnd={() => {
                            setDraggingId(null);
                            setDragOverColumnId(null);
                          }}
                          onView={() => onView?.(lead)}
                          onEdit={
                            canEditLead(lead) ? () => onEdit?.(lead) : undefined
                          }
                          onMarkLost={
                            canEditLead(lead) &&
                              lead.leadStatus?.name?.toLowerCase() !== 'won' &&
                              !lead.leadStatus?.name?.toLowerCase().includes('lost')
                              ? () => markLost(lead._id)
                              : undefined
                          }
                          onMarkWon={
                            canEditLead(lead) &&
                              lead.leadStatus?.name?.toLowerCase() !== 'won'
                              ? () => markWon(lead._id)
                              : undefined
                          }
                          onReactivate={
                            canEditLead(lead) &&
                              lead.leadStatus?.name?.toLowerCase().includes('lost')
                              ? () => reactivate(lead._id)
                              : undefined
                          }
                          onMarkStock={
                            canEditLead(lead) &&
                              lead.leadStatus?.name?.toLowerCase() === 'won'
                              ? () => setStockLead(lead)
                              : undefined
                          }
                        />
                      ))
                    )}

                    {loadingMoreMap[group.id] && (
                      <div className="flex justify-center py-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#502486] border-t-transparent" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* â”€â”€ Lost Leads Sub-View â”€â”€ */}
      {subView === 'lost' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs w-full">
          <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Lost Leads Archive
              </h2>
              <p className="text-xs text-slate-500">
                Historical record of leads that were dropped or closed as lost
              </p>
            </div>
            <span className="rounded-full bg-slate-100 border border-slate-200 px-3 py-0.5 text-xs font-bold text-slate-700">
              {lostPagination?.totalItems ?? lostLeads.length} Total
            </span>
          </div>
          <DataTable
            data={lostLeads}
            columns={lostLeadsColumns}
            loading={loading}
            pagination
            searchValue={filters.search}
            onSearch={onSearch}
            currentPage={lostPagination?.currentPage ?? 1}
            totalPages={lostPagination?.totalPages ?? 1}
            totalRecords={lostPagination?.totalItems ?? lostLeads.length}
            pageSize={lostPagination?.rowsPerPage ?? 10}
            onPageChange={lostPagination?.handlePageChange}
            onPageSizeChange={lostPagination?.handleRowsPerPageChange}
            actions
            onView={(row) => onView?.(row)}
            onEdit={
              permissions?.update || permissions?.readOwn
                ? (row) => onEdit?.(row)
                : undefined
            }
            canEdit={canEditLead}
            extraActions={
              permissions?.update || permissions?.readOwn
                ? [
                  {
                    label: 'Reactivate',
                    onClick: (row) => reactivate(row._id),
                    icon: <RefreshCw className="h-3.5 w-3.5" />,
                    color: 'orange',
                    show: (row) => canEditLead(row),
                  },
                ]
                : undefined
            }
          />
        </div>
      )}

      {/* â”€â”€ Won Deals Sub-View â”€â”€ */}
      {subView === 'won' && (
        <div className="flex-1 min-h-[calc(100vh-270px)] md:min-h-[calc(100vh-280px)] flex flex-col w-full">
          <DataTable
            fullHeight={true}
            data={wonLeads}
            columns={wonLeadsColumns}
            loading={loading}
            pagination
            searchable
            searchValue={filters.search}
            onSearch={onSearch}
            currentPage={wonPagination?.currentPage ?? 1}
            totalPages={wonPagination?.totalPages ?? 1}
            totalRecords={wonPagination?.totalItems ?? wonLeads.length}
            pageSize={wonPagination?.rowsPerPage ?? 10}
            onPageChange={wonPagination?.handlePageChange}
            onPageSizeChange={wonPagination?.handleRowsPerPageChange}
            actions
            onView={(row) => onView?.(row)}
            onEdit={
              permissions?.update || permissions?.readOwn
                ? (row) => onEdit?.(row)
                : undefined
            }
            canEdit={canEditLead}
            extraActions={
              permissions?.update || permissions?.readOwn
                ? [
                  {
                    label: 'Add',
                    icon: <Plus className="h-3.5 w-3.5" />,
                    color: 'emerald',
                    onClick: (row) => setProjectDetailLead(row),
                    show: (row) => canEditLead(row),
                  },
                  {
                    label: 'Pay',
                    icon: <span className="text-xs font-bold">â‚¹</span>,
                    color: 'emerald',
                    onClick: (row) => setPaymentLead(row),
                    show: (row) => canEditLead(row),
                  },
                  {
                    label: 'Stock',
                    icon: <Package className="h-3.5 w-3.5" />,
                    color: 'blue',
                    onClick: (row) => setStockLead(row),
                    show: (row) => canEditLead(row),
                  },
                ]
                : undefined
            }
          />
        </div>
      )}

      {/* Project Detail Drawer */}
      <ProjectDetailDrawer
        isOpen={!!projectDetailLead}
        lead={projectDetailLead}
        onClose={() => setProjectDetailLead(null)}
        onSaved={() => {
          onRefresh();
          setProjectDetailLead(null);
        }}
      />

      {/* Payment Modal */}
      <PaymentModal
        isOpen={!!paymentLead}
        lead={paymentLead}
        onClose={() => setPaymentLead(null)}
        onPaymentAdded={onRefresh}
      />

      {/* Document Viewer Modal */}
      <LeadDocumentsModal
        isOpen={!!documentLead}
        onClose={() => setDocumentLead(null)}
        lead={documentLead}
      />

      {/* Assign Stock Modal */}
      <LeadAssignStockDialog
        isOpen={!!stockLead}
        lead={stockLead}
        onClose={() => setStockLead(null)}
        onSuccess={onRefresh}
      />

      {/* Mark Lost Modal */}
      {lostModalLeadId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-2xs px-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
            <div className="p-5 text-center text-slate-900 text-lg font-bold border-b border-slate-100">
              Mark Lead as Lost
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5 text-left">
                <label className="text-xs font-semibold text-slate-700">
                  Lost Reason <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Enter reason for losing this opportunity..."
                  value={lostModalData.reason}
                  onChange={(e) =>
                    setLostModalData((p) => ({ ...p, reason: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#502486] focus:border-[#502486]"
                />
              </div>
              <div className="space-y-1.5 text-left">
                <label className="text-xs font-semibold text-slate-700">
                  Lost Date <span className="text-rose-500">*</span>
                </label>
                <DatePicker
                  selected={
                    lostModalData.date ? new Date(lostModalData.date) : null
                  }
                  onChange={(date: Date | null) =>
                    setLostModalData((p) => ({
                      ...p,
                      date: date ? date.toISOString().split('T')[0] : '',
                    }))
                  }
                  placeholderText="dd-mm-yyyy"
                  dateFormat="dd-MM-yyyy"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#502486] focus:border-[#502486]"
                  wrapperClassName="w-full"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setLostModalLeadId(null)}
                className="px-4 py-2 bg-white border border-slate-300 text-slate-700 font-medium text-xs rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmMarkLost}
                disabled={!lostModalData.reason || !lostModalData.date}
                className="px-4 py-2 bg-[#502486] text-white font-medium text-xs rounded-lg hover:bg-[#3e1b69] disabled:opacity-50 transition-colors cursor-pointer"
              >
                Confirm Lost
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Visit Modal */}
      {visitScheduleLeadId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-2xs px-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
            <div className="p-5 text-center text-slate-900 text-lg font-bold border-b border-slate-100">
              Schedule Site Visit
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5 text-left">
                <label className="text-xs font-semibold text-slate-700">
                  Visit Date <span className="text-rose-500">*</span>
                </label>
                <DatePicker
                  selected={
                    visitScheduleDate ? new Date(visitScheduleDate) : null
                  }
                  onChange={(date: Date | null) =>
                    setVisitScheduleDate(
                      date ? date.toISOString().split('T')[0] : ''
                    )
                  }
                  placeholderText="dd-mm-yyyy"
                  dateFormat="dd-MM-yyyy"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#502486] focus:border-[#502486]"
                  wrapperClassName="w-full"
                />
              </div>
              <FormInput
                label="Visit Note / Requirement"
                required
                name="visitScheduleNote"
                as="textarea"
                value={visitScheduleNote}
                onChange={(e) => setVisitScheduleNote(e.target.value)}
                error={
                  !visitScheduleNote.trim() ? 'Note is required' : undefined
                }
                placeholder="Enter site details, survey engineer or instructions..."
                rows={3}
              />
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setVisitScheduleLeadId(null);
                  setVisitScheduleDate('');
                  setVisitScheduleNote('');
                  setPendingStatusId(null);
                }}
                className="px-4 py-2 bg-white border border-slate-300 text-slate-700 font-medium text-xs rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmVisitSchedule}
                disabled={!visitScheduleDate || !visitScheduleNote.trim()}
                className="px-4 py-2 bg-[#502486] text-white font-medium text-xs rounded-lg hover:bg-[#3e1b69] disabled:opacity-50 transition-colors cursor-pointer"
              >
                Schedule Visit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
