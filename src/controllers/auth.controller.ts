import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import {
  setSessionCookie,
  clearSessionCookie,
  SESSION_COOKIE_NAME,
} from '../auth/session';
import {
  generateCsrfToken,
  setCsrfCookie,
  CSRF_COOKIE_NAME,
} from '../auth/csrf';

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password, displayName } = req.body;
      const { user, sessionToken } = await authService.register(
        email,
        password,
        displayName,
        req.ip,
        req.headers['user-agent']
      );

      setSessionCookie(res, sessionToken);

      const csrfToken = generateCsrfToken();
      setCsrfCookie(res, csrfToken);

      res.status(201).json({
        user,
        csrfToken,
        sessionToken,
      });
    } catch (err) {
      next(err);
    }
  }

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const { user, sessionToken } = await authService.login(
        email,
        password,
        req.ip,
        req.headers['user-agent']
      );

      setSessionCookie(res, sessionToken);

      const csrfToken = generateCsrfToken();
      setCsrfCookie(res, csrfToken);

      res.json({
        user,
        csrfToken,
        sessionToken,
      });
    } catch (err) {
      next(err);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const token = req.cookies?.[SESSION_COOKIE_NAME];
      await authService.logout(token, req.user);

      clearSessionCookie(res);
      res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });

      res.json({ success: true, message: 'Logged out successfully' });
    } catch (err) {
      next(err);
    }
  }

  async me(req: Request, res: Response): Promise<void> {
    const csrfToken = generateCsrfToken();
    setCsrfCookie(res, csrfToken);

    res.json({
      user: req.user,
      csrfToken,
    });
  }

  async getCsrf(req: Request, res: Response): Promise<void> {
    const csrfToken = generateCsrfToken();
    setCsrfCookie(res, csrfToken);
    res.json({ csrfToken });
  }

  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { currentPassword, newPassword } = req.body;
      await authService.changePassword(req.user!.id, currentPassword, newPassword, req.ip);

      clearSessionCookie(res);
      res.json({
        success: true,
        message: 'Password updated successfully. Please log in with your new password.',
      });
    } catch (err) {
      next(err);
    }
  }

  async updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { displayName } = req.body;
      const updatedUser = await authService.updateProfile(req.user!.id, displayName, req.ip);
      res.json({
        user: updatedUser,
        message: 'Profile updated successfully',
      });
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();
