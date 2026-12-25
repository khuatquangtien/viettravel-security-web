import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { videoService, resolveMediaUrl } from '../videos/videoService';
import { tourService } from '../tours/tourService';
import { Plus, Trash2, Upload, Clapperboard, Heart, MessageCircle, X, ExternalLink, Search } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';

const MAX_DURATION_SECONDS = 120; // 2 minutes

const ProviderVideosPage = () => {
  const [videos, setVideos] = useState([]);
  const [tours, setTours] = useState([]);
  const [msg, setMsg] = useState('');
  const [searchTitle, setSearchTitle] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState('file'); // 'file' | 'url'
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [tourId, setTourId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [durationSeconds, setDurationSeconds] = useState(60);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = async () => {
    try {
      const [vRes, tRes] = await Promise.all([
        videoService.getMyVideos(),
        tourService.getAllTours(),
      ]);
      if (vRes.success && vRes.data) setVideos(vRes.data.videos || []);
      if (tRes.success && tRes.data) setTours(tRes.data.tours || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setFormError('');
    if (!file) {
      setVideoFile(null);
      return;
    }

    if (file.size > 40 * 1024 * 1024) {
      setFormError('Dung lượng video tối đa 40MB.');
      e.target.value = '';
      setVideoFile(null);
      return;
    }

    // Read real duration of video file in browser before uploading
    const objectUrl = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      URL.revokeObjectURL(objectUrl);
      const sec = Math.round(probe.duration || 0);
      if (sec > MAX_DURATION_SECONDS) {
        setFormError(`Video dài ${sec} giây — vượt quá giới hạn tối đa 2 phút (120 giây)!`);
        setVideoFile(null);
      } else {
        setDurationSeconds(Math.max(1, sec));
        setVideoFile(file);
      }
    };
    probe.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setVideoFile(file);
    };
    probe.src = objectUrl;
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setLocation('');
    setTourId('');
    setVideoUrl('');
    setVideoFile(null);
    setDurationSeconds(60);
    setFormError('');
    setIsFormOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (uploadMode === 'file' && !videoFile) {
      setFormError('Vui lòng chọn file video .mp4 / .webm (tối đa 2 phút).');
      return;
    }
    if (uploadMode === 'url' && !videoUrl.trim()) {
      setFormError('Vui lòng nhập đường dẫn video .mp4.');
      return;
    }
    if (Number(durationSeconds) > MAX_DURATION_SECONDS) {
      setFormError('Video ngắn chỉ được tối đa 2 phút (120 giây).');
      return;
    }

    setFormLoading(true);
    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('description', description);
      fd.append('location', location);
      fd.append('duration_seconds', String(durationSeconds));
      if (tourId) fd.append('tour_id', tourId);

      if (uploadMode === 'file' && videoFile) {
        fd.append('video', videoFile);
      } else {
        fd.append('video_url', videoUrl.trim());
      }

      const res = await videoService.uploadVideo(fd);
      if (res.success) {
        setMsg(`✅ ${res.message || 'Đăng video ngắn thành công!'}`);
        resetForm();
        loadData();
      }
    } catch (err) {
      setFormError(err.message || 'Lỗi khi tải lên video.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Xóa video #${id}?`)) return;
    setMsg('');
    try {
      const res = await videoService.deleteVideo(id);
      if (res.success) {
        setMsg(`✅ ${res.message}`);
        loadData();
      }
    } catch (err) {
      setMsg(`❌ Lỗi: ${err.message}`);
    }
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Video Ngắn Của Tôi (1–2 phút)</h1>
          <p>Tải lên file .mp4 từ máy tính hoặc gắn link video du lịch kèm link đặt Tour.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <Link to="/videos" style={{ textDecoration: 'none' }}>
            <Button variant="outline" icon={ExternalLink}>Xem Feed Video</Button>
          </Link>
          <Button variant="primary" icon={Plus} onClick={() => setIsFormOpen(true)}>
            Đăng Video Mới
          </Button>
        </div>
      </div>

      {msg && (
        <div style={{ padding: '0.8rem 1.2rem', borderRadius: 8, background: '#fff', border: '1px solid #cbd5e1', marginBottom: '1.5rem', fontWeight: 600 }}>
          {msg}
        </div>
      )}

      {isFormOpen && (
        <Card padding="1.4rem" style={{ marginBottom: '1.8rem', border: '2px solid #2563eb' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Upload size={18} /> Đăng Video Du Lịch Ngắn (Tối đa 2 phút)
            </h4>
            <button type="button" onClick={resetForm} style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer' }}>
              <X size={20} />
            </button>
          </div>

          {formError && (
            <div style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '0.75rem 1rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.85rem' }}>
              {formError}
            </div>
          )}

          {/* Upload Mode Switcher */}
          <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '1rem' }}>
            <button
              type="button"
              onClick={() => setUploadMode('file')}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: 8,
                border: uploadMode === 'file' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                background: uploadMode === 'file' ? '#eff6ff' : '#fff',
                color: uploadMode === 'file' ? '#1d4ed8' : '#334155',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Tải file .mp4 từ máy tính
            </button>
            <button
              type="button"
              onClick={() => setUploadMode('url')}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: 8,
                border: uploadMode === 'url' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                background: uploadMode === 'url' ? '#eff6ff' : '#fff',
                color: uploadMode === 'url' ? '#1d4ed8' : '#334155',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Dán link video (.mp4)
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.8rem' }}>
              <Input
                label="Tiêu đề video"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="vd: Săn mây Đà Lạt 60 giây siêu đẹp..."
                required
              />
              <Input
                label="Địa điểm"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="vd: Đà Lạt, Phú Quốc..."
              />
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Gắn link Tour (tùy chọn)
                </label>
                <select
                  className="input-field"
                  value={tourId}
                  onChange={(e) => setTourId(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 8, background: '#fff' }}
                >
                  <option value="">-- Không gắn tour --</option>
                  {tours.map((t) => (
                    <option key={t.id} value={t.id}>
                      #{t.id} — {t.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {uploadMode === 'file' ? (
              <div style={{ margin: '0.8rem 0 1rem', padding: '1rem', borderRadius: 10, border: '1px dashed #93c5fd', background: '#f8fafc' }}>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, color: '#1e3a8a', marginBottom: '0.45rem' }}>
                  Chọn file video (.mp4 / .webm — tối đa 2 phút & 40MB)
                </label>
                <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleFileChange} />
                {videoFile && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.82rem', color: '#059669', fontWeight: 600 }}>
                    ✅ Đã chọn: {videoFile.name} ({(videoFile.size / (1024 * 1024)).toFixed(1)} MB • {durationSeconds} giây)
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.8rem' }}>
                <Input
                  label="Đường dẫn file video (.mp4)"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://.../video.mp4"
                  required
                />
                <Input
                  label="Thời lượng (giây, tối đa 120)"
                  type="number"
                  min={1}
                  max={120}
                  value={durationSeconds}
                  onChange={(e) => setDurationSeconds(e.target.value)}
                  required
                />
              </div>
            )}

            <Input
              label="Mô tả ngắn"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Chia sẻ trải nghiệm nổi bật trong chuyến đi..."
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <Button type="button" variant="outline" onClick={resetForm}>Hủy Bỏ</Button>
              <Button type="submit" variant="primary" icon={Upload} loading={formLoading}>
                Đăng Video
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card padding="1.2rem">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1rem', maxWidth: 420 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} color="#64748b" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              value={searchTitle}
              onChange={(e) => setSearchTitle(e.target.value)}
              placeholder="Tìm theo tên video..."
              style={{ width: '100%', padding: '0.5rem 0.75rem 0.5rem 2rem', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
            />
          </div>
        </div>
        {videos.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#64748b', padding: '2.5rem 1rem' }}>
            <Clapperboard size={40} style={{ opacity: 0.45, marginBottom: '0.6rem' }} />
            <p style={{ margin: 0 }}>Bạn chưa đăng video nào. Bấm <strong>Đăng Video Mới</strong> để tải lên video ngắn 1–2 phút.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.2rem' }}>
            {videos
              .filter((v) => {
                const q = searchTitle.trim().toLowerCase();
                if (!q) return true;
                return String(v.title || '').toLowerCase().includes(q);
              })
              .map((v) => (
              <div key={v.id} style={{ border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden', background: '#fff' }}>
                <video
                  src={resolveMediaUrl(v.video_url)}
                  controls
                  style={{ width: '100%', height: 190, objectFit: 'cover', background: '#0f172a', display: 'block' }}
                />
                <div style={{ padding: '0.9rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <Badge variant="info">{v.duration_seconds}s</Badge>
                    <div style={{ display: 'flex', gap: '0.7rem', fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <Heart size={13} color="#e11d48" /> {v.likes_count}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <MessageCircle size={13} color="#2563eb" /> {v.comments_count}
                      </span>
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.92rem', marginBottom: 4 }}>
                    {v.title}
                  </div>
                  {v.tour_title && (
                    <div style={{ fontSize: '0.76rem', color: '#2563eb', marginBottom: 8 }}>
                      Tour gắn kèm: {v.tour_title}
                    </div>
                  )}
                  <Button variant="danger" onClick={() => handleDelete(v.id)} icon={Trash2} style={{ padding: '0.35rem 0.7rem', fontSize: '0.78rem' }}>
                    Xóa Video
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
};

export default ProviderVideosPage;
