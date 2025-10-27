import type { Context } from 'hono'
import * as response from '#root/api/utils/response.js'
import { authenticateUser } from '#root/api/services/auth.service.js'
import { owners } from '#root/data/owners.js'

export async function login(c: Context) {
  try {
    const hashKey = c.req.header('wushuwar')
    const body = await c.req.json()
    const { owner_code } = body

    if (!hashKey)
      return response.unauthorized(c, 'Missing authentication header')

    if (!owner_code)
      return response.badRequest(c, 'owner_code is required')

    const owner = owners.find(o => o.code === owner_code)

    if (!owner)
      return response.unauthorized(c, 'Invalid owner code')

    const token = authenticateUser(hashKey, owner)

    if (!token)
      return response.unauthorized(c, 'Authentication failed')

    c.var.logger.info({ ownerId: owner.id, msg: 'Owner logged in' })

    return response.success(c, {
      ...owner,
      token,
    })
  }
  catch (error: any) {
    c.var.logger.error({ err: error, endpoint: 'login' })
    return response.serverError(c)
  }
}

export async function me(c: Context) {
  try {
    const user = c.get('user')
    return response.success(c, user)
  }
  catch (error: any) {
    c.var.logger.error({ err: error, endpoint: 'me' })
    return response.serverError(c)
  }
}
