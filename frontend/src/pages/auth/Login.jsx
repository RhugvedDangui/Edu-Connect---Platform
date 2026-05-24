import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff } from 'lucide-react';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const infoMessage = location.state?.message || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await login({ email, password });
      if (response.success) navigate('/');
      else setError(response.message || 'Login failed');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to login. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen overflow-hidden">
      {/* Left branding */}
      <div className="flex-1 bg-gradient-to-br from-deep to-deep-dark relative overflow-hidden hidden lg:flex items-center justify-center p-16">
        <div className="relative z-10 max-w-[500px]">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-12 h-12 bg-white/10 border-2 border-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <div className="flex gap-1 -rotate-45">
                <div className="w-2.5 h-2.5 bg-white rounded-full" />
                <div className="w-2.5 h-2.5 bg-white rounded-full" />
              </div>
            </div>
            <span className="text-2xl font-semibold text-white">Edu Connect</span>
          </div>
          <h1 className="text-[42px] font-bold text-white mb-3 leading-tight">Empowering Classrooms with AI.</h1>
          <p className="text-xl text-white/80 font-light">Learn smarter. Teach better.</p>
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 bg-deep-darker flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[460px] bg-gray-800/50 backdrop-blur-xl border border-white/10 rounded-3xl p-8 sm:p-12 shadow-2xl">
          <h2 className="text-3xl sm:text-[32px] font-bold text-white mb-2">Welcome back</h2>
          <p className="text-sm text-white/60 mb-8">Sign in to your account to continue.</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {infoMessage && (
              <div className="bg-sky-500/10 border border-sky-500/30 text-sky-300 px-4 py-3 rounded-lg text-sm leading-relaxed">
                {infoMessage}
              </div>
            )}
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-300 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full py-3.5 px-4 bg-gray-900/60 border border-white/10 rounded-lg text-white text-[15px] placeholder:text-white/40 focus:border-teal-500 focus:bg-gray-900/80 focus:ring-2 focus:ring-teal-500/20 focus:outline-none transition-all"
              required
            />

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full py-3.5 px-4 pr-12 bg-gray-900/60 border border-white/10 rounded-lg text-white text-[15px] placeholder:text-white/40 focus:border-teal-500 focus:bg-gray-900/80 focus:ring-2 focus:ring-teal-500/20 focus:outline-none transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-white/40 hover:text-white/70 cursor-pointer p-1 flex items-center"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-teal-500 hover:bg-teal-600 text-white border-none rounded-lg text-base font-semibold cursor-pointer mt-2 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-teal-500/30 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
