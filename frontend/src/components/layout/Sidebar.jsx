import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LayoutDashboard, LogOut, Shield, LogIn, BookOpen, ClipboardList, Building2 } from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'admin';
  const isSubAdmin = user?.role === 'sub_admin';
  const isTeacher = user?.role === 'teacher';

  const menuItems = isAdmin
    ? [{ icon: Shield, label: 'Admin Panel', path: '/admin' }]
    : isSubAdmin
      ? [
          { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
          { icon: Building2, label: 'Department', path: '/sub-admin' },
        ]
      : isTeacher
        ? [
            { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
            { icon: BookOpen, label: 'My Classrooms', path: '/my-classrooms' },
            { icon: ClipboardList, label: 'Requests', path: '/requests' },
          ]
        : [
            { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
            { icon: LogIn, label: 'Join Subject', path: '/join-class' },
            { icon: BookOpen, label: 'My Classes', path: '/my-classrooms' },
          ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="hidden md:flex md:w-[72px] lg:w-64 shrink-0 bg-gradient-to-b from-deep to-deep-dark text-white h-screen flex-col rounded-r-2xl sticky top-0 z-50 transition-all">
      {/* Logo */}
      <div className="pt-6 lg:pt-16 px-3 lg:px-6 pb-6 border-b border-white/10">
        <NavLink to="/" className="flex items-center gap-3 no-underline text-white justify-center lg:justify-start">
          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shrink-0">
            <div className="flex gap-1">
              <div className="w-2 h-2 bg-deep rounded-full" />
              <div className="w-2 h-2 bg-deep rounded-full" />
            </div>
          </div>
          <span className="font-bold text-lg hidden lg:inline">Edu Connect</span>
        </NavLink>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 lg:px-4 pt-6">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.label}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3.5 rounded-xl mb-1.5 text-[15px] no-underline transition-all justify-center lg:justify-start ${
                  isActive
                    ? 'bg-white/15 text-white font-semibold'
                    : 'text-white/65 hover:bg-white/10 hover:text-white font-medium'
                }`
              }
            >
              <Icon size={20} className="shrink-0" />
              <span className="hidden lg:inline">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-3 lg:p-6 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-white/65 hover:bg-white/10 hover:text-white font-medium text-[15px] transition-all border-none bg-transparent cursor-pointer justify-center lg:justify-start"
        >
          <LogOut size={20} className="shrink-0" />
          <span className="hidden lg:inline">Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
