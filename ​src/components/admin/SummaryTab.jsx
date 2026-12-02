import { useEffect, useState, useCallback } from 'react'
import { Loader2, RefreshCw, TrendingUp, ReceiptText, XCircle, Truck } from 'lucide-react'
import { db } from '../../lib/db'
import Chart from '../Chart'
import { money, statusMeta, ORDER_TYPE_LABEL } from '../../constants'

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export default function SummaryTab() {
  const [range, setRange] = useState('today')
  const [state, setState] = useState({ loading: true, error: '', sales: 0, count: 0, cancelled: 0, byStatus: [], byType: [] })

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }))
    const start = range === 'today' ? startOfToday() : new Date(Date.now() - 7 * 86400000)
    const startISO = start.toISOString()
    try {
      const [count, sales, cancelled, byStatus, byType] = await Promise.all([
        db.countShared('orders', { createdAt: { gte: startISO } }).catch(() => 0),
        db.sumShared('orders', 'total', { createdAt: { gte: startISO }, status: { ne: 'ملغي' } }).catch(() => 0),
        db.countShared('orders', { createdAt: { gte: startISO }, status: 'ملغي' }).catch(() => 0),
        db.groupByShared('orders', 'status', { filters: { createdAt: { gte: startISO } } }).catch(() => []),
        db.groupByShared('orders', 'orderType', { agg: 'sum', field: 'total', filters: { createdAt: { gte: startISO }, status: { ne: 'ملغي' } } }).catch(() => []),
      ])
      setState({
        loading: false,
        error: '',
        count: Number(count) || 0,
        sales: Number(sales) || 0,
        cancelled: Number(cancelled) || 0,
        byStatus: byStatus || [],
        byType: byType || [],
      })
    } catch {
      setState((s) => ({ ...s, loading: false, error: 'تعذر تحميل الملخص الآن' }))
    }
  }, [range])

  useEffect(() => { load() }, [load])

  const avg = state.count > 0 ? state.sales / state.count : 0
  const typeRows = (state.byType || []).map((g) => ({
    key: g.key,
    label: ORDER_TYPE_LABEL[g.key] || g.key,
    value: Number(g.value) || 0,
    count: Number(g.count) || 0,
  }))

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5">
        {[{ k: 'today', l: 'اليوم' }, { k: 'week', l: 'آخر 7 أيام' }].map((r) => (
          <button
            key={r.k}
            onClick={() => setRange(r.k)}
            className={`rounded-full border px-3 py-1.5 text-[11.5px] font-bold ${
              range === r.k ? 'border-primary bg-primary/15 text-primary' : 'border-white/12 text-white/45'
            }`}
          >
            {r.l}
          </button>
        ))}
        <button onClick={load} className="mr-auto text-white/40 hover:text-primary p-1.5" aria-label="تحديث">
          {state.loading ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
        </button>
      </div>

      {state.error && <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">{state.error}</div>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {[
          { icon: TrendingUp, label: 'إجمالي المبيعات', value: money(state.sales), tone: 'text-primary' },
          { icon: ReceiptText, label: 'عدد الطلبات', value: String(state.count), tone: 'text-white' },
          { icon: Truck, label: 'متوسط الطلب', value: money(Math.round(avg)), tone: 'text-white' },
          { icon: XCircle, label: 'طلبات ملغاة', value: String(state.cancelled), tone: 'text-rose-300' },
        ].map(({ icon: Icon, label, value, tone }) => (
          <div key={label} className="panel p-3">
            <Icon size={15} className="text-primary/70" />
            <div className={`text-[16px] font-extrabold mt-1 ${tone}`}>{value}</div>
            <div className="text-[10.5px] text-white/40">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="panel p-3">
          <div className="text-[12px] font-bold text-white/60 mb-1">توزيع الطلبات حسب الحالة</div>
          {state.byStatus.length ? (
            <Chart
              spec={{
                kind: 'donut',
                labels: state.byStatus.map((g) => g.key),
                series: [{ name: 'طلبات', data: state.byStatus.map((g) => Number(g.count) || 0) }],
              }}
              className="max-w-[320px] mx-auto"
            />
          ) : (
            <p className="text-[11.5px] text-white/30 py-8 text-center">لا توجد طلبات في هذه الفترة.</p>
          )}
        </div>

        <div className="panel p-3">
          <div className="text-[12px] font-bold text-white/60 mb-1">المبيعات حسب نوع الطلب</div>
          {typeRows.length ? (
            <>
              <Chart
                spec={{
                  kind: 'bar',
                  labels: typeRows.map((t) => t.label),
                  series: [{ name: 'المبيعات', data: typeRows.map((t) => t.value) }],
                }}
              />
              <div className="space-y-1 mt-2">
                {typeRows.map((t) => (
                  <div key={t.key} className="flex justify-between text-[11.5px] text-white/55">
                    <span>{t.label}</span>
                    <span className="text-primary font-bold">{money(t.value)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-[11.5px] text-white/30 py-8 text-center">لا توجد مبيعات في هذه الفترة.</p>
          )}
        </div>
      </div>

      <div className="panel p-3">
        <div className="text-[12px] font-bold text-white/60 mb-1.5">حالات الطلبات</div>
        <div className="flex flex-wrap gap-1.5">
          {state.byStatus.map((g) => {
            const meta = statusMeta(g.key)
            return (
              <span key={g.key} className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${meta.chip}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} /> {g.key}: {g.count}
              </span>
            )
          })}
          {!state.byStatus.length && <span className="text-[11px] text-white/30">لا توجد بيانات.</span>}
        </div>
      </div>
    </div>
  )
}
