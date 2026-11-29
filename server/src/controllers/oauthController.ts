import { Request, Response } from 'express';
import mongoose from 'mongoose';
import User from '../models/User';
import generateToken from '../utils/generateToken';

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Preset mock profiles for instant 1-click test/demo mode
export const DEMO_PROFILES: Record<string, { name: string; email: string; photo: string }> = {
    google: {
        name: 'Alex Rivera (Google)',
        email: 'alex.rivera.google@gmail.com',
        photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    },
    microsoft: {
        name: 'Sarah Turner (Microsoft)',
        email: 'sarah.turner@outlook.com',
        photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    },
    linkedin: {
        name: 'David Chen (LinkedIn)',
        email: 'david.chen.pro@linkedin.com',
        photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    },
};

// Helper to find or create an OAuth user
export const findOrCreateOAuthUser = async ({
    email,
    name,
    profilePhoto,
    provider,
    providerId,
}: {
    email: string;
    name: string;
    profilePhoto?: string;
    provider: 'google' | 'microsoft' | 'linkedin';
    providerId?: string;
}) => {
    let user = await User.findOne({ email });

    if (!user) {
        user = await User.create({
            name,
            email,
            profilePhoto: profilePhoto || '',
            authProvider: provider,
            providerId: providerId || `${provider}_${Date.now()}`,
            skillsOffered: ['Communication', 'Problem Solving'],
            skillsWanted: ['Web Development', 'Design'],
            experienceLevel: 'Beginner',
            credits: 50,
            role: 'user',
            unlockedLectures: [],
        });
    } else {
        // Update provider or photo if missing
        if (!user.authProvider || user.authProvider === 'local') {
            user.authProvider = provider;
        }
        if (!user.profilePhoto && profilePhoto) {
            user.profilePhoto = profilePhoto;
        }
        if (providerId && !user.providerId) {
            user.providerId = providerId;
        }
        await user.save();
    }

    // Mirror to 'skill-sync', 'skillsync' and 'skill-barter' so all databases always stay in sync!
    try {
        const client = mongoose.connection.getClient();
        const targetDbs = ['skill-sync', 'skillsync', 'skill-barter'];
        for (const dbName of targetDbs) {
            const db = client.db(dbName);
            await db.collection('users').updateOne(
                { email: user.email },
                { $set: user.toObject() },
                { upsert: true }
            );
        }
    } catch (syncErr) {
        console.warn('Sync between skill-sync and skillsync note:', syncErr);
    }

    return user;
};

// @desc    Get OAuth status and provider configs
// @route   GET /api/auth/oauth/config
// @access  Public
export const getOAuthConfig = async (_req: Request, res: Response): Promise<void> => {
    res.json({
        google: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
        microsoft: !!(process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET),
        linkedin: !!(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET),
        frontendUrl: FRONTEND_URL,
    });
};

