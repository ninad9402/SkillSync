import express from 'express';
import {
    getOAuthConfig,
    initiateOAuth,
    handleOAuthCallback,
    socialLogin,
} from '../controllers/oauthController';

const router = express.Router();

router.get('/config', getOAuthConfig);
router.post('/social-login', socialLogin);
router.get('/:provider', initiateOAuth);
router.get('/:provider/callback', handleOAuthCallback);

export default router;
