<template>
  <!-- /chat 专用布局：header + 全宽三栏（lms 的 Layout 带 UContainer 限宽，不适合工作台） -->
  <!-- allow-copy：全站默认禁止选中复制，工作台里放开（.allow-copy 同时被 CSS 与 no-copy 插件识别） -->
  <div class="allow-copy h-[100dvh] flex flex-col overflow-hidden">
    <LayoutHeader />
    <div class="flex-1 min-h-0">
      <slot />
    </div>
  </div>
</template>
