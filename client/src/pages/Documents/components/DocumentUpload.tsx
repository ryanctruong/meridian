import { useRef, useState } from 'react';
import * as Icons from '../../../util/icons';
import BlueButton from '../../../components/BlueButton/BlueButton';
import type { WorkspaceDocument } from '../../../hooks/useDocuments';
import { documentExtensions, fileExtension, maxDocumentSize } from '../../../util/documents';

type DocumentUploadProps = {
    documents: WorkspaceDocument[];
    onAddDocuments: (files: File[]) => void;
};

const DocumentUpload = ({ documents, onAddDocuments }: DocumentUploadProps) => {
    const fileInput = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);

    const addFiles = (files: File[]) => {
        const issues: string[] = [];
        const accepted: File[] = [];
        for (const file of files) {
            if (!documentExtensions.includes(fileExtension(file.name))) {
                issues.push(`${file.name}: choose a PDF, DOCX, TXT, or MD file.`);
            } else if (file.size > maxDocumentSize) {
                issues.push(`${file.name}: exceeds the 20 MB limit.`);
            } else if ([...documents.map(document => document.file), ...accepted].some(existing =>
                existing.name === file.name && existing.size === file.size && existing.lastModified === file.lastModified)) {
                issues.push(`${file.name}: already added.`);
            } else {
                accepted.push(file);
            }
        }
        onAddDocuments(accepted);
        setErrors(issues);
    };

    return (
        <>
            <section
                aria-labelledby="upload-heading"
                onDragEnter={event => { event.preventDefault(); setDragging(true); }}
                onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }}
                onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
                onDrop={event => { event.preventDefault(); setDragging(false); addFiles(Array.from(event.dataTransfer.files)); }}
                className={`flex shrink-0 flex-wrap items-center gap-3 rounded-xl border-2 border-dashed p-3 text-left transition-colors sm:flex-nowrap sm:gap-4 sm:p-4 ${dragging ? 'border-accent-hover bg-highlight' : 'border-accent/30 bg-highlight/25'}`}
            >
                <div className="hidden rounded-xl border border-accent/15 bg-surface p-3 text-accent-hover sm:block"><Icons.Upload size={24} aria-hidden="true" /></div>
                <div className="min-w-0 flex-1">
                    <h2 id="upload-heading" className="font-professional text-xl font-medium text-foreground">Add to your library</h2>
                    <p className="mt-1 hidden text-sm leading-relaxed text-muted sm:block">Drag and drop your documents here, or browse your files.</p>
                    <p className="mt-1 text-xs text-muted">PDF, DOCX, TXT, and MD · Up to 20 MB per file</p>
                </div>
                <BlueButton onClick={() => fileInput.current?.click()} className="shrink-0 justify-center px-3">
                    <Icons.Plus size={16} aria-hidden="true" /> Browse files
                </BlueButton>
                <input ref={fileInput} type="file" multiple accept=".pdf,.docx,.txt,.md" aria-label="Upload documents" className="hidden"
                    onChange={event => { addFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
            </section>
            {errors.length > 0 && <ul role="alert" className="max-h-20 shrink-0 space-y-1 overflow-y-auto rounded-lg border border-error/20 bg-error-subtle p-3 text-sm wrap-break-word text-error">{errors.map(error => <li key={error}>{error}</li>)}</ul>}
        </>
    );
};

export default DocumentUpload;
