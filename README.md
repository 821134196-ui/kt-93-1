# 企业会议室与资源预订系统

企业级后端服务，用于统一管理会议室、投影设备、视频会议设备和访客车位的预订。

## 技术栈

- **Node.js** + **TypeScript**
- **Express** - Web 框架
- **rrule** - 重复预订规则处理
- **qrcode** - 二维码生成
- **dayjs** - 日期处理
- **uuid** - ID 生成

## 快速开始

```bash
npm install
npm run seed        # 初始化示例数据
npm run dev         # 开发模式启动
```

服务默认运行在 `http://localhost:3000`

## 模块架构

```
src/
├── modules/
│   ├── resourceCatalog/       # 资源目录模块
│   ├── bookingEngine/         # 预订引擎模块
│   ├── rulesApproval/         # 规则与审批模块
│   ├── checkinRelease/        # 签到释放模块
│   ├── integrationAdapters/   # 集成适配模块
│   └── statistics/            # 统计模块
├── store/                     # 数据存储层
├── types/                     # 类型定义
├── utils/                     # 工具函数
├── index.ts                   # 应用入口
└── seed.ts                    # 种子数据
```

## API 端点

| 模块 | 基础路径 |
|------|---------|
| 资源目录 | `/api/resources` |
| 预订引擎 | `/api/bookings` |
| 规则审批 | `/api/rules` |
| 签到释放 | `/api/checkin` |
| 集成适配 | `/api/integration` |
| 统计报表 | `/api/statistics` |

---

## 核心模块详解

### 1. 资源目录模块 (resourceCatalog)

管理会议室、投影设备、视频会议设备、车位等资源。

**主要功能**：
- 资源 CRUD（创建、查询、更新、删除、启用/停用）
- 按类型（会议室/投影/视频会议/车位）过滤
- 资源可用时段配置（工作日/周末分开设置）
- 维护窗口管理（资源不可用的时间段）
- 容量、特性标签、位置等属性

