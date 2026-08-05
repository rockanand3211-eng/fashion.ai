import { describe, it, expect, vi, beforeEach } from 'vitest';
import { z } from 'zod';

const mockUpload = vi.fn();
const mockConfig = vi.fn();
const mockUrl = vi.fn();
vi.mock('cloudinary', () => ({
  v2: {
    config: mockConfig,
    uploader: { upload: mockUpload },
    url: mockUrl,
  },
}));

const TestBase64Schema = z.object({
  imageBase64: z.string().min(1),
  mimeType: z.string().optional(),
});

describe('parseBase64Image', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('extracts the mime type and raw base64 payload from a data URI', async () => {
    const { parseBase64Image } = await import('../services/imageStorageService.js');

    expect(parseBase64Image('data:image/png;base64,abc123')).toEqual({
      mimeType: 'image/png',
      base64Data: 'abc123',
    });
  });

  it('falls back to the provided mimeType when there is no data URI prefix', async () => {
    const { parseBase64Image } = await import('../services/imageStorageService.js');

    expect(parseBase64Image('rawbase64', 'image/heic')).toEqual({ mimeType: 'image/heic', base64Data: 'rawbase64' });
  });

  it('defaults to image/jpeg when there is no data URI prefix and no fallback given', async () => {
    const { parseBase64Image } = await import('../services/imageStorageService.js');

    expect(parseBase64Image('rawbase64')).toEqual({ mimeType: 'image/jpeg', base64Data: 'rawbase64' });
  });
});

describe('uploadImageToCloudinary', () => {
  beforeEach(() => {
    vi.resetModules();
    mockUpload.mockReset();
    mockConfig.mockReset();
    mockUrl.mockReset();
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
  });

  it('throws a clear error when Cloudinary env vars are not configured', async () => {
    const { uploadImageToCloudinary } = await import('../services/imageStorageService.js');

    await expect(uploadImageToCloudinary('abc123', 'image/png')).rejects.toThrow(
      'Cloudinary is not configured (CLOUDINARY_CLOUD_NAME/CLOUDINARY_API_KEY/CLOUDINARY_API_SECRET)'
    );
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it('configures the client, uploads with a resize-only transform, then builds a delivery URL with auto-quality/format optimization', async () => {
    process.env.CLOUDINARY_CLOUD_NAME = 'demo-cloud';
    process.env.CLOUDINARY_API_KEY = 'demo-key';
    process.env.CLOUDINARY_API_SECRET = 'demo-secret';
    // upload()'s own secure_url is deliberately NOT what we return — it's the
    // unoptimized original. Only cloudinary.url() bakes in q_auto/f_auto.
    mockUpload.mockResolvedValue({
      secure_url: 'https://res.cloudinary.com/demo-cloud/image/upload/v42/klosetly/wardrobe/x.png',
      public_id: 'klosetly/wardrobe/x',
      version: 42,
      bytes: 500,
      width: 100,
      height: 100,
    });
    mockUrl.mockReturnValue('https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto/v42/klosetly/wardrobe/x.png');

    const { uploadImageToCloudinary } = await import('../services/imageStorageService.js');
    const url = await uploadImageToCloudinary('abc123', 'image/png');

    expect(url).toBe('https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto/v42/klosetly/wardrobe/x.png');
    expect(mockConfig).toHaveBeenCalledWith({
      cloud_name: 'demo-cloud',
      api_key: 'demo-key',
      api_secret: 'demo-secret',
      secure: true,
    });
    expect(mockUpload).toHaveBeenCalledWith('data:image/png;base64,abc123', {
      folder: 'klosetly/wardrobe',
      transformation: [{ width: 1080, height: 1080, crop: 'limit' }],
    });
    expect(mockUrl).toHaveBeenCalledWith('klosetly/wardrobe/x', {
      secure: true,
      quality: 'auto:eco',
      fetch_format: 'auto',
      version: 42,
    });
  });

  it('propagates a Cloudinary upload failure', async () => {
    process.env.CLOUDINARY_CLOUD_NAME = 'demo-cloud';
    process.env.CLOUDINARY_API_KEY = 'demo-key';
    process.env.CLOUDINARY_API_SECRET = 'demo-secret';
    mockUpload.mockRejectedValue(new Error('Invalid API key'));

    const { uploadImageToCloudinary } = await import('../services/imageStorageService.js');

    await expect(uploadImageToCloudinary('abc123', 'image/png')).rejects.toThrow('Invalid API key');
    expect(mockUrl).not.toHaveBeenCalled();
  });
});

describe('resolveImagePayloadFromRequest', () => {
  beforeEach(() => {
    vi.resetModules();
    mockUpload.mockReset();
    mockConfig.mockReset();
    mockUrl.mockReset();
    process.env.CLOUDINARY_CLOUD_NAME = 'demo-cloud';
    process.env.CLOUDINARY_API_KEY = 'demo-key';
    process.env.CLOUDINARY_API_SECRET = 'demo-secret';
  });

  it('reads bytes from a multer memory-storage file upload and uploads to Cloudinary', async () => {
    mockUpload.mockResolvedValue({ public_id: 'multer-file', version: 1, bytes: 200, width: 50, height: 50 });
    mockUrl.mockReturnValue('https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto/v1/multer-file.png');
    const { resolveImagePayloadFromRequest } = await import('../services/imageStorageService.js');

    const req = { file: { buffer: Buffer.from('fake-png-bytes'), mimetype: 'image/png' } };
    const result = await resolveImagePayloadFromRequest(req, TestBase64Schema);

    expect(result.base64Data).toBe(Buffer.from('fake-png-bytes').toString('base64'));
    expect(result.mimeType).toBe('image/png');
    expect(result.imageUrl).toBe('https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto/v1/multer-file.png');
    expect(mockUpload).toHaveBeenCalledWith(
      `data:image/png;base64,${Buffer.from('fake-png-bytes').toString('base64')}`,
      { folder: 'klosetly/wardrobe', transformation: [{ width: 1080, height: 1080, crop: 'limit' }] }
    );
  });

  it('parses a base64 JSON body and uploads to Cloudinary', async () => {
    mockUpload.mockResolvedValue({ public_id: 'from-json', version: 2, bytes: 100, width: 20, height: 20 });
    mockUrl.mockReturnValue('https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto/v2/from-json.jpeg');
    const { resolveImagePayloadFromRequest } = await import('../services/imageStorageService.js');

    const req = { body: { imageBase64: 'data:image/jpeg;base64,aGVsbG8=' } };
    const result = await resolveImagePayloadFromRequest(req, TestBase64Schema);

    expect(result.base64Data).toBe('aGVsbG8=');
    expect(result.mimeType).toBe('image/jpeg');
    expect(result.imageUrl).toBe('https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto/v2/from-json.jpeg');
  });

  it('returns a validationError when neither a file nor a valid base64 body is given, without calling Cloudinary', async () => {
    const { resolveImagePayloadFromRequest } = await import('../services/imageStorageService.js');

    const req = { body: {} };
    const result = await resolveImagePayloadFromRequest(req, TestBase64Schema);

    expect(result.validationError).toBeDefined();
    expect(result.base64Data).toBeUndefined();
    expect(mockUpload).not.toHaveBeenCalled();
  });
});
