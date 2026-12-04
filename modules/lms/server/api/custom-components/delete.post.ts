import { db, schema } from '@nuxthub/db'
import { eq } from 'drizzle-orm'

/** 删除自定义组件（仅管理员，软删除，避免破坏历史内容引用） */
export default eventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readBody(event)
  const id = Number(body?.id)
  if (!id) return cResp(null, '组件 ID 无效', false)

  try {
    const existing = await db.query.customComponents.findFirst({
      where: eq(schema.customComponents.id, id),
    })
    if (!existing || existing.deletedAt) return cResp(null, '组件不存在', false)

    await db
      .update(schema.customComponents)
      .set({ deletedAt: new Date() })
      .where(eq(schema.customComponents.id, id))
    return cResp({ id })
  } catch (error: any) {
    return cResp(null, error.message || '删除失败', false)
  }
})
