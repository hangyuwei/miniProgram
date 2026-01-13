import { getDb } from '../libs/cloudbase.js';
import { isCollectionMissing, safeGet } from './repo.utils.js';

export const getBanners = async () => {
  const db = getDb();
  const res = await safeGet(
    db.collection('banners').orderBy('sort', 'asc').orderBy('createTime', 'desc'),
  );
  return { list: res.data || [] };
};

const isCollectionExists = (error) => {
  const message = String(error?.message || '');
  const code = error?.code || error?.errorCode;
  return (
    code === 'DATABASE_COLLECTION_ALREADY_EXIST' ||
    message.includes('DATABASE_COLLECTION_ALREADY_EXIST') ||
    message.includes('already exists')
  );
};

const ensureBannersCollection = async (db) => {
  if (typeof db.createCollection !== 'function') return;
  try {
    await db.createCollection('banners');
  } catch (error) {
    if (!isCollectionMissing(error) && !isCollectionExists(error)) {
      throw error;
    }
  }
};

export const saveBanner = async (payload) => {
  const db = getDb();
  const data = {
    title: payload.title || '',
    imageUrl: payload.imageUrl || payload.image || '',
    linkUrl: payload.linkUrl || payload.url || '',
    sort: Number.isFinite(Number(payload.sort)) ? Number(payload.sort) : 0,
    status: payload.status || 'active',
    updateTime: new Date(),
  };

  const saveOnce = async () => {
    if (payload._id) {
      // 更新
      const id = String(payload._id);
      const existing = await db.collection('banners').doc(id).get().catch(() => null);
      if (existing?.data) {
        data.createTime = existing.data.createTime || new Date();
      }
      await db.collection('banners').doc(id).set({ data });
      return id;
    }

    // 新增
    data.createTime = new Date();
    const addRes = await db.collection('banners').add({ data });
    return addRes._id || addRes.id;
  };

  try {
    return await saveOnce();
  } catch (error) {
    if (isCollectionMissing(error)) {
      await ensureBannersCollection(db);
      return await saveOnce();
    }
    throw error;
  }
};

export const deleteBanner = async (id) => {
  const db = getDb();
  await db.collection('banners').doc(id).remove();
};
