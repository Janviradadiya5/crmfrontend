import type { ChangeEvent } from 'react';
import { useState } from 'react';
import { Button } from './Button';

interface FileUploadProps {
  onUpload: (file: File) => Promise<void>;
  accept?: string;
  maxSize?: number;
  label?: string;
}

export function FileUpload({ onUpload, accept = '*', maxSize = 10 * 1024 * 1024, label = 'Upload File' }: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > maxSize) {
      setError(`File size exceeds ${maxSize / 1024 / 1024}MB limit`);
      return;
    }

    setError(null);
    setUploading(true);

    try {
      await onUpload(file);
    } catch (err) {
      setError('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <input
        type="file"
        id="file-upload"
        accept={accept}
        onChange={handleFileChange}
        disabled={uploading}
        className="hidden"
      />
      <label htmlFor="file-upload">
        <Button variant="secondary" disabled={uploading} type="button" onClick={() => document.getElementById('file-upload')?.click()}>
          {uploading ? 'Uploading...' : label}
        </Button>
      </label>
      {error && <p className="text-sm text-error">{error}</p>}
    </div>
  );
}
