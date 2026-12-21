import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { StorageProvider } from '../../database/schemas';
import { StorageService } from './storage.service';

describe('StorageService (Cloudinary & Validation)', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  function createCloudinaryService(): StorageService {
    const configValues: Record<string, unknown> = {
      'integrations.storageProvider': 'CLOUDINARY',
      'integrations.cloudinaryCloudName': 'demo-cloud',
      'integrations.cloudinaryApiKey': '1234567890',
      'integrations.cloudinaryApiSecret': 'super-secret-value',
    };
    const mockConfig = {
      get: jest.fn((key: string, defaultValue?: unknown) =>
        key in configValues ? configValues[key] : defaultValue,
      ),
    } as unknown as ConfigService;

    return new StorageService(mockConfig);
  }

  it('computes SHA-1 Cloudinary upload signatures with sorted parameters', () => {
    const service = createCloudinaryService();
    const signature = service.buildCloudinarySignature({
      timestamp: '1700000000',
      folder: 'malla-ndt/service',
      public_id: 'abc-123',
    });

    const expected = createHash('sha1')
      .update('folder=malla-ndt/service&public_id=abc-123&timestamp=1700000000super-secret-value')
      .digest('hex');

    expect(signature).toBe(expected);
  });

  it('uploads buffers to Cloudinary REST endpoint and returns secure_url', async () => {
    const service = createCloudinaryService();
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () =>
        Promise.resolve({
          secure_url:
            'https://res.cloudinary.com/demo-cloud/image/upload/v1/malla-ndt/service/img.png',
          public_id: 'malla-ndt/service/img',
          format: 'png',
        }),
    });
    global.fetch = fetchMock;

    const result = await service.uploadFile(
      'SERVICE',
      'ut-probe.png',
      'image/png',
      128,
      Buffer.from('fake-png-data'),
    );

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.cloudinary.com/v1_1/demo-cloud/auto/upload',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(result.provider).toBe(StorageProvider.CLOUDINARY);
    expect(result.bucketOrFolder).toBe('demo-cloud');
    expect(result.url).toBe(
      'https://res.cloudinary.com/demo-cloud/image/upload/v1/malla-ndt/service/img.png',
    );
  });

  it('returns signed Cloudinary upload parameters for presign requests', async () => {
    const service = createCloudinaryService();
    const presigned = await service.createPresignedUpload(
      'TRAINING_DOC',
      'certificate.pdf',
      'application/pdf',
      2048,
    );

    expect(presigned.provider).toBe(StorageProvider.CLOUDINARY);
    expect(presigned.uploadUrl).toBe('https://api.cloudinary.com/v1_1/demo-cloud/auto/upload');
    expect(presigned.uploadParams?.['api_key']).toBe('1234567890');
    expect(presigned.uploadParams?.['signature']).toMatch(/^[a-f0-9]{40}$/);
  });

  it('rejects unsupported MIME types', () => {
    const service = createCloudinaryService();
    expect(() => service.validateFileMetadata('application/x-msdownload', 500)).toThrow(
      BadRequestException,
    );
  });
});
