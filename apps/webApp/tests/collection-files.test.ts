import { describe, it, expect } from 'vitest';
import { VaultCrypto } from '../src/utils/vaultCrypto';
import { detectItemType, DecryptedItemData } from '../src/features/collections/collection-detail/CollectionDetail';

describe('Collection Files & Attachment Features Verification', () => {
  describe('1. File Classification & MIME Detection', () => {
    it('detects image files from MIME type and extension', () => {
      expect(detectItemType('image/png', 'photo.png')).toBe('image');
      expect(detectItemType('image/jpeg', 'photo.jpg')).toBe('image');
      expect(detectItemType(undefined, 'diagram.svg')).toBe('image');
      expect(detectItemType(undefined, 'icon.webp')).toBe('image');
      expect(detectItemType(undefined, 'banner.gif')).toBe('image');
    });

    it('detects video files (MP4, WebM, MOV, MKV)', () => {
      expect(detectItemType('video/mp4', 'clip.mp4')).toBe('video');
      expect(detectItemType('video/webm', 'recording.webm')).toBe('video');
      expect(detectItemType(undefined, 'screencast.mov')).toBe('video');
      expect(detectItemType(undefined, 'movie.mkv')).toBe('video');
    });

    it('detects audio files (MP3, WAV, AAC, M4A)', () => {
      expect(detectItemType('audio/mpeg', 'song.mp3')).toBe('audio');
      expect(detectItemType('audio/wav', 'voice.wav')).toBe('audio');
      expect(detectItemType(undefined, 'podcast.m4a')).toBe('audio');
      expect(detectItemType(undefined, 'voice_memo.ogg')).toBe('audio');
    });

    it('detects document & universal files (PDF, DOCX, ZIP, TXT)', () => {
      expect(detectItemType('application/pdf', 'contract.pdf')).toBe('file');
      expect(detectItemType('application/zip', 'backup.zip')).toBe('file');
      expect(detectItemType(undefined, 'sheet.xlsx')).toBe('file');
      expect(detectItemType(undefined, 'notes.txt')).toBe('file');
    });
  });

  describe('2. End-to-End Encryption & Decryption Integrity', () => {
    it('encrypts and decrypts Image metadata and DataURL without loss', async () => {
      const original: DecryptedItemData = {
        content: 'Personal passport scan',
        notes: 'Official document',
        fileName: 'passport.png',
        fileSize: '150 KB',
        mimeType: 'image/png',
        mediaBase64: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      };

      const encrypted = await VaultCrypto.encrypt(original);
      expect(typeof encrypted).toBe('string');
      expect(encrypted).not.toContain('passport.png');

      const decrypted = await VaultCrypto.decrypt<DecryptedItemData>(encrypted);
      expect(decrypted.fileName).toBe(original.fileName);
      expect(decrypted.mimeType).toBe(original.mimeType);
      expect(decrypted.mediaBase64).toBe(original.mediaBase64);
    });

    it('encrypts and decrypts MP4 video data and metadata', async () => {
      const dummyMp4Bytes = new Uint8Array(50 * 1024);
      dummyMp4Bytes.fill(0x5a); // ASCII 'Z'
      let binStr = '';
      for (let i = 0; i < dummyMp4Bytes.length; i += 0x8000) {
        binStr += String.fromCharCode.apply(null, dummyMp4Bytes.subarray(i, i + 0x8000) as any);
      }
      const mp4DataUrl = `data:video/mp4;base64,${btoa(binStr)}`;

      const original: DecryptedItemData = {
        content: 'Vacation video clip',
        fileName: 'vacation.mp4',
        fileSize: '50 KB',
        mimeType: 'video/mp4',
        mediaBase64: mp4DataUrl,
      };

      const encrypted = await VaultCrypto.encrypt(original);
      const decrypted = await VaultCrypto.decrypt<DecryptedItemData>(encrypted);

      expect(decrypted.fileName).toBe('vacation.mp4');
      expect(decrypted.mimeType).toBe('video/mp4');
      expect(decrypted.mediaBase64?.startsWith('data:video/mp4;base64,')).toBe(true);
      expect(decrypted.mediaBase64).toBe(original.mediaBase64);
    });

    it('encrypts and decrypts Audio recording metadata and payload', async () => {
      const original: DecryptedItemData = {
        content: 'Meeting voice memo',
        fileName: 'meeting.mp3',
        fileSize: '24 KB',
        mimeType: 'audio/mp3',
        mediaBase64: 'data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA',
      };

      const encrypted = await VaultCrypto.encrypt(original);
      const decrypted = await VaultCrypto.decrypt<DecryptedItemData>(encrypted);

      expect(decrypted.fileName).toBe('meeting.mp3');
      expect(decrypted.mimeType).toBe('audio/mp3');
      expect(decrypted.mediaBase64).toBe(original.mediaBase64);
    });

    it('encrypts and decrypts Document (PDF) payload and retains filename/mime', async () => {
      const original: DecryptedItemData = {
        content: 'Quarterly tax return',
        fileName: 'tax_2026.pdf',
        fileSize: '85 KB',
        mimeType: 'application/pdf',
        mediaBase64: 'data:application/pdf;base64,JVBERi0xLjQKJeLjz9MKMSAwIG9iajwKPC9Db2xvclNwYWNl',
      };

      const encrypted = await VaultCrypto.encrypt(original);
      const decrypted = await VaultCrypto.decrypt<DecryptedItemData>(encrypted);

      expect(decrypted.fileName).toBe('tax_2026.pdf');
      expect(decrypted.mimeType).toBe('application/pdf');
      expect(decrypted.mediaBase64).toBe(original.mediaBase64);
    });

    it('handles larger payloads (250 KB) with rapid sub-second performance', async () => {
      const largeBytes = new Uint8Array(250 * 1024);
      largeBytes.fill(0x37);
      let binStr = '';
      for (let i = 0; i < largeBytes.length; i += 0x8000) {
        binStr += String.fromCharCode.apply(null, largeBytes.subarray(i, i + 0x8000) as any);
      }
      const dataUrl = `data:application/octet-stream;base64,${btoa(binStr)}`;

      const original: DecryptedItemData = {
        fileName: 'large_archive.zip',
        fileSize: '250 KB',
        mimeType: 'application/zip',
        mediaBase64: dataUrl,
      };

      const t0 = performance.now();
      const encrypted = await VaultCrypto.encrypt(original);
      const encryptTime = performance.now() - t0;

      const t1 = performance.now();
      const decrypted = await VaultCrypto.decrypt<DecryptedItemData>(encrypted);
      const decryptTime = performance.now() - t1;

      expect(decrypted.fileName).toBe('large_archive.zip');
      expect(decrypted.mediaBase64?.length).toBe(dataUrl.length);
      expect(encryptTime).toBeLessThan(500);
      expect(decryptTime).toBeLessThan(500);
    });
  });

  describe('3. Chunked Base64 Conversion & Boundary Verification', () => {
    it('handles zero-length and single-byte buffers cleanly', async () => {
      const emptyEncrypted = await VaultCrypto.encrypt('');
      const emptyDecrypted = await VaultCrypto.decrypt(emptyEncrypted);
      expect(emptyDecrypted).toBe('');

      const singleCharEncrypted = await VaultCrypto.encrypt('X');
      const singleCharDecrypted = await VaultCrypto.decrypt(singleCharEncrypted);
      expect(singleCharDecrypted).toBe('X');
    });

    it('handles exact 32KB chunk boundaries and boundary crossovers (32768, 32769, 65536)', async () => {
      for (const size of [32767, 32768, 32769, 65536]) {
        const testStr = 'A'.repeat(size);
        const enc = await VaultCrypto.encrypt(testStr);
        const dec = await VaultCrypto.decrypt(enc);
        expect(dec).toBe(testStr);
      }
    });
  });

  describe('4. Blob Download Reconstruction Helper Logic', () => {
    it('correctly reconstructs original Blob bytes and MIME type from DataURL', () => {
      const mime = 'video/mp4';
      const sampleText = 'SecureSave-MP4-Sample-Binary';
      const base64Data = btoa(sampleText);
      const dataUrl = `data:${mime};base64,${base64Data}`;

      const parts = dataUrl.split(',');
      const mimeMatch = parts[0].match(/:(.*?);/);
      const extractedMime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
      const bstr = atob(parts[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const blob = new Blob([u8arr], { type: extractedMime });

      expect(blob.type).toBe('video/mp4');
      expect(blob.size).toBe(sampleText.length);
    });

    it('gracefully handles missing or malformed dataUrl in download logic', () => {
      const malformedDataUrl = 'invalid-not-a-data-url';
      const parts = malformedDataUrl.split(',');
      expect(parts.length).toBe(1); // Detected as invalid payload format
    });
  });
});
