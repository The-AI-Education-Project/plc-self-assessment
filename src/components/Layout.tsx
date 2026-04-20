import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, BookOpen, LineChart, FolderOpen, Settings as SettingsIcon, Shield } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

export default function Layout() {
  const { user, profile, loading, signOut } = useAuth();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const isEmbed = searchParams.get('embed') === 'true';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-aiedu-aqua"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/login${location.search}`} replace state={{ from: location }} />;
  }

  // Authenticated but profile failed to load — show recovery screen instead of
  // redirecting to /login, which would create an infinite loop since the user
  // is already authenticated.
  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-10 max-w-sm w-full text-center">
          <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-6 h-6 text-red-400" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Unable to load your profile</h2>
          <p className="text-gray-500 text-sm leading-relaxed">
            There was a problem loading your account. This may be a temporary issue — try signing out and back in.
          </p>
          <button
            onClick={signOut}
            className="mt-6 inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign out and try again
          </button>
        </div>
      </div>
    );
  }

  // Uninvited user: signed in but not assigned to a PLC
  if (profile.role === 'user' && !profile.plc_id) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-10 max-w-sm w-full text-center">
          <div className="w-12 h-12 bg-aiedu-gray rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-6 h-6 text-aiedu-navy" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Waiting for access</h2>
          <p className="text-gray-500 text-sm leading-relaxed">
            Your account was created but hasn't been assigned to a PLC yet. Make sure you're signed in with the same email address your PLC coordinator used to invite you.
          </p>
          <button
            onClick={signOut}
            className="mt-6 text-sm text-red-600 hover:underline flex items-center justify-center gap-1.5 mx-auto"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out and try a different account
          </button>
        </div>
      </div>
    );
  }

  const navItems = [
    { name: 'My History', href: '/', icon: FolderOpen, show: true },
    { name: 'Self-Assessment', href: '/assess', icon: BookOpen, show: true },
    { name: 'PLC Reports', href: '/reports', icon: LineChart, show: profile.role === 'plc_admin' || profile.role === 'aiEDU_admin' },
    { name: 'Admin Hub', href: '/admin', icon: Shield, show: profile.role === 'plc_admin' || profile.role === 'aiEDU_admin' },
    { name: 'Settings', href: '/settings', icon: SettingsIcon, show: profile.role === 'plc_admin' || profile.role === 'aiEDU_admin' },
  ];

  if (isEmbed) {
    return (
      <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex flex-col p-4">
        <div className="font-extrabold text-[20px] text-aiedu-navy mb-4 opacity-80 pl-2">PLC Self-Assessment</div>
        <main className="bg-white rounded-xl border border-gray-200 flex-1 overflow-y-auto p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-[240px] bg-white border-r border-gray-200 flex flex-col h-auto md:h-screen sticky top-0 shrink-0">
        <div className="px-6 py-8">
          <div className="flex items-center gap-2 text-[20px] font-extrabold text-aiedu-navy tracking-tight">
            <span>PLC</span>
            <span className="font-normal opacity-60 text-gray-900">Self-Assessment</span>
          </div>
        </div>

        <nav className="flex-1 px-0 py-0 space-y-0 overflow-y-auto hidden md:block">
          {navItems.filter(item => item.show).map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  "flex items-center px-6 py-3 text-sm font-medium transition-colors group relative",
                  isActive ? "text-aiedu-navy bg-aiedu-gray border-r-4 border-aiedu-aqua" : "text-gray-500 hover:text-aiedu-navy hover:bg-gray-50"
                )}
              >
                <item.icon className={cn("mr-3 h-5 w-5", isActive ? "text-aiedu-navy" : "text-gray-400 group-hover:text-gray-500")} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Mobile Nav */}
        <nav className="flex px-4 py-2 space-x-2 overflow-x-auto md:hidden border-b border-gray-200">
          {navItems.filter(item => item.show).map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  "flex items-center px-4 py-2 text-sm font-medium rounded-full whitespace-nowrap",
                  isActive ? "bg-aiedu-gray text-aiedu-navy" : "bg-gray-100 text-gray-600"
                )}
              >
                <item.icon className="mr-2 h-4 w-4" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-200 w-full">
          <div className="flex items-center w-full mb-4 px-2 hidden md:flex">
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-700 truncate max-w-[160px]">{profile.name}</p>
              <p className="text-xs text-gray-500 capitalize">{profile.role.replace('_', ' ')}</p>
            </div>
          </div>
          <button
            onClick={signOut}
            className="flex w-full items-center justify-center px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[72px] px-6 md:px-10 flex items-center justify-between border-b border-gray-200 bg-white">
          <div className="text-gray-500 text-sm hidden md:block">
            {profile.plc_name || profile.plc_id || 'PLC Self-Assessment'} &nbsp;/&nbsp; Dashboard
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-medium text-gray-900">{profile.name}</div>
            </div>
            <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-white font-bold text-xs">
              {profile.name.charAt(0)}
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 md:p-10 overflow-y-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-5xl h-full"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
