import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import {
  Users, User, Mail, Package, ArrowRight, Calendar,
  ClipboardList, Clock, CheckCircle,
  MessageSquare, TrendingUp, CalendarCheck, Receipt, FolderOpen,
  RefreshCw, AlertCircle, FileSignature,
} from 'lucide-react';
import type { Profile, Appointment, ActivityLog, Invoice, PackageRequest } from '@/lib/types';
import AdminOnly from '@/components/dashboard/AdminOnly';
import DashboardStart from '@/components/dashboard/DashboardStart';

// ─── Activity feed item ───────────────────────────────────────────────────────

interface ActivityItem {
  id: string;
  type: 'request' | 'message' | 'activity_log' | 'invoice' | 'appointment';
  activityType?: string;
  title: string;
  subtitle: string;
  time: string;
  status?: string;
}

function ActivityIcon({ type, status, activityType }: { type: string; status?: string; activityType?: string }) {
  if (type === 'invoice') {
    if (status === 'paid')    return <CheckCircle size={15} className="text-emerald-500" />;
    if (status === 'overdue') return <AlertCircle size={15} className="text-red-500" />;
    return <Receipt size={15} className="text-blue-500" />;
  }
  if (type === 'appointment') return <CalendarCheck size={15} className="text-blue-500" />;
  if (type === 'activity_log') {
    if (activityType === 'invoice_created') return <Receipt size={15} className="text-blue-500" />;
    if (activityType === 'status_change') return <RefreshCw size={15} className="text-amber-500" />;
    if (activityType === 'appointment_created') return <CalendarCheck size={15} className="text-green-500" />;
    if (activityType === 'package_request') return <Package size={15} className="text-indigo-500" />;
    return <AlertCircle size={15} className="text-slate-500" />;
  }
  if (type === 'request') {
    if (status === 'accepted') return <CheckCircle size={15} className="text-green-500" />;
    if (status === 'rejected') return (
      <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="text-slate-500">
        <path d="M3 3l9 9M12 3l-9 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    );
    return <Package size={15} className="text-blue-500" />;
  }
  return <MessageSquare size={15} className="text-purple-500" />;
}

const REQUEST_STATUS_LABELS: Record<string, string> = {
  pending:   'Nieuw',
  contacted: 'Gecontacteerd',
  accepted:  'Geaccepteerd',
  rejected:  'Afgewezen',
};

const REQUEST_NEXT_STEPS: Record<string, string> = {
  pending: 'Je aanvraag is ontvangen. Heb je nog informatie of een vraag? Stuur ons een bericht.',
  contacted: 'We hebben contact met je opgenomen. Heb je een vraag over je aanvraag? Stuur ons een bericht.',
  accepted: 'Je aanvraag is geaccepteerd. Bespreek de praktische vervolgstappen via je berichten.',
  rejected: 'Je aanvraag is niet weerhouden. Wil je een alternatief bespreken? Neem contact op via je berichten.',
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle<Profile>();
  if (error || !profile) redirect('/login');

  let hasDataError = false;
  const isAdmin = profile.role === 'admin';

  const dateString = new Date().toLocaleDateString('nl-BE', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const now = new Date().toISOString();

  // ── Admin stats — alle queries parallel ──────────────────────────────────────
  let userCount = 0;
  let pendingRequestCount = 0;
  let packageCount = 0;
  let pendingAppointmentCount = 0;
  let revenueAccepted = 0;
  let revenuePending = 0;
  let upcomingAppointments: Appointment[] = [];
  let activeClientCount = 0;
  let overdueInvoiceCount = 0;

  if (isAdmin) {
    const [
      userCountRes,
      pendingReqRes,
      packageRes,
      revenueRes,
      pendingApptRes,
      upcomingApptRes,
      activeClientRes,
      overdueRes,
    ] = await Promise.allSettled([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('package_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('packages').select('id', { count: 'exact', head: true }).eq('active', true),
      supabase.from('package_requests').select('package_price, status').in('status', ['accepted', 'pending']),
      supabase.from('appointments').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('appointments')
        .select('*, profile:profiles(full_name, email)')
        .gte('starts_at', now)
        .in('status', ['pending', 'confirmed'])
        .order('starts_at', { ascending: true })
        .limit(5),
      supabase.from('client_dossiers').select('id', { count: 'exact', head: true }).eq('status', 'klant'),
      supabase.from('invoices').select('id', { count: 'exact', head: true }).eq('status', 'overdue'),
    ]);

    hasDataError ||= [userCountRes, pendingReqRes, packageRes, revenueRes, pendingApptRes, upcomingApptRes, activeClientRes, overdueRes].some(result => result.status === 'rejected' || !!result.value.error);

    if (userCountRes.status === 'fulfilled')   userCount            = userCountRes.value.count ?? 0;
    if (pendingReqRes.status === 'fulfilled')  pendingRequestCount  = pendingReqRes.value.count ?? 0;
    if (packageRes.status === 'fulfilled')     packageCount         = packageRes.value.count ?? 0;
    if (pendingApptRes.status === 'fulfilled') pendingAppointmentCount = pendingApptRes.value.count ?? 0;
    if (activeClientRes.status === 'fulfilled') activeClientCount   = activeClientRes.value.count ?? 0;
    if (overdueRes.status === 'fulfilled')     overdueInvoiceCount  = overdueRes.value.count ?? 0;
    if (upcomingApptRes.status === 'fulfilled') upcomingAppointments = (upcomingApptRes.value.data ?? []) as Appointment[];

    if (revenueRes.status === 'fulfilled' && revenueRes.value.data) {
      const rows = revenueRes.value.data;
      revenueAccepted = rows.filter((r) => r.status === 'accepted').reduce((s, r) => s + (r.package_price ?? 0), 0);
      revenuePending  = rows.filter((r) => r.status === 'pending').reduce((s, r) => s + (r.package_price ?? 0), 0);
    }
  }

  // ── User-specific data — parallel ────────────────────────────────────────────
  type OpenInvoice = Pick<Invoice, 'id' | 'invoice_number' | 'status' | 'total' | 'due_date'>;
  type UserAppt    = Pick<Appointment, 'id' | 'type_name' | 'starts_at' | 'status' | 'color'>;
  type UserRequest = Pick<PackageRequest, 'id' | 'package_name' | 'package_price' | 'status' | 'created_at'>;

  let userOpenInvoices: OpenInvoice[] = [];
  let userOpenTotal = 0;
  let userPaidTotal = 0;
  let userUpcomingAppointments: UserAppt[] = [];
  let userRequests: UserRequest[] = [];
  let userActiveContractCount = 0;

  if (!isAdmin) {
    const [
      openInvRes,
      paidInvRes,
      apptRes,
      reqRes,
      contractRes,
    ] = await Promise.allSettled([
      supabase.from('invoices').select('id, invoice_number, status, total, due_date')
        .eq('profile_id', user.id).in('status', ['sent', 'overdue']).order('due_date', { ascending: true }),
      supabase.from('invoices').select('total').eq('profile_id', user.id).eq('status', 'paid'),
      supabase.from('appointments').select('id, type_name, starts_at, status, color')
        .eq('user_id', user.id).gte('starts_at', now).in('status', ['pending', 'confirmed'])
        .order('starts_at', { ascending: true }).limit(5),
      supabase.from('package_requests').select('id, package_name, package_price, status, created_at')
        .eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
      supabase.from('contracts').select('id', { count: 'exact', head: true })
        .eq('profile_id', user.id).eq('status', 'active'),
    ]);

    hasDataError ||= [openInvRes, paidInvRes, apptRes, reqRes, contractRes].some(result => result.status === 'rejected' || !!result.value.error);

    if (openInvRes.status === 'fulfilled') {
      userOpenInvoices = (openInvRes.value.data ?? []) as OpenInvoice[];
      userOpenTotal = userOpenInvoices.reduce((s, i) => s + i.total, 0);
    }
    if (paidInvRes.status === 'fulfilled') {
      userPaidTotal = (paidInvRes.value.data ?? []).reduce((s, r) => s + (r.total as number), 0);
    }
    if (apptRes.status === 'fulfilled')      userUpcomingAppointments = (apptRes.value.data ?? []) as UserAppt[];
    if (reqRes.status === 'fulfilled' && !reqRes.value.error && Array.isArray(reqRes.value.data) && reqRes.value.data.every((value: unknown) => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
      const row = value as Record<string, unknown>;
      return typeof row.id === 'string' && row.id.length > 0 &&
        typeof row.package_name === 'string' && typeof row.status === 'string' &&
        typeof row.created_at === 'string' && Number.isFinite(Date.parse(row.created_at)) &&
        (row.package_price == null || (typeof row.package_price === 'number' && Number.isFinite(row.package_price)));
    })) {
      userRequests = reqRes.value.data as UserRequest[];
    } else {
      hasDataError = true;
    }
    if (contractRes.status === 'fulfilled')  userActiveContractCount  = contractRes.value.count ?? 0;
  }

  // ── Activity feed — admin only, parallel ─────────────────────────────────────
  const activity: ActivityItem[] = [];

  if (isAdmin) {
    const [requestsRes, logsRes] = await Promise.allSettled([
      supabase.from('package_requests')
        .select('id, package_name, package_price, status, created_at, profile:profiles(full_name, email)')
        .order('created_at', { ascending: false }).limit(5),
      supabase.from('activity_logs')
        .select('*, profile:profiles(full_name, email)')
        .order('created_at', { ascending: false }).limit(8),
    ]);

    hasDataError ||= [requestsRes, logsRes].some(result => result.status === 'rejected' || !!result.value.error);

    if (requestsRes.status === 'fulfilled' && requestsRes.value.data) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const r of requestsRes.value.data as any[]) {
        activity.push({
          id: r.id,
          type: 'request',
          title: `${r.profile?.full_name ?? r.profile?.email ?? 'Gebruiker'} — ${r.package_name}`,
          subtitle: `€${r.package_price.toLocaleString('nl-BE')} · ${REQUEST_STATUS_LABELS[r.status] ?? r.status}`,
          time: r.created_at,
          status: r.status,
        });
      }
    }

    if (logsRes.status === 'fulfilled' && logsRes.value.data) {
      for (const log of logsRes.value.data as ActivityLog[]) {
        activity.push({
          id: `log-${log.id}`,
          type: 'activity_log',
          activityType: log.type,
          title: log.title,
          subtitle: log.profile?.full_name ?? log.profile?.email ?? '',
          time: log.created_at,
        });
      }
    }
  }

  // Sort by time and take most recent 8
  activity.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
  const recentActivity = activity.slice(0, 8);

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const diff = (now.getTime() - d.getTime()) / 1000;
    if (diff < 3600) return `${Math.floor(diff / 60)} min geleden`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} uur geleden`;
    return d.toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' });
  };

  if (hasDataError) return (
    <div className="dashboard-home p-4 sm:p-6 lg:p-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-950">Mijn overzicht</h1>
      <div role="alert" className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-950">
        <h2 className="font-bold">Overzicht tijdelijk niet beschikbaar</h2>
        <p className="mt-2 text-sm leading-relaxed">Niet alle gegevens konden worden geladen. We tonen daarom geen onvolledige totalen. Je kunt je documenten en gesprekken nog rechtstreeks openen.</p>
        <a href="/dashboard" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800">Overzicht opnieuw laden</a>
      </div>
      <DashboardStart isAdmin={isAdmin} />
    </div>
  );

  return (
    <div className="dashboard-home p-4 sm:p-6 lg:p-8">
      {/* Page header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1">
            {isAdmin ? 'Administrator' : 'Gebruiker'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Welkom terug,{' '}
            <span className="text-blue-600">
              {profile.full_name?.split(' ')[0] ?? 'gebruiker'}
            </span>
          </h1>
        </div>
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <Calendar size={15} />
          <span className="capitalize">{dateString}</span>
        </div>
      </div>

      <DashboardStart isAdmin={isAdmin} />

      <h2 className="mb-3 text-sm font-semibold text-slate-600">{isAdmin ? 'Bedrijfsoverzicht' : 'Jouw overzicht'}</h2>
      {/* User stats grid */}
      {!isAdmin && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {/* Open invoices → mijn-facturen */}
          <Link href="/dashboard/mijn-facturen" className="group bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 relative">
            {userOpenInvoices.some(i => i.status === 'overdue') && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-400 text-white text-[10px] font-bold rounded-full flex items-center justify-center">!</span>
            )}
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-orange-50 rounded-xl"><Receipt size={18} className="text-orange-600" /></div>
              <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-2xl font-bold text-slate-900">
              €{userOpenTotal.toLocaleString('nl-BE')}
            </p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">Openstaand</p>
          </Link>

          {/* Paid total → mijn-facturen */}
          <Link href="/dashboard/mijn-facturen" className="group bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-emerald-50 rounded-xl"><CheckCircle size={18} className="text-emerald-600" /></div>
              <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-2xl font-bold text-slate-900">
              €{userPaidTotal.toLocaleString('nl-BE')}
            </p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">Betaald totaal</p>
          </Link>

          {/* Upcoming appointments — informational, no calendar link */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-blue-50 rounded-xl"><CalendarCheck size={18} className="text-blue-600" /></div>
            </div>
            <p className="text-2xl font-bold text-slate-900">{userUpcomingAppointments.length}</p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">Komende afspraken</p>
          </div>

          {/* Active contracts → mijn-contracten */}
          <Link href="/dashboard/mijn-contracten" className="group bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-indigo-50 rounded-xl"><FileSignature size={18} className="text-indigo-600" /></div>
              <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{userActiveContractCount}</p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">Actieve contracten</p>
          </Link>
        </div>
      )}

      {/* Open invoices detail for users */}
      {!isAdmin && userOpenInvoices.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm mb-6">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-50 rounded-xl"><Receipt size={18} className="text-orange-600" /></div>
              <h3 className="font-bold text-slate-900">Openstaande facturen</h3>
            </div>
            <Link href="/dashboard/mijn-facturen" className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors">
              Alle facturen →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {userOpenInvoices.map(inv => {
              const isOverdue = inv.status === 'overdue';
              const dueDate = new Date(inv.due_date).toLocaleDateString('nl-BE', { day: 'numeric', month: 'short', year: 'numeric' });
              return (
                <div key={inv.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-6">
                  <div className={`p-1.5 rounded-lg shrink-0 ${isOverdue ? 'bg-red-50' : 'bg-orange-50'}`}>
                    <Receipt size={14} className={isOverdue ? 'text-red-500' : 'text-orange-500'} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{inv.invoice_number}</p>
                    <p className="text-xs text-slate-500">Vervaldatum: {dueDate}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-slate-800">€{inv.total.toLocaleString('nl-BE')}</p>
                    {isOverdue && (
                      <span className="text-[10px] font-bold text-red-600">Vervallen</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="px-6 py-3.5 border-t border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-b-2xl">
            <span className="text-sm text-slate-500">Totaal openstaand</span>
            <span className="text-sm font-bold text-slate-900">€{userOpenTotal.toLocaleString('nl-BE')}</span>
          </div>
        </div>
      )}

      {!isAdmin && userOpenInvoices.length === 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
          <div><p className="text-sm font-semibold text-slate-900">Geen openstaande facturen</p><p className="mt-1 text-sm text-slate-600">Je verzonden en betaalde facturen blijven beschikbaar.</p></div>
          <Link href="/dashboard/mijn-facturen" className="inline-flex min-h-11 items-center text-sm font-semibold text-blue-700 hover:underline">Alle facturen bekijken <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      )}

      {/* Admin stats grid */}
      {isAdmin && (
      <AdminOnly>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <Link href="/dashboard/users" className="group bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-blue-50 rounded-xl"><Users size={18} className="text-blue-600" /></div>
              <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{userCount}</p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">Gebruikers</p>
          </Link>

          <Link href="/dashboard/aanvragen" className="group bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 relative">
            {pendingRequestCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-amber-400 text-amber-900 text-xs font-bold rounded-full flex items-center justify-center">
                {pendingRequestCount > 9 ? '9+' : pendingRequestCount}
              </span>
            )}
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-amber-50 rounded-xl"><ClipboardList size={18} className="text-amber-600" /></div>
              <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{pendingRequestCount}</p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">Nieuwe aanvragen</p>
          </Link>

          <Link href="/dashboard/pakketten" className="group bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-green-50 rounded-xl"><Package size={18} className="text-green-600" /></div>
              <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{packageCount}</p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">Actieve pakketten</p>
          </Link>

          <Link href="/dashboard/kalender" className="group bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 relative">
            {pendingAppointmentCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-400 text-white text-xs font-bold rounded-full flex items-center justify-center">
                {pendingAppointmentCount > 9 ? '9+' : pendingAppointmentCount}
              </span>
            )}
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-rose-50 rounded-xl"><CalendarCheck size={18} className="text-rose-600" /></div>
              <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{pendingAppointmentCount}</p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">Openstaande afspraken</p>
          </Link>

          <Link href="/dashboard/messages" className="group bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-purple-50 rounded-xl"><Mail size={18} className="text-purple-600" /></div>
              <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-2xl font-bold text-slate-900">Berichten</p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">Gesprekken</p>
          </Link>

          <Link href="/dashboard/klanten" className="group bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-teal-50 rounded-xl"><FolderOpen size={18} className="text-teal-600" /></div>
              <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{activeClientCount}</p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">Actieve klanten</p>
          </Link>

          <Link href="/dashboard/facturen" className="group bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 relative">
            {overdueInvoiceCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-400 text-white text-xs font-bold rounded-full flex items-center justify-center">
                {overdueInvoiceCount > 9 ? '9+' : overdueInvoiceCount}
              </span>
            )}
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-orange-50 rounded-xl"><Receipt size={18} className="text-orange-600" /></div>
              <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{overdueInvoiceCount > 0 ? overdueInvoiceCount : 'Facturen'}</p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">{overdueInvoiceCount > 0 ? 'Vervallen' : 'Facturatie'}</p>
          </Link>
        </div>

        {/* Revenue snapshot + Upcoming appointments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
          {/* Revenue snapshot */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-emerald-50 rounded-xl"><TrendingUp size={18} className="text-emerald-600" /></div>
              <h3 className="font-bold text-slate-900">Waarde van pakketaanvragen</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-emerald-50 rounded-xl p-4">
                <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-1">Geaccepteerd</p>
                <p className="text-xl sm:text-2xl font-bold break-words text-emerald-700">
                  €{revenueAccepted.toLocaleString('nl-BE')}
                </p>
              </div>
              <div className="bg-amber-50 rounded-xl p-4">
                <p className="text-xs font-semibold text-amber-600 uppercase tracking-wide mb-1">In behandeling</p>
                <p className="text-xl sm:text-2xl font-bold break-words text-amber-700">
                  €{revenuePending.toLocaleString('nl-BE')}
                </p>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-sm text-slate-500">Totaal geaccepteerd en in behandeling</span>
              <span className="text-sm font-bold text-slate-800">
                €{(revenueAccepted + revenuePending).toLocaleString('nl-BE')}
              </span>
            </div>
          </div>

          {/* Upcoming appointments */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-xl"><Calendar size={18} className="text-blue-600" /></div>
                <h3 className="font-bold text-slate-900">Komende afspraken</h3>
              </div>
              <Link href="/dashboard/kalender" className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors">
                Kalender →
              </Link>
            </div>
            {upcomingAppointments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center px-6">
                <CalendarCheck size={24} className="text-slate-200 mb-2" />
                <p className="text-sm text-slate-500">Geen aankomende afspraken</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingAppointments.map((appt) => {
                  const d = new Date(appt.starts_at);
                  const name = appt.profile?.full_name ?? appt.profile?.email ?? appt.guest_name ?? appt.guest_email ?? 'Gast';
                  const dayLabel = d.toLocaleDateString('nl-BE', { weekday: 'short', day: 'numeric', month: 'short' });
                  const timeLabel = d.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' });
                  const isPending = appt.status === 'pending';
                  return (
                    <div key={appt.id} className="flex items-center gap-3 px-6 py-3">
                      <div
                        className="w-1.5 h-8 rounded-full shrink-0"
                        style={{ backgroundColor: appt.color ?? '#3b82f6' }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{name}</p>
                        <p className="text-xs text-slate-500">{appt.type_name}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-semibold text-slate-600">{timeLabel}</p>
                        <p className="text-xs text-slate-500">{dayLabel}</p>
                      </div>
                      {isPending && (
                        <span className="shrink-0 px-1.5 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-700 rounded-md">
                          wacht
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </AdminOnly>
      )}

      {/* Main content: packages CTA + activity feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        {/* Packages teaser */}
        <div className="lg:col-span-1 flex flex-col gap-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold text-slate-900">{isAdmin ? 'Diensten beheren' : 'Een nieuwe vraag?'}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{isAdmin ? 'Bekijk het bestaande aanbod en de bijbehorende aanvragen.' : 'Bekijk het aanbod of bespreek je volgende stap met IntrICT.'}</p>
            <Link href="/dashboard/pakketten" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-blue-700 hover:underline">Bekijk pakketten <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-slate-50 rounded-xl"><User size={18} className="text-slate-600" /></div>
              <h3 className="font-bold text-slate-900">Mijn profiel</h3>
            </div>
            <p className="text-sm text-slate-500 mb-4">
              Beheer je contactgegevens en openbare profielpagina.
            </p>
            <Link
              href="/dashboard/profile"
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors"
            >
              Profiel bewerken <ArrowRight size={13} />
            </Link>
          </div>

          {!isAdmin && userUpcomingAppointments.length === 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold text-slate-900">Komende afspraken</h2>
              <p className="mt-3 text-sm font-semibold text-slate-700">Nog geen afspraken gepland</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">Een vraag over je planning? Neem contact op via je berichten.</p>
              <Link href="/dashboard/messages" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-blue-700 hover:underline">Open mijn berichten <ArrowRight size={16} aria-hidden="true" /></Link>
            </section>
          )}

          {/* Upcoming appointments for regular users — no calendar link */}
          {!isAdmin && userUpcomingAppointments.length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-blue-50 rounded-xl"><CalendarCheck size={18} className="text-blue-600" /></div>
                <h3 className="font-bold text-slate-900">Komende afspraken</h3>
              </div>
              <div className="space-y-2.5">
                {userUpcomingAppointments.map(appt => {
                  const d = new Date(appt.starts_at);
                  const isPending = appt.status === 'pending';
                  return (
                    <div key={appt.id} className="flex items-start gap-2.5">
                      <div className="w-1 h-8 rounded-full shrink-0 mt-0.5" style={{ backgroundColor: appt.color ?? '#3b82f6' }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-700 truncate">{appt.type_name}</p>
                        <p className="text-xs text-slate-500">
                          {d.toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'short' })}
                          {' '}om{' '}
                          {d.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      {isPending && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded-md shrink-0">
                          In behandeling
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Activity feed (admin) / Aanvragen opvolging (user) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm">
          {isAdmin ? (
            <>
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">Recente activiteit</h2>
                <AdminOnly>
                  <Link href="/dashboard/aanvragen" className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors">
                    Alle aanvragen →
                  </Link>
                </AdminOnly>
              </div>
              {recentActivity.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center px-6">
                  <Clock size={28} className="text-slate-200 mb-3" />
                  <p className="text-sm text-slate-500 font-medium">Nog geen activiteit</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentActivity.map((item) => (
                    <div key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-6">
                      <div className="p-2 bg-slate-50 rounded-xl shrink-0">
                        <ActivityIcon type={item.type} status={item.status} activityType={item.activityType} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{item.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{item.subtitle}</p>
                      </div>
                      <span className="text-xs text-slate-500 shrink-0">{formatTime(item.time)}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            /* ── User: Mijn aanvragen ── */
            <>
              <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100">
                <div className="p-2 bg-indigo-50 rounded-xl"><ClipboardList size={18} className="text-indigo-600" /></div>
                <h2 className="font-bold text-slate-900">Mijn aanvragen</h2>
              </div>
              {userRequests.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center px-6">
                  <ClipboardList size={28} className="text-slate-200 mb-3" />
                  <p className="text-sm text-slate-500 font-medium">Nog geen aanvragen</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Je aanvragen verschijnen hier zodra je een pakket aanvraagt.
                  </p>
                  <Link href="/dashboard/pakketten" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800">Ontdek de pakketten</Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {userRequests.map((req) => {
                    const STATUS_BADGES: Record<string, string> = {
                      pending:   'bg-amber-100 text-amber-700',
                      contacted: 'bg-blue-100 text-blue-700',
                      accepted:  'bg-green-100 text-green-700',
                      rejected:  'bg-slate-100 text-slate-500',
                    };
                    const STATUS_LABELS: Record<string, string> = {
                      pending:   'In behandeling',
                      contacted: 'Gecontacteerd',
                      accepted:  'Geaccepteerd',
                      rejected:  'Niet weerhouden',
                    };
                    return (
                      <div key={req.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-6">
                        <div className="p-2 bg-slate-50 rounded-xl shrink-0">
                          <Package size={15} className="text-indigo-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">{req.package_name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            €{(req.package_price ?? 0).toLocaleString('nl-BE')} · {formatTime(req.created_at)}
                          </p>
                        </div>
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${Object.hasOwn(STATUS_BADGES, req.status) ? STATUS_BADGES[req.status] : 'bg-slate-100 text-slate-500'}`}>
                          {Object.hasOwn(STATUS_LABELS, req.status) ? STATUS_LABELS[req.status] : req.status}
                        </span>
                        <div className="w-full min-w-0 sm:pl-12">
                          <p className="text-sm leading-relaxed text-slate-600">{Object.hasOwn(REQUEST_NEXT_STEPS, req.status) ? REQUEST_NEXT_STEPS[req.status] : 'De status van je aanvraag is gewijzigd. Vraag ons via je berichten om toelichting.'}</p>
                          <Link href="/dashboard/messages" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-blue-700 hover:underline">Bespreek je aanvraag</Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Contact callout */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h3 className="font-bold text-slate-900 mb-1">Heb je vragen of hulp nodig?</h3>
            <p className="text-sm text-slate-500">
              Neem contact op via{' '}
              <a href="mailto:info@intrict.com" className="font-semibold text-blue-600 hover:underline">
                info@intrict.com
              </a>{' '}
              — we helpen je graag verder.
            </p>
          </div>
          <a
            href="mailto:info@intrict.com"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-colors text-sm shrink-0"
          >
            <Mail size={16} />
            Contact opnemen
          </a>
        </div>
      </div>
    </div>
  );
}
