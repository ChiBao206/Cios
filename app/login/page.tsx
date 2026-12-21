"use client";

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import GoogleLoginButton from '../components/GoogleLoginButton';
import { setWebAuthSession } from '../lib/clientAuth';

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  missing_config: 'Tính năng đăng nhập Google chưa được cấu hình trên máy chủ (thiếu GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).',
  cancelled: 'Bạn đã hủy đăng nhập bằng Google.',
  invalid_state: 'Phiên đăng nhập Google đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.',
  email_unverified: 'Email Google của bạn chưa được xác minh.',
  auth_failed: 'Không thể đăng nhập bằng Google. Vui lòng thử lại sau.',
};

function GoogleOAuthHandler({
  onError,
  onLoadingChange,
}: {
  onError: (msg: string) => void;
  onLoadingChange: (loading: boolean) => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const startedRef = useRef(false);

  useEffect(() => {
    const googleStatus = searchParams.get('google');
    const googleError = searchParams.get('google_error');

    if (googleError) {
      onError(GOOGLE_ERROR_MESSAGES[googleError] || GOOGLE_ERROR_MESSAGES.auth_failed);
      router.replace('/login');
      return;
    }

    if (googleStatus === 'success' && !startedRef.current) {
      startedRef.current = true;
      onLoadingChange(true);

      fetch('/api/auth/google/session', {
        cache: 'no-store',
        credentials: 'same-origin',
      })
        .then(async (res) => {
          if (!res.ok) {
            throw new Error('session_failed');
          }
          return res.json();
        })
        .then((data) => {
          if (!data?.user) {
            throw new Error('missing_user');
          }
          setWebAuthSession(data.user, data.token);
          const userRole = String(data.user.role || '0').toLowerCase();
          window.location.href = userRole === '1' || userRole === 'admin' ? '/admin' : '/';
        })
        .catch(() => {
          onLoadingChange(false);
          onError('Không thể hoàn tất phiên đăng nhập Google. Vui lòng thử lại.');
          router.replace('/login');
        });
    }
  }, [searchParams, router, onError, onLoadingChange]);

  return null;
}

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // ==========================================
  // STATE CHO TÍNH NĂNG QUÊN MẬT KHẨU
  // ==========================================
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); 
  const [forgotEmail, setForgotEmail] = useState('');
  const [otpChallengeToken, setOtpChallengeToken] = useState('');
  const [inputOtp, setInputOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); 
    setError('');

    const inputUser = username.trim();
    const inputPass = password; 

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ usernameOrEmail: inputUser, password: inputPass }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.user) {
        setWebAuthSession(data.user, data.token);
        const userRole = String(data.user.role || '0').toLowerCase();
        window.location.href = userRole === '1' || userRole === 'admin' ? '/admin' : '/';
      } else {
        setError(data?.message || 'Tài khoản hoặc mật khẩu không chính xác!');
      }
    } catch (err) {
      console.error("Lỗi đăng nhập:", err);
      setError('Đã xảy ra lỗi mạng. Vui lòng thử lại!');
    }
  };

  // ==========================================
  // XỬ LÝ CÁC BƯỚC QUÊN MẬT KHẨU
  // ==========================================

  // BƯỚC 1: KIỂM TRA EMAIL VÀ GỌI API GỬI MÃ OTP THẬT
  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send', email: forgotEmail.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.challengeToken) {
        setOtpChallengeToken(data.challengeToken);
        setForgotStep(2);
      } else {
        setForgotError(data?.message || 'Không thể gửi email OTP lúc này!');
      }
    } catch {
      setForgotError('Lỗi hệ thống. Vui lòng thử lại!');
    }
    setIsLoading(false);
  };

  // BƯỚC 2: KIỂM TRA MÃ OTP KHÁCH NHẬP
  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          email: forgotEmail.trim(),
          otp: inputOtp.trim(),
          challengeToken: otpChallengeToken,
        }),
      });
      if (res.ok) {
        setForgotStep(3);
      } else {
        const data = await res.json().catch(() => ({}));
        setForgotError(data?.message || 'Mã OTP không chính xác!');
      }
    } catch {
      setForgotError('Lỗi mạng. Vui lòng thử lại!');
    }
    setIsLoading(false);
  };

  // BƯỚC 3: CẬP NHẬT MẬT KHẨU MỚI LÊN DATABASE
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');

    if (newPassword !== confirmPassword) {
      setForgotError('Mật khẩu nhập lại không khớp!');
      return;
    }
    if (newPassword.length < 6) {
      setForgotError('Mật khẩu mới phải có ít nhất 6 ký tự!');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset',
          email: forgotEmail.trim(),
          otp: inputOtp.trim(),
          challengeToken: otpChallengeToken,
          newPassword,
        }),
      });

      if (res.ok) {
        alert('🎉 Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.');
        closeForgotModal();
      } else {
        const data = await res.json().catch(() => ({}));
        setForgotError(data?.message || 'Lỗi hệ thống khi lưu mật khẩu. Vui lòng thử lại!');
      }
    } catch {
      setForgotError('Lỗi mạng. Vui lòng thử lại!');
    }
    setIsLoading(false);
  };

  const closeForgotModal = () => {
    setShowForgotModal(false);
    setForgotStep(1);
    setForgotEmail('');
    setOtpChallengeToken('');
    setInputOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setForgotError('');
  };

  return (
    <div className="vf-dark-page vf-auth-page" style={{ 
      minHeight: '100dvh',
      width: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: 'clamp(14px, 4vw, 24px)',
      boxSizing: 'border-box',
      background: 'radial-gradient(circle at 50% 15%, rgba(14, 165, 233, 0.16), transparent 55%), #040d17'
    }}>
      
      {/* CSS DÀNH RIÊNG CHO MODAL QUÊN MẬT KHẨU */}
      <style>{`
        .forgot-modal-overlay {
          position: fixed; inset: 0; background: rgba(2, 6, 15, 0.82); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
        }
        .forgot-modal-content {
          background: #071626; border-radius: 18px; width: 100%; max-width: 450px; max-height: 90dvh; overflow-y: auto; padding: clamp(20px, 5vw, 30px); box-shadow: 0 28px 60px rgba(0, 0, 0, 0.55); border: 1px solid rgba(56, 189, 248, 0.25); position: relative; box-sizing: border-box; color: #f8fafc;
        }
        .forgot-modal-content h3 { color: #ffffff !important; }
        .forgot-modal-content p, .forgot-modal-content label { color: #cbd5e1 !important; }
        .forgot-input {
          width: 100%; padding: 12px 15px; border: 1px solid rgba(148, 197, 255, 0.22); border-radius: 8px; font-size: 16px; outline: none; margin-bottom: 18px; transition: border-color 0.2s; background: #040d17; color: #f8fafc; box-sizing: border-box;
        }
        .forgot-input:focus {
          border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.16);
        }
        .forgot-btn {
          width: 100%; padding: 14px; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: white; border: none; border-radius: 8px; font-size: 14px; font-weight: bold; cursor: pointer; transition: 0.2s; display: flex; justify-content: center; align-items: center; gap: 8px; box-shadow: 0 4px 15px rgba(2, 132, 199, 0.35); touch-action: manipulation;
        }
        .forgot-btn:hover { background: linear-gradient(135deg, #38bdf8, #0284c7); }
        .forgot-btn:disabled { background: #475569; cursor: not-allowed; }
      `}</style>

      {/* MODAL QUÊN MẬT KHẨU KHÔNG CHUYỂN TRANG */}
      {showForgotModal && (
        <div className="forgot-modal-overlay">
          <div className="forgot-modal-content">
            <button 
              onClick={closeForgotModal} 
              style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', fontSize: '20px', color: '#94a3b8', cursor: 'pointer' }}
            >
              &times;
            </button>

            <h3 style={{ fontSize: '20px', color: '#1e293b', margin: '0 0 10px', textAlign: 'center', fontWeight: '800' }}>
              KHÔI PHỤC MẬT KHẨU
            </h3>

            {forgotError && (
              <div style={{ background: '#fef2f2', color: '#ef4444', padding: '10px', borderRadius: '6px', fontSize: '13px', marginBottom: '20px', textAlign: 'center', border: '1px solid #fecdd3' }}>
                {forgotError}
              </div>
            )}

            {/* BƯỚC 1: NHẬP EMAIL */}
            {forgotStep === 1 && (
              <form onSubmit={handleSendOTP}>
                <p style={{ fontSize: '13px', color: '#64748b', textAlign: 'center', marginBottom: '20px' }}>
                  Vui lòng nhập Email bạn đã dùng để đăng ký tài khoản. Chúng tôi sẽ gửi mã xác nhận gồm 6 chữ số.
                </p>
                <label style={{ display: 'block', fontSize: '13px', color: '#334155', fontWeight: '600', marginBottom: '8px' }}>Địa chỉ Email *</label>
                <input 
                  type="email" 
                  className="forgot-input" 
                  placeholder="Nhập email của bạn..." 
                  value={forgotEmail} 
                  onChange={(e) => setForgotEmail(e.target.value)} 
                  required 
                />
                <button type="submit" className="forgot-btn" disabled={isLoading}>
                  {isLoading ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-envelope"></i>}
                  {isLoading ? 'ĐANG GỬI MÃ...' : 'GỬI MÃ XÁC NHẬN'}
                </button>
              </form>
            )}

            {/* BƯỚC 2: NHẬP MÃ OTP */}
            {forgotStep === 2 && (
              <form onSubmit={handleVerifyOTP}>
                <p style={{ fontSize: '13px', color: '#64748b', textAlign: 'center', marginBottom: '20px' }}>
                  Mã xác nhận đã được gửi đến <strong>{forgotEmail}</strong>.<br/>Vui lòng kiểm tra hộp thư đến (hoặc thư rác).
                </p>
                <label style={{ display: 'block', fontSize: '13px', color: '#334155', fontWeight: '600', marginBottom: '8px', textAlign: 'center' }}>Mã OTP 6 số *</label>
                <input 
                  type="text" 
                  className="forgot-input" 
                  placeholder="Ví dụ: 123456" 
                  value={inputOtp} 
                  onChange={(e) => setInputOtp(e.target.value)} 
                  maxLength={6}
                  style={{ textAlign: 'center', fontSize: '20px', letterSpacing: '5px', fontWeight: 'bold' }}
                  required 
                />
                <button type="submit" className="forgot-btn">
                  <i className="fas fa-check-circle"></i> XÁC NHẬN MÃ OTP
                </button>
                <div style={{ textAlign: 'center', marginTop: '15px' }}>
                  <button type="button" onClick={() => setForgotStep(1)} style={{ background: 'none', border: 'none', color: '#3b82f6', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}>Sai email? Quay lại</button>
                </div>
              </form>
            )}

            {/* BƯỚC 3: ĐẶT LẠI MẬT KHẨU MỚI */}
            {forgotStep === 3 && (
              <form onSubmit={handleResetPassword}>
                <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                  <div style={{ display: 'inline-flex', width: '50px', height: '50px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', alignItems: 'center', justifyContent: 'center', fontSize: '24px', marginBottom: '10px' }}>
                    <i className="fas fa-unlock-alt"></i>
                  </div>
                  <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>Xác thực thành công. Vui lòng đặt lại mật khẩu mới.</p>
                </div>
                
                <label style={{ display: 'block', fontSize: '13px', color: '#334155', fontWeight: '600', marginBottom: '8px' }}>Mật khẩu mới *</label>
                <input 
                  type="password" 
                  className="forgot-input" 
                  placeholder="Tối thiểu 6 ký tự..." 
                  value={newPassword} 
                  onChange={(e) => setNewPassword(e.target.value)} 
                  required 
                />

                <label style={{ display: 'block', fontSize: '13px', color: '#334155', fontWeight: '600', marginBottom: '8px' }}>Xác nhận mật khẩu mới *</label>
                <input 
                  type="password" 
                  className="forgot-input" 
                  placeholder="Nhập lại mật khẩu..." 
                  value={confirmPassword} 
                  onChange={(e) => setConfirmPassword(e.target.value)} 
                  required 
                />

                <button type="submit" className="forgot-btn" disabled={isLoading} style={{ background: '#10b981' }}>
                  {isLoading ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-save"></i>}
                  {isLoading ? 'ĐANG LƯU...' : 'ĐỔI MẬT KHẨU'}
                </button>
              </form>
            )}

          </div>
        </div>
      )}

      {/* FORM ĐĂNG NHẬP CHÍNH */}
      <div style={{ 
        margin: 'auto 0',
        background: 'rgba(7, 22, 38, 0.92)', 
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        padding: 'clamp(24px, 5vw, 38px) clamp(18px, 5vw, 30px)', 
        borderRadius: '18px', 
        boxShadow: '0 28px 60px rgba(0, 0, 0, 0.5)',
        border: '1px solid rgba(56, 189, 248, 0.22)',
        width: '100%', 
        maxWidth: '420px',
        boxSizing: 'border-box'
      }}>
        
        {/* TIÊU ĐỀ */}
        <div style={{ textAlign: 'center', marginBottom: '26px' }}>
          <h2 style={{ fontSize: 'clamp(19px, 5vw, 22px)', fontWeight: '900', color: '#ffffff', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
            <span>👋</span> CHÀO MỪNG TRỞ LẠI!
          </h2>
          <p style={{ color: '#7dd3fc', fontSize: '13px', fontWeight: '600' }}>Vui lòng đăng nhập để tiếp tục</p>
        </div>

        {/* XỬ LÝ CALLBACK TỪ GOOGLE OAUTH */}
        <Suspense fallback={null}>
          <GoogleOAuthHandler
            onError={setError}
            onLoadingChange={setIsGoogleLoading}
          />
        </Suspense>

        {/* THÔNG BÁO ĐANG XÁC THỰC GOOGLE */}
        {isGoogleLoading && (
          <div style={{ background: 'rgba(14, 165, 233, 0.14)', color: '#7dd3fc', padding: '10px', borderRadius: '8px', fontSize: '13px', marginBottom: '20px', textAlign: 'center', border: '1px solid rgba(56, 189, 248, 0.3)', fontWeight: '600' }}>
            Đang hoàn tất đăng nhập bằng Google...
          </div>
        )}

        {/* THÔNG BÁO LỖI (Sẽ hiện ra nếu nhập sai) */}
        {error && (
          <div style={{ background: 'rgba(239, 68, 68, 0.14)', color: '#fca5a5', padding: '10px', borderRadius: '8px', fontSize: '13px', marginBottom: '20px', textAlign: 'center', border: '1px solid rgba(239, 68, 68, 0.35)' }}>
            {error}
          </div>
        )}

        {/* FORM ĐĂNG NHẬP */}
        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: '#bae6fd', fontWeight: '700' }}>
              Tên đăng nhập hoặc Email
            </label>
            <input 
              type="text" 
              placeholder="Nhập tên đăng nhập..." 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoCapitalize="none"
              autoCorrect="off"
              style={{ width: '100%', padding: '12px 15px', border: '1px solid rgba(148, 197, 255, 0.22)', borderRadius: '8px', fontSize: '16px', outline: 'none', background: '#040d17', color: '#f8fafc', transition: 'border-color 0.2s', boxSizing: 'border-box' }} 
              onFocus={(e) => e.target.style.borderColor = '#38bdf8'}
              onBlur={(e) => e.target.style.borderColor = 'rgba(148, 197, 255, 0.22)'}
            />
          </div>

          <div style={{ marginBottom: '22px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: '#bae6fd', fontWeight: '700' }}>
              Mật khẩu
            </label>
            <input 
              type="password" 
              placeholder="Nhập mật khẩu..." 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{ width: '100%', padding: '12px 15px', border: '1px solid rgba(148, 197, 255, 0.22)', borderRadius: '8px', fontSize: '16px', outline: 'none', background: '#040d17', color: '#f8fafc', transition: 'border-color 0.2s', boxSizing: 'border-box' }} 
              onFocus={(e) => e.target.style.borderColor = '#38bdf8'}
              onBlur={(e) => e.target.style.borderColor = 'rgba(148, 197, 255, 0.22)'}
            />
          </div>


          <button 
            type="submit" 
            disabled={isGoogleLoading}
            style={{ width: '100%', minHeight: '46px', padding: '13px 16px', background: 'linear-gradient(135deg, #0ea5e9, #0284c7)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '700', cursor: isGoogleLoading ? 'not-allowed' : 'pointer', transition: 'opacity 0.2s', boxShadow: '0 6px 20px rgba(14, 165, 233, 0.35)', opacity: isGoogleLoading ? 0.7 : 1, touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = isGoogleLoading ? '0.7' : '1'}
          >
            ĐĂNG NHẬP
          </button>
        </form>

        {/* ĐĂNG NHẬP BẰNG GOOGLE */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '18px 0' }}>
          <div style={{ flex: 1, height: '1px', background: 'rgba(148, 197, 255, 0.16)' }} />
          <span style={{ fontSize: '12px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>Hoặc</span>
          <div style={{ flex: 1, height: '1px', background: 'rgba(148, 197, 255, 0.16)' }} />
        </div>
        <GoogleLoginButton disabled={isGoogleLoading} />

        {/* CÁC ĐƯỜNG LINK TRỢ GIÚP */}
        <div style={{ marginTop: '25px', textAlign: 'center' }}>
          <Link 
            href="#" 
            onClick={(e) => { e.preventDefault(); setShowForgotModal(true); }} 
            style={{ color: '#38bdf8', fontSize: '13px', textDecoration: 'none', fontWeight: '600', display: 'block', marginBottom: '20px' }}
          >
            Quên mật khẩu?
          </Link>
          
          <hr style={{ border: 'none', borderTop: '1px solid rgba(148, 197, 255, 0.14)', margin: '0 0 20px 0' }} />
          
          <p style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '12px' }}>
            Chưa có tài khoản? <Link href="/register" style={{ color: '#38bdf8', fontWeight: '700', textDecoration: 'none' }}>Đăng ký ngay</Link>
          </p>
          
          <Link href="/" style={{ color: '#cbd5e1', fontSize: '13px', textDecoration: 'none', fontWeight: '500', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
            <i className="fas fa-arrow-left" style={{ fontSize: '11px' }}></i> Về trang chủ
          </Link>
        </div>

      </div>
    </div>
  );
}