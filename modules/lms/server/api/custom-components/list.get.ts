import { db, schema } from '@nuxthub/db'
import { and, asc, eq, isNull } from 'drizzle-orm'

/**
 * 自定义组件列表（供 ueditor 组件选择器使用）
 * 仅返回启用中、未删除组件的元信息（不含源码，避免列表接口过大）
 */
export default eventHandler(async () => {
  try {
    const items = await db
      .select({
        id: schema.customComponents.id,
        name: schema.customComponents.name,
        slug: schema.customComponents.slug,
        icon: schema.customComponents.icon,
        description: schema.customComponents.description,
        manifest: schema.customComponents.manifest,
        updatedAt: schema.customComponents.updatedAt,
      })
      .from(schema.customComponents)
      .where(and(eq(schema.customComponents.enabled, true), isNull(schema.customComponents.deletedAt)))
      .orderBy(asc(schema.customComponents.id))

    return cResp({ items })
  } catch (error: any) {
    return cResp(null, error.message || '查询自定义组件失败', false)
  }
})
