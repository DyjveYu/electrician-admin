<template>
  <div class="orders-page">
    <div class="page-card">
      <!-- 页面标题和操作栏 -->
      <header class="page-heading"><h2>工单管理</h2></header>
      <div class="table-toolbar">
        <div class="left">

                    <el-select
            v-model="searchForm.orderType"
            placeholder="订单类型"
            style="width: 150px"
            clearable
            @change="handleSearch"
          >
            <el-option label="个人快修" value="personal_quick" />
            <el-option label="企业快修" value="enterprise_quick" />
            <el-option label="多日工程" value="enterprise_project" />
          </el-select>
          <el-input
            v-model="searchForm.keyword"
            placeholder="搜索工单号或用户手机号"
            style="width: 200px"
            clearable
            @keyup.enter="handleSearch"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>

          <el-select
            v-model="searchForm.status"
            placeholder="工单状态"
            style="width: 150px"
            clearable
            @change="handleSearch"
          >
            <el-option label="待支付预付款" value="pending_payment" />
            <el-option label="待接单" value="pending" />
            <el-option label="已接单" value="accepted" />
            <el-option label="待支付维修费" value="pending_repair_payment" />
            <el-option label="维修中" value="in_progress" />
            <el-option label="待评价" value="pending_review" />
            <el-option label="待二次评价" value="pending_second_review" />
            <el-option label="待确认完成" value="fixed_price_delivered" />
            <el-option label="企业不上门等待结算" value="offsite_wait" />
            <el-option label="企业不上门争议处理中" value="offsite_hold" />
            <el-option label="五星等待结算" value="fixed_price_wait" />
            <el-option label="争议处理中" value="fixed_price_hold" />
            <el-option label="待押金退回后结算" value="pending_deposit_refund" />
            <el-option label="已完成已支付" value="completed_settled" />
            <el-option label="已完成未支付" value="completed_unsettle" />
            <el-option label="支付失败" value="completed_settle_failed" />
            <el-option label="已取消" value="cancelled" />
            <el-option label="取消处理中" value="cancel_pending" />
            <el-option label="交易关闭" value="closed" />
            <el-option label="招募中" value="recruiting" />
            <el-option label="名额已满" value="full" />
            <el-option label="评价中" value="reviewing" />
          </el-select>

          <el-date-picker
            v-model="searchForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 240px"
            @change="handleSearch"
          />

          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>

          <el-button @click="handleReset">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </div>

        <div class="right">
          <el-button type="success" @click="handleExport">
            <el-icon><Download /></el-icon>
            导出数据
          </el-button>
        </div>
      </div>

      <!-- 统计卡片 -->
      <LoadFeedback :message="statsError" @retry="loadStats" />
      <el-row v-if="statsLoaded" :gutter="16" class="stats-row">
        <el-col :xs="24" :sm="12" :lg="6">
          <div class="stat-card">
            <div class="stat-number">{{ orderStats.total }}</div>
            <div class="stat-label">总工单数</div>
          </div>
        </el-col>
        <el-col :xs="24" :sm="12" :lg="6">
          <div class="stat-card">
            <div class="stat-number">{{ orderStats.pending }}</div>
            <div class="stat-label">待接单</div>
          </div>
        </el-col>
        <el-col :xs="24" :sm="12" :lg="6">
          <div class="stat-card">
            <div class="stat-number">{{ orderStats.inProgress }}</div>
            <div class="stat-label">进行中</div>
          </div>
        </el-col>
        <el-col :xs="24" :sm="12" :lg="6">
          <div class="stat-card">
            <div class="stat-number">{{ orderStats.completed }}</div>
            <div class="stat-label">已完成</div>
          </div>
        </el-col>
      </el-row>

      <!-- 工单列表表格 -->
      <LoadFeedback :message="listError" :loading="loading" @retry="loadOrderList" />
      <el-table :empty-text="loading ? '正在加载…' : listError ? '读取失败，请重新加载' : (Object.values(searchForm).some(value => value !== '' && value != null && (!Array.isArray(value) || value.length))) ? '未找到符合条件的数据' : '暂无数据'"
        v-loading="loading"
        :data="orderList"
        style="width: 100%"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />

        <el-table-column show-overflow-tooltip prop="order_no" label="工单号" width="150" />

        <el-table-column prop="order_type" label="订单类型" width="100" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.order_type === 'enterprise_project'" type="warning" size="small">多日工程</el-tag>
            <el-tag v-else-if="row.order_type === 'enterprise_quick'" type="success" size="small">{{ row.service_mode === 'off_site' ? '企业不上门订单' : '企业快修' }}</el-tag>
            <el-tag v-else type="info" size="small">{{ row.service_mode === 'off_site' ? '个人不上门订单' : '个人快修' }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="user_phone" label="创建人账号" width="130">
          <template #default="{ row }">
            <span>{{ row.user_phone || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusTagType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="electrician_name" label="电工" width="100">
          <template #default="{ row }">
            <span>{{ row.electrician_name || '未分配' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="服务类型" width="120">
          <template #default="{ row }">
            {{ row.serviceType?.name || '-' }}
          </template>
        </el-table-column>

        <el-table-column label="不上门款项" min-width="180">
          <template #default="{ row }"><div v-if="row.offsite_finance"><template v-if="row.offsite_finance.pricingMode === 'fixed_price'">一口价</template><template v-else>押金¥200 · {{ offsiteRefundText(row.offsite_finance.refundState) }}</template><br>工费{{ row.offsite_finance.feeAmount > 0 ? '¥' + Number(row.offsite_finance.feeAmount).toFixed(2) : '待确认' }}</div><span v-else>—</span></template>
        </el-table-column>
        <el-table-column prop="description" label="服务描述" width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <span>{{ row.description || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="服务地址" width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <span>{{ row.service_address || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="created_at" label="创建时间" width="160">
          <template #default="{ row }">
            {{ formatDateTime(row.created_at) }}
          </template>
        </el-table-column>

        <el-table-column prop="completed_at" label="完成时间" width="160">
          <template #default="{ row }">
            {{ row.completed_at ? formatDateTime(row.completed_at) : '-' }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              @click="handleViewDetail(row)"
            >
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.limit"
          :total="pagination.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <!-- 工单详情对话框 -->
    <el-dialog
      v-model="detailDialogVisible"
      title="工单详情"
      width="min(1000px, calc(100vw - 32px))"
    >
      <div v-if="currentOrder" class="order-detail">
        <div v-if="currentOrder.dispatch_wait" class="page-card">
          <h3>等待接单</h3>
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="首次开放">{{ formatDateTime(currentOrder.dispatch_wait.openedAt) }}</el-descriptions-item>
            <el-descriptions-item label="推荐范围">{{ currentOrder.dispatch_wait.region }}</el-descriptions-item>
            <el-descriptions-item label="最近扩围">{{ dispatchTime(currentOrder.dispatch_wait.expandedAt) }}</el-descriptions-item>
            <el-descriptions-item label="24小时到期">{{ dispatchTime(currentOrder.dispatch_wait.expiresAt) }}</el-descriptions-item>
            <el-descriptions-item label="15分钟提醒／继续">{{ dispatchTime(currentOrder.dispatch_wait.notice15At) }} ／ {{ dispatchTime(currentOrder.dispatch_wait.continued15At) }}</el-descriptions-item>
            <el-descriptions-item label="30分钟提醒／继续">{{ dispatchTime(currentOrder.dispatch_wait.notice30At) }} ／ {{ dispatchTime(currentOrder.dispatch_wait.continued30At) }}</el-descriptions-item>
            <el-descriptions-item label="退出原因">{{ dispatchExit(currentOrder.dispatch_wait.finishedReason) }}</el-descriptions-item>
            <el-descriptions-item v-if="currentOrder.dispatch_wait.refundState" label="原路退款">¥{{ currentOrder.dispatch_wait.amount }} · {{ offsiteRefundText(currentOrder.dispatch_wait.refundState) }}</el-descriptions-item>
            <el-descriptions-item v-if="currentOrder.dispatch_wait.paymentNo" label="原支付单号">{{ currentOrder.dispatch_wait.paymentNo }}</el-descriptions-item>
            <el-descriptions-item v-if="currentOrder.dispatch_wait.refundNo" label="退款单号">{{ currentOrder.dispatch_wait.refundNo }}</el-descriptions-item>
          </el-descriptions>
          <el-button v-if="currentOrder.dispatch_wait.refundState === 'failed' || currentOrder.dispatch_wait.finishedReason === 'payment_review'" @click="dispatchRefund">复核原付款退款</el-button>
        </div>
        <div v-if="currentOrder.project_billing" class="page-card">
          <h3>企业多人不上门工程 · {{ currentOrder.project_billing.pricingMode === 'fixed_price' ? '一口价' : '固定押金' }}</h3>
          <p v-if="currentOrder.project_billing.pricingMode === 'fixed_price'">一口价实收 ¥{{ currentOrder.project_billing.received || 0 }} · 实退 ¥{{ currentOrder.project_billing.refundAmount }} · 企业净付 ¥{{ projectAmounts.net }}<template v-if="currentOrder.project_billing.refund !== 'not_due'"> · {{ offsiteRefundText(currentOrder.project_billing.refund) }}</template></p>
          <p v-else>订单押金 ¥{{ currentOrder.project_billing.deposit }} · {{ offsiteRefundText(currentOrder.project_billing.refund) }}</p>
          <p>整单工费 {{ currentOrder.project_billing.fee || '待确认' }} · {{ currentOrder.project_billing.paid ? '已付' : '未付' }}</p>
          <p v-if="currentOrder.project_billing.paid && (currentOrder.project_billing.pricingMode !== 'fixed_price' || currentOrder.project_billing.members.some(member => member.share != null))">电工应得合计 ¥{{ projectAmounts.shares }} · 已入账 ¥{{ projectAmounts.settled }} · 平台份额 ¥{{ projectAmounts.platform }}</p>
          <el-table v-if="currentOrder.project_payment_history?.length" :data="currentOrder.project_payment_history" size="small">
            <el-table-column label="交易单号" prop="out_trade_no" min-width="180" />
            <el-table-column label="用途"><template #default="{ row }">{{ row.purpose === 'project_fixed_price_fee' ? '一口价' : (row.purpose === 'project_fee' ? '另付工费' : '订单押金') }}</template></el-table-column>
            <el-table-column label="金额" prop="amount" />
            <el-table-column label="付款状态" prop="status" />
            <el-table-column label="退款状态"><template #default="{ row }">{{ !row.refund_state || row.refund_state === 'not_due' ? '—' : offsiteRefundText(row.refund_state) }}</template></el-table-column>
            <el-table-column label="退款单号" prop="refund_request_no" min-width="180" />
          </el-table>
          <p v-for="member in currentOrder.project_billing.members" :key="member.worker">电工 {{member.worker}} · {{member.note || '待交付'}} · 应得 {{member.share ?? '待确认'}} · {{member.settled ? '已入账' : '未入账'}}</p>
          <el-button v-if="currentOrder.project_billing.refund === 'failed'" @click="projectAction('refund')">重试原付款退款</el-button>
          <el-button v-if="!currentOrder.project_billing.hold && !['cancelled','closed'].includes(currentOrder.status)" @click="projectAction('hold')">受理争议</el-button>
          <template v-if="currentOrder.project_billing.hold"><el-button @click="projectAction('resume')">和解恢复</el-button><el-button @click="projectAction('cancel')">协商取消工程</el-button></template>
        </div>
        <div v-if="currentOrder.offsite_finance" class="page-card">
          <h3>不上门服务 · {{ currentOrder.offsite_finance.pricingMode === 'fixed_price' ? '一口价' : '固定订单押金' }}</h3>
          <el-alert v-if="currentOrder.offsite_finance.feePaymentReview || currentOrder.offsite_finance.depositReviewRequired" title="原款项已收到，订单版本或状态需人工核对，请勿要求用户再次支付。" type="warning" :closable="false" />
          <el-descriptions :column="1" border>
            <el-descriptions-item v-if="currentOrder.offsite_finance.pricingMode !== 'fixed_price'" label="订单押金">¥200.00 · {{ currentOrder.offsite_finance.depositPaid ? '已支付' : '待支付' }}</el-descriptions-item>
            <el-descriptions-item v-if="currentOrder.offsite_finance.pricingMode !== 'fixed_price' || currentOrder.offsite_finance.refundState !== 'not_due'" label="原路退款">{{ offsiteRefundText(currentOrder.offsite_finance.refundState) }}</el-descriptions-item>
            <el-descriptions-item :label="`约定工费（含${100 - orderFinance.electricianPct}%平台费）`">{{ currentOrder.offsite_finance.feeAmount > 0 ? '¥' + Number(currentOrder.offsite_finance.feeAmount).toFixed(2) : '待双方确认' }}</el-descriptions-item>
            <el-descriptions-item label="工费实付">{{ currentOrder.offsite_finance.feePaid ? '已支付' : '未确认支付' }}</el-descriptions-item>
            <el-descriptions-item label="结算进度">{{ offsiteSettlementText(currentOrder.offsite_finance.settlementStage) }}</el-descriptions-item>
            <el-descriptions-item label="电工应得">¥{{ Number(currentOrder.offsite_finance.electricianAmount).toFixed(2) }}</el-descriptions-item>
            <el-descriptions-item label="平台毛额">¥{{ Number(currentOrder.offsite_finance.platformAmount).toFixed(2) }}（佣金从中分出）</el-descriptions-item>
          </el-descriptions>
          <el-button v-if="canHandleDispute(currentOrder)" @click="changeDispute">{{ isHeld(currentOrder.status) ? '记录和解并解除暂停' : '受理争议并暂停结算' }}</el-button>
          <p v-for="entry in currentOrder.dispute_history" :key="entry.id">
            {{ isHeld(entry.to_status) ? '受理争议' : '解除暂停' }} · {{ entry.created_at }} · {{ entry.remark }}
          </p>
          <p v-if="currentOrder.offsite_finance.pricingMode !== 'fixed_price'">订单押金全退，不抵扣工费，不计入收入或佣金；退款处理中不能视为已经退回。</p>
          <el-button :loading="offsiteChecking" @click="handleOffsiteRefund('query')">核对原路退款</el-button>
          <el-button v-if="currentOrder.offsite_finance.refundState === 'failed'" :loading="offsiteChecking" @click="handleOffsiteRefund('retry')">重试明确失败的原退款</el-button>
        </div>
        <el-row :gutter="24">
          <el-col :span="24">
            <el-descriptions title="基本信息" :column="1" border label-width="140px">
              <el-descriptions-item label="工单号">{{ currentOrder.order_no }}</el-descriptions-item>
              <el-descriptions-item label="订单类型">
                <el-tag v-if="currentOrder.order_type === 'enterprise_project'" type="warning" size="small">多日工程</el-tag>
                <el-tag v-else-if="currentOrder.order_type === 'enterprise_quick'" type="success" size="small">{{ currentOrder.service_mode === 'off_site' ? '企业不上门订单' : '企业快修' }}</el-tag>
                <el-tag v-else type="info" size="small">{{ currentOrder.service_mode === 'off_site' ? '个人不上门订单' : '个人快修' }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="服务类型">{{ currentOrder.service_type_name || currentOrder.serviceType?.name }}</el-descriptions-item>
              <template v-if="currentOrder.order_type === 'personal_quick' || (['enterprise_quick', 'enterprise_project'].includes(currentOrder.order_type) && (currentOrder.service_mode != null || currentOrder.required_cert_type != null))">
                <el-descriptions-item label="服务方式">{{ ({ on_site: '上门服务', off_site: '不上门服务' })[currentOrder.service_mode] || '未记录' }}</el-descriptions-item>
                <el-descriptions-item v-if="currentOrder.order_type === 'personal_quick'" label="用电类型">{{ ({ residential: '居民用电', industrial: '工商业用电' })[currentOrder.electricity_type] || '未记录' }}</el-descriptions-item>
                <el-descriptions-item label="所需资质">{{ certificateOptionsLabel(currentOrder) }}</el-descriptions-item>
              </template>
              <el-descriptions-item label="问题描述">{{ currentOrder.description }}</el-descriptions-item>
              <el-descriptions-item label="服务地址">{{ currentOrder.address?.detail_address || currentOrder.service_address || '-' }}</el-descriptions-item>
              <el-descriptions-item label="联系人">{{ currentOrder.contact_name }}</el-descriptions-item>
              <el-descriptions-item label="联系电话">{{ currentOrder.contact_phone }}</el-descriptions-item>
              <el-descriptions-item v-if="currentOrder.order_type === 'enterprise_project'" label="当前状态">
                <el-tag :type="getStatusTagType(currentOrder.status)">
                  {{ getStatusText(currentOrder.status) }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item v-if="currentOrder.order_type !== 'enterprise_project'" label="预约时间">{{ currentOrder.appointment_time ? formatDateTime(currentOrder.appointment_time) : '随时' }}</el-descriptions-item>
              <el-descriptions-item v-if="!currentOrder.offsite_finance && currentOrder.order_type !== 'enterprise_project'" label="预付款金额">
                <span v-if="currentOrder.prepay_amount">¥{{ currentOrder.prepay_amount }}</span>
                <span v-else-if="currentOrder.amount">¥{{ currentOrder.amount }}</span>
                <span v-else class="text-muted">-</span>
              </el-descriptions-item>
              <el-descriptions-item v-if="!currentOrder.offsite_finance && currentOrder.order_type !== 'enterprise_project'" label="维修金额">
                <span v-if="currentOrder.final_amount || currentOrder.repair_amount">¥{{ currentOrder.final_amount || currentOrder.repair_amount }}</span>
                <span v-else class="text-muted">-</span>
              </el-descriptions-item>
              <el-descriptions-item v-if="!currentOrder.offsite_finance && currentOrder.order_type !== 'enterprise_project'" label="总金额">
                <span v-if="currentOrder.prepay_amount && (currentOrder.final_amount || currentOrder.repair_amount)">
                  ¥{{ (Number(currentOrder.prepay_amount) + Number(currentOrder.final_amount || currentOrder.repair_amount)).toFixed(2) }}
                </span>
                <span v-else-if="currentOrder.amount">¥{{ currentOrder.amount }}</span>
                <span v-else class="text-muted">-</span>
              </el-descriptions-item>
            </el-descriptions>
          </el-col>

          <el-col v-if="currentOrder.order_type !== 'enterprise_project'" :span="12">
            <el-descriptions title="状态信息" :column="1" border label-width="140px">
              <el-descriptions-item label="当前状态">
                <el-tag :type="getStatusTagType(currentOrder.status)">
                  {{ getStatusText(currentOrder.status) }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="用户">{{ currentOrder.user_phone }}</el-descriptions-item>
              <el-descriptions-item label="电工">{{ currentOrder.electrician_name || '未分配' }}</el-descriptions-item>
              <el-descriptions-item label="报价金额">
                <span v-if="currentOrder.amount">¥{{ currentOrder.amount }}</span>
                <span v-else class="text-muted">未报价</span>
              </el-descriptions-item>
              <el-descriptions-item label="创建时间">{{ formatDateTime(currentOrder.created_at) }}</el-descriptions-item>
              <el-descriptions-item label="接单时间">{{ currentOrder.accepted_at ? formatDateTime(currentOrder.accepted_at) : '-' }}</el-descriptions-item>
              <el-descriptions-item label="完成时间">{{ currentOrder.completed_at ? formatDateTime(currentOrder.completed_at) : '-' }}</el-descriptions-item>
            </el-descriptions>
          </el-col>
        </el-row>

        <!-- 多日工程专属信息 -->
        <div v-if="currentOrder.order_type === 'enterprise_project' && currentOrder.electricians" class="project-section">
          <h4>多日工程信息</h4>
          <el-descriptions :column="2" border style="margin-bottom: 16px">
            <el-descriptions-item label="工单总额">¥{{ (currentOrder.project_billing?.fee || currentOrder.proj_total_amount || currentOrder.final_amount || 0) }}</el-descriptions-item>
            <el-descriptions-item label="需要电工人数">{{ currentOrder.proj_required_count || '-' }}人</el-descriptions-item>
            <el-descriptions-item label="平台服务费">¥{{ currentOrder.platformFee }}</el-descriptions-item>
            <el-descriptions-item label="工程费">¥{{ currentOrder.projectFee }}</el-descriptions-item>
            <el-descriptions-item label="电工费用/人">¥{{ currentOrder.electricianFee }}</el-descriptions-item>
            <el-descriptions-item label="工程时间">{{ currentOrder.service_mode != null || currentOrder.required_cert_type != null ? formatProjectDate(currentOrder.proj_start_time) : (currentOrder.proj_start_time ? formatDateTime(currentOrder.proj_start_time) : '-') }} 至 {{ currentOrder.service_mode != null || currentOrder.required_cert_type != null ? formatProjectDate(currentOrder.proj_end_time) : (currentOrder.proj_end_time ? formatDateTime(currentOrder.proj_end_time) : '-') }}</el-descriptions-item>
          </el-descriptions>

          <h4 style="margin-top: 16px">已招募电工（{{ currentOrder.electricians.length }}人）</h4>
          <el-table :data="currentOrder.electricians" size="small" max-height="300">
            <el-table-column prop="name" label="姓名" width="100" />
            <el-table-column show-overflow-tooltip prop="workNo" label="工号" width="120" />
            <el-table-column show-overflow-tooltip prop="phone" label="手机号" width="130" />
            <el-table-column prop="status" label="状态" width="110" align="center">
              <template #default="{ row }">
                <el-tag :type="getProjectElectricianStatusTag(row.status)" size="small">
                  {{ getProjectElectricianStatusText(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="settledAmount" label="已结算金额" width="120" align="right">
              <template #default="{ row }">
                ¥{{ row.settledAmount ? row.settledAmount.toFixed(2) : '0.00' }}
              </template>
            </el-table-column>
            <el-table-column label="企业评价电工" width="160">
              <template #default="{ row }">
                <template v-if="row.enterpriseReview">
                  <el-rate :model-value="row.enterpriseReview.rating" disabled size="small" />
                  <span class="review-text">{{ row.enterpriseReview.content || '无内容' }}</span>
                </template>
                <span v-else class="text-muted">-</span>
              </template>
            </el-table-column>
            <el-table-column label="电工评价企业" width="160">
              <template #default="{ row }">
                <template v-if="row.electricianReview">
                  <el-rate :model-value="row.electricianReview.rating" disabled size="small" />
                  <span class="review-text">{{ row.electricianReview.content || '无内容' }}</span>
                </template>
                <span v-else class="text-muted">-</span>
              </template>
            </el-table-column>
            <el-table-column prop="joinedAt" label="接单时间" min-width="160">
              <template #default="{ row }">
                {{ row.joinedAt ? formatDateTime(row.joinedAt) : '-' }}
              </template>
            </el-table-column>
          </el-table>
        </div>

        <!-- 问题图片 -->
        <div v-if="currentOrder.images && currentOrder.images.length > 0" class="images-section">
          <h4>问题图片</h4>
          <div class="images-grid">
            <el-image
              v-for="(image, index) in currentOrder.images"
              :key="index"
              :src="image"
              :preview-src-list="currentOrder.images"
              fit="cover"
              class="order-image"
            />
          </div>
        </div>

        <!-- 维修记录 -->
        <div v-if="currentOrder.repair_description" class="repair-section">
          <h4>维修记录</h4>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="维修内容">{{ currentOrder.repair_description }}</el-descriptions-item>
            <el-descriptions-item label="维修时间">{{ currentOrder.repair_time ? formatDateTime(currentOrder.repair_time) : '-' }}</el-descriptions-item>
            <el-descriptions-item label="维修费用">¥{{ currentOrder.repair_amount || 0 }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <!-- 评价信息（多日工程不显示，评价在已招募电工列表中） -->
        <div v-if="currentOrder.review && currentOrder.order_type !== 'enterprise_project'" class="review-section">
          <h4>用户评价</h4>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="评分">
              <el-rate v-model="currentOrder.review.rating" disabled />
            </el-descriptions-item>
            <el-descriptions-item label="评价内容">{{ currentOrder.review.content }}</el-descriptions-item>
            <el-descriptions-item label="评价时间">{{ formatDateTime(currentOrder.review.created_at) }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <!-- 退款信息 -->
        <div v-if="!currentOrder.project_billing && (currentOrder.prepay_refund_status || currentOrder.repair_refund_status)" class="refund-section">
          <h4>退款信息</h4>
          <!-- 预付款退款 -->
          <div v-if="currentOrder.prepay_refund_status">
            <el-descriptions title="预付款退款" :column="2" border>
              <el-descriptions-item label="退款状态">
                <el-tag :type="getRefundTagType(currentOrder.prepay_refund_status)">
                  {{ getRefundStatusText(currentOrder.prepay_refund_status) }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="退款金额">
                <span v-if="currentOrder.prepay_refund_amount">¥{{ currentOrder.prepay_refund_amount }}</span>
                <span v-else>-</span>
              </el-descriptions-item>
              <el-descriptions-item label="退款申请时间">
                {{ currentOrder.prepay_refund_requested_at ? formatDateTime(currentOrder.prepay_refund_requested_at) : '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="退款完成时间">
                {{ currentOrder.prepay_refund_completed_at ? formatDateTime(currentOrder.prepay_refund_completed_at) : '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="腾讯退款单号">
                {{ currentOrder.prepay_refund_id || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="腾讯支付交易号">
                {{ currentOrder.prepay_transaction_id || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="退款原因" :span="2">
                {{ currentOrder.prepay_refund_reason || '-' }}
              </el-descriptions-item>
            </el-descriptions>
          </div>
          <!-- 维修费退款 -->
          <div v-if="currentOrder.repair_refund_status" style="margin-top: 16px;">
            <el-descriptions title="维修费退款" :column="2" border>
              <el-descriptions-item label="退款状态">
                <el-tag :type="getRefundTagType(currentOrder.repair_refund_status)">
                  {{ getRefundStatusText(currentOrder.repair_refund_status) }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="退款金额">
                <span v-if="currentOrder.repair_refund_amount">¥{{ currentOrder.repair_refund_amount }}</span>
                <span v-else>-</span>
              </el-descriptions-item>
              <el-descriptions-item label="退款申请时间">
                {{ currentOrder.repair_refund_requested_at ? formatDateTime(currentOrder.repair_refund_requested_at) : '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="退款完成时间">
                {{ currentOrder.repair_refund_completed_at ? formatDateTime(currentOrder.repair_refund_completed_at) : '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="腾讯退款单号">
                {{ currentOrder.repair_refund_id || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="腾讯支付交易号">
                {{ currentOrder.repair_transaction_id || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="退款原因" :span="2">
                {{ currentOrder.repair_refund_reason || '-' }}
              </el-descriptions-item>
            </el-descriptions>
          </div>
        </div>

        <!-- 工单金额分配统计（仅 completed_settled 状态展示） -->
        <div v-if="!currentOrder.project_billing && currentOrder.status === 'completed_settled' && orderFinance.totalAmount > 0" class="finance-section">
          <h4>工单金额分配统计</h4>
          <div class="finance-row">
            <div class="finance-bar">
              <div class="finance-segment electrician-seg" :style="{ width: orderFinance.electricianPct + '%' }">
                <span class="seg-label">电工 {{ orderFinance.electricianPct }}%</span>
              </div>
              <div v-if="orderFinance.promoterAmount > 0" class="finance-segment promoter-seg" :style="{ width: orderFinance.promoterPct + '%' }">
                <span class="seg-label">推荐达人 {{ orderFinance.promoterPct }}%</span>
              </div>
              <div v-if="orderFinance.partnerAmount > 0" class="finance-segment partner-seg" style="width:3%">
                <span class="seg-label">合作伙伴 3%</span>
              </div>
              <div class="finance-segment platform-seg" :style="{ width: orderFinance.platformPct + '%' }">
                <span class="seg-label">平台 {{ orderFinance.platformPct }}%</span>
              </div>
            </div>
          </div>
          <el-descriptions :column="5" border size="small">
            <el-descriptions-item label="工单总费用" align="center">
              <span class="amount-total">¥{{ orderFinance.totalAmount.toFixed(2) }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="电工分成" align="center">
              <span class="amount-electrician">¥{{ orderFinance.electricianAmount.toFixed(2) }}</span>
            </el-descriptions-item>
            <el-descriptions-item :label="orderFinance.hasPromoter ? `推荐达人分成（${orderFinance.promoterPct}%）` : '推荐达人分成'" align="center">
              <span class="amount-promoter">¥{{ orderFinance.promoterAmount.toFixed(2) }}</span>
              <div v-if="orderFinance.hasPromoter" class="sub-tag promoter-tag">有</div>
              <div v-else class="sub-tag none-tag">无</div>
            </el-descriptions-item>
            <el-descriptions-item label="合作伙伴分成(3%)" align="center">
              <span class="amount-partner">¥{{ orderFinance.partnerAmount.toFixed(2) }}</span>
              <div v-if="orderFinance.partnerAmount > 0" class="sub-tag partner-tag">有</div>
              <div v-else class="sub-tag none-tag">无</div>
            </el-descriptions-item>
            <el-descriptions-item label="平台分成" align="center">
              <span class="amount-platform">¥{{ orderFinance.platformAmount.toFixed(2) }}</span>
              <div class="sub-tag plat-tag">{{ orderFinance.platformPct }}%</div>
            </el-descriptions-item>
          </el-descriptions>
        </div>
      </div>

      <template #footer>
        <div style="display:flex;justify-content:space-between;width:100%">
          <el-button
            v-if="currentOrder.order_type === 'enterprise_project' && currentOrder.status === 'full'"
            type="warning"
            :loading="triggeringReview"
            @click="handleTriggerReview"
          >
            手动触发任务到期
          </el-button>
          <span v-else></span>
          <el-button @click="detailDialogVisible = false">关闭</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
const certificateOptionsLabel = order => {
  const names = { low_voltage: '低压电工', high_voltage: '高压电工', construction: '建筑电工' }
  const values = typeof order.required_cert_type === 'string' ? order.required_cert_type.split(',') : []
  if (!values.length || ['low_voltage', 'high_voltage', 'construction'].filter(v => values.includes(v)).join(',') !== order.required_cert_type || (order.order_type === 'personal_quick' && values.length !== 1)) return '未记录'
  return values.map(v => names[v]).join(' / ')
}
const formatProjectDate = value => {
  if (!value) return '-'
  if (typeof value === 'string' && !/[TZ]|[+-]\d{2}:?\d{2}$/.test(value)) return value.slice(0, 10).replace('-', '年').replace('-', '月') + '日'
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date) : '-'
}

import LoadFeedback from '@/components/LoadFeedback.vue'
const listError = ref('')
const statsLoaded = ref(false), statsError = ref('')
import { ref, reactive, computed, onMounted } from 'vue'
import { retryDispatchRefund, resolveProjectBilling, getOrderList, updateOrderStatus, getOrderDetail, getStatistics, triggerProjectReview, checkOffsiteRefund, updateFixedPriceDispute } from '@/api/orders'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const orderList = ref([])
const selectedOrders = ref([])
const detailDialogVisible = ref(false)
const currentOrder = ref(null)
const offsiteChecking = ref(false)
const offsiteRefundText = state => ({ not_due: '工费支付后全退', pending: '待退款', processing: '退款处理中', success: '已原路退回', failed: '明确失败', unknown: '结果待核对' })[state] || '待核对'
const offsiteSettlementText = state => ({ held: '争议处理中', not_due: '尚未结算', waiting_review: '等待评价', waiting_refund: '等待押金退回', waiting_time: '等待五星后24小时', ready: '已满足结算条件', unsettled: '已完成不结算', needs_review: '资金状态需人工核对' })[state] || '待核对'
const isHeld = status => ['fixed_price_hold', 'offsite_hold'].includes(status)
const canHandleDispute = order => {
  if (!order.offsite_finance) return false
  const enterprise = order.order_type === 'enterprise_quick'
  if (!enterprise && order.pricing_mode !== 'fixed_price') return false
  const stages = ['accepted', 'in_progress', 'pending_review', 'pending_second_review', 'fixed_price_delivered', 'fixed_price_wait', 'fixed_price_hold']
  if (enterprise) stages.push('pending_repair_payment', 'pending_deposit_refund', 'offsite_hold', 'offsite_wait')
  return stages.includes(order.status)
}
const dispatchTime = value => value ? formatDateTime(value) : '—'
const dispatchExit = value => ({
  expiring:'已到期，待定时处理', taken:'已有电工接单或报名', cancelled:'下单人取消', timeout:'24小时无人接单自动取消',
  project_ended:'工程先结束', paused:'争议暂停', payment_review:'待核对原付款'
})[value] || '等待接单'
const dispatchRefund = async () => {
  const id = currentOrder.value.id
  let reason
  try { reason = (await ElMessageBox.prompt('填写原付款核对记录', '复核原付款退款')).value?.trim() } catch { return }
  if (!reason) return ElMessage.warning('请填写核对记录')
  try {
    await retryDispatchRefund(id, reason)
    const response = await getOrderDetail(id)
    if (currentOrder.value?.id === id) currentOrder.value = response.data
  } catch (error) { ElMessage.error(error.message || '原付款复核失败') }
}
const projectAmounts = computed(() => {
  const billing = currentOrder.value?.project_billing
  const members = billing?.members || []
  const cents = item => Math.round(Number(item.share || 0) * 100)
  const shares = members.reduce((sum, item) => sum + cents(item), 0)
  const settled = members.filter(item => item.settled).reduce((sum, item) => sum + cents(item), 0)
  const net = Number(billing?.received || 0) - Number(billing?.refundAmount || 0)
  return { net:net.toFixed(2), shares: (shares / 100).toFixed(2), settled: (settled / 100).toFixed(2),
    platform: ((Math.round(Number(billing?.fee || 0) * 100) - shares) / 100).toFixed(2) }
})
const projectAction = async resolution => {
  const id = currentOrder.value.id
  let reason
  try { reason = (await ElMessageBox.prompt('请填写处理依据，协商取消时记录企业和相关电工意见', '工程处理记录')).value?.trim() } catch { return }
  if (!reason) return ElMessage.warning('请填写处理记录')
  const fixed = currentOrder.value.project_billing?.pricingMode === 'fixed_price'
  if (fixed && resolution === 'cancel') {
    try { await ElMessageBox.confirm('请确认相关各方均同意整单取消，且没有已确认履约、应付或已入账款项。', '协商取消并原路退款') } catch { return }
  }
  try {
    await resolveProjectBilling(id, ['hold','refund'].includes(resolution) ? resolution : 'resolve', {resolution,reason,cancel_confirmed:fixed && resolution === 'cancel'})
    const response = await getOrderDetail(id)
    if (currentOrder.value?.id === id) currentOrder.value = response.data
  } catch (error) { ElMessage.error(error.message || '处理失败') }
}
const changeDispute = async () => {
  const { id, status } = currentOrder.value
  const action = isHeld(status) ? 'resume' : 'hold'
  let reason
  try {
    const result = await ElMessageBox.prompt('请填写受理原因或和解结果', '处理订单争议', { inputType: 'textarea' })
    reason = result.value?.trim()
  } catch { return }
  if (!reason) return ElMessage.warning('请填写处理记录')
  try {
    await updateFixedPriceDispute(id, action, reason)
    const response = await getOrderDetail(id)
    if (currentOrder.value?.id === id) currentOrder.value = response.data
  } catch (error) { ElMessage.error(error.message || '争议处理失败') }
}
const handleOffsiteRefund = async action => {
  if (offsiteChecking.value || !currentOrder.value) return
  const id = currentOrder.value.id
  if (action === 'retry') {
    try { await ElMessageBox.confirm('仅重试原退款单，不新建第二笔退款。确认继续？', '退款核对', { type: 'warning' }) } catch { return }
  }
  offsiteChecking.value = true
  try {
    await checkOffsiteRefund(id, action)
    const response = await getOrderDetail(id)
    if (currentOrder.value?.id === id) currentOrder.value = response.data
    ElMessage.success('已核对，请查看真实退款状态')
  } catch (error) { ElMessage.error(error.message || '退款结果未确认，请稍后核对') }
  finally { offsiteChecking.value = false }
}
const triggeringReview = ref(false)

const searchForm = reactive({
  keyword: '',
  status: '',
  orderType: '',
  dateRange: null
})

const pagination = reactive({
  page: 1,
  limit: 20,
  total: 0
})

const orderStats = reactive({
  total: 0,
  pending: 0,
  inProgress: 0,
  completed: 0
})

const getStatusTagType = (status) => {
  const typeMap = {
    'pending_payment': 'info',        // 待支付预付款
    'pending': 'warning',            // 待接单（已支付预付款）
    'accepted': 'primary',           // 已接单
    'pending_repair_payment': 'info', // 待支付维修费
    'in_progress': 'primary',        // 维修中
    'pending_review': 'warning',     // 待评价
    'pending_deposit_refund': 'warning',
    'pending_second_review': 'warning', // 待二次评价
    'completed_settled': 'success',  // 已完成已支付电工费用
    'completed_unsettle': 'warning', // 已完成未支付电工费用
    'completed_settle_failed': 'danger', // 已完成支付电工费用失败
    'cancelled': 'danger',           // 已取消
    'cancel_pending': 'warning',     // 取消处理中
    'closed': 'info',               // 交易关闭
    'recruiting': 'warning',         // 招募中（多日工程）
    'full': 'primary',              // 名额已满（多日工程）
    'reviewing': 'warning'          // 评价中（多日工程）
  }
  return typeMap[status] || 'info'
}

const getStatusText = (status) => {
  const textMap = {
    'pending_payment': '待支付预付款',
    'pending': '待接单',
    'accepted': '已接单',
    'pending_repair_payment': '待支付维修费',
    'in_progress': '维修中',
    'pending_review': '待评价',
    offsite_hold: '争议处理中', offsite_wait: '等待结算', fixed_price_delivered: '待确认完成', fixed_price_wait: '等待结算', fixed_price_hold: '争议处理中', 'pending_deposit_refund': '待押金退回后结算',
    'pending_second_review': '待二次评价',
    'completed_settled': '已完成已支付',
    'completed_unsettle': '已完成未支付',
    'completed_settle_failed': '支付失败',
    'cancelled': '已取消',
    'cancel_pending': '取消处理中',
    'closed': '交易关闭',
    'recruiting': '招募中',
    'full': '名额已满',
    'reviewing': '评价中'
  }
  return textMap[status] || '未知'
}

const getProjectElectricianStatusText = (status) => {
  const map = {
    in_progress: '施工中',
    pending_review: '待评价',
    offsite_hold: '争议处理中', offsite_wait: '等待结算', fixed_price_delivered: '待确认完成', fixed_price_wait: '等待结算', fixed_price_hold: '争议处理中', pending_deposit_refund: '待押金退回后结算',
    pending_second_review: '待二次评价',
    completed_settled: '已结算',
    completed_unsettle: '未结算'
  }
  return map[status] || status || '未知'
}

const getProjectElectricianStatusTag = (status) => {
  const map = {
    in_progress: '',
    pending_review: 'warning',
    pending_deposit_refund: 'warning',
    pending_second_review: 'warning',
    completed_settled: 'success',
    completed_unsettle: 'danger'
  }
  return map[status] || 'info'
}

const getRefundStatusText = (status) => {
  const textMap = {
    'processing': '退款中',
    'success': '已退款',
    'rejected': '已拒绝'
  }
  return textMap[status] || (status ? status : '无退款')
}

const getRefundTagType = (status) => {
  const typeMap = {
    'processing': 'warning',
    'success': 'success',
    'rejected': 'danger'
  }
  return typeMap[status] || 'info'
}

const formatDateTime = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleString('zh-CN')
}

const loadOrderList = async () => {
  loading.value = true; listError.value = ''
  try {
    const params = {
      page: pagination.page,
      limit: pagination.limit,
      search: searchForm.keyword,
      status: searchForm.status,
      order_type: searchForm.orderType
    }

    if (searchForm.dateRange && searchForm.dateRange.length === 2) {
      params.start_date = searchForm.dateRange[0].toISOString().split('T')[0]
      params.end_date = searchForm.dateRange[1].toISOString().split('T')[0]
    }

    const response = await getOrderList(params)
    if (response.code === 200) {
      orderList.value = response.data.orders
      pagination.total = response.data.total
    }
  } catch (error) {
    listError.value = '列表加载失败，请重新加载'
    console.error('加载工单列表失败:', error)
    ElMessage.error('加载工单列表失败: ' + error.message)
    orderList.value = []
  } finally {
    loading.value = false
  }
}

// 加载统计数据
const loadStats = async () => {
  statsError.value = ''
  try {
    const response = await getStatistics()
    if (response.code === 200) {
      Object.assign(orderStats, response.data.orders || {})
      statsLoaded.value = true
    }
  } catch (error) {
    statsError.value = statsLoaded.value ? '统计刷新失败，当前显示上次数据' : '统计加载失败，请重新加载'
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadOrderList()
}

const handleReset = () => {
  Object.assign(searchForm, {
    keyword: '',
    status: '',
    orderType: '',
    dateRange: null
  })
  handleSearch()
}

const handleSizeChange = (size) => {
  pagination.limit = size
  pagination.page = 1
  loadOrderList()
}

const handleCurrentChange = (page) => {
  pagination.page = page
  loadOrderList()
}

const handleSelectionChange = (selection) => {
  selectedOrders.value = selection
}

const handleViewDetail = async (order) => {
  try {
    const response = await getOrderDetail(order.id)
    if (response.code === 200) {
      currentOrder.value = response.data
    } else {
      currentOrder.value = order
    }
    detailDialogVisible.value = true
  } catch (error) {
    console.error('获取工单详情失败:', error)
    currentOrder.value = order
    detailDialogVisible.value = true
  }
}

const handleTriggerReview = async () => {
  const order = currentOrder.value
  if (!order) return

  try {
    await ElMessageBox.confirm(
      `确认手动触发工单 ${order.order_no} 进入评价阶段？此操作将通知企业和电工。`,
      '确认操作',
      { confirmButtonText: '确认触发', cancelButtonText: '取消', type: 'warning' }
    )
  } catch {
    return
  }

  triggeringReview.value = true
  try {
    const response = await triggerProjectReview(order.id)
    if (response.code === 0 || response.code === 200) {
      ElMessage.success('已触发进入评价阶段')
      detailDialogVisible.value = false
      loadOrderList()
    } else {
      ElMessage.error(response.message || '操作失败')
    }
  } catch (error) {
    console.error('触发评价失败:', error)
    ElMessage.error('操作失败')
  } finally {
    triggeringReview.value = false
  }
}

const handleOrderAction = async (command, order) => {
  switch (command) {
    case 'cancel':
      await handleCancelOrder(order)
      break
    case 'force_complete':
      await handleForceComplete(order)
      break
    case 'refund':
      await handleRefund(order)
      break
  }
}

const handleCancelOrder = async (order) => {
  try {
    await ElMessageBox.confirm(
      `确定要取消工单 ${order.order_number} 吗？`,
      '确认取消',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    const response = await updateOrderStatus(order.id, { status: 'cancelled' })
    if (response.code === 200) {
      ElMessage.success('工单已取消')
      loadOrderList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('取消工单失败:', error)
      ElMessage.error('取消工单失败')
    }
  }
}

const handleForceComplete = async (order) => {
  try {
    await ElMessageBox.confirm(
      `确定要强制完成工单 ${order.order_number} 吗？`,
      '确认强制完成',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    const response = await updateOrderStatus(order.id, { status: 'completed' })
    if (response.code === 200) {
      ElMessage.success('工单已强制完成')
      loadOrderList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('强制完成工单失败:', error)
      ElMessage.error('强制完成工单失败')
    }
  }
}

const handleRefund = async (order) => {
  ElMessage.info('退款功能开发中...')
}

const handleExport = () => {
  ElMessage.info('导出功能开发中...')
}

// ===== 工单金额分配统计 =====
const orderFinance = computed(() => {
  const order = currentOrder.value
  if (!order) return { totalAmount: 0, electricianAmount: 0, promoterAmount: 0, partnerAmount: 0, platformAmount: 0, platformPct: 15, electricianPct: 85 }

  const prepay = order.offsite_finance ? 0 : Number(order.prepay_amount || 0)
  const finalAmt = Number(order.final_amount || order.repair_amount || 0)
  const totalAmount = order.offsite_finance ? Number(order.offsite_finance.feeAmount) : prepay + finalAmt
  const grossRate = Number((order.order_type === 'personal_quick' ? order.personal_platform_fee_rate : order.enterprise_platform_fee_rate) ?? 15)
  const electricianPct = 100 - grossRate
  const electricianAmount = Number(order.offsite_finance?.electricianAmount ??
    order.settlement_amount ??
    (order.order_type === 'enterprise_project' ? order.projectFee : null) ??
    (totalAmount * electricianPct / 100).toFixed(2))

  // 根据实际佣金记录区分推荐达人/合作伙伴
  const hasCommission = order.commission_amount != null
  const commissionType = order.referral_type // 'promoter' | 'partner' | null
  const rawCommission = hasCommission ? Number(order.commission_amount) : 0

  let promoterAmount = 0
  let partnerAmount = 0
  if (hasCommission && commissionType === 'promoter') {
    promoterAmount = rawCommission
  } else if (hasCommission && commissionType === 'partner') {
    partnerAmount = rawCommission
  }
  // 没有 commission_amount 时两者皆为 0

  const platformAmount = Number((totalAmount - electricianAmount - promoterAmount - partnerAmount).toFixed(2))
  const hasPromoter = hasCommission && commissionType === 'promoter' && order.referral_status === 'settled'
  const promoterPct = hasPromoter ? Number(order.commission_rate ?? 3) : 0
  const platformPct = grossRate - (promoterAmount > 0 ? promoterPct : 0) - (partnerAmount > 0 ? 3 : 0)

  return { totalAmount, electricianAmount, promoterAmount, partnerAmount, platformAmount, platformPct, electricianPct, hasPromoter, promoterPct }
})

onMounted(() => {
  loadOrderList()
  loadStats()
})
</script>

<style scoped>
.orders-page {
  padding: 0;
}

.stat-card:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.order-detail {
  padding: 16px 0;
}

.images-section,
.repair-section,
.review-section,
.refund-section {
  margin-top: 24px;
}

.images-section h4,
.repair-section h4,
.review-section h4,
.refund-section h4 {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 500;
  color: var(--ops-text);
}

.images-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
}

.order-image {
  width: 120px;
  height: 120px;
  border-radius: 8px;
  border: 1px solid #ddd;
}

.text-muted {
  color: var(--ops-muted);
}

.review-text {
  font-size: 12px;
  color: var(--ops-muted);
  display: block;
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 140px;
}

/* 工单金额分配统计 */
.finance-section {
  margin-top: 24px;
  padding: 16px;
  background: #fafafa;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
}

.finance-section h4 {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 500;
  color: var(--ops-text);
}

.finance-row {
  margin-bottom: 12px;
}

.finance-bar {
  display: flex;
  height: 32px;
  border-radius: 6px;
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
}

.finance-segment {
  display: flex;
  align-items: center;
  justify-content: center;
  transition: width 0.3s ease;
  min-width: fit-content;
}

.seg-label {
  color: #fff;
  white-space: nowrap;
  padding: 0 8px;
}

.electrician-seg {
  background: linear-gradient(135deg, #52c41a, #73d13d);
}

.promoter-seg {
  background: linear-gradient(135deg, var(--ops-primary), #40a9ff);
}

.partner-seg {
  background: linear-gradient(135deg, #722ed1, #b37feb);
}

.platform-seg {
  background: linear-gradient(135deg, #fa8c16, #ffa940);
}

.amount-total {
  font-weight: 700;
  font-size: 16px;
  color: var(--ops-text);
}

.amount-electrician {
  color: #52c41a;
  font-weight: 600;
}

.amount-promoter {
  color: var(--ops-primary);
  font-weight: 600;
}

.amount-partner {
  color: #722ed1;
  font-weight: 600;
}

.amount-platform {
  color: #fa8c16;
  font-weight: 600;
}

.sub-tag {
  display: inline-block;
  font-size: 11px;
  padding: 0 6px;
  border-radius: 3px;
  margin-top: 2px;
}

.promoter-tag {
  color: var(--ops-primary);
  background: #e6f7ff;
  border: 1px solid #91d5ff;
}

.partner-tag {
  color: #722ed1;
  background: #f9f0ff;
  border: 1px solid #d3adf7;
}

.none-tag {
  color: var(--ops-muted);
  background: #f5f5f5;
  border: 1px solid #d9d9d9;
}

.plat-tag {
  color: #fa8c16;
  background: #fff7e6;
  border: 1px solid #ffd591;
}

/* 响应式设计 */
@media (max-width: 768px) {

  .stats-row .el-col {
    margin-bottom: 16px;
  }

  .images-grid {
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  }

  .order-image {
    width: 100px;
    height: 100px;
  }
}
</style>
