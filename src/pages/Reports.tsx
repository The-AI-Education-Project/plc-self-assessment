import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend, Cell } from 'recharts';
import { Users, BookOpen, Target, AlertCircle } from 'lucide-react';
import { Navigate } from 'react-router-dom';

interface Submission {
  id: string;
  user_id: string;
  plc_id: string;
  lesson_name: string;
  quadrants?: string[];
}

const QUADRANT_COLORS: Record<string, string> = {
  Anchor: '#222244',
  Deepen: '#007064',
  Streamline: '#F5501C',
  Transform: '#5815AA'
};

export default function Reports() {
  const { profile, loading: authLoading } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !profile || profile.role === 'user') return;

    const fetchReports = async () => {
      let query = supabase.from('submissions').select('*').order('submitted_at', { ascending: false });

      if (profile.role === 'plc_admin' && profile.plc_id) {
        query = query.eq('plc_id', profile.plc_id);
      }

      const { data, error } = await query;
      if (!error && data) setSubmissions(data as Submission[]);
      setLoading(false);
    };

    fetchReports();
  }, [profile, authLoading]);

  if (authLoading) return null;
  if (profile?.role === 'user') return <Navigate to="/" replace />;

  const totalSubmissions = submissions.length;
  const uniqueUsers = new Set(submissions.map(s => s.user_id)).size;

  const quadCounts: Record<string, number> = {
    Anchor: 0, Deepen: 0, Streamline: 0, Transform: 0
  };
  submissions.forEach(s => {
    if (s.quadrants && Array.isArray(s.quadrants)) {
      s.quadrants.forEach(q => { if (quadCounts[q] !== undefined) quadCounts[q]++; });
    }
  });

  const quadDataArray = Object.entries(quadCounts).sort((a, b) => b[1] - a[1]);
  const topQuadrant = quadDataArray[0]?.[1] > 0 ? quadDataArray[0][0] : 'None';

  const lessonStats = submissions.reduce((acc: Record<string, { name: string; count: number }>, curr) => {
    const key = curr.lesson_name;
    const label = key.length > 20 ? key.substring(0, 20) + '…' : key;
    if (!acc[key]) acc[key] = { name: label, count: 0 };
    acc[key].count += 1;
    return acc;
  }, {});

  const chartData = Object.values(lessonStats)
    .map(s => ({ name: s.name, Submissions: s.count }))
    .sort((a, b) => b.Submissions - a.Submissions)
    .slice(0, 10);

  const quadrantChartData = Object.entries(quadCounts).map(([name, count]) => ({ name, Targeted: count }));

  return (
    <div className="space-y-8">
      <header className="border-b border-gray-200 pb-6 mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Aggregate Reports</h1>
        <p className="mt-2 text-gray-500">
          {profile?.role === 'aiEDU_admin'
            ? 'Viewing data across all PLCs system-wide.'
            : 'Viewing data for your assigned PLC.'}
        </p>
      </header>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-aiedu-aqua"></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-6 rounded-xl border border-gray-200 flex items-center">
              <div className="p-3 bg-aiedu-gray text-aiedu-blue rounded-lg mr-4">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Total Assessments</p>
                <p className="text-2xl font-bold text-gray-900">{totalSubmissions}</p>
              </div>
            </div>
            <div className="bg-white p-6 rounded-xl border border-gray-200 flex items-center">
              <div className="p-3 bg-aiedu-gray text-aiedu-green rounded-lg mr-4">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Active Teachers</p>
                <p className="text-2xl font-bold text-gray-900">{uniqueUsers}</p>
              </div>
            </div>
            <div className="bg-white p-6 rounded-xl border border-gray-200 flex items-center">
              <div className="p-3 bg-aiedu-gray text-aiedu-navy rounded-lg mr-4">
                <Target className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Top Quadrant</p>
                <p className="text-2xl font-bold text-gray-900">{topQuadrant}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {chartData.length > 0 ? (
              <div className="bg-white p-6 rounded-xl border border-gray-200">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Top Lessons by Submission</h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} dy={10} />
                      <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                      <RechartsTooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB' }} cursor={{ fill: '#F3F4F6' }} />
                      <Legend wrapperStyle={{ paddingTop: '20px' }} />
                      <Bar yAxisId="left" dataKey="Submissions" fill="#005AF2" radius={[4, 4, 0, 0]} maxBarSize={50} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl p-12 text-center flex flex-col items-center">
                <AlertCircle className="w-10 h-10 text-gray-400 mb-3" />
                <p className="text-gray-500 font-medium">Not enough data to display lesson charts yet.</p>
              </div>
            )}

            <div className="bg-white p-6 rounded-xl border border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 mb-6">Quadrant Distribution</h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={quadrantChartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} dy={10} />
                    <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                    <RechartsTooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB' }} cursor={{ fill: '#F3F4F6' }} />
                    <Legend wrapperStyle={{ paddingTop: '20px' }} />
                    <Bar yAxisId="left" dataKey="Targeted" radius={[4, 4, 0, 0]} maxBarSize={50}>
                      {quadrantChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={QUADRANT_COLORS[entry.name] || '#00D9D3'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
