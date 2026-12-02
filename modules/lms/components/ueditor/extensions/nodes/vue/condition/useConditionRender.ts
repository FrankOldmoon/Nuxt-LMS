import { ref, computed, watch } from 'vue'

export interface ConditionRenderProps {
    node?: any
}

export function useConditionRender(props: ConditionRenderProps) {
    const { t } = useI18n()
    const { roles, isLoggedIn } = useAuth()
    const { classIds } = useAuthLms()

    const config = computed(() => {
        try {
            const raw = props.node?.attrs?.content
            if (raw) return JSON.parse(raw)
        } catch (_) { /* noop */ }
        return {}
    })

    const checking = ref(false)
    const conditionMet = ref(false)

    // role 和 class 条件可从用户信息本地判断，无需 hover + API
    const LOCAL_CHECK_TYPES = new Set(['role', 'class'])

    // admin 不受任何条件限制：直接放行所有 condition 内容
    const isAdmin = computed(() => ((roles.value || []) as any[]).some(r => r?.code === 'admin'))

    // 判断是否包含需要 hover + API 检查的条件（非 role、非 class）
    const needsHoverCheck = computed(() => {
        if (isAdmin.value) return false
        const conditions = config.value.conditions
        if (!conditions || !conditions.length) return false
        return conditions.some((c: any) => !LOCAL_CHECK_TYPES.has(c.type))
    })

    // 检查 role 条件（本地判断）
    // teacher 条件 admin 也能通过
    function checkRoleConditions(conditions: any[]) {
        const roleConds = conditions.filter(c => c.type === 'role')
        if (roleConds.length === 0) return true
        const userRoles = (roles.value || []).map((r: any) => r.code)
        const isAdmin = userRoles.includes('admin')
        return roleConds.every(c => {
            if (c.value === 'teacher') return userRoles.includes('teacher') || isAdmin
            return userRoles.includes(c.value)
        })
    }

    // 检查 class 条件（本地判断）
    // classIds 由 me-enrich 注入：userClasses 关联 ∪ users.classId 主班级 ∪ users.defaultClass.id 当前班级
    function checkClassConditions(conditions: any[]) {
        const classConds = conditions.filter(c => c.type === 'class')
        if (classConds.length === 0) return true
        const ids = classIds.value || []
        return classConds.every(c => ids.includes(Number(c.value)))
    }

    // 本地条件（role + class）即时判断
    watch(() => [config.value.conditions, roles.value, classIds.value], () => {
        // admin 一律放行
        if (isAdmin.value) {
            conditionMet.value = true
            return
        }
        const conditions = config.value.conditions
        if (!conditions || !conditions.length) {
            conditionMet.value = true
            return
        }

        const localMet = checkRoleConditions(conditions) && checkClassConditions(conditions)
        const hoverConditions = conditions.filter((c: any) => !LOCAL_CHECK_TYPES.has(c.type))

        // 全部是本地条件（role + class），直接判断
        if (hoverConditions.length === 0) {
            conditionMet.value = localMet
            return
        }

        // 本地条件不满足，直接 denied（不需要 hover）
        if (!localMet) {
            conditionMet.value = false
            return
        }

        // 本地条件满足但有其他条件（question/homework/comment/quiz/race），需要 hover 检查
        conditionMet.value = false
    }, { immediate: true })

    const conditionTypeLabels: Record<string, any> = {
        role: t('ueditor.conditionRole'),
        class: t('ueditor.conditionClass'),
        question: t('ueditor.conditionQuestion'),
        homework: t('ueditor.conditionHomework'),
        comment: t('ueditor.conditionComment'),
        quiz: t('ueditor.conditionQuiz'),
        race: t('ueditor.conditionRace'),
    }

    function formatCondition(c: any) {
        const label = c.label || c.value
        return `${conditionTypeLabels[c.type] || c.type}: ${label}`
    }

    // hover 时检查非本地条件（间隔 5 秒以上才允许再次 check）
    let lastCheckTime = 0
    async function checkCondition() {
        if (conditionMet.value || checking.value) return
        if (!needsHoverCheck.value) return
        // 未登录不请求（接口需要登录，避免无意义的 401）
        if (!isLoggedIn.value) return

        const now = Date.now()
        if (now - lastCheckTime < 5000) return
        lastCheckTime = now

        const conditions = config.value.conditions
        if (!conditions) return

        checking.value = true
        try {
            const data = await cRequest('/api/condition/check', {
                method: 'POST',
                body: { conditions },
            })
            if (data) conditionMet.value = data.met
        } catch (_) {
            /* noop */
        } finally {
            checking.value = false
        }
    }

    return {
        t, config, needsHoverCheck, checking, conditionMet,
        formatCondition, checkCondition,
    }
}
