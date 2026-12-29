export const documentExtensions = ['pdf', 'docx', 'txt', 'md'];
export const maxDocumentSize = 20 * 1024 * 1024;
export const fileExtension = (name: string) => name.split('.').pop()?.toLowerCase() ?? '';

export const formatSize = (bytes: number) => bytes === 0 ? '0 KB' : bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

export const downloadDocument = (file: Blob, name: string) => {
    const url = URL.createObjectURL(file);
    const link = window.document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};
