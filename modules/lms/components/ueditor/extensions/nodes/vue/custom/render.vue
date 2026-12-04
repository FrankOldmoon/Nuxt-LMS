<template>
  <div ref="contentBox" class="relative border border-gray-200 rounded-md bg-white overflow-hidden">
    <!-- 右上角全屏按钮 -->
    <button v-if="iframeContent" @click="toggleFullscreen"
      :class="isFullscreen ? 'opacity-10 hover:opacity-100' : ''"
      class="absolute top-2 right-2 text-xs px-2.5 py-1 bg-gray-100 text-green-600 rounded hover:bg-green-200 transition-colors cursor-pointer z-10">
      {{ $t('common.fullscreen') }}
    </button>

    <div v-if="loading" class="p-4 text-sm text-gray-400">{{ $t('common.loading') }}</div>
    <div v-else-if="error" class="p-4 text-sm text-red-500">{{ error }}</div>
    <div v-else-if="!iframeContent" class="p-4 text-sm text-gray-400">{{ $t('ueditor.customEmpty') }}</div>

    <!--
      iframe 完全隔离管理员上传的组件代码：sandbox="allow-scripts" 允许脚本运行，
      但不带 allow-same-origin，脚本处于独立源，无法访问 LMS 的 cookie / DOM / localStorage。
    -->
    <iframe v-else ref="iframeEl" :srcdoc="iframeContent" sandbox="allow-scripts" class="w-full"
      :style="{ height: isFullscreen ? '100vh' : iframeHeight + 'px', border: 0 }" />
  </div>
</template>

<script setup>
import { useCustomRender } from './useCustomRender'

const props = defineProps({
  node: Object,
})

const iframeEl = ref(null)
const { contentBox, loading, error, iframeHeight, isFullscreen, iframeContent, toggleFullscreen } = useCustomRender(props, iframeEl)
</script>

<style scoped>
/* 全屏时容器撑满屏幕 */
div:fullscreen {
  background: #fff;
  width: 100vw;
  height: 100vh;
  overflow: auto;
}
</style>
