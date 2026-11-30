<template>
  <div class="ps-page">
    <Ide v-model="code" language="pseudocode" />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: false })

const code = ref(`DECLARE Name : STRING
INPUT Name
OUTPUT "Hello, ", Name`)
</script>

<style scoped>
.ps-page {
  height: 100vh;
  padding: 16px;
  box-sizing: border-box;
}
</style>
