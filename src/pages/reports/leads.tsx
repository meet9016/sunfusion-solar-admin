import { useEffect, useState } from 'react';
import DataTable, { Column } from '@/components/DataTable';
import axios from 'axios';
import { baseUrl, getAuthToken } from '@/config';
import { FileText, Download, Filter, Users } from 'lucide-react';
import FormSelect from '@/components/ui/FormSelect';
import DateRangePicker from '@/components/ui/DateRangePicker';

type LeadType = {
  _id: string;
  fullName: string;
  contact: string;
  kwRequirement: string;
  leadStatus: string;
  assignedTo: string;
  createdAt: string;
};

export default function LeadReportPage() {
  const [data, setData] = useState<LeadType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [statusId, setStatusId] = useState('');
  const [staffId, setStaffId] = useState('');
  
  const [statuses, setStatuses] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);

  const token = typeof window !== 'undefined' ? getAuthToken() : null;
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined;

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [statusRes, staffRes] = await Promise.all([
          axios.get(`${baseUrl.leadStatuses}?limit=100`, { headers }),
          axios.get(`${baseUrl.getAllUsers}?limit=100`, { headers })
        ]);
        setStatuses(statusRes.data?.data || []);
        setStaff(staffRes.data?.data || []);
      } catch (err) {}
    };
    if (token) fetchOptions();
  }, [token]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const params: any = { limit: 1000 };
      
      const res = await axios.get(baseUrl.getAllLeads, { headers, params });
      let rawData = (res.data?.data || res.data?.leads) ?? [];
      
      rawData.sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      
      let filteredItems = rawData;

      if (fromDate || toDate) {
        const start = fromDate ? new Date(fromDate).getTime() : 0;
        const end = toDate ? new Date(toDate).setHours(23, 59, 59, 999) : Infinity;
        filteredItems = filteredItems.filter((i: any) => {
          if (!i.createdAt) return false;
          const time = new Date(i.createdAt).getTime();
          return time >= start && time <= end;
        });
      }
      
      if (statusId) {
        filteredItems = filteredItems.filter((i: any) => i.leadStatus?._id === statusId);
      }
      
      if (staffId) {
        filteredItems = filteredItems.filter((i: any) => i.assignedTo?._id === staffId);
      }

      const items: LeadType[] = filteredItems.map((i: any) => ({
        _id: i._id,
        fullName: i.fullName || '-',
        contact: i.contact || i.phone || '-',
        kwRequirement: i.kwRequirement || '-',
        leadStatus: i.leadStatus?.name || '-',
        assignedTo: i.assignedTo?.fullName || '-',
        createdAt: i.createdAt ? new Date(i.createdAt).toLocaleDateString('en-IN') : '-',
      }));
      
      setData(items);
    } catch (err) {
      console.error('Failed to load lead report', err);
      setData([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [fromDate, toDate, statusId, staffId]);

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const params: any = {};
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      if (statusId) params.status = statusId;
      if (staffId) params.staff = staffId;

      const res = await axios.get(baseUrl.exportLeads, {
        headers,
        params,
        responseType: 'blob',
      });

      if (res.data.type === 'application/json') {
        const text = await res.data.text();
        const errorData = JSON.parse(text);
        throw new Error(errorData.message || 'Error generating export');
      }

      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `lead_report_${Date.now()}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('Export failed:', err);
      alert('Export failed: ' + (err.message || 'Please try again.'));
    } finally {
      setIsExporting(false);
    }
  };

  const columns: Column<LeadType>[] = [
    { label: 'Full Name', key: 'fullName' },
    { label: 'Contact', key: 'contact' },
    { label: 'KW Requirement', key: 'kwRequirement' },
    { label: 'Status', key: 'leadStatus' },
    { label: 'Date', key: 'createdAt' },
    { label: 'Assigned To', key: 'assignedTo' },
  ];

  const clearFilters = () => {
    setFromDate('');
    setToDate('');
    setStatusId('');
    setStaffId('');
    setIsFilterOpen(false);
  };

  const hasActiveFilters = !!(fromDate || toDate || statusId || staffId);

  const leadReportActions = (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <button
        type="button"
        onClick={() => setIsFilterOpen(!isFilterOpen)}
        className={`flex items-center gap-2 px-3.5 h-10 rounded-md text-xs md:text-sm font-medium transition-all cursor-pointer border ${
          isFilterOpen || hasActiveFilters
            ? 'bg-gray-100 text-gray-800 border-gray-300'
            : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
        }`}
      >
        <Filter className="h-4 w-4" />
        <span>Filters</span>
        {hasActiveFilters && (
          <span className="h-2 w-2 bg-[#502486] rounded-full"></span>
        )}
      </button>

      <button
        type="button"
        onClick={handleExport}
        disabled={isExporting || data.length === 0}
        className="flex items-center justify-center gap-2 h-10 px-4 rounded-md bg-[#502486] text-white hover:bg-[#3e1b69] transition-colors font-medium text-sm shadow-sm cursor-pointer disabled:opacity-50 whitespace-nowrap"
      >
        <Download size={16} />
        <span>{isExporting ? 'Exporting...' : 'Export to Excel'}</span>
      </button>
    </div>
  );

  const filterDrawerContent = (
    <div
      className={`grid transition-all duration-300 ease-in-out ${
        isFilterOpen
          ? 'grid-rows-[1fr] opacity-100 mt-4 pt-4 border-t border-gray-100'
          : 'grid-rows-[0fr] opacity-0 overflow-hidden'
      }`}
    >
      <div className="overflow-hidden">
        <div className="flex flex-col sm:flex-row items-end gap-4">
          <div className="flex-[2] w-full">
            <DateRangePicker
              fromDate={fromDate}
              toDate={toDate}
              onFromDateChange={setFromDate}
              onToDateChange={setToDate}
              onReset={() => {
                setFromDate('');
                setToDate('');
              }}
              labelType="top"
            />
          </div>
          <div className="flex-1 w-full">
            <FormSelect
              label="Lead Status"
              name="statusId"
              value={statusId}
              onChange={(e) => setStatusId(e)}
              options={statuses.map((s) => ({ value: s._id, label: s.name }))}
              placeholder="All Statuses"
            />
          </div>
          <div className="flex-1 w-full">
            <FormSelect
              label="Assigned To"
              name="staffId"
              value={staffId}
              onChange={(e) => setStaffId(e)}
              options={staff.map((s) => ({ value: s._id, label: s.fullName }))}
              placeholder="All Staff"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={clearFilters}
              className="px-4 py-2 h-10 rounded-md border border-slate-300 bg-white text-gray-700 font-medium hover:bg-slate-50 transition-colors cursor-pointer text-sm whitespace-nowrap"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setIsFilterOpen(false)}
              className="px-4 py-2 h-10 rounded-md bg-blue-50 text-secondary font-bold hover:bg-blue-100 transition-colors cursor-pointer text-sm whitespace-nowrap"
            >
              Collapse
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-[calc(100vh-112px)] md:h-[calc(100vh-128px)] flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
      <DataTable
        fullHeight={true}
        columns={columns}
        data={data}
        loading={isLoading}
        searchable={true}
        pagination={true}
        headerActions={leadReportActions}
        belowHeaderContent={filterDrawerContent}
      />
    </div>
  );
}
