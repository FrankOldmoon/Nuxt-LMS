import { db, schema } from '@nuxthub/db'
import { and, eq, isNull, ne } from 'drizzle-orm'

/** 宽松解析 JSON：对象直接返回，字符串尝试 parse，失败回退 */
function parseJson(val: any, fallback: any) {
  if (val === undefined || val === null || val === '') return fallback
  if (typeof val === 'object') return val
  try {
    return JSON.parse(val)
  } catch {
    return fallback
  }
}

/**
 * 新增/更新自定义组件（仅管理员）
 * body: { id?, name, slug, icon?, description?, manifest?, code?, enabled? }
 */
export default eventHandler(async (event) => {
  const user = await requireAdmin(event)
  const body = await readBody(event)

  const name = String(body?.name || '').trim()
  const slug = String(body?.slug || '').trim()
  if (!name) return cResp(null, '组件名称不能为空', false)
  if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(slug)) {
    return cResp(null, 'slug 需以字母开头，仅含字母/数字/下划线/连字符', false)
  }

  const payload = {
    name,
    slug,
    icon: body?.icon ? String(body.icon) : 'i-lucide-puzzle',
    description: body?.description != null ? String(body.description) : null,
    manifest: parseJson(body?.manifest, {}),
    code: String(body?.code ?? ''),
    enabled: body?.enabled !== false,
  }

  try {
    if (body?.id) {
      const id = Number(body.id)
      const existing = await db.query.customComponents.findFirst({
        where: eq(schema.customComponents.id, id),
      })
      if (!existing || existing.deletedAt) return cResp(null, '组件不存在', false)

      const dup = await db.query.customComponents.findFirst({
        where: and(
          eq(schema.customComponents.slug, slug),
          ne(schema.customComponents.id, id),
          isNull(schema.customComponents.deletedAt),
        ),
      })
      if (dup) return cResp(null, 'slug 已被占用', false)

      await db
        .update(schema.customComponents)
        .set({ ...payload, updatedAt: new Date() })
        .where(eq(schema.customComponents.id, id))
      return cResp({ id })
    }

    const dup = await db.query.customComponents.findFirst({
      where: and(eq(schema.customComponents.slug, slug), isNull(schema.customComponents.deletedAt)),
    })
    if (dup) return cResp(null, 'slug 已被占用', false)

    const inserted = await db
      .insert(schema.customComponents)
      .values({ ...payload, userId: user.id })
      .returning({ id: schema.customComponents.id })
    return cResp({ id: inserted?.[0]?.id })
  } catch (error: any) {
    return cResp(null, error.message || '保存失败', false)
  }
})
