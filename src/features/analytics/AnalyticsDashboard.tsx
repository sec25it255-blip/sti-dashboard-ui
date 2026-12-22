import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import { Activity, Award, Calendar, CheckCircle2, Clock, Download, UserCheck, Users } from 'lucide-react';
import { API_BASE, api, getStoredToken } from '@/services/api';
import { PageHeader, StatCard, LoadingState, ErrorState } from '@/components/common/UI';

const COLORS = ['#E35252', '#F05F4B', '#FA7950', '#FFA142', '#78716C'];

export function AnalyticsDashboard({
  title = 'Dashboard Overview',
  description = 'Real-time database statistics across students, verifications, events, and allocations.',
  isAdmin = false,
}: {
  title?: string;
  description?: string;
  isAdmin?: boolean;
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: () => api.get('/analytics/overview'),
  });

  if (isLoading) return <LoadingState label="Loading analytics from database..." />;
  if (error) return <ErrorState message={(error as Error).message} />;

  const { kpis, charts } = data;

  const handleExportCsv = async (kind: 'activities' | 'allocations' = 'activities') => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/analytics/export/${kind}.csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sti_${kind}_report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={
          <div className="flex items-center gap-2">
            <button onClick={() => handleExportCsv('activities')} className="sti-btn-secondary text-xs">
              <Download className="h-4 w-4" /> Events CSV
            </button>
            <button onClick={() => handleExportCsv('allocations')} className="sti-btn-secondary text-xs">
              <Download className="h-4 w-4" /> Allocations CSV
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Students" value={kpis.total_students} icon={Users} sub="Information Technology" />
        <StatCard label="Pending Verifications" value={kpis.pending_verifications} icon={Clock} sub="Awaiting review" />
        <StatCard label="Verified Events" value={kpis.verified_activities} icon={CheckCircle2} accent sub={`of ${kpis.total_activities} total`} />
        <StatCard
          label={isAdmin ? 'Total Faculty' : 'Allocated Students'}
          value={isAdmin ? kpis.total_faculty : kpis.allocated_students}
          icon={isAdmin ? Award : UserCheck}
          sub={`${kpis.active_events} active events`}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Events" value={kpis.total_events} icon={Calendar} />
        <StatCard label="Active Events" value={kpis.active_events} icon={Activity} />
        <StatCard label="Rejected Submissions" value={kpis.rejected_activities} icon={Clock} />
        <StatCard label="Total Submissions" value={kpis.total_activities} icon={CheckCircle2} />
      </div>

      {/* Year-wise Status Flow (1st → 2nd → 3rd → 4th Year) */}
      <div className="sti-card p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Year-wise Student Status</h3>
          <p className="text-xs text-zinc-500">Overall status flow across 1st, 2nd, 3rd, and 4th Year.</p>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={
                charts.year_status && charts.year_status.length > 0
                  ? charts.year_status
                  : [
                      { label: '1st Year', status_value: 0 },
                      { label: '2nd Year', status_value: 0 },
                      { label: '3rd Year', status_value: 0 },
                      { label: '4th Year', status_value: 0 },
                    ]
              }
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#F3D9D1" />
              <XAxis dataKey="label" stroke="#78716C" fontSize={12} />
              <YAxis stroke="#78716C" fontSize={12} allowDecimals={false} />
              <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #F3D9D1', borderRadius: 10, color: '#292524', boxShadow: '0 8px 24px -6px rgba(227, 82, 82, 0.16)' }} />
              <Area
                type="monotone"
                dataKey="status_value"
                name="Status"
                stroke="#E35252"
                fill="#FA7950"
                fillOpacity={0.22}
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#F05F4B', stroke: '#FFFFFF', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#E35252', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sti-card p-5">
          <h3 className="text-sm font-semibold text-zinc-100 mb-4">Verification Status Breakdown</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.verification_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3D9D1" />
                <XAxis dataKey="status" stroke="#78716C" fontSize={11} interval={0} tickFormatter={(v: string) => v.length > 14 ? `${v.slice(0, 12)}…` : v} />
                <YAxis stroke="#78716C" fontSize={12} allowDecimals={false} />
                <Tooltip cursor={{ fill: 'rgba(250, 121, 80, 0.12)' }} contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #F3D9D1', borderRadius: 10, color: '#292524', boxShadow: '0 8px 24px -6px rgba(227, 82, 82, 0.16)' }} />
                <Bar dataKey="count" name="Events" fill="#F05F4B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sti-card p-5">
          <h3 className="text-sm font-semibold text-zinc-100 mb-4">Technical vs Non-Technical Events</h3>
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.category_split} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4}>
                  {charts.category_split.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #F3D9D1', borderRadius: 10, color: '#292524', boxShadow: '0 8px 24px -6px rgba(227, 82, 82, 0.16)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 text-xs text-zinc-400">
            {charts.category_split.map((entry: any, i: number) => (
              <div key={entry.name} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span>{entry.name}: {entry.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="sti-card p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-zinc-100 mb-4">Top Registered Skills Across Students</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.top_skills} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3D9D1" />
                <XAxis type="number" stroke="#78716C" fontSize={12} />
                <YAxis type="category" dataKey="skill" stroke="#292524" fontSize={12} width={130} />
                <Tooltip cursor={{ fill: 'rgba(255, 161, 66, 0.14)' }} contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #F3D9D1', borderRadius: 10, color: '#292524', boxShadow: '0 8px 24px -6px rgba(227, 82, 82, 0.16)' }} />
                <Bar dataKey="count" name="Students" fill="#E35252" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