**关键文件**：
- [resourceService.ts](file:///c:/0601solocoder/kt-93-1/src/modules/resourceCatalog/resourceService.ts) - 核心业务逻辑
- [resourceRoutes.ts](file:///c:/0601solocoder/kt-93-1/src/modules/resourceCatalog/resourceRoutes.ts) - API 路由

---

### 2. 预订引擎模块 (bookingEngine)

核心预订逻辑，包含预订 CRUD、重复预订展开和冲突检测。

#### 重复预订 (RRULE)

**实现方式**：基于类 iCalendar 的 RRULE 规则展开重复事件。

支持的规则参数见 [recurrence.ts](file:///c:/0601solocoder/kt-93-1/src/utils/recurrence.ts#L6-L57)：

```typescript
interface RecurrenceRule {
  freq: 'daily' | 'weekly' | 'monthly';  // 频率
  interval?: number;                      // 间隔（每N天/周/月）
  count?: number;                         // 重复次数上限
  until?: Date;                           // 截止日期
  byweekday?: number[];                   // 每周几（0=周日 ~ 6=周六）
  bymonthday?: number[];                  // 每月几号
}
```

**展开算法** [expandRecurrence](file:///c:/0601solocoder/kt-93-1/src/utils/recurrence.ts#L6-L57)：
1. 从基准时间段开始，按频率逐步递增日期
2. 对每个候选日期，检查 `byweekday` 和 `bymonthday` 过滤条件
3. 计算每个实例的起止时间（保持相同时长）
4. 最多生成 365 个实例，或到达 `count`/`until` 上限

**示例 - 每周一、三、五的例会**：
```json
{
  "freq": "weekly",
  "byweekday": [1, 3, 5],
  "count": 10
}
```

#### 冲突检测

**检测算法**见 [conflictDetector.ts](file:///c:/0601solocoder/kt-93-1/src/modules/bookingEngine/conflictDetector.ts#L7-L64)：

**核心逻辑**：
```
对于待预订的每个资源：
  1. 获取该资源的所有活跃预订（approved / pending_approval / checked_in）
  2. 将新预订和已有预订分别展开为所有实例时间槽
     - 单次预订 → 1个时间槽
     - 重复预订 → N个时间槽（由 RRULE 展开）
  3. 双重循环，检查每个新实例与每个已有实例的时间重叠
  4. 重叠判定：startA < endB && startB < endA
  5. 去重后返回冲突详情列表
```

**冲突检查的层次**：
1. **资源可用时段** - 是否在资源的开放时间内
2. **维护窗口** - 是否与资源维护时间冲突
3. **已有预订** - 是否与其他已确认/待审批预订时间重叠

**冲突详情返回**：
```typescript
interface ConflictDetail {
  bookingId: string;           // 冲突的已有预订ID
  resourceId: string;          // 冲突的资源ID
  conflictingStart: Date;      // 冲突时间段开始
  conflictingEnd: Date;        // 冲突时间段结束
}
```

---

### 3. 规则与审批模块 (rulesApproval)

**预订规则**：
- 最短预订时长（默认 15 分钟）
- 最长预订时长（默认 480 分钟/8小时）
- 最长提前预订天数（默认 30 天）
- 超过指定时长需要审批（默认 4 小时）
- 指定部门预订需要审批
- 超时未签到自动释放时间（默认 15 分钟）

**审批流程**：
- 预订创建时根据规则自动判断是否需要审批
- 审批人可以 approve / reject 单个预订或整个重复系列
- 保留审批记录和意见

**关键文件**：
- [ruleValidator.ts](file:///c:/0601solocoder/kt-93-1/src/modules/rulesApproval/ruleValidator.ts) - 规则校验
- [approvalService.ts](file:///c:/0601solocoder/kt-93-1/src/modules/rulesApproval/approvalService.ts) - 审批逻辑

---

### 4. 签到与释放模块 (checkinRelease)

**签到流程**：
1. 预订获批后生成唯一二维码令牌
2. 二维码内容包含 bookingId、token、资源、时间信息
3. 用户扫码或手动输入 token 签到
4. 校验 token 是否匹配、预订状态是否为 approved
5. 签到窗口：预订开始前 N 分钟至预订结束

**自动释放机制**见 [processAutoReleases](file:///c:/0601solocoder/kt-93-1/src/modules/checkinRelease/checkinService.ts#L75-L105)：
1. 找出所有 approved 状态且已超过（开始时间 + 超时阈值）的预订
2. 将其状态改为 `auto_released`
3. **占用补偿策略**：释放后，按创建时间先后查找同时段的 pending_approval 预订，
   如果该等待预订的所有资源都可用，则自动批准（标记 compensationApplied=true）

**关键文件**：
- [checkinService.ts](file:///c:/0601solocoder/kt-93-1/src/modules/checkinRelease/checkinService.ts)

---

### 5. 集成适配模块 (integrationAdapters)

以 stub 形式提供外部系统集成接口：

**日历同步 (CalendarAdapter)**：
- `syncToExchange(booking)` - 同步到 Exchange/Outlook
- `syncToGoogle(booking)` - 同步到 Google Calendar
- `removeFromExchange/Google(bookingId)` - 取消同步

**门禁联动 (AccessControlAdapter)**：
- `grantAccess(...)` - 为预订用户授予对应资源的门禁权限
- `revokeAccess(bookingId)` - 撤销门禁权限
- `verifyAccess(resourceId, userId)` - 门禁核验
- 完整的权限变更日志记录

**关键文件**：
- [calendarAdapter.ts](file:///c:/0601solocoder/kt-93-1/src/modules/integrationAdapters/calendarAdapter.ts)
- [accessControlAdapter.ts](file:///c:/0601solocoder/kt-93-1/src/modules/integrationAdapters/accessControlAdapter.ts)

---

### 6. 统计模块 (statistics)

提供多维度统计分析：

- **资源利用率 (getUtilization)** - 每个资源的已预订分钟数 / 可用分钟数
- **热门时段 (getPeakHours)** - 8:00 ~ 20:00 每小时的预订次数统计
- **部门排行 (getDepartmentStats)** - 各部门的预订数量和总时长排行
- **总览 (getOverview)** - 总预订数、签到率、自动释放数、取消数

所有统计接口均支持按时间段、资源类型、部门过滤。

**关键文件**：
- [statsService.ts](file:///c:/0601solocoder/kt-93-1/src/modules/statistics/statsService.ts)

---

## 数据模型

核心实体定义见 [types/index.ts](file:///c:/0601solocoder/kt-93-1/src/types/index.ts)：

- **Resource** - 资源（会议室/设备/车位）
- **Booking** - 预订记录（含重复系列关联）
- **MaintenanceWindow** - 维护窗口
- **ApprovalRecord** - 审批记录
- **BookingRules** - 系统预订规则

## 预订状态流转

```
pending_approval ──approve──► approved ──check_in──► checked_in ──check_out──► completed
       │                        │
       └──reject──► rejected    └──timeout──► auto_released
                                  │
                                  └──cancel──► cancelled
```

## 开发说明

- 数据存储使用内存存储 (InMemoryStore)，重启后数据重置
- 可根据需要替换为数据库实现
- 所有模块均导出单例 service 实例，便于在其他模块中调用
