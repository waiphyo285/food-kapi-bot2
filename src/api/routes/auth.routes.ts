import type { Hono } from 'hono'
import type { Env } from '#root/server/environment.js'
import * as authController from '#root/api/controllers/auth.controller.js'
import { authMiddleware } from '#root/api/middlewares/auth.middleware.js'

export function registerAuthRoutes(app: Hono<Env>) {
    // Public routes
    app.post('/api/auth/login', authController.login)

    // Protected routes
    app.get('/api/auth/me', authMiddleware, authController.me)
}
