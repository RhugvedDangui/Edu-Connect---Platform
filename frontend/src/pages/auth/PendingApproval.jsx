import { useAuth } from '../../context/AuthContext';
import { Clock, LogOut } from 'lucide-react';

const PendingApproval = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-deep-darker to-deep p-5">
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl py-12 px-10 max-w-[480px] w-full text-center max-sm:py-9 max-sm:px-6">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white mx-auto mb-6">
          <Clock size={48} />
        </div>
        <h1 className="text-[28px] font-bold text-white mb-2">Approval Pending</h1>
        <p className="text-base text-white/80 mb-3">
          Hi {user?.firstName}, your teacher account is under review.
        </p>
        <p className="text-sm text-white/55 leading-relaxed mb-8">
          An admin will review your request and approve your teacher account.
          You'll be able to create classrooms and manage students once approved.
        </p>

        {/* Status steps */}
        <div className="flex justify-center gap-8 max-sm:gap-5 mb-9 relative">
          <div className="absolute top-[10px] left-1/4 right-1/4 h-0.5 bg-white/15" />

          <div className="flex flex-col items-center gap-2 relative z-10">
            <div className="w-[22px] h-[22px] rounded-full bg-green-500 border-2 border-green-500" />
            <span className="text-xs font-medium text-green-400">Account Created</span>
          </div>

          <div className="flex flex-col items-center gap-2 relative z-10">
            <div className="w-[22px] h-[22px] rounded-full bg-amber-500 border-2 border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.4)] animate-pulse" />
            <span className="text-xs font-medium text-amber-300">Admin Review</span>
          </div>

          <div className="flex flex-col items-center gap-2 relative z-10">
            <div className="w-[22px] h-[22px] rounded-full bg-white/15 border-2 border-white/20" />
            <span className="text-xs font-medium text-white/45">Approved</span>
          </div>
        </div>

        <button
          onClick={logout}
          className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-white/10 text-white/70 border border-white/15 text-sm font-medium cursor-pointer hover:bg-white/[0.18] hover:text-white transition-all"
        >
          <LogOut size={18} /> Sign out
        </button>
      </div>
    </div>
  );
};

export default PendingApproval;
