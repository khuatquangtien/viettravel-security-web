import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authService } from './authService';
import {
  User,
  Settings,
  Lock,
  Save,
  CheckCircle2,
  Bell,
  Shield,
  Mail,
  Send,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';

const PREFS_KEY = 'viettravel_user_prefs';

const AccountPage = () => {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'settings' ? 'settings' : 'profile';

  // Profile form state
  const [profile, setProfile] = useState({
    username: user?.username || '',
    full_name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    passport_number: user?.passport_number || '',
    role: user?.role || 'customer',
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });

  // Password + Gmail OTP state
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    otp: '',
  });
  const [otpStep, setOtpStep] = useState(false);
  const [otpMeta, setOtpMeta] = useState(null); // { maskedEmail, smtpConfigured, devOtp }
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [otpSending, setOtpSending] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' });

  // Preferences state
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem(PREFS_KEY);
      return saved ? JSON.parse(saved) : { emailPromo: true, bookingAlerts: true };
    } catch {
      return { emailPromo: true, bookingAlerts: true };
    }
  });
  const [prefsSaved, setPrefsSaved] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await authService.getProfile();
        if (res.success && res.data) {
          setProfile({
            username: res.data.username || '',
            full_name: res.data.full_name || '',
            email: res.data.email || '',
            phone: res.data.phone || '',
            passport_number: res.data.passport_number || '',
            role: res.data.role || 'customer',
          });
        }
      } catch (err) {
        console.error(err);
      }
    };
    loadProfile();
  }, []);

  // Countdown timer for OTP
  useEffect(() => {
    if (!otpStep || otpCountdown <= 0) return;
    const timer = setInterval(() => {
      setOtpCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpStep, otpCountdown]);

  const setTab = (tab) => {
    setSearchParams({ tab });
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileMsg({ type: '', text: '' });
    try {
      const res = await authService.updateProfile({
        full_name: profile.full_name,
        email: profile.email,
        phone: profile.phone,
        passport_number: profile.passport_number,
      });
      if (res.success && res.data) {
        updateUser({
          full_name: res.data.full_name,
          email: res.data.email,
          phone: res.data.phone,
          passport_number: res.data.passport_number,
        });
        setProfileMsg({ type: 'success', text: 'Đã cập nhật thông tin tài khoản thành công!' });
      }
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message || 'Không thể cập nhật thông tin.' });
    } finally {
      setProfileLoading(false);
    }
  };

  const handleRequestOtp = async () => {
    setPwdMsg({ type: '', text: '' });
    if (!pwdForm.currentPassword || !pwdForm.newPassword || !pwdForm.confirmPassword) {
      setPwdMsg({ type: 'error', text: 'Vui lòng nhập đầy đủ mật khẩu hiện tại, mật khẩu mới và xác nhận mật khẩu.' });
      return;
    }
    if (pwdForm.newPassword.length < 6) {
      setPwdMsg({ type: 'error', text: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdMsg({ type: 'error', text: 'Mật khẩu xác nhận không khớp.' });
      return;
    }

    setOtpSending(true);
    try {
      const res = await authService.requestPasswordOtp(pwdForm.currentPassword);
      if (res.success && res.data) {
        setOtpStep(true);
        setOtpMeta(res.data);
        setOtpCountdown(res.data.expiresInSeconds || 300);
        setPwdMsg({ type: 'success', text: res.message || `Đã gửi mã OTP về ${res.data.maskedEmail}.` });
      }
    } catch (err) {
      setPwdMsg({ type: 'error', text: err.message || 'Không thể gửi mã OTP về Gmail.' });
    } finally {
      setOtpSending(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!otpStep) {
      await handleRequestOtp();
      return;
    }

    setPwdMsg({ type: '', text: '' });
    if (!/^\d{6}$/.test(pwdForm.otp.trim())) {
      setPwdMsg({ type: 'error', text: 'Vui lòng nhập đúng mã OTP gồm 6 chữ số.' });
      return;
    }

    setPwdLoading(true);
    try {
      const res = await authService.changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
        otp: pwdForm.otp.trim(),
      });
      if (res.success) {
        setPwdMsg({ type: 'success', text: 'Xác thực Gmail thành công! Mật khẩu của bạn đã được cập nhật.' });
        setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '', otp: '' });
        setOtpStep(false);
        setOtpMeta(null);
        setOtpCountdown(0);
      }
    } catch (err) {
      setPwdMsg({ type: 'error', text: err.message || 'Không thể đổi mật khẩu.' });
    } finally {
      setPwdLoading(false);
    }
  };

  const handleTogglePref = (key) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    setPrefsSaved(true);
    setTimeout(() => setPrefsSaved(false), 1800);
  };

  const mins = String(Math.floor(otpCountdown / 60)).padStart(2, '0');
  const secs = String(otpCountdown % 60).padStart(2, '0');

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem 5rem', maxWidth: 920 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.3rem' }}>
          Tài Khoản & Cài Đặt
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.92rem', margin: 0 }}>
          Quản lý hồ sơ cá nhân, xác thực Gmail đổi mật khẩu và tùy chọn thông báo của bạn.
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.75rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '0.6rem' }}>
        <button
          type="button"
          onClick={() => setTab('profile')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '8px 16px',
            borderRadius: 8,
            border: 'none',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.92rem',
            background: activeTab === 'profile' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'profile' ? '#ffffff' : '#64748b',
          }}
        >
          <User size={17} /> Thông tin tài khoản
        </button>

        <button
          type="button"
          onClick={() => setTab('settings')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '8px 16px',
            borderRadius: 8,
            border: 'none',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.92rem',
            background: activeTab === 'settings' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'settings' ? '#ffffff' : '#64748b',
          }}
        >
          <Settings size={17} /> Cài đặt & Bảo mật
        </button>
      </div>

      {activeTab === 'profile' && (
        <Card padding="1.6rem">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', paddingBottom: '1.2rem', borderBottom: '1px solid #e2e8f0' }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #2563eb, #0284c7)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.4rem',
                fontWeight: 800,
              }}
            >
              {(profile.full_name || profile.username || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  {profile.full_name || profile.username}
                </h2>
                <Badge variant={profile.role === 'admin' ? 'warning' : 'info'}>
                  {profile.role === 'admin' ? 'Quản trị viên' : 'Khách hàng'}
                </Badge>
              </div>
              <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: 2 }}>
                Tên đăng nhập: <strong>@{profile.username}</strong>
              </div>
            </div>
          </div>

          {profileMsg.text && (
            <div
              style={{
                padding: '0.8rem 1rem',
                borderRadius: 8,
                marginBottom: '1rem',
                fontSize: '0.88rem',
                fontWeight: 600,
                background: profileMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
                color: profileMsg.type === 'success' ? '#065f46' : '#991b1b',
                border: `1px solid ${profileMsg.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
              }}
            >
              {profileMsg.text}
            </div>
          )}

          <form onSubmit={handleProfileSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.9rem' }}>
              <Input
                label="Họ và tên"
                value={profile.full_name}
                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                required
              />
              <Input
                label="Email (Gmail nhận mã xác thực OTP)"
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                placeholder="vd: yourname@gmail.com"
                icon={Mail}
              />
              <Input
                label="Số điện thoại"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                placeholder="0901234567"
              />
              <Input
                label="Số hộ chiếu / CCCD"
                value={profile.passport_number}
                onChange={(e) => setProfile({ ...profile, passport_number: e.target.value })}
                placeholder="vd: B1234567"
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <Button type="submit" variant="primary" icon={Save} loading={profileLoading}>
                Lưu thay đổi
              </Button>
            </div>
          </form>
        </Card>
      )}

      {activeTab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Change Password with Gmail OTP */}
          <Card padding="1.6rem">
            <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Shield size={19} color="#2563eb" /> Đổi mật khẩu đăng nhập (Xác thực Gmail OTP)
            </h3>
            <p style={{ margin: '0 0 1rem', fontSize: '0.85rem', color: '#64748b' }}>
              Hệ thống sẽ gửi mã OTP 6 chữ số về Gmail của bạn để xác minh chính chủ trước khi thay đổi mật khẩu.
            </p>

            {/* Email status banner */}
            {!profile.email ? (
              <div
                style={{
                  background: '#fffbeb',
                  border: '1px solid #fcd34d',
                  color: '#92400e',
                  padding: '0.85rem 1rem',
                  borderRadius: 8,
                  marginBottom: '1.1rem',
                  fontSize: '0.86rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <AlertTriangle size={17} /> Tài khoản chưa có địa chỉ Gmail để nhận mã OTP.
                </span>
                <Button variant="outline" onClick={() => setTab('profile')} style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}>
                  Cập nhật Gmail ngay
                </Button>
              </div>
            ) : (
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  padding: '0.65rem 0.95rem',
                  borderRadius: 8,
                  marginBottom: '1.1rem',
                  fontSize: '0.85rem',
                  color: '#334155',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <Mail size={16} color="#2563eb" />
                <span>
                  Gmail nhận mã OTP: <strong>{profile.email}</strong>
                </span>
              </div>
            )}

            {pwdMsg.text && (
              <div
                style={{
                  padding: '0.8rem 1rem',
                  borderRadius: 8,
                  marginBottom: '1rem',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  background: pwdMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
                  color: pwdMsg.type === 'success' ? '#065f46' : '#991b1b',
                  border: `1px solid ${pwdMsg.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
                }}
              >
                {pwdMsg.text}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} style={{ maxWidth: 480 }}>
              <Input
                label="Mật khẩu hiện tại"
                type="password"
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                disabled={otpStep}
                required
              />
              <Input
                label="Mật khẩu mới"
                type="password"
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                placeholder="Ít nhất 6 ký tự"
                disabled={otpStep}
                required
              />
              <Input
                label="Xác nhận mật khẩu mới"
                type="password"
                value={pwdForm.confirmPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                disabled={otpStep}
                required
              />

              {otpStep && (
                <div
                  style={{
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: 10,
                    padding: '1rem',
                    marginBottom: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1d4ed8' }}>
                      Mã OTP đã gửi tới {otpMeta?.maskedEmail}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: otpCountdown > 0 ? '#1d4ed8' : '#dc2626', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={13} /> {otpCountdown > 0 ? `Còn ${mins}:${secs}` : 'Đã hết hạn'}
                    </span>
                  </div>

                  {otpMeta && !otpMeta.smtpConfigured && otpMeta.devOtp && (
                    <div
                      style={{
                        background: '#fffbeb',
                        border: '1px solid #fcd34d',
                        color: '#92400e',
                        padding: '0.6rem 0.8rem',
                        borderRadius: 8,
                        fontSize: '0.8rem',
                        marginBottom: '0.75rem',
                      }}
                    >
                      <strong>Chế độ thử nghiệm (chưa cấu hình Gmail SMTP trong <code>server/.env</code>):</strong>{' '}
                      Mã OTP của bạn là <strong style={{ fontSize: '0.95rem', letterSpacing: 2 }}>{otpMeta.devOtp}</strong>
                    </div>
                  )}

                  <Input
                    label="Nhập mã xác thực OTP (6 chữ số)"
                    value={pwdForm.otp}
                    onChange={(e) => setPwdForm({ ...pwdForm, otp: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                    placeholder="vd: 123456"
                    required
                  />

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpStep(false);
                        setPwdForm((prev) => ({ ...prev, otp: '' }));
                        setPwdMsg({ type: '', text: '' });
                      }}
                      style={{ background: 'transparent', border: 'none', color: '#64748b', fontSize: '0.82rem', cursor: 'pointer', fontWeight: 600 }}
                    >
                      ← Sửa lại mật khẩu
                    </button>
                    <button
                      type="button"
                      onClick={handleRequestOtp}
                      disabled={otpSending}
                      style={{ background: 'transparent', border: 'none', color: '#2563eb', fontSize: '0.82rem', cursor: 'pointer', fontWeight: 700 }}
                    >
                      {otpSending ? 'Đang gửi lại...' : 'Gửi lại mã OTP'}
                    </button>
                  </div>
                </div>
              )}

              {!otpStep ? (
                <Button
                  type="submit"
                  variant="primary"
                  icon={Send}
                  loading={otpSending}
                  disabled={!profile.email}
                >
                  Gửi mã OTP về Gmail
                </Button>
              ) : (
                <Button type="submit" variant="primary" icon={Lock} loading={pwdLoading}>
                  Xác nhận đổi mật khẩu
                </Button>
              )}
            </form>
          </Card>

          {/* Notification Settings */}
          <Card padding="1.6rem">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Bell size={19} color="#2563eb" /> Tùy chọn thông báo
              </h3>
              {prefsSaved && (
                <span style={{ fontSize: '0.82rem', color: '#059669', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <CheckCircle2 size={14} /> Đã lưu
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', padding: '0.6rem 0', borderBottom: '1px solid #f1f5f9' }}>
                <div>
                  <div style={{ fontWeight: 600, color: '#1e293b', fontSize: '0.92rem' }}>Thông báo trạng thái đặt vé & phòng</div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Nhận thông báo khi thanh toán VietQR được xác nhận hoặc lịch trình thay đổi.</div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.bookingAlerts}
                  onChange={() => handleTogglePref('bookingAlerts')}
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
              </label>

              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', padding: '0.4rem 0' }}>
                <div>
                  <div style={{ fontWeight: 600, color: '#1e293b', fontSize: '0.92rem' }}>Ưu đãi tour & khách sạn nổi bật</div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Nhận thông tin giảm giá theo mùa và khuyến mãi thành viên.</div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.emailPromo}
                  onChange={() => handleTogglePref('emailPromo')}
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
              </label>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AccountPage;
