<template>
  <section v-loading="loading">
    <el-alert v-if="loadFailed" title="配置加载失败" type="error" :closable="false" />
    <el-button v-if="loadFailed" @click="loadRate">重新加载</el-button>
    <el-form v-if="savedRate !== null" label-position="top" @submit.prevent="saveRate">
      <el-form-item :label="label">
        <el-input-number v-model="rate" :min="minRate" :max="99" :disabled="saving" />
        <span class="unit">%</span>
        <div v-if="scope === 'referrer'" class="hint">请输入整数，最低 0%，最高为当前个人订单平台抽成比例。</div>
        <div v-else class="hint">请输入 3 至 99 的整数。最低 3%，需为{{ commissionLabel }}预留平台抽成。</div>
      </el-form-item>
      <el-button type="primary" native-type="submit" :disabled="!canSave" :loading="saving">保存</el-button>
    </el-form>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'

const props = defineProps({
  scope: { type: String, required: true },
  label: { type: String, required: true },
  orderLabel: { type: String, required: true },
  commissionLabel: { type: String, default: '' }
})
const endpoint = `/admin/system-config/platform-fees/${props.scope}`
const rate = ref(null)
const savedRate = ref(null)
const loading = ref(false)
const loadFailed = ref(false)
const saving = ref(false)
const minRate = computed(() => props.scope === 'referrer' ? 0 : 3)
const canSave = computed(() => Number.isInteger(rate.value) && rate.value >= minRate.value && rate.value <= 99 && rate.value !== savedRate.value && !saving.value)

async function loadRate() {
  loading.value = true
  loadFailed.value = false
  try {
    const { data } = await request.get(endpoint)
    savedRate.value = rate.value = data.rate
  } catch {
    loadFailed.value = true
  } finally {
    loading.value = false
  }
}

async function saveRate() {
  if (!canSave.value) return
  const nextRate = rate.value
  saving.value = true
  try {
    await ElMessageBox.confirm(
      `${props.label}由 ${savedRate.value}% 调整为 ${nextRate}%。仅对保存后新创建的${props.orderLabel}订单生效。`,
      '确认修改抽成',
      { confirmButtonText: '确认保存', cancelButtonText: '取消' }
    )
    const { data } = await request.put(endpoint, { rate: nextRate })
    savedRate.value = rate.value = data.rate
    ElMessage.success('配置已保存')
  } catch {
    // 取消保留编辑值，请求失败由统一拦截器提示。
  } finally {
    saving.value = false
  }
}

onMounted(loadRate)
</script>

<style scoped>
.unit { margin-left: 8px; }
.hint { width: 100%; color: var(--el-text-color-secondary); }
</style>
