import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  UploadCloud,
  File,
  FileText,
  Download,
  Trash2,
  RefreshCw,
  Hash,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';
import { api } from '../../lib/api';
import { FileAsset } from '../../types/frontend';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { TableWrapper, TableHead, TableBody, TableRow, TableCell, TableHeaderCell } from '../../components/ui/Table';
import { EmptyState } from '../../components/feedback/EmptyState';
import { SkeletonTable } from '../../components/feedback/LoadingSkeleton';
import { formatDate, formatBytes } from '../../lib/formatting';
import { formatErrorMessage } from '../../lib/errors';
import { Alert } from '../../components/ui/Alert';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

export function EvidenceFilesPage() {
  const { activeProject } = useProjects();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<FileAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [fileToDelete, setFileToDelete] = useState<FileAsset | null>(null);

  const loadFiles = useCallback(async () => {
    if (!activeProject) {
      setFiles([]);
      setLoading(false);
      return;
    }

    try {
      setRefreshing(true);
      const res = await api.files.list(activeProject.id);
      setFiles(res.assets || []);
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeProject]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const handleFileUpload = async (selectedFile: File) => {
    if (!activeProject) return;

    try {
      setUploading(true);
      setError(null);
      await api.files.upload(activeProject.id, selectedFile);
      setSuccess(`File "${selectedFile.name}" uploaded and hashed.`);
      await loadFiles();
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteFile = (asset: FileAsset) => {
    setFileToDelete(asset);
  };

  const handleConfirmDelete = async () => {
    if (!fileToDelete) return;
    try {
      setDeletingId(fileToDelete.id);
      setError(null);
      await api.files.delete(fileToDelete.id);
      setSuccess(`File "${fileToDelete.originalFilename}" deleted.`);
      setFileToDelete(null);
      await loadFiles();
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  if (!activeProject) {
    return (
      <div className="py-6">
        <EmptyState
          icon={<FileText className="w-8 h-8" />}
          title="No Project Selected"
          description="Select an active security project to view or attach evidence files."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Evidence &amp; Artifacts
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {activeProject.name}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Cryptographically verified proof of vulnerability artifacts, PCAPs, and HTTP dumps.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadFiles}
          loading={refreshing}
          icon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Refresh
        </Button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      <Card>
        <CardBody className="p-6">
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              dragActive
                ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 bg-slate-50/50 dark:bg-slate-900/30'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(e.target.files[0]);
                }
              }}
            />

            <UploadCloud className="w-10 h-10 text-slate-400 dark:text-slate-500 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {uploading ? 'Calculating SHA-256 & Uploading...' : 'Upload Evidence Artifact'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Drag and drop files here, or click to browse. Files are hashed using SHA-256 for chain of custody.
            </p>
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <SkeletonTable rows={3} cols={5} />
      ) : files.length === 0 ? (
        <EmptyState
          icon={<File className="w-8 h-8" />}
          title="No Evidence Files Uploaded"
          description="Attach proof-of-concept scripts, HTTP capture traces, or screenshots to this project."
        />
      ) : (
        <Card>
          <TableWrapper>
            <TableHead>
              <tr>
                <TableHeaderCell>Filename</TableHeaderCell>
                <TableHeaderCell>SHA-256 Integrity Hash</TableHeaderCell>
                <TableHeaderCell>File Size</TableHeaderCell>
                <TableHeaderCell>Uploaded</TableHeaderCell>
                <TableHeaderCell className="text-right">Action</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {files.map((asset) => (
                <TableRow key={asset.id}>
                  <TableCell>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                      <span className="truncate max-w-xs">{asset.originalFilename}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {asset.mimeType}
                    </span>
                  </TableCell>

                  <TableCell>
                    <div className="font-mono text-xs text-slate-600 dark:text-slate-400 truncate max-w-xs">
                      {asset.sha256Hash}
                    </div>
                  </TableCell>

                  <TableCell className="text-xs font-mono text-slate-500 whitespace-nowrap">
                    {formatBytes(asset.sizeBytes)}
                  </TableCell>

                  <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                    {formatDate(asset.createdAt)}
                  </TableCell>

                  <TableCell className="text-right whitespace-nowrap space-x-2">
                    <a
                      href={api.files.downloadUrl(asset.id)}
                      download={asset.originalFilename}
                      className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline p-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteFile(asset)}
                      disabled={deletingId === asset.id}
                      className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 font-medium hover:underline p-1 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </TableWrapper>
        </Card>
      )}

      <ConfirmModal
        isOpen={!!fileToDelete}
        onClose={() => setFileToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Evidence File"
        message={`Are you sure you want to permanently delete evidence file "${fileToDelete?.originalFilename}"? This action cannot be undone.`}
        confirmText="Delete File"
        loading={!!deletingId}
        isDestructive={true}
      />
    </div>
  );
}