// @desc    Initiate OAuth redirect
// @route   GET /api/auth/oauth/:provider
// @access  Public
export const initiateOAuth = async (req: Request, res: Response): Promise<void> => {
    const provider = String(req.params.provider || '');
    const mode = (req.query.mode as string) || '';

    if (!['google', 'microsoft', 'linkedin'].includes(provider)) {
        res.status(400).json({ message: 'Unsupported OAuth provider' });
        return;
    }

    // 1. GOOGLE
    if (provider === 'google') {
        const clientId = process.env.GOOGLE_CLIENT_ID;
        const callbackUrl = process.env.GOOGLE_CALLBACK_URL || `http://localhost:${process.env.PORT || 5005}/api/auth/oauth/google/callback`;

        if (clientId && mode !== 'demo') {
            const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(callbackUrl)}&response_type=code&scope=openid%20profile%20email&access_type=offline&prompt=select_account`;
            res.redirect(googleAuthUrl);
            return;
        }

        // Fallback demo redirect
        res.redirect(`${FRONTEND_URL}/oauth/callback?demo=google`);
        return;
    }

    // 2. MICROSOFT
    if (provider === 'microsoft') {
        const clientId = process.env.MICROSOFT_CLIENT_ID;
        const tenantId = process.env.MICROSOFT_TENANT_ID || 'common';
        const callbackUrl = process.env.MICROSOFT_CALLBACK_URL || `http://localhost:${process.env.PORT || 5005}/api/auth/oauth/microsoft/callback`;

        if (clientId && mode !== 'demo') {
            const msAuthUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize?client_id=${clientId}&response_type=code&redirect_uri=${encodeURIComponent(callbackUrl)}&response_mode=query&scope=openid%20profile%20email%20User.Read`;
            res.redirect(msAuthUrl);
            return;
        }

        res.redirect(`${FRONTEND_URL}/oauth/callback?demo=microsoft`);
        return;
    }

    // 3. LINKEDIN
    if (provider === 'linkedin') {
        const clientId = process.env.LINKEDIN_CLIENT_ID;
        const callbackUrl = process.env.LINKEDIN_CALLBACK_URL || `http://localhost:${process.env.PORT || 5005}/api/auth/oauth/linkedin/callback`;

        if (clientId && mode !== 'demo') {
            const linkedinAuthUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(callbackUrl)}&scope=openid%20profile%20email`;
            res.redirect(linkedinAuthUrl);
            return;
        }

        res.redirect(`${FRONTEND_URL}/oauth/callback?demo=linkedin`);
        return;
    }
};

// @desc    OAuth Callback endpoint
// @route   GET /api/auth/oauth/:provider/callback
// @access  Public
export const handleOAuthCallback = async (req: Request, res: Response): Promise<void> => {
    const provider = String(req.params.provider || '');
    const { code, error, error_description } = req.query;

    if (error) {
        console.error(`OAuth error from ${provider}:`, error, error_description);
        res.redirect(`${FRONTEND_URL}/login?error=${encodeURIComponent(String(error_description || error))}`);
        return;
    }

    if (!code || typeof code !== 'string') {
        res.redirect(`${FRONTEND_URL}/login?error=Missing_authorization_code`);
        return;
    }

    try {
        let email = '';
        let name = '';
        let profilePhoto = '';
        let providerId = '';

        if (provider === 'google') {
            const callbackUrl = process.env.GOOGLE_CALLBACK_URL || `http://localhost:${process.env.PORT || 5005}/api/auth/oauth/google/callback`;
            const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    code,
                    client_id: process.env.GOOGLE_CLIENT_ID || '',
                    client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
                    redirect_uri: callbackUrl,
                    grant_type: 'authorization_code',
                }),
            });

            const tokenData = await tokenRes.json();
            if (!tokenRes.ok || !tokenData.access_token) {
                throw new Error(tokenData.error_description || 'Failed to exchange Google token');
            }

            const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${tokenData.access_token}` },
            });
            const userData = await userRes.json();

            email = userData.email;
            name = userData.name || userData.email.split('@')[0];
            profilePhoto = userData.picture || '';
            providerId = userData.sub;
        } else if (provider === 'microsoft') {
            const tenantId = process.env.MICROSOFT_TENANT_ID || 'common';
            const callbackUrl = process.env.MICROSOFT_CALLBACK_URL || `http://localhost:${process.env.PORT || 5005}/api/auth/oauth/microsoft/callback`;
            const tokenRes = await fetch(`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    client_id: process.env.MICROSOFT_CLIENT_ID || '',
                    client_secret: process.env.MICROSOFT_CLIENT_SECRET || '',
                    code,
                    redirect_uri: callbackUrl,
                    grant_type: 'authorization_code',
                }),
            });

            const tokenData = await tokenRes.json();
            if (!tokenRes.ok || !tokenData.access_token) {
                throw new Error(tokenData.error_description || 'Failed to exchange Microsoft token');
            }

            const userRes = await fetch('https://graph.microsoft.com/v1.0/me', {
                headers: { Authorization: `Bearer ${tokenData.access_token}` },
            });
            const userData = await userRes.json();

            email = userData.mail || userData.userPrincipalName;
            name = userData.displayName || email.split('@')[0];
            providerId = userData.id;
        } else if (provider === 'linkedin') {
            const callbackUrl = process.env.LINKEDIN_CALLBACK_URL || `http://localhost:${process.env.PORT || 5005}/api/auth/oauth/linkedin/callback`;
            const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    grant_type: 'authorization_code',
                    code,
                    client_id: process.env.LINKEDIN_CLIENT_ID || '',
                    client_secret: process.env.LINKEDIN_CLIENT_SECRET || '',
                    redirect_uri: callbackUrl,
                }),
            });

            const tokenData = await tokenRes.json();
            if (!tokenRes.ok || !tokenData.access_token) {
                throw new Error(tokenData.error_description || 'Failed to exchange LinkedIn token');
            }

            const userRes = await fetch('https://api.linkedin.com/v2/userinfo', {
                headers: { Authorization: `Bearer ${tokenData.access_token}` },
            });
            const userData = await userRes.json();

            email = userData.email;
            name = userData.name || `${userData.given_name || ''} ${userData.family_name || ''}`.trim();
            profilePhoto = userData.picture || '';
            providerId = userData.sub;
        } else {
            res.redirect(`${FRONTEND_URL}/login?error=Unsupported_provider`);
            return;
        }

        if (!email) {
            res.redirect(`${FRONTEND_URL}/login?error=Unable_to_fetch_email`);
            return;
        }

        const user = await findOrCreateOAuthUser({
            email,
            name: name || 'User',
            profilePhoto,
            provider: provider as 'google' | 'microsoft' | 'linkedin',
            providerId,
        });

        const token = generateToken(user._id.toString());
        res.redirect(`${FRONTEND_URL}/oauth/callback?token=${token}&provider=${provider}`);
    } catch (err: any) {
        console.error('OAuth callback execution error:', err.message);
        res.redirect(`${FRONTEND_URL}/login?error=${encodeURIComponent(err.message || 'OAuth authentication failed')}`);
    }
};

// @desc    Direct social login / demo login
// @route   POST /api/auth/oauth/social-login
// @access  Public
export const socialLogin = async (req: Request, res: Response): Promise<void> => {
    try {
        const { provider, email, name, profilePhoto, providerId } = req.body;

        if (!provider || !['google', 'microsoft', 'linkedin'].includes(provider)) {
            res.status(400).json({ message: 'Invalid or missing provider' });
            return;
        }

        // Use supplied info or provider demo defaults
        const defaults = DEMO_PROFILES[provider] || DEMO_PROFILES.google;
        const targetEmail = (email && email.trim()) || defaults.email;
        const targetName = (name && name.trim()) || defaults.name;
        const targetPhoto = profilePhoto || defaults.photo;

        const user = await findOrCreateOAuthUser({
            email: targetEmail,
            name: targetName,
            profilePhoto: targetPhoto,
            provider: provider as 'google' | 'microsoft' | 'linkedin',
            providerId: providerId || `${provider}_demo_${Date.now()}`,
        });

        const token = generateToken(user._id.toString());

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            profilePhoto: user.profilePhoto,
            experienceLevel: user.experienceLevel,
            availability: user.availability,
            credits: user.credits,
            role: user.role,
            authProvider: user.authProvider,
            unlockedLectures: user.unlockedLectures,
            token,
        });
    } catch (err: any) {
        console.error('Social login error:', err);
        res.status(500).json({ message: err.message || 'Social login failed' });
    }
};
