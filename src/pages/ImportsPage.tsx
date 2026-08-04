import { useState, useRef, useEffect } from 'react';
import { Download, CloudUpload, FileSpreadsheet, CheckCircle2, Loader2, AlertCircle, RefreshCw, X } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { importsApi, type ImportJobResponse } from '@/api/imports';
import { attachmentsApi } from '@/api/attachments';
import { usePermission } from '@/hooks/usePermission';
import axios from 'axios';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

const MODULES = ['leads', 'customers', 'companies'] as const;
type Module = typeof MODULES[number];

const MODULE_FIELDS: Record<Module, { value: string; label: string }[]> = {
  leads: [
    { value: 'first_name', label: 'First Name' },
    { value: 'last_name', label: 'Last Name' },
    { value: 'email', label: 'Email' },
    { value: 'phone', label: 'Phone' },
    { value: 'company_name', label: 'Company' },
    { value: 'source', label: 'Source' },
    { value: 'status', label: 'Status' },
  ],
  customers: [
    { value: 'first_name', label: 'First Name' },
    { value: 'last_name', label: 'Last Name' },
    { value: 'email', label: 'Email' },
    { value: 'phone', label: 'Phone' },
    { value: 'company_name', label: 'Company' },
  ],
  companies: [
    { value: 'name', label: 'Name' },
    { value: 'industry', label: 'Industry' },
    { value: 'website', label: 'Website' },
    { value: 'phone', label: 'Phone' },
    { value: 'address', label: 'Address' },
  ],
};

const EXAMPLE_CSV_DATA: Record<Module, string> = {
  leads: `First Name,Last Name,Email,Phone,Company,Source,Status
John,Smith,john.smith@acme.com,+1-555-0101,Acme Corp,Website,New
Sarah,Johnson,sarah.j@globex.com,+1-555-0102,Globex Inc,Referral,Contacted
Mike,Brown,mike.b@initech.com,+1-555-0103,Initech,Cold Call,Qualified`,
  customers: `First Name,Last Name,Email,Phone,Company
Alice,Williams,alice.w@company.com,+1-555-0201,Williams Co
Bob,Davis,bob.d@example.com,+1-555-0202,Davis Ltd
Carol,Miller,carol.m@corp.com,+1-555-0203,Miller Corp`,
  companies: `Name,Industry,Website,Phone,Address
Acme Corporation,Technology,https://acme.com,+1-555-0301,123 Main St
Globex Industries,Manufacturing,https://globex.com,+1-555-0302,456 Oak Ave
Initech Solutions,Software,https://initech.com,+1-555-0303,789 Pine Rd`,
};

function useImportJobs() {
  return useQuery({
    queryKey: ['importJobs'],
    queryFn: () => importsApi.listJobs({ limit: 20 }),
    refetchInterval: (query) => {
      const jobs = query.state.data?.data ?? [];
      return jobs.some(j => j.status === 'Processing' || j.status === 'Pending') ? 2000 : false;
    },
  });
}

