'use client';

import { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import DataTable, { Column } from '@/components/DataTable';
import DeleteDialog from '@/components/DeleteDialog';
import InvoiceDialog from '@/components/invoice/InvoiceDialog';
import {
  InvoiceRecord,
  formatDisplayDate,
  formatIndianCurrency,
} from '@/components/invoice/invoiceUtils';
import { baseUrl, getAuthToken } from '@/config';
import { toast } from '@/utills/toast';
import { Download, Loader2 } from 'lucide-react';

function useDebounce<T>(value: T, delay = 500): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

export default function InvoicePage() {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);

  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<InvoiceRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const fetchInvoices = useCallback(async () => {
    setIsLoading(true);
    try {
      const token = getAuthToken();
      const res = await axios.get(baseUrl.invoice, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        params: {
          search: debouncedSearch || undefined,
          page: currentPage,
          limit: pageSize,
        },
      });
      setInvoices(res.data?.data || []);
      setTotalRecords(res.data?.pagination?.totalRecords || 0);
      setTotalPages(res.data?.pagination?.totalPages || 1);
    } catch (err: any) {
      console.error('Failed to load invoices', err);
      toast.error(err?.response?.data?.message || 'Failed to load invoices');
      setInvoices([]);
      setTotalRecords(0);
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, currentPage, pageSize]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleOpenCreate = () => {
    setSelectedInvoice(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (row: InvoiceRecord) => {
    setSelectedInvoice(row);
    setIsDialogOpen(true);
  };

  const handleDeleteClick = (row: InvoiceRecord) => {
    setInvoiceToDelete(row);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (!invoiceToDelete) return;
    setDeleting(true);
    try {
      const token = getAuthToken();
      await axios.delete(`${baseUrl.invoice}/${invoiceToDelete._id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      toast.success('Invoice deleted successfully');
      setShowDeleteDialog(false);
      setInvoiceToDelete(null);
      fetchInvoices();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete invoice');
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadPdf = async (row: InvoiceRecord) => {
    if (!row?._id) {
      toast.error('Invoice record not found');
      return;
    }
    if (downloadingId === row._id) return;

    setDownloadingId(row._id);
    const toastId = toast.loading(`Generating PDF for ${row.invoiceNo || 'Invoice'}...`);
    try {
      const token = getAuthToken();
      const invoiceEndpoint = baseUrl.invoice || `${baseUrl.getBaseUrl}invoice`;
      const response = await axios.get(`${invoiceEndpoint}/${row._id}/pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      const safeName = String(row.invoiceNo || 'invoice').replace(/[^a-zA-Z0-9_-]/g, '_');
      link.download = `Invoice_${safeName}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);

      toast.update(toastId, {
        render: `Downloaded Invoice_${safeName}.pdf`,
        type: 'success',
        isLoading: false,
        autoClose: 3000,
      });
    } catch (err: any) {
      console.error('Failed to download invoice PDF', err);
      toast.update(toastId, {
        render: err?.response?.data?.message || 'Failed to generate invoice PDF',
        type: 'error',
        isLoading: false,
        autoClose: 4000,
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const columns: Column<InvoiceRecord>[] = [
    {
      key: 'invoiceNo',
      label: 'INVOICE NO.',
      render: (val) => (
        <span className="inline-flex items-center rounded-md bg-[#502486]/10 px-2.5 py-1 text-xs font-bold text-[#502486]">
          {val}
        </span>
      ),
    },
    {
      key: 'invoiceDate',
      label: 'DATE',
      render: (val) => <span className="text-sm text-gray-700">{formatDisplayDate(val)}</span>,
    },
    {
      key: 'billingAddress',
      label: 'BILLING ADDRESS',
      render: (val) => (
        <div className="max-w-[260px] truncate text-sm text-gray-800" title={val || ''}>
          {val || '-'}
        </div>
      ),
    },
    {
      key: 'items',
      label: 'ITEMS',
      render: (_, row) => (
        <div className="max-w-[220px]">
          <div className="truncate text-sm font-medium text-gray-800">
            {row.items?.[0]?.itemName || '-'}
          </div>
          <div className="text-xs text-gray-500">
            {row.items?.length || 0} {(row.items?.length || 0) === 1 ? 'item' : 'items'}
          </div>
        </div>
      ),
    },
    {
      key: 'totalBeforeTax',
      label: 'TAXABLE (₹)',
      render: (val) => (
        <span className="font-medium text-gray-800">₹ {formatIndianCurrency(val)}</span>
      ),
    },
    {
      key: 'totalCgst',
      label: 'GST (₹)',
      render: (_, row) => (
        <span className="text-gray-700">
          ₹ {formatIndianCurrency((row.totalCgst || 0) + (row.totalSgst || 0))}
        </span>
      ),
    },
    {
      key: 'grandTotal',
      label: 'GRAND TOTAL (₹)',
      render: (val) => (
        <span className="font-bold text-[#502486]">₹ {formatIndianCurrency(val)}</span>
      ),
    },
  ];

  return (
    <div className="h-[calc(100vh-112px)] md:h-[calc(100vh-128px)] flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
      <DataTable
        fullHeight
        data={invoices}
        columns={columns}
        searchable
        searchValue={search}
        pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalRecords={totalRecords}
        pageSize={pageSize}
        loading={isLoading}
        onSearch={(v) => {
          setSearch(v);
          setCurrentPage(1);
        }}
        onPageChange={setCurrentPage}
        onPageSizeChange={(s) => {
          setPageSize(s);
          setCurrentPage(1);
        }}
        addButton={{
          label: 'Create Invoice',
          onClick: handleOpenCreate,
        }}
        onEdit={handleEdit}
        onDelete={handleDeleteClick}
        extraActions={[
          {
            label: '',
            color: 'purple',
            icon: <Download className="h-3.5 w-3.5" />,
            onClick: (row) => handleDownloadPdf(row),
          },
        ]}
      />

      <InvoiceDialog
        isOpen={isDialogOpen}
        onClose={() => {
          setIsDialogOpen(false);
          setSelectedInvoice(null);
        }}
        initialData={selectedInvoice}
        onSaved={fetchInvoices}
      />

      <DeleteDialog
        isOpen={showDeleteDialog}
        onClose={() => {
          setShowDeleteDialog(false);
          setInvoiceToDelete(null);
        }}
        title="Delete Invoice"
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setShowDeleteDialog(false);
                setInvoiceToDelete(null);
              }}
              disabled={deleting}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete
            </button>
          </>
        }
      >
        <p className="text-sm text-gray-600">
          Are you sure you want to delete invoice{' '}
          <span className="font-bold text-gray-900">{invoiceToDelete?.invoiceNo}</span>? This
          action cannot be undone.
        </p>
      </DeleteDialog>
    </div>
  );
}
