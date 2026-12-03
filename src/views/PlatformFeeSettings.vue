<template>
  <section class="page-shell">
    <header class="page-heading"><h2>抽成配置管理</h2></header>
    <PlatformFeeForm class="page-card" scope="personal" label="个人订单抽成费用" order-label="个人" commission-label="推荐达人佣金" />
    <PlatformFeeForm class="page-card" scope="enterprise" label="企业订单抽成费用" order-label="企业" commission-label="合作伙伴佣金" />
    <PlatformFeeForm class="page-card" scope="referrer" label="推荐达人抽成配置" order-label="个人" />
  </section>
</template>

<script setup>
import PlatformFeeForm from '@/components/PlatformFeeForm.vue'
</script>