export function ImportsPage() {
  const canRead = usePermission('imports:read');
  const canWrite = usePermission('imports:write');
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedModule, setSelectedModule] = useState<Module>('leads');
  const [duplicateStrategy, setDuplicateStrategy] = useState<'skip' | 'update'>('skip');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvPreview, setCsvPreview] = useState<string[][]>([]);
  const [fieldMapping, setFieldMapping] = useState<Record<string, string>>({});
  const [showMapping, setShowMapping] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [exportModule, setExportModule] = useState<string>('leads');

  const { data: jobsData, isLoading: jobsLoading, refetch: refetchJobs } = useImportJobs();
  const jobs: ImportJobResponse[] = jobsData?.data ?? [];

  // Auto-guess field mapping from parsed headers
  const autoGuessMapping = (headers: string[]): Record<string, string> => {
    const moduleFields = MODULE_FIELDS[selectedModule];
    const mapping: Record<string, string> = {};
    headers.forEach(header => {
      const match = moduleFields.find(f =>
        f.label.toLowerCase() === header.toLowerCase() ||
        f.value.toLowerCase() === header.toLowerCase() ||
        header.toLowerCase().includes(f.label.toLowerCase())
      );
      if (match) mapping[header] = match.value;
    });
    return mapping;
  };

  // Parse CSV or Excel headers when file is selected
  useEffect(() => {
    if (!selectedFile) return;

    const isExcel = selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls');
    const isCsv = selectedFile.name.endsWith('.csv');

    if (isCsv) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        const lines = text.split('\n').slice(0, 6); // header + up to 5 data rows
        if (lines.length > 0) {
          const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
          const preview = lines.slice(1, 6).map(line =>
            line.split(',').map(cell => cell.trim().replace(/"/g, ''))
          );
          setCsvHeaders(headers);
          setCsvPreview(preview);
          setFieldMapping(autoGuessMapping(headers));
          setShowMapping(true);
        }
      };
      reader.readAsText(selectedFile);
    } else if (isExcel) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          // sheet_to_json with header:1 gives rows as string arrays
          const rows: string[][] = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });
          if (rows.length > 0) {
            const headers = rows[0].map(h => String(h).trim());
            const preview = rows.slice(1, 6).map(row =>
              headers.map((_, i) => String(row[i] ?? '').trim())
            );
            setCsvHeaders(headers);
            setCsvPreview(preview);
            setFieldMapping(autoGuessMapping(headers));
            setShowMapping(true);
          }
        } catch {
          toast.error('Failed to read Excel file. Please check the file is valid.');
          setCsvHeaders([]);
          setCsvPreview([]);
          setFieldMapping({});
          setShowMapping(false);
        }
      };
      reader.readAsArrayBuffer(selectedFile);
    }
  }, [selectedFile, selectedModule]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.csv') && !file.name.endsWith('.xlsx')) {
      toast.error('Only CSV and Excel files are supported');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error('File size must be under 50 MB');
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return toast.error('Please select a file first');
    setIsUploading(true);
    setUploadProgress(10);
    try {
      // Step 1: Get presigned upload URL (imports-specific bucket)
      const presigned = await importsApi.getPresignedUpload(selectedFile.name, selectedFile.type || 'text/csv');
      setUploadProgress(30);

      // Step 2: Upload directly to MinIO
      await axios.put(presigned.upload_url, selectedFile, {
        headers: { 'Content-Type': selectedFile.type || 'text/csv' },
        onUploadProgress: (e) => {
          const pct = Math.round(((e.loaded ?? 0) * 50) / (e.total ?? 1));
          setUploadProgress(30 + pct);
        },
      });
      setUploadProgress(85);

      // Step 3: Create import job with field mapping
      const job = await importsApi.createJob({
        module: selectedModule,
        file_name: selectedFile.name,
        storage_path: presigned.object_name,
        field_mapping: fieldMapping,
        duplicate_strategy: duplicateStrategy,
      });
      setUploadProgress(100);
      toast.success(`Import job started — ID: ${job.id.slice(0, 8)}. Check the status below.`);
      setSelectedFile(null);
      setCsvHeaders([]);
      setCsvPreview([]);
      setFieldMapping({});
      setShowMapping(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      qc.invalidateQueries({ queryKey: ['importJobs'] });
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? err?.message ?? 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadProgress(0), 1500);
    }
  };

  const handleExport = async () => {
    try {
      const exportFns: Record<string, () => Promise<any>> = {
        leads:     () => importsApi.exportLeads(),
        customers: () => importsApi.exportCustomers(),
        companies: () => importsApi.exportCompanies(),
        deals:     () => importsApi.exportDeals(),
      };
      const fn = exportFns[exportModule];
      if (!fn) return toast.error('Module not supported for export');
      const response = await fn();
      const blob = response.data || response;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${exportModule}_export.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${exportModule} exported successfully`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Export failed');
    }
  };

  const handleDownloadErrors = (jobId: string) => {
    const url = importsApi.getFailedRowsCsvUrl(jobId);
    window.open(url, '_blank');
  };

  const statusBadge = (job: ImportJobResponse) => {
    const map: Record<string, { bg: string; color: string }> = {
      Completed: { bg: '#ecfdf5', color: '#059669' },
      Partial:   { bg: '#fef3c7', color: '#d97706' },
      Failed:    { bg: '#fef2f2', color: '#dc2626' },
      Processing:{ bg: '#eff6ff', color: '#2563eb' },
      Pending:   { bg: '#f3f4f6', color: '#6b7280' },
    };
    const s = map[job.status] ?? { bg: '#f3f4f6', color: '#6b7280' };
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 4, background: s.bg, color: s.color }}>
        <div style={{ width: 6, height: 6, borderRadius: '50%', background: s.color }} />
        {job.status}
      </span>
    );
  };

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Imports. Please contact your administrator.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#4b5563', marginBottom: 4 }}>Data Management</div>
          <h1 className="crm-page-title">Import & Export</h1>
          <p className="crm-page-subtitle">Bulk import records via CSV/Excel or export your data for analysis.</p>
        </div>
      </div>

      {/* ── Stat strip ─────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginTop: 20, marginBottom: 28 }}>
        {[
          { label: 'Total Jobs',  value: jobs.length,                                       color: '#2563eb', bg: '#eff6ff' },
          { label: 'Completed',   value: jobs.filter(j => j.status === 'Completed').length,  color: '#059669', bg: '#ecfdf5' },
          { label: 'Partial',     value: jobs.filter(j => j.status === 'Partial').length,    color: '#d97706', bg: '#fef3c7' },
          { label: 'Failed',      value: jobs.filter(j => j.status === 'Failed').length,     color: '#dc2626', bg: '#fef2f2' },
        ].map(card => (
          <div key={card.label} style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', padding: '16px 20px' }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>{card.label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: card.color }}>{card.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>

        {/* ── Import Panel ──────────────────────────────────────────────── */}
        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CloudUpload size={18} color="#2563eb" />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#111827' }}>Import Data</div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>Upload CSV or Excel file to bulk-import records</div>
              </div>
            </div>
          <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="crm-btn crm-btn-ghost"
                style={{ fontSize: 12, gap: 5 }}
                onClick={() => {
                  const fields = MODULE_FIELDS[selectedModule];
                  const header = fields.map(f => f.label).join(',');
                  const blob = new Blob([header + '\n'], { type: 'text/csv' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url; a.download = `${selectedModule}_template.csv`; a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download size={13} /> Template
              </button>
              <button
                className="crm-btn crm-btn-ghost"
                style={{ fontSize: 12, gap: 5, background: '#ecfdf5', border: '1px solid #6ee7b7', color: '#065f46' }}
                onClick={() => {
                  const csv = EXAMPLE_CSV_DATA[selectedModule];
                  const blob = new Blob([csv], { type: 'text/csv' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url; a.download = `${selectedModule}_example.csv`; a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download size={13} /> Example CSV
              </button>
            </div>
          </div>

          <div style={{ padding: 24 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>Module</label>
                <select className="crm-filter-select" style={{ width: '100%' }} value={selectedModule}
                  onChange={e => setSelectedModule(e.target.value as Module)}>
                  {MODULES.map(m => <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>Duplicate Strategy</label>
                <select className="crm-filter-select" style={{ width: '100%' }} value={duplicateStrategy}
                  onChange={e => setDuplicateStrategy(e.target.value as 'skip' | 'update')}>
                  <option value="skip">Skip duplicates</option>
                  <option value="update">Update duplicates</option>
                </select>
              </div>
            </div>

            {/* Drop zone */}
            <div
              style={{
                border: `2px dashed ${selectedFile ? '#10b981' : '#d1d5db'}`,
                borderRadius: 12, padding: '36px 24px', textAlign: 'center',
                background: selectedFile ? '#f0fdf4' : '#f9fafb',
                marginBottom: 20, cursor: 'pointer', transition: 'all 0.2s',
              }}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); }}
              onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) setSelectedFile(f); }}
            >
              <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls" style={{ display: 'none' }} onChange={handleFileSelect} />
              {selectedFile ? (
                <div>
                  <CheckCircle2 size={36} color="#10b981" style={{ margin: '0 auto 10px' }} />
                  <div style={{ fontWeight: 700, color: '#065f46', fontSize: 15, marginBottom: 3 }}>{selectedFile.name}</div>
                  <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 10 }}>{(selectedFile.size / 1024).toFixed(1)} KB · {selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls') ? 'Excel' : 'CSV'}</div>
                  <button style={{ fontSize: 12, color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    onClick={e => { e.stopPropagation(); setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}>
                    <X size={12} /> Remove file
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 14 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 10, background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <FileSpreadsheet size={22} color="#0369a1" />
                    </div>
                    <div style={{ width: 48, height: 48, borderRadius: 10, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CloudUpload size={22} color="#15803d" />
                    </div>
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 5 }}>Drag & drop your file here</div>
                  <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>Supports CSV and Excel (.xlsx) · Max 50 MB</div>
                  <button className="crm-btn crm-btn-ghost" style={{ background: 'white', border: '1px solid #d1d5db' }} onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                    Browse Files
                  </button>
                </>
              )}
            </div>

            {/* Upload progress */}
            {uploadProgress > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#6b7280', marginBottom: 6 }}>
                  <span style={{ fontWeight: 500 }}>Uploading…</span>
                  <span style={{ fontWeight: 600, color: '#2563eb' }}>{uploadProgress}%</span>
                </div>
                <div style={{ height: 7, background: '#f3f4f6', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: `${uploadProgress}%`, height: '100%', background: 'linear-gradient(90deg, #2563eb, #60a5fa)', borderRadius: 4, transition: 'width 0.3s' }} />
                </div>
              </div>
            )}

            {/* Field Mapping */}
            {showMapping && csvHeaders.length > 0 && (
              <div style={{ marginBottom: 20, padding: 16, background: '#f9fafb', borderRadius: 10, border: '1px solid #e5e7eb' }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertCircle size={14} color="#2563eb" /> Map your columns to CRM fields
                </div>
                {/* Preview */}
                {csvPreview.length > 0 && (
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', marginBottom: 6 }}>File Preview (first 5 rows)</div>
                    <div style={{ overflow: 'auto', maxHeight: 130, border: '1px solid #e5e7eb', borderRadius: 6 }}>
                      <table style={{ fontSize: 11, borderCollapse: 'collapse', width: '100%' }}>
                        <thead style={{ background: '#f3f4f6', position: 'sticky', top: 0 }}>
                          <tr>{csvHeaders.map(h => <th key={h} style={{ padding: '5px 10px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', whiteSpace: 'nowrap', fontWeight: 600 }}>{h}</th>)}</tr>
                        </thead>
                        <tbody>
                          {csvPreview.map((row, i) => (
                            <tr key={i}>{row.map((cell, j) => <td key={j} style={{ padding: '5px 10px', borderBottom: '1px solid #f3f4f6', whiteSpace: 'nowrap', color: '#374151' }}>{cell}</td>)}</tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                {/* Mapping rows */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {csvHeaders.map(header => (
                    <div key={header} style={{ display: 'grid', gridTemplateColumns: '1fr 28px 1fr', alignItems: 'center', gap: 8 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: '#374151', background: 'white', border: '1px solid #e5e7eb', borderRadius: 6, padding: '6px 10px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{header}</div>
                      <div style={{ fontSize: 13, color: '#9ca3af', textAlign: 'center' }}>→</div>
                      <select
                        style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, background: fieldMapping[header] ? '#eff6ff' : 'white' }}
                        value={fieldMapping[header] || ''}
                        onChange={(e) => setFieldMapping({ ...fieldMapping, [header]: e.target.value })}
                      >
                        <option value="">Skip this column</option>
                        {MODULE_FIELDS[selectedModule].map(field => (
                          <option key={field.value} value={field.value}>{field.label}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid #f3f4f6', paddingTop: 20 }}>
              {canWrite && (
                <button
                  className="crm-btn crm-btn-primary"
                  disabled={!selectedFile || isUploading}
                  onClick={handleUpload}
                  style={{ padding: '10px 24px', gap: 8 }}
                >
                  {isUploading ? <><Loader2 size={14} className="animate-spin" /> Uploading…</> : <><CloudUpload size={14} /> Start Import</>}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ── Export Panel ──────────────────────────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Download size={16} color="#059669" />
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Export Data</div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>Download records as CSV</div>
              </div>
            </div>
            <div style={{ padding: 20 }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Select Module</label>
              <select className="crm-filter-select" style={{ width: '100%', marginBottom: 16 }}
                value={exportModule} onChange={e => setExportModule(e.target.value)}>
                <option value="leads">Leads</option>
                <option value="customers">Customers</option>
                <option value="companies">Companies</option>
                <option value="deals">Deals</option>
              </select>
              {canWrite && (
                <button className="crm-btn crm-btn-primary" style={{ width: '100%', justifyContent: 'center', gap: 8 }} onClick={handleExport}>
                  <Download size={14} /> Export as CSV
                </button>
              )}
            </div>
          </div>

          {/* Quick tips */}
          <div style={{ background: '#fffbeb', borderRadius: 12, border: '1px solid #fde68a', padding: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#92400e', marginBottom: 8 }}>💡 Import Tips</div>
            <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, color: '#78350f', lineHeight: 1.8 }}>
              <li>Download the template to get the correct column format</li>
              <li>First row must be the header row</li>
              <li>Max 50 MB per file, up to 50,000 rows</li>
              <li>Use "Update duplicates" to merge existing records</li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── Recent Import Jobs ─────────────────────────────────────────── */}
      <div style={{ marginTop: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <RefreshCw size={15} color="#7c3aed" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#111827' }}>Recent Imports</div>
              <div style={{ fontSize: 12, color: '#6b7280' }}>{jobs.length} job{jobs.length !== 1 ? 's' : ''} total</div>
            </div>
          </div>
          <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12, gap: 5 }} onClick={() => refetchJobs()}>
            <RefreshCw size={12} /> Refresh
          </button>
        </div>

      <div className="crm-table-wrap">
        {jobsLoading ? (
          <div style={{ padding: 40, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}>
            <Loader2 size={18} className="animate-spin" /> Loading import history…
          </div>
        ) : jobs.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
            No import jobs yet. Start an import above.
          </div>
        ) : (
          <table className="crm-table">
            <thead>
              <tr>
                <th>DATE</th>
                <th>FILE NAME</th>
                <th>MODULE</th>
                <th>TOTAL</th>
                <th>SUCCESS</th>
                <th>FAILED</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map(job => (
                <tr key={job.id}>
                  <td style={{ fontSize: 12, color: '#6b7280', whiteSpace: 'nowrap' }}>
                    {job.created_at ? new Date(job.created_at).toLocaleString() : '—'}
                  </td>
                  <td style={{ fontWeight: 500, color: '#111827', fontSize: 13 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <FileSpreadsheet size={14} color="#6b7280" />
                      {job.file_name}
                    </div>
                  </td>
                  <td style={{ fontSize: 13, color: '#4b5563', textTransform: 'capitalize' }}>{job.module}</td>
                  <td style={{ fontSize: 13, color: '#374151' }}>{job.total_rows ?? '—'}</td>
                  <td style={{ fontSize: 13, color: '#059669', fontWeight: 500 }}>{job.successful_rows ?? '—'}</td>
                  <td style={{ fontSize: 13, color: job.failed_rows > 0 ? '#dc2626' : '#9ca3af', fontWeight: job.failed_rows > 0 ? 600 : 400 }}>
                    {job.failed_rows ?? 0}
                  </td>
                  <td>{statusBadge(job)}</td>
                  <td>
                    {job.failed_rows > 0 ? (
                      <button
                        className="crm-btn crm-btn-ghost"
                        style={{ fontSize: 12, padding: '4px 10px', color: '#dc2626' }}
                        onClick={() => handleDownloadErrors(job.id)}
                      >
                        <Download size={12} /> Download Errors
                      </button>
                    ) : job.status === 'Processing' || job.status === 'Pending' ? (
                      <span style={{ fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Loader2 size={12} className="animate-spin" /> Processing…
                      </span>
                    ) : (
                      <span style={{ fontSize: 12, color: '#9ca3af' }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      </div>
    </div>
  );
}
