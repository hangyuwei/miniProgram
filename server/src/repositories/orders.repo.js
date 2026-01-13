import { db } from '../libs/cloudbase.js';
import { applyWhere, safeCount, safeGet, safeDocGet } from './repo.utils.js';

const collection = () => db.collection('order');

// Adapter: convert mini program order shape to admin order shape.
const adaptOrder = (order) => {
  if (!order) return order;

  // Already in admin format.
  if (order.goodsSku !== undefined) return order;

  const firstItem = order.orderItemVOs?.[0] || {};
  const fallbackOpenid = order.openid || order.uid || order.userId || 'mock_openid_001';

  return {
    ...order,
    id: order.orderNo || order.orderId || order.id,
    goodsSku: firstItem.skuId || firstItem.goodsName || 'unknown',
    num: firstItem.buyQuantity || 1,
    openid: order.openid || fallbackOpenid,
    uid: order.uid || fallbackOpenid,
    userId: order.userId || fallbackOpenid,
    totalPrice: parseFloat(order.totalAmount || order.paymentAmount || 0) / 100,
    status: mapOrderStatus(order.orderStatus),
    createTime: order.createdAt || new Date(parseInt(order.createTime || Date.now(), 10)),
    updateTime: order.updatedAt || new Date(parseInt(order.updateTime || Date.now(), 10)),
  };
};

// Map order status to admin status.
const mapOrderStatus = (orderStatus) => {
  switch (orderStatus) {
    case 5:
      return 'pending';
    case 10:
      return 'pending';
    case 20:
      return 'shipped';
    case 30:
      return 'completed';
    case 40:
      return 'refunded';
    default:
      return 'pending';
  }
};

export const findPaged = async ({ page, pageSize, search, status, userId }) => {
  const where = {};

  if (search) {
    where.id = db.RegExp({ regexp: search, options: 'i' });
  }
  if (status) {
    where.status = status;
  }
  if (userId) {
    where.userId = userId;
  }

  const listResult = await safeGet(
    applyWhere(collection(), where)
      .orderBy('createTime', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize),
  );
  const countResult = await safeCount(applyWhere(collection(), where));

  return {
    list: (listResult.data || []).map(adaptOrder),
    total: countResult.total || 0,
  };
};

export const create = async (data) => collection().add(data);

export const updateById = async (id, data) => collection().doc(id).update(data);

export const removeById = async (id) => collection().doc(id).remove();

export const findById = async (id) => {
  const result = await safeDocGet('order', id);
  if (result.data && result.data[0]) {
    result.data[0] = adaptOrder(result.data[0]);
  }
  return result;
};