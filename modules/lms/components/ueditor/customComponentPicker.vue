<template>
    <UModal v-model:open="open" :ui="{ content: 'sm:max-w-xl' }">
        <template #content>
            <div class="flex flex-col">
                <div class="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-800">
                    <h3 class="text-lg font-semibold">{{ t('ueditor.insertCustomComponent') }}</h3>
                    <UButton icon="i-lucide-x" color="neutral" variant="ghost" size="sm" @click="open = false" />
                </div>
                <div class="p-4 max-h-[60vh] overflow-auto">
                    <div v-if="!items.length" class="text-sm text-gray-400 py-8 text-center">
                        {{ t('ueditor.customEmptyList') }}
                    </div>
                    <div v-else class="flex flex-col gap-2">
                        <button v-for="c in items" :key="c.id" type="button" @click="pick(c)"
                            class="flex items-center gap-3 p-3 rounded border border-gray-200 dark:border-gray-800 text-left transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
                            <UIcon :name="c.icon || 'i-lucide-puzzle'" class="text-xl text-gray-500 shrink-0" />
                            <div class="flex-1 min-w-0">
                                <div class="font-medium text-sm truncate">{{ c.name }}</div>
                                <div v-if="c.description" class="text-xs text-gray-400 truncate">{{ c.description }}</div>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        </template>
    </UModal>
</template>

<script setup>
const open = defineModel({ default: false })
const emit = defineEmits(['select'])
const { t } = useI18n()

const items = ref([])

watch(open, async (v) => {
    if (!v) return
    try {
        const res = await $fetch('/api/custom-components/list')
        items.value = res?.success ? (res.data?.items || []) : []
    } catch {
        items.value = []
    }
})

function pick(c) {
    emit('select', c.id)
    open.value = false
}
</script>
