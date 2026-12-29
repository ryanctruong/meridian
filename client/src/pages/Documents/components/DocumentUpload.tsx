import { useRef, useState } from 'react';
import * as Icons from '../../../util/icons';
import BlueButton from '../../../components/BlueButton/BlueButton';
import type { UploadSummary } from '../../../hooks/useDocuments';
import { documentExtensions, fileExtension, maxDocumentSize } from '../../../util/documents';

type DocumentUploadProps = {
    disabled: boolean;
    workspaceName?: string;
    onAddDocuments: (files: File[]) => Promise<UploadSummary>;
};

const DocumentUpload = ({ disabled, workspaceName, onAddDocuments }: DocumentUploadProps) => {
    const fileInput = useRef<HTMLInputElement>(null);
    const uploading = useRef(false);
    const [dragging, setDragging] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);
    const [message, setMessage] = useState('');
    const [pending, setPending] = useState(false);

    const addFiles = async (files: File[]) => {
        if (disabled || uploading.current || !files.length) return;
        const issues: string[] = [];
        const accepted = files.filter(file => {
            if (!documentExtensions.includes(fileExtension(file.name))) issues.push(`${file.name}: choose a PDF, DOCX, TXT, or MD file.`);
            else if (file.size > maxDocumentSize) issues.push(`${file.name}: exceeds the 20 MB limit.`);
            else if (!file.size) issues.push(`${file.name}: empty documents cannot be uploaded.`);
            else return true;
            return false;
        });
        setErrors(issues);
        setMessage('');
        if (!accepted.length) return;
        uploading.current = true;
        setPending(true);
        try {
            const result = await onAddDocuments(accepted);
            setErrors([...issues, ...result.errors]);
            const parts = [];
            if (result.uploaded) parts.push(`${result.uploaded} ${result.uploaded === 1 ? 'document uploaded' : 'documents uploaded'}`);
            if (result.reused) parts.push(`${result.reused} ${result.reused === 1 ? 'existing document reused' : 'existing documents reused'}`);
            if (parts.length) setMessage(`${parts.join('; ')}.${workspaceName ? ` Added to ${workspaceName}.` : ''}`);
        } catch (cause) {
            setErrors([...issues, cause instanceof Error ? cause.message : 'Unable to upload documents.']);
        } finally { uploading.current = false; setPending(false); }
    };

    return (
        <>
            <section aria-labelledby="upload-heading" aria-busy={pending}
                onDragEnter={event => { event.preventDefault(); if (!disabled) setDragging(true); }}
                onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = disabled ? 'none' : 'copy'; }}
                onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
                onDrop={event => { event.preventDefault(); setDragging(false); void addFiles(Array.from(event.dataTransfer.files)); }}
                className={`flex shrink-0 flex-wrap items-center gap-3 rounded-xl border-2 border-dashed p-3 text-left transition-colors sm:flex-nowrap sm:gap-4 sm:p-4 ${dragging ? 'border-accent-hover bg-highlight' : 'border-accent/30 bg-highlight/25'}`}>
                <div className="hidden rounded-xl border border-accent/15 bg-surface p-3 text-accent-hover sm:block"><Icons.Upload size={24} aria-hidden="true" /></div>
                <div className="min-w-0 flex-1">
                    <h2 id="upload-heading" className="font-professional text-xl font-medium text-foreground">Upload documents</h2>
                    <p className="mt-1 hidden text-sm leading-relaxed text-muted sm:block">{workspaceName ? `Save to your library and attach to ${workspaceName}.` : 'Save files once and use them across your workspaces.'}</p>
                    <p className="mt-1 text-xs text-muted">PDF, DOCX, TXT, and MD · Up to 20 MB per file</p>
                </div>
                <BlueButton disabled={disabled || pending} onClick={() => fileInput.current?.click()} className="shrink-0 justify-center px-3">
                    <Icons.Plus size={16} aria-hidden="true" /> {pending ? 'Uploading…' : 'Browse files'}
                </BlueButton>
                <input ref={fileInput} type="file" multiple disabled={disabled || pending} accept=".pdf,.docx,.txt,.md" aria-label="Upload documents" className="hidden"
                    onChange={event => { const files = Array.from(event.target.files ?? []); event.target.value = ''; void addFiles(files); }} />
            </section>
            {message && <p role="status" className="shrink-0 rounded-lg border border-success/20 bg-success-subtle px-3 py-2 text-sm text-foreground">{message}</p>}
            {errors.length > 0 && <ul role="alert" className="max-h-24 shrink-0 space-y-1 overflow-y-auto rounded-lg border border-error/20 bg-error-subtle p-3 text-sm wrap-break-word text-error">{errors.map((error, index) => <li key={`${index}-${error}`}>{error}</li>)}</ul>}
        </>
    );
};

export default DocumentUpload;
