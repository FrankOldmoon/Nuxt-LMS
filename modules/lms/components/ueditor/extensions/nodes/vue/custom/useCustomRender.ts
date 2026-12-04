import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { buildCustomSrcdoc } from './buildSrcdoc'

interface CustomSource {
  code: string
  manifest: any
}

// 模块级缓存：同一组件在页面内多处引用时只请求一次
const sourceCache = new Map<number, CustomSource>()

export interface CustomRenderProps {
  node?: any
}

export function useCustomRender(props: CustomRenderProps, iframeEl?: any) {
  const contentBox = ref<any>(null)
  const autoHeight = ref(500)
  const isFullscreen = ref(false)
  const loading = ref(false)
  const error = ref('')

  const { courseId, chapterId } = useLmsContext()
  const { user } = useAuth()
  const classId = computed(() => user.value?.defaultClass?.id || user.value?.classId || 0)

  // 节点内容：{ id, props }（以 JSON 字符串存储在 vue 节点的 content 属性里）
  const config = computed(() => {
    const raw = props.node?.attrs?.content
    if (!raw) return { id: 0, props: {} as Record<string, any> }
    if (typeof raw === 'object') {
      return { id: Number((raw as any).id) || 0, props: (raw as any).props || {} }
    }
    try {
      const parsed = JSON.parse(raw)
      return { id: Number(parsed?.id) || 0, props: parsed?.props || {} }
    } catch {
      return { id: 0, props: {} as Record<string, any> }
    }
  })

  const source = ref<CustomSource | null>(null)

  async function loadSource(id: number) {
    if (!import.meta.client) return
    if (!id) {
      source.value = null
      return
    }
    error.value = ''
    const cached = sourceCache.get(id)
    if (cached) {
      source.value = cached
      return
    }
    loading.value = true
    try {
      const res: any = await $fetch('/api/custom-components/source', { query: { id } })
      if (res?.success && res.data) {
        const entry = { code: res.data.code || '', manifest: res.data.manifest || {} }
        sourceCache.set(id, entry)
        source.value = entry
      } else {
        error.value = res?.msg || '组件加载失败'
      }
    } catch (e: any) {
      error.value = e?.message || '组件加载失败'
    } finally {
      loading.value = false
    }
  }

  watch(() => config.value.id, (id) => loadSource(id), { immediate: true })

  const context = computed(() => ({
    username: user.value?.name || '',
    courseId: courseId.value || 0,
    chapterId: chapterId.value || 0,
    room: classId.value && chapterId.value ? `${chapterId.value}_${classId.value}` : '',
  }))

  const iframeContent = computed(() => {
    if (!source.value) return ''
    return buildCustomSrcdoc(source.value.code, config.value.props, context.value)
  })

  // 高度优先级：手动 height > manifest.defaultHeight > 内容自适应
  const fixedHeight = computed(() => {
    const h = Number(props.node?.attrs?.height)
    if (h > 0) return h
    const mh = Number(source.value?.manifest?.defaultHeight)
    return mh > 0 ? mh : 0
  })
  const iframeHeight = computed(() => (fixedHeight.value > 0 ? fixedHeight.value : autoHeight.value))

  function onMessage(e: MessageEvent) {
    // 只接受当前 iframe 上报的高度，避免同页多个节点（含 html 节点）互相覆盖
    if (!iframeEl?.value || e.source !== iframeEl.value.contentWindow) return
    const d = e.data
    if (d && typeof d === 'object' && d.type === 'html-node-height' && d.height > 0) {
      autoHeight.value = Math.ceil(Number(d.height))
    }
  }

  function onFullscreenChange() {
    isFullscreen.value = document.fullscreenElement === contentBox.value
  }

  function toggleFullscreen() {
    if (!import.meta.client) return
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    } else {
      contentBox.value?.requestFullscreen().catch(() => {})
    }
  }

  onMounted(() => {
    window.addEventListener('message', onMessage)
    document.addEventListener('fullscreenchange', onFullscreenChange)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('message', onMessage)
    document.removeEventListener('fullscreenchange', onFullscreenChange)
    if (import.meta.client && document.fullscreenElement === contentBox.value) {
      document.exitFullscreen().catch(() => {})
    }
  })

  return {
    contentBox,
    loading,
    error,
    iframeHeight,
    isFullscreen,
    iframeContent,
    toggleFullscreen,
  }
}
