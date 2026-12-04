import { db, schema } from '@nuxthub/db'
import { eq } from 'drizzle-orm'

/**
 * 自定义组件源码（供渲染器在沙箱 iframe 中加载）
 *
 * 与列表接口不同：这里**不限制 enabled**——已发布内容引用过的组件即使被停用，
 * 也必须继续可渲染，避免停用后历史页面直接空白；仅排除已软删除的组件。
 */
export default eventHandler(async (event) => {
  const id = requireQueryId(event)
  if (!id) {
    return cResp(null, '组件 ID 无效', false)
  }

  const row = await db.query.customComponents.findFirst({
    where: eq(schema.customComponents.id, id),
  })

  if (!row || row.deletedAt) {
    return cResp(null, '组件不存在', false)
  }

  return cResp({
    id: row.id,
    name: row.name,
    slug: row.slug,
    icon: row.icon,
    manifest: row.manifest,
    code: row.code,
    updatedAt: row.updatedAt,
  })
})
