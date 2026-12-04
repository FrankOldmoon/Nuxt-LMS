<template>
    <div class="p-2">
        <Edit v-if="showConfig" :component-id="componentId" :props-data="propsData" :height="nodeHeight"
            @change-id="onComponentChange" @change-props="onPropsChange" @change-height="onHeightChange"
            @close="showConfig = false" />
    </div>
    <div class="vue-node-body p-2">
        <Render :node="node" />
    </div>
</template>

<script setup>
import { nodeViewProps } from '@tiptap/vue-3'
import Edit from './edit.vue'
import Render from './render.vue'

const props = defineProps(nodeViewProps)
const { t } = useI18n()

const showConfig = inject('nodeViewShowConfig')
const meta = inject('nodeViewMeta')

meta.title = t('ueditor.insertCustomComponent')
meta.icon = 'i-lucide-puzzle'
meta.hasSettings = true

// 节点内容以 JSON 字符串存储：{ id: 组件 id, props: 实例参数 }
const parsed = computed(() => {
    const raw = props.node.attrs.content
    if (raw && typeof raw === 'object') return raw
    try { return JSON.parse(raw || '{}') } catch { return {} }
})
const componentId = computed(() => Number(parsed.value.id) || 0)
const propsData = computed(() => parsed.value.props || {})
const nodeHeight = computed(() => Number(props.node.attrs.height) || 0)

function writeContent(id, pd) {
    props.updateAttributes({ content: JSON.stringify({ id: Number(id) || 0, props: pd || {} }) })
}
function onComponentChange(id) {
    writeContent(id, {})
}
function onPropsChange(pd) {
    writeContent(componentId.value, pd)
}
function onHeightChange(h) {
    props.updateAttributes({ height: Number(h) > 0 ? Number(h) : null })
}
</script>
