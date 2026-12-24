import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserPlus, AlertCircle, CheckCircle, User, Lock, Phone, CreditCard, Mail, Store } from 'lucide-react';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register, loading } = useAuth();

  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    passportNumber: '',
    role: 'customer',
    businessName: '',
    businessAddress: '',
    businessPhone: '',
    businessDescription: '',
  });

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (formData.password !== formData.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp. Vui lòng kiểm tra lại!');
      return;
    }

    if (formData.password.length < 6) {
      setError('Mật khẩu phải có độ dài tối thiểu 6 ký tự.');
      return;
    }

    const payload = {
      username: formData.username,
      password: formData.password,
      full_name: formData.fullName,
      email: formData.email,
      phone: formData.phone,
      passport_number: formData.passportNumber,
      role: formData.role,
      business_name: formData.businessName,
      business_address: formData.businessAddress,
      business_phone: formData.businessPhone,
      business_description: formData.businessDescription,
    };

    const res = await register(payload);
    if (res.success) {
      setSuccessMsg(res.message || 'Đăng ký tài khoản thành công!');
      setTimeout(() => {
        navigate('/login');
      }, 1800);
    } else {
      setError(res.message || 'Đăng ký không thành công.');
    }
  };

  return (
    <div className="container" style={{ padding: '3rem 1.5rem', maxWidth: 540 }}>
      <Card padding="2.2rem">
        <div style={{ textAlign: 'center', marginBottom: '1.8rem' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: '#eff6ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 0.8rem auto',
              color: '#2563eb',
            }}
          >
            <UserPlus size={26} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>Tạo tài khoản VietTravel</h2>
          <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Đăng ký khách hàng hoặc nhà cung cấp dịch vụ cho thuê xe</p>
        </div>

        {error && (
          <div
            style={{
              background: '#fef2f2',
              color: '#991b1b',
              border: '1px solid #fecaca',
              padding: '0.8rem 1rem',
              borderRadius: 8,
              marginBottom: '1.2rem',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div
            style={{
              background: '#ecfdf5',
              color: '#065f46',
              border: '1px solid #a7f3d0',
              padding: '0.8rem 1rem',
              borderRadius: 8,
              marginBottom: '1.2rem',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontWeight: 600,
            }}
          >
            <CheckCircle size={18} style={{ flexShrink: 0 }} />
            <span>{successMsg} — Bạn có thể đăng nhập sau khi hoàn tất xét duyệt (đối với Provider).</span>
          </div>
        )}
                  {formData.role === 'provider' && (
            <div style={{ padding: '1rem', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 10, marginBottom: '1rem' }}>
              <h3 style={{ margin: '0 0 0.8rem', fontSize: '1rem' }}>Thông tin đơn vị cho thuê xe</h3>
              <Input label="Tên đơn vị / cửa hàng" name="businessName" value={formData.businessName} onChange={handleChange} required placeholder="Ví dụ: Cho thuê xe Hoàng Gia" />
              <Input label="Địa chỉ kinh doanh" name="businessAddress" value={formData.businessAddress} onChange={handleChange} required placeholder="Số nhà, đường, tỉnh/thành" />
              <Input label="Số điện thoại liên hệ" name="businessPhone" value={formData.businessPhone} onChange={handleChange} required placeholder="090..." />
              <Input label="Giới thiệu đơn vị" name="businessDescription" value={formData.businessDescription} onChange={handleChange} placeholder="Thông tin về dịch vụ cho thuê xe" />
              <small style={{ color: '#92400e' }}>Tài khoản Provider cần Admin phê duyệt trước khi đăng nhập quản lý xe.</small>
            </div>
          )}

        <form onSubmit={handleSubmit}>
          {/* Account Role Selector */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.45rem' }}>
              Loại tài khoản
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <button
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, role: 'customer' }))}
                style={{
                  padding: '0.7rem',
                  borderRadius: 10,
                  border: formData.role === 'customer' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                  background: formData.role === 'customer' ? '#eff6ff' : '#ffffff',
                  color: formData.role === 'customer' ? '#1d4ed8' : '#334155',
                  fontWeight: 700,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                }}
              >
                <User size={16} /> Khách hàng
              </button>
              <button
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, role: 'provider' }))}
                style={{
                  padding: '0.7rem',
                  borderRadius: 10,
                  border: formData.role === 'provider' ? '2px solid #0284c7' : '1px solid #cbd5e1',
                  background: formData.role === 'provider' ? '#ecfeff' : '#ffffff',
                  color: formData.role === 'provider' ? '#0e7490' : '#334155',
                  fontWeight: 700,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                }}
              >
                <Store size={16} /> Nhà cung cấp
              </button>
            </div>
          </div>

          {formData.role === 'provider' && (
            <div style={{ padding: '1rem', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 10, marginBottom: '1rem' }}>
              <h3 style={{ margin: '0 0 0.8rem', fontSize: '1rem' }}>Thông tin đơn vị cung cấp</h3>
              <Input label="Tên đơn vị / cửa hàng" name="businessName" value={formData.businessName} onChange={handleChange} required placeholder="Ví dụ: Cho thuê xe Hoàng Gia" />
              <Input label="Địa chỉ kinh doanh" name="businessAddress" value={formData.businessAddress} onChange={handleChange} required placeholder="Số nhà, đường, tỉnh/thành" />
              <Input label="Số điện thoại liên hệ" name="businessPhone" value={formData.businessPhone} onChange={handleChange} required placeholder="090..." />
              <Input label="Giới thiệu đơn vị" name="businessDescription" value={formData.businessDescription} onChange={handleChange} placeholder="Thông tin về dịch vụ cung cấp" />
              <small style={{ color: '#92400e' }}>Tài khoản Provider cần Admin phê duyệt trước khi đăng nhập quản lý.</small>
            </div>
          )}
          <Input
            label="Tên đăng nhập"
            name="username"
            value={formData.username}
            onChange={handleChange}
            required
            placeholder="vd: nguyenvanc, ngoclinh..."
            icon={User}
            helperText="Ít nhất 3 ký tự, chỉ gồm chữ cái, số và dấu gạch dưới"
          />

          <Input
            label="Họ và tên"
            name="fullName"
            value={formData.fullName}
            onChange={handleChange}
            required
            placeholder="vd: Nguyễn Văn C"
          />

          <Input
            label="Email (Gmail xác thực)"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            required
            placeholder="vd: nguyenvanc@gmail.com"
            icon={Mail}
            helperText="Dùng để nhận mã OTP xác thực khi đổi mật khẩu"
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <Input
              label="Mật khẩu"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Tối thiểu 6 ký tự"
              icon={Lock}
            />

            <Input
              label="Xác nhận mật khẩu"
              name="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              placeholder="Nhập lại mật khẩu"
              icon={Lock}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <Input
              label="Số điện thoại"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="vd: 0912345678"
              icon={Phone}
            />

            <Input
              label="Số CCCD / Hộ chiếu"
              name="passportNumber"
              value={formData.passportNumber}
              onChange={handleChange}
              placeholder="vd: B1234567"
              icon={CreditCard}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            style={{ width: '100%', padding: '0.75rem', fontWeight: 700 }}
            loading={loading}
          >
            Đăng Ký Tài Khoản
          </Button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.5rem', paddingTop: '1.2rem', borderTop: '1px solid #f1f5f9', fontSize: '0.88rem', color: '#64748b' }}>
          Đã có tài khoản?{' '}
          <Link to="/login" style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
            Đăng nhập ngay
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default RegisterPage;
