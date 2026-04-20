import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import { FileText, Calendar, Zap, Users, Download, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Submission {
  id: string;
  lesson_name: string;
  quadrants?: string[];
  reflections?: Record<string, string>;
  universal_look_fors?: Record<string, string>;
  quadrant_look_fors?: Record<string, Record<string, string>>;
  // Legacy fields
  confidenceRating?: number;
  studentEngagementRating?: number;
  reflectionText?: string;
  submitted_at: string;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchSubmissions = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('submissions')
      .select('*')
      .eq('user_id', user.id)
      .order('submitted_at', { ascending: false });

    if (!error && data) setSubmissions(data as Submission[]);
    setLoading(false);
  };

  useEffect(() => {
    if (!user) return;
    fetchSubmissions();

    const subscription = supabase
      .channel('submissions-dashboard')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'submissions', filter: `user_id=eq.${user.id}` },
        fetchSubmissions
      )
      .subscribe();

    return () => { supabase.removeChannel(subscription); };
  }, [user]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this assessment? This cannot be undone.')) return;
    setDeletingId(id);
    await supabase.from('submissions').delete().eq('id', id);
    setDeletingId(null);
  };

  const handleExport = () => {
    const rows = submissions.map(s => ({
      Date: format(new Date(s.submitted_at), 'yyyy-MM-dd'),
      'Lesson Name': s.lesson_name,
      Quadrants: s.quadrants?.join('; ') ?? '',
      Reflection: Object.values(s.reflections ?? {}).filter(Boolean).join(' | '),
    }));

    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map(r =>
        headers.map(h => `"${String((r as any)[h]).replace(/"/g, '""')}"`).join(',')
      ),
    ].join('\n');

    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `my-assessments-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-gray-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">My History</h1>
          <p className="mt-2 text-gray-500">View and track your self-assessments over time.</p>
        </div>
        <div className="flex gap-2">
          {submissions.length > 0 && (
            <button
              onClick={handleExport}
              className="inline-flex items-center justify-center px-4 py-2 border border-gray-200 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors"
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </button>
          )}
          <Link
            to="/assess"
            className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-aiedu-navy hover:bg-opacity-90 transition-colors"
          >
            <FileText className="w-4 h-4 mr-2" />
            New Assessment
          </Link>
        </div>
      </header>

      {loading ? (
        <div className="flex bg-white rounded-xl border border-gray-200 p-12 justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-aiedu-aqua"></div>
        </div>
      ) : submissions.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="mx-auto w-16 h-16 bg-aiedu-gray text-aiedu-navy rounded-full flex items-center justify-center mb-4">
            <FileText className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-1">No assessments yet</h3>
          <p className="text-gray-500 max-w-sm mx-auto mb-6">
            You haven't completed any self-assessments yet. Start tracking your progress today!
          </p>
          <Link
            to="/assess"
            className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors"
          >
            Start First Assessment
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {submissions.map((sub) => (
            <div key={sub.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="p-5 border-b border-gray-200">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-gray-900 line-clamp-1 flex-1">{sub.lesson_name}</h3>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => handleDelete(sub.id)}
                      disabled={deletingId === sub.id}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center text-sm text-gray-500 mt-2">
                  <Calendar className="w-4 h-4 mr-1.5" />
                  {format(new Date(sub.submitted_at), 'MMM d, yyyy h:mm a')}
                </div>
              </div>
              <div className="p-5 bg-white space-y-4">
                {sub.quadrants && sub.quadrants.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-gray-900 uppercase tracking-wider mb-2">Quadrants Targeted</h4>
                    <div className="flex flex-wrap gap-2">
                      {sub.quadrants.map(q => (
                        <span key={q} className="px-2.5 py-1 rounded-md bg-aiedu-gray text-aiedu-navy text-xs font-medium border border-gray-200">
                          {q}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {sub.confidenceRating !== undefined && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white p-3 rounded-lg border border-gray-200">
                      <div className="text-xs text-gray-500 font-medium mb-1 flex items-center">
                        <Zap className="w-3 h-3 mr-1 text-aiedu-mandarin" /> Confidence
                      </div>
                      <div className="text-xl font-bold text-gray-900">{sub.confidenceRating}<span className="text-sm text-gray-400 font-normal">/5</span></div>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-gray-200">
                      <div className="text-xs text-gray-500 font-medium mb-1 flex items-center">
                        <Users className="w-3 h-3 mr-1 text-aiedu-blue" /> Engagement
                      </div>
                      <div className="text-xl font-bold text-gray-900">{sub.studentEngagementRating}<span className="text-sm text-gray-400 font-normal">/5</span></div>
                    </div>
                  </div>
                )}

                {sub.reflections && Object.values(sub.reflections).some(Boolean) && (
                  <div>
                    <h4 className="text-xs font-semibold text-gray-900 uppercase tracking-wider mb-2">Reflection Excerpt</h4>
                    <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                      {Object.values(sub.reflections).find((v: string) => v.trim() !== '') || 'No reflection text provided.'}
                    </p>
                  </div>
                )}

                {sub.reflectionText && (
                  <div>
                    <h4 className="text-xs font-semibold text-gray-900 uppercase tracking-wider mb-2">Reflection</h4>
                    <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">{sub.reflectionText}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
