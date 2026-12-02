import { Link } from 'react-router-dom'
import { ReceiptText, ChevronLeft, Loader2 } from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { statusMeta, money, formatDate, ORDER_TYPE_LABEL } from '../constants'

export default function MyOrders() {
  const { data, loading } = useLiveShared('orders', { order: '-createdAt', limit: 100 })
  const orders = data || []

  return (
    <div className="max-w-2xl mx-auto w-full px-3 md:px-6 pt-4 pb-28 md:pb-12">
      <div className="flex items-center justify-between mb-3">
        <h1 className="font-display gold-text text-2xl">طلباتي</h1>
        <span className="text-[11.5px] text-white/40">{orders.length} طلب</span>
      </div>

      {loading && !orders.length && (
        <div className="pt-16 text-center text-white/35">
          <Loader2 className="animate-spin mx-auto" size={24} />
        </div>
      )}

      {!loading && !orders.length && (
        <div className="panel p-6 text-center mt-4">
          <ReceiptText className="mx-auto text-primary/70" size={34} />
          <h2 className="font-display gold-text text-xl mt-3">لا توجد طلبات بعد</h2>
          <p className="text-[12.5px] text-white/45 mt-1.5">اطلب من منيو بيت الفخامة وستظهر طلباتك هنا مع حالة كل طلب.</p>
          <Link to="/" className="btn-gold inline-flex px-5 py-2.5 mt-4 text-[13px]">تصفح المنيو</Link>
        </div>
      )}

      <div className="space-y-2">
        {orders.map((o) => {
          const meta = statusMeta(o.status)
          return (
            <Link key={o.id} to={`/order/${o.id}`} className="panel p-3 flex items-center gap-3 hover:border-primary/45 transition-colors">
              <div className="h-11 w-11 shrink-0 grid place-items-center rounded-xl bg-primary/12 border border-primary/30 text-primary font-display text-[15px]">
                {o.orderNo}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-[1px] text-[10px] font-bold ${meta.chip}`}>
                    <span className={`h-1 w-1 rounded-full ${meta.dot}`} /> {meta.label}
                  </span>
                  <span className="text-[10.5px] text-white/35">{formatDate(o.createdAt)}</span>
                </div>
                <div className="text-[12px] text-white/55 mt-0.5 truncate">
                  {ORDER_TYPE_LABEL[o.orderType]} • {(o.items || []).length} صنف
                </div>
              </div>
              <div className="text-left shrink-0">
                <div className="text-[13px] font-extrabold text-primary">{money(o.total)}</div>
                <ChevronLeft size={15} className="text-white/30 ml-auto" />
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
