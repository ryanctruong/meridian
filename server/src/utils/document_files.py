import codecs
import hashlib
from pathlib import PurePosixPath
from zipfile import BadZipFile, ZipFile

from fastapi import HTTPException, UploadFile

import config

MIME_TYPES = {
    '.pdf': 'application/pdf',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.txt': 'text/plain',
    '.md': 'text/markdown',
}

def inspect_upload(upload: UploadFile) -> dict:
    name = PurePosixPath((upload.filename or '').replace('\\', '/')).name
    name = ''.join(character for character in name if ord(character) >= 32 and ord(character) != 127).strip()
    extension = PurePosixPath(name).suffix.lower()
    if not name or len(name) > 255 or extension not in MIME_TYPES:
        raise HTTPException(422, 'Choose a PDF, DOCX, TXT, or MD file with a name up to 255 characters.')
    digest = hashlib.sha256()
    size = 0
    decoder = codecs.getincrementaldecoder('utf-8')() if extension in ('.txt', '.md') else None
    upload.file.seek(0)
    try:
        while chunk := upload.file.read(64 * 1024):
            size += len(chunk)
            if size > config.MAX_DOCUMENT_SIZE:
                raise HTTPException(413, 'Documents must be 20 MB or smaller.')
            digest.update(chunk)
            if decoder:
                text = decoder.decode(chunk)
                if '\x00' in text:
                    raise HTTPException(422, 'Text documents must contain UTF-8 text.')
        if decoder:
            decoder.decode(b'', final=True)
    except UnicodeDecodeError:
        raise HTTPException(422, 'Text documents must contain UTF-8 text.') from None
    if not size:
        raise HTTPException(422, 'Empty documents cannot be uploaded.')
    upload.file.seek(0)
    if extension == '.pdf' and b'%PDF-' not in upload.file.read(1024):
        raise HTTPException(422, 'This file does not appear to be a PDF.')
    if extension == '.docx':
        try:
            with ZipFile(upload.file) as archive:
                if '[Content_Types].xml' not in archive.namelist() or 'word/document.xml' not in archive.namelist():
                    raise HTTPException(422, 'This file does not appear to be a DOCX document.')
        except BadZipFile:
            raise HTTPException(422, 'This file does not appear to be a DOCX document.') from None
    upload.file.seek(0)
    return {'name': name, 'size_bytes': size, 'mime_type': MIME_TYPES[extension], 'content_hash': digest.hexdigest()}
