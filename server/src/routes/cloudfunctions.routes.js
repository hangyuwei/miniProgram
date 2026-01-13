import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
// 项目根目录是 ecommerce-management-backend 的上一级
const PROJECT_ROOT = path.join(__dirname, '../../../..');
const FUNCTIONS_DIR = path.join(PROJECT_ROOT, 'functions');

// 加载云函数（支持 CommonJS 模块）
const loadFunction = async (name) => {
  const functionPath = path.join(FUNCTIONS_DIR, `${name}.js`);

  try {
    // 使用动态 import 加载 CommonJS 模块
    const mod = await import(`file:///${functionPath.replace(/\\/g, '/')}?v=${Date.now()}`);
    return mod.main || mod.default?.main || mod.default || null;
  } catch (err) {
    console.error(`Failed to load function ${name}:`, err.message);
    console.error(`Function path: ${functionPath}`);
    return null;
  }
};

// 构建云函数上下文
const buildContext = (req, body) => {
  const openid = req.headers['x-openid'] || 'mock_openid_001';
  return {
    OPENID: openid,
    APPID: 'mock_appid_001',
    ENV: 'mock',
    CLIENT_IP: req.ip,
    REQ_ID: `req_${Date.now()}`,
    ...body?.context,
  };
};

// POST /cloudfunctions/:name
router.post('/:name', async (req, res) => {
  const { name } = req.params;
  const body = req.body;

  try {
    const handler = await loadFunction(name);

    if (!handler) {
      return res.status(404).json({
        result: {
          success: false,
          error: `Function ${name} not found`,
        },
        errMsg: 'cloud.callFunction:fail',
      });
    }

    const context = buildContext(req, body);
    const event = body?.data || {};

    const result = await handler(event, context);

    res.json({
      result: result === undefined ? null : result,
      errMsg: 'cloud.callFunction:ok',
    });
  } catch (err) {
    console.error(`Function ${name} error:`, err);
    res.status(500).json({
      result: {
        success: false,
        error: err.message,
      },
      errMsg: 'cloud.callFunction:fail',
    });
  }
});

export default router;
