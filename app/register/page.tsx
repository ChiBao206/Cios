"use client";

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import GoogleLoginButton from '../components/GoogleLoginButton';
import { setWebAuthSession } from '../lib/clientAuth';

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    fullname: '', username: '', phone: '', email: '', password: '', confirmPassword: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      alert("Mật khẩu nhập lại không khớp!");
      return;
    }

    if (formData.password.length < 6) {
      alert('Mật khẩu phải có ít nhất 6 ký tự!');
      return;
    }

    const inputUser = formData.username.trim();
    const inputEmail = formData.email.trim();

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          full_name: formData.fullname.trim(),
          username: inputUser,
          email: inputEmail,
          phone: formData.phone.trim(),
          password: formData.password,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.user) {
        setWebAuthSession(data.user, data.token);
        alert('Đăng ký thành công!');
        router.push('/');
      } else {
        alert(data?.message || data?.error || 'Đăng ký thất bại!');
      }
    } catch (error) {
      console.error('Lỗi khi đăng ký:', error);
      alert('Đã xảy ra lỗi mạng, vui lòng thử lại sau.');
    }
    setIsSubmitting(false);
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
      <div style={{ 
        margin: 'auto 0',
        background: 'rgba(7, 22, 38, 0.92)', 
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        padding: 'clamp(22px, 5vw, 40px) clamp(18px, 5vw, 36px)', 
        borderRadius: '18px', 
        boxShadow: '0 28px 60px rgba(0, 0, 0, 0.5)', 
        border: '1px solid rgba(56, 189, 248, 0.22)', 
        width: '100%', 
        maxWidth: '600px',
        boxSizing: 'border-box'
      }}>
        
        <div style={{ textAlign: 'center', marginBottom: '26px' }}>
          <h2 style={{ fontSize: 'clamp(20px, 5vw, 24px)', fontWeight: '900', color: '#ffffff', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
            <span>🚀</span> TẠO TÀI KHOẢN MỚI
          </h2>
          <p style={{ color: '#7dd3fc', fontSize: '13.5px', fontWeight: '600' }}>Trở thành thành viên của CIOs - impossible is nothing ngay hôm nay</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: '#bae6fd', fontWeight: '700' }}>Họ và tên</label>
            <input type="text" placeholder="Nhập họ tên..." required onChange={e => setFormData({...formData, fullname: e.target.value})} style={{ width: '100%', padding: '12px 15px', border: '1px solid rgba(148, 197, 255, 0.22)', borderRadius: '8px', fontSize: '16px', outline: 'none', background: '#040d17', color: '#f8fafc', boxSizing: 'border-box' }} />
          </div>

          <div style={{ display: 'flex', gap: '15px', marginBottom: '15px', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 220px', minWidth: 0 }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: '#bae6fd', fontWeight: '700' }}>Tên đăng nhập</label>
              <input type="text" placeholder="VD: user123" required autoCapitalize="none" autoCorrect="off" onChange={e => setFormData({...formData, username: e.target.value})} style={{ width: '100%', padding: '12px 15px', border: '1px solid rgba(148, 197, 255, 0.22)', borderRadius: '8px', fontSize: '16px', outline: 'none', background: '#040d17', color: '#f8fafc', boxSizing: 'border-box' }} />
            </div>
            <div style={{ flex: '1 1 220px', minWidth: 0 }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: '#bae6fd', fontWeight: '700' }}>Số điện thoại</label>
              <input type="tel" placeholder="09xxxx..." required onChange={e => setFormData({...formData, phone: e.target.value})} style={{ width: '100%', padding: '12px 15px', border: '1px solid rgba(148, 197, 255, 0.22)', borderRadius: '8px', fontSize: '16px', outline: 'none', background: '#040d17', color: '#f8fafc', boxSizing: 'border-box' }} />
            </div>
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: '#bae6fd', fontWeight: '700' }}>Email</label>
            <input type="email" placeholder="email@gmail.com" required autoCapitalize="none" onChange={e => setFormData({...formData, email: e.target.value})} style={{ width: '100%', padding: '12px 15px', border: '1px solid rgba(148, 197, 255, 0.22)', borderRadius: '8px', fontSize: '16px', outline: 'none', background: '#040d17', color: '#f8fafc', boxSizing: 'border-box' }} />
          </div>

          <div style={{ display: 'flex', gap: '15px', marginBottom: '26px', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 220px', minWidth: 0 }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: '#bae6fd', fontWeight: '700' }}>Mật khẩu</label>
              <input type="password" placeholder="***" required onChange={e => setFormData({...formData, password: e.target.value})} style={{ width: '100%', padding: '12px 15px', border: '1px solid rgba(148, 197, 255, 0.22)', borderRadius: '8px', fontSize: '16px', outline: 'none', background: '#040d17', color: '#f8fafc', boxSizing: 'border-box' }} />
            </div>
            <div style={{ flex: '1 1 220px', minWidth: 0 }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: '#bae6fd', fontWeight: '700' }}>Nhập lại mật khẩu</label>
              <input type="password" required onChange={e => setFormData({...formData, confirmPassword: e.target.value})} style={{ width: '100%', padding: '12px 15px', border: '1px solid rgba(148, 197, 255, 0.22)', borderRadius: '8px', fontSize: '16px', outline: 'none', background: '#040d17', color: '#f8fafc', boxSizing: 'border-box' }} />
            </div>
          </div>

          <button type="submit" disabled={isSubmitting} style={{ width: '100%', minHeight: '46px', padding: '13px 16px', background: isSubmitting ? '#475569' : 'linear-gradient(135deg, #0ea5e9, #0284c7)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '800', cursor: isSubmitting ? 'not-allowed' : 'pointer', transition: '0.2s', boxShadow: '0 6px 20px rgba(14, 165, 233, 0.35)', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}>
            {isSubmitting ? 'ĐANG XỬ LÝ...' : 'ĐĂNG KÝ NGAY'}
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '18px 0' }}>
          <div style={{ flex: 1, height: '1px', background: 'rgba(148, 197, 255, 0.16)' }} />
          <span style={{ fontSize: '12px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>Hoặc</span>
          <div style={{ flex: 1, height: '1px', background: 'rgba(148, 197, 255, 0.16)' }} />
        </div>
        <GoogleLoginButton label="Tiếp tục với Google" disabled={isSubmitting} />

        <div style={{ marginTop: '25px', textAlign: 'center' }}>
          <p style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '12px' }}>
            Đã có tài khoản? <Link href="/login" style={{ color: '#38bdf8', fontWeight: '700', textDecoration: 'none' }}>Đăng nhập ngay</Link>
          </p>
          <Link href="/" style={{ color: '#cbd5e1', fontSize: '12px', textDecoration: 'none', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <i className="fas fa-arrow-left"></i> Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}