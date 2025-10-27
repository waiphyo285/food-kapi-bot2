import type { Context } from 'hono'

/**
 * Standard API response utilities
 * Provides consistent response format across all endpoints
 */

export interface ApiResponse<T = any> {
    success: boolean
    data?: T
    error?: string
    message?: string
    pagination?: {
        page: number
        limit: number
        total: number
        pages: number
    }
}

/**
 * Success response with data
 */
export function success<T>(c: Context, data: T, message?: string, statusCode = 200) {
    const response: ApiResponse<T> = {
        success: true,
        data,
    }

    if (message) {
        response.message = message
    }

    return c.json(response, statusCode)
}

/**
 * Success response with pagination
 */
export function successWithPagination<T>(
    c: Context,
    data: T,
    pagination: {
        page: number
        limit: number
        total: number
        pages: number
    },
) {
    return c.json({
        success: true,
        data,
        pagination,
    })
}

/**
 * Error response
 */
export function error(c: Context, message: string, statusCode = 500) {
    return c.json(
        {
            success: false,
            error: message,
        },
        statusCode,
    )
}

/**
 * Bad request (400)
 */
export function badRequest(c: Context, message = 'Bad request') {
    return error(c, message, 400)
}

/**
 * Unauthorized (401)
 */
export function unauthorized(c: Context, message = 'Unauthorized') {
    return error(c, message, 401)
}

/**
 * Forbidden (403)
 */
export function forbidden(c: Context, message = 'Forbidden') {
    return error(c, message, 403)
}

/**
 * Not found (404)
 */
export function notFound(c: Context, message = 'Not found') {
    return error(c, message, 404)
}

/**
 * Server error (500)
 */
export function serverError(c: Context, message = 'Internal server error') {
    return error(c, message, 500)
}

/**
 * Created (201)
 */
export function created<T>(c: Context, data: T, message = 'Created successfully') {
    return success(c, data, message, 201)
}

/**
 * No content (204)
 */
export function noContent(c: Context) {
    return c.body(null, 204)
}

/**
 * Validation error (422)
 */
export function validationError(c: Context, errors: any) {
    return c.json(
        {
            success: false,
            error: 'Validation failed',
            errors,
        },
        422,
    )
}
