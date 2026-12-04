<template>
    <div class="w-full space-y-3 flex flex-col">
        <!-- 组件选择 -->
        <div class="flex items-center gap-2">
            <label class="text-xs text-gray-500 shrink-0 w-16">{{ t('ueditor.customComponent') }}</label>
            <USelect v-model="selectedId" :items="componentOptions" size="xs" class="w-64"
                :placeholder="t('ueditor.customComponent')" />
        </div>

        <!-- 参数：按 manifest.props 渲染表单；无清单时用 JSON 编辑 -->
        <template v-if="selectedId && schemaProps.length">
            <div v-for="p in schemaProps" :key="p.key" class="flex items-center gap-2">
                <label class="text-xs text-gray-500 shrink-0 w-16 truncate" :title="p.label || p.key">
                    {{ p.label || p.key }}
                </label>
                <USwitch v-if="p.type === 'boolean'" v-model="localProps[p.key]" size="sm" />
                <UInput v-else-if="p.type === 'number'" v-model.number="localProps[p.key]" type="number" size="xs"
                    class="w-48" />
                <UInput v-else v-model="localProps[p.key]" size="xs" class="w-72" />
            </div>
        </template>

        <template v-else-if="selectedId">
            <div class="text-xs text-gray-400">{{ t('ueditor.customNoSchema') }}</div>
            <div class="h-[220px]">
                <Monaco v-model="propsJson" language="json" />
            </div>
        </template>

        <!-- 高度（留空按组件清单/内容自适应） -->
        <div class="flex items-center gap-2">
            <label class="text-xs text-gray-500 shrink-0 w-16">{{ t('ueditor.customHeight') }}</label>
            <UInput v-model.number="height" type="number" size="xs" min="0" class="w-32" placeholder="auto" />
        </div>

        <UButton size="xs" color="primary" class="self-end mt-1" @click="emit('close')">
            {{ t('common.save') }}
        </UButton>
    </div>
</template>

<script setup>
const props = defineProps({
    componentId: { type: [Number, String], default: 0 },
    propsData: { type: Object, default: () => ({}) },
    height: { type: [Number, String], default: 0 },
})
const emit = defineEmits(['change-id', 'change-props', 'change-height', 'close'])
const { t } = useI18n()

const components = ref([])
const selectedId = ref(Number(props.componentId) || 0)
const height = ref(Number(props.height) || 0)
const localProps = reactive({ ...(props.propsData || {}) })
const propsJson = ref(JSON.stringify(props.propsData || {}, null, 2))

const componentOptions = computed(() => components.value.map(c => ({ label: c.name, value: c.id })))
const selectedComponent = computed(() => components.value.find(c => c.id === selectedId.value) || null)
const schemaProps = computed(() => {
    const p = selectedComponent.value?.manifest?.props
    return Array.isArray(p) ? p : []
})

function initDefaults() {
    for (const p of schemaProps.value) {
        if (p.key && localProps[p.key] === undefined && p.default !== undefined) {
            localProps[p.key] = p.default
        }
    }
}

onMounted(async () => {
    try {
        const res = await $fetch('/api/custom-components/list')
        if (res?.success) components.value = res.data?.items || []
    } catch { /* noop */ }
    initDefaults()
})

// 切换组件：清空实例参数、按清单填默认值并上报
watch(selectedId, (id) => {
    for (const k of Object.keys(localProps)) delete localProps[k]
    propsJson.value = '{}'
    initDefaults()
    emit('change-id', Number(id) || 0)
    emit('change-props', { ...localProps })
})

// 参数实时上报（schema 模式）
watch(localProps, () => {
    if (schemaProps.value.length) emit('change-props', { ...localProps })
}, { deep: true })

// 参数实时上报（JSON 模式）
watch(propsJson, (v) => {
    if (schemaProps.value.length) return
    try {
        emit('change-props', v ? JSON.parse(v) : {})
    } catch { /* 非法 JSON 暂不上报 */ }
})

watch(height, (h) => emit('change-height', Number(h) || 0))
</script>
