import { describe, it, expect } from 'vitest';
import { VaultCrypto } from '../src/utils/vaultCrypto';
import { detectItemType } from '../src/features/collections/collection-detail/CollectionDetail';

describe('Mobile Collection Files & Attachment Features Verification', () => {
  it('detects MIME types and extensions identically on mobile client', () => {
    expect(detectItemType('video/mp4', 'movie.mp4')).toBe('video');
    expect(detectItemType('audio/mp3', 'track.mp3')).toBe('audio');
    expect(detectItemType('image/jpeg', 'photo.jpg')).toBe('image');
    expect(detectItemType('application/pdf', 'doc.pdf')).toBe('file');
  });

  it('preserves encryption integrity on mobile VaultCrypto', async () => {
    const data = {
      content: 'Mobile vault encrypted file',
      fileName: 'mobile_doc.pdf',
      mimeType: 'application/pdf',
      mediaBase64: 'data:application/pdf;base64,JVBERi0xLjQK',
    };

    const encrypted = await VaultCrypto.encrypt(data);
    const decrypted = await VaultCrypto.decrypt<typeof data>(encrypted);

    expect(decrypted.fileName).toBe('mobile_doc.pdf');
    expect(decrypted.mimeType).toBe('application/pdf');
    expect(decrypted.mediaBase64).toBe(data.mediaBase64);
  });
});
