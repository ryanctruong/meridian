import { useRef, useState, type RefObject } from 'react';
import * as Icons from '../../../util/icons';
import BlueButton from '../../../components/BlueButton/BlueButton';
import type { UploadSummary } from '../../../hooks/useDocuments';
import type { Workspace } from '../../../hooks/useWorkspaces';
import { documentExtensions, fileExtension, formatSize, maxDocumentSize } from '../../../util/documents';
import { checkboxClass, iconButtonClass } from './styles';

type DocumentUploadProps = {
    dialogRef: RefObject<HTMLDialogElement | null>;
    disabled: boolean;
    workspace?: Workspace;
    onAddDocuments: (workspaceId: string | undefined, files: File[]) => Promise<UploadSummary>;
    onUploaded: (summary: UploadSummary, attached: boolean) => void;
};

type QueuedFile = { id: string; file: File };

const DocumentUpload = ({ dialogRef, disabled, workspace, onAddDocuments, onUploaded }: DocumentUploadProps) => {
    const fileInput = useRef<HTMLInputElement>(null);
    const uploading = useRef(false);
    const [files, setFiles] = useState<QueuedFile[]>([]);
    const [attach, setAttach] = useState(!!workspace);
    const [dragging, setDragging] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);
    const [message, setMessage] = useState('');
    const [pending, setPending] = useState(false);

    const stageFiles = (incoming: File[]) => {
        if (disabled || uploading.current || !incoming.length) return;
        const issues: string[] = [];
        const accepted: QueuedFile[] = [];
        for (const file of incoming) {
            if (!documentExtensions.includes(fileExtension(file.name))) issues.push(`${file.name}: choose a PDF, DOCX, TXT, or MD file.`);
            else if (file.name.length > 255) issues.push(`${file.name}: shorten the filename to 255 characters or fewer.`);
            else if (file.size > maxDocumentSize) issues.push(`${file.name}: exceeds the 20 MB limit.`);
            else if (!file.size) issues.push(`${file.name}: this file is empty.`);
            else accepted.push({ id: crypto.randomUUID(), file });
        }
        setFiles(current => [...current, ...accepted]);
        setErrors(issues); setMessage('');
    };

    const upload = async () => {
        if (disabled || uploading.current || !files.length) return;
        uploading.current = true; setPending(true); setErrors([]); setMessage('');
        const attaching = !!workspace && attach;
        try {
            const result = await onAddDocuments(attaching ? workspace?.id : undefined, files.map(item => item.file));
            if (result.uploaded || result.reused) onUploaded(result, attaching);
            if (!result.errors.length) {
                dialogRef.current?.close();
            } else {
                setErrors(result.errors);
                setFiles(current => current.filter(item => result.errors.some(error => error.startsWith(`${item.file.name}:`))));
                const completed = result.uploaded + result.reused;
                if (completed) setMessage(`${completed} ${completed === 1 ? 'document saved' : 'documents saved'}. Retry the files listed below.`);
            }
        } catch (cause) {
            setErrors([cause instanceof Error ? cause.message : 'Unable to upload documents. Please try again.']);
        } finally { uploading.current = false; setPending(false); }
    };

    const reset = () => { setFiles([]); setErrors([]); setMessage(''); setDragging(false); setAttach(!!workspace); };

    return (
        <dialog ref={dialogRef} aria-labelledby="upload-heading" onClose={reset} onCancel={event => { if (pending) event.preventDefault(); }}
            onClick={event => { if (!pending && event.target === event.currentTarget) dialogRef.current?.close(); }}
            className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-0 font-casual text-foreground shadow-xl backdrop:bg-foreground/35">
            <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-7">
                <div>
                    <h2 id="upload-heading" className="font-professional text-2xl font-medium">Upload documents</h2>
                    <p className="mt-1.5 text-sm text-muted">Save files to your library and choose where to use them.</p>
                </div>
                <button type="button" disabled={pending} onClick={() => dialogRef.current?.close()} aria-label="Close upload dialog" className={iconButtonClass}><Icons.X size={19} aria-hidden="true" /></button>
            </div>
            <div className="space-y-5 p-5 sm:px-7" aria-busy={pending}>
                <div onDragEnter={event => { event.preventDefault(); if (!pending) setDragging(true); }}
                    onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = pending ? 'none' : 'copy'; }}
                    onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
                    onDrop={event => { event.preventDefault(); setDragging(false); stageFiles(Array.from(event.dataTransfer.files)); }}
                    className={`flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-5 py-7 text-center transition-colors ${dragging ? 'border-accent-hover bg-highlight' : 'border-accent/25 bg-background'}`}>
                    <span className="rounded-xl border border-border bg-surface p-3 text-primary"><Icons.Upload size={23} strokeWidth={1.5} aria-hidden="true" /></span>
                    <p className="text-sm font-medium">Drop your documents here</p>
                    <button type="button" autoFocus disabled={disabled || pending} onClick={() => fileInput.current?.click()} className="min-h-11 cursor-pointer rounded-lg border border-border bg-surface px-4 text-sm font-medium text-primary hover:bg-highlight/50 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover">Browse files</button>
                    <p className="text-xs leading-relaxed text-muted">PDF, DOCX, TXT, or MD. Up to 20 MB per file.</p>
                    <input ref={fileInput} type="file" multiple disabled={disabled || pending} accept=".pdf,.docx,.txt,.md" aria-label="Choose documents to upload" className="hidden"
                        onChange={event => { stageFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
                </div>
                {files.length > 0 && <div>
                    <p className="mb-2 text-xs font-medium text-muted">{files.length} {files.length === 1 ? 'file selected' : 'files selected'} · {formatSize(files.reduce((total, item) => total + item.file.size, 0))}</p>
                    <ul aria-label="Files to upload" className="max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                        {files.map(item => <li key={item.id} className="flex items-center gap-3 px-3 py-2">
                            <Icons.FileText size={17} className="shrink-0 text-muted" aria-hidden="true" />
                            <p className="min-w-0 flex-1 truncate text-sm" title={item.file.name}>{item.file.name}</p>
                            <span className="shrink-0 text-xs text-muted">{formatSize(item.file.size)}</span>
                            <button type="button" disabled={pending} onClick={() => setFiles(current => current.filter(existing => existing.id !== item.id))} aria-label={`Remove ${item.file.name} from upload`} className={iconButtonClass}><Icons.X size={16} aria-hidden="true" /></button>
                        </li>)}
                    </ul>
                </div>}
                {workspace && <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background/50 p-4">
                    <input type="checkbox" checked={attach} disabled={pending} onChange={event => setAttach(event.target.checked)} className={`${checkboxClass} mt-0.5`} />
                    <span className="min-w-0">
                        <span className="block text-sm font-medium wrap-break-word">Also attach to {workspace.name}</span>
                        <span className="mt-1 block text-xs leading-relaxed text-muted">The files stay in your library and can be attached to other workspaces later.</span>
                    </span>
                </label>}
                {message && <p role="status" className="text-sm text-primary">{message}</p>}
                {errors.length > 0 && <ul role="alert" className="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-error/20 bg-error-subtle p-3 text-sm wrap-break-word text-error">{errors.map((error, index) => <li key={`${index}-${error}`}>{error}</li>)}</ul>}
                {pending && <p role="status" className="flex items-center gap-2 text-sm text-primary"><Icons.LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />Uploading your documents. Keep this window open.</p>}
            </div>
            <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-border bg-surface px-5 py-4 sm:px-7">
                <button type="button" disabled={pending} onClick={() => dialogRef.current?.close()} className="min-h-11 cursor-pointer rounded-lg px-4 text-sm text-muted hover:bg-background-secondary disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent-hover">Cancel</button>
                <BlueButton disabled={disabled || pending || !files.length} onClick={() => void upload()} className="justify-center px-4">
                    <Icons.Upload size={16} aria-hidden="true" />{pending ? 'Uploading…' : files.length ? `Upload ${files.length} ${files.length === 1 ? 'file' : 'files'}` : 'Upload files'}
                </BlueButton>
            </div>
        </dialog>
    );
};

export default DocumentUpload;
