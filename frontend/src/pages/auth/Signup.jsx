import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff } from 'lucide-react';

const inputClass =
  'w-full py-3.5 px-4 bg-gray-900/60 border border-white/10 rounded-lg text-white text-[15px] placeholder:text-white/40 focus:border-teal-500 focus:bg-gray-900/80 focus:ring-2 focus:ring-teal-500/20 focus:outline-none transition-all';

const Signup = () => {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('student');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) return setError('Passwords do not match');
    if (password.length < 6) return setError('Password must be at least 6 characters');
    setLoading(true);
    try {
      const response = await signup({ firstName, lastName, email, password, role });
      if (response.success) {
        if (response.data?.role === 'pending_teacher') {
          navigate('/login', {
            state: { message: 'Account created! Your teacher request is pending admin approval. You can log in once approved.' },
          });
        } else {
          navigate('/');
        }
      } else {
        setError(response.message || 'Signup failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create account. Please try again.');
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
          <h2 className="text-3xl sm:text-[32px] font-bold text-white mb-2">Create an account</h2>
          <p className="text-sm text-white/60 mb-8">
            Already have an account?{' '}
            <Link to="/login" className="text-teal-400 hover:text-teal-300 hover:underline no-underline">Log in</Link>
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-300 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text" placeholder="First name" value={firstName}
                onChange={(e) => setFirstName(e.target.value)} className={inputClass} required
              />
              <input
                type="text" placeholder="Last name" value={lastName}
                onChange={(e) => setLastName(e.target.value)} className={inputClass} required
              />
            </div>

            <input
              type="email" placeholder="Email" value={email}
              onChange={(e) => setEmail(e.target.value)} className={inputClass} required
            />

            {/* Role selector */}
            <div>
              <div className="flex bg-white/[0.06] rounded-xl overflow-hidden border border-white/[0.12]">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`flex-1 py-3 text-sm font-semibold border-none cursor-pointer transition-all ${
                    role === 'student'
                      ? 'bg-gradient-to-r from-teal-600 to-teal-500 text-white rounded-lg'
                      : 'bg-transparent text-white/50'
                  }`}
                >
                  Student
                </button>
                <button
                  type="button"
                  onClick={() => setRole('teacher')}
                  className={`flex-1 py-3 text-sm font-semibold border-none cursor-pointer transition-all ${
                    role === 'teacher'
                      ? 'bg-gradient-to-r from-teal-600 to-teal-500 text-white rounded-lg'
                      : 'bg-transparent text-white/50'
                  }`}
                >
                  Teacher
                </button>
              </div>
              {role === 'teacher' && (
                <p className="text-xs text-white/40 italic mt-1.5 pl-1">Teacher accounts require admin approval</p>
              )}
            </div>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'} placeholder="Enter password" value={password}
                onChange={(e) => setPassword(e.target.value)} className={`${inputClass} pr-12`} required minLength={6}
              />
              <button
                type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-white/40 hover:text-white/70 cursor-pointer p-1 flex items-center"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'} placeholder="Confirm password" value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)} className={`${inputClass} pr-12`} required minLength={6}
              />
              <button
                type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-white/40 hover:text-white/70 cursor-pointer p-1 flex items-center"
              >
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <button
              type="submit" disabled={loading}
              className="w-full py-3.5 bg-teal-500 hover:bg-teal-600 text-white border-none rounded-lg text-base font-semibold cursor-pointer mt-2 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-teal-500/30 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Signup;
