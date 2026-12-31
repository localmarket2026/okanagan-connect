const { createClient } = require('@supabase/supabase-js');

const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'listing-media';
let cachedClient = null;
let bucketEnsured = false;

function isSupabaseConfigured() {
  return Boolean(
    process.env.SUPABASE_URL &&
      process.env.SUPABASE_URL.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY.trim()
  );
}

function getSupabase() {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.SUPABASE_URL.trim(),
      process.env.SUPABASE_SERVICE_ROLE_KEY.trim(),
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return cachedClient;
}

async function ensureStorageBucket() {
  const sb = getSupabase();
  if (!sb || bucketEnsured) return;
  try {
    const { data: buckets } = await sb.storage.listBuckets();
    const exists = Array.isArray(buckets) && buckets.some((b) => b.name === STORAGE_BUCKET);
    if (!exists) {
      await sb.storage.createBucket(STORAGE_BUCKET, {
        public: true,
        fileSizeLimit: 10 * 1024 * 1024,
        allowedMimeTypes: ['image/webp', 'image/png', 'image/jpeg'],
      });
    }
    bucketEnsured = true;
  } catch (err) {
    console.warn('Supabase storage bucket check warning:', err.message);
  }
}

async function uploadToSupabaseStorage(objectPath, buffer, contentType = 'image/webp') {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase Storage is not configured.');
  await ensureStorageBucket();

  const { error } = await sb.storage.from(STORAGE_BUCKET).upload(objectPath, buffer, {
    contentType,
    cacheControl: '31536000',
    upsert: true,
  });
  if (error) {
    throw new Error(`Supabase Storage upload failed: ${error.message}`);
  }
  const { data } = sb.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath);
  return data.publicUrl;
}

module.exports = {
  STORAGE_BUCKET,
  isSupabaseConfigured,
  getSupabase,
  ensureStorageBucket,
  uploadToSupabaseStorage,
};
