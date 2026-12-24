import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { videoService, resolveMediaUrl } from './videoService';
import { formatCurrency } from '../../utils/formatters';
import {
  Heart,
  MessageCircle,
  Share2,
  Volume2,
  VolumeX,
  Play,
  MapPin,
  Send,
  X,
  Plus,
  Clapperboard,
  ChevronUp,
  ChevronDown,
  Check,
  Compass,
} from 'lucide-react';
import Button from '../../components/common/Button';

const formatDuration = (sec) => {
  const s = Number(sec || 0);
  const m = Math.floor(s / 60);
  const r = String(s % 60).padStart(2, '0');
  return `${m}:${r}`;
};

const VideoReelCard = ({
  video,
  isMuted,
  onToggleMute,
  onLike,
  onOpenComments,
  onShare,
  copiedId,
}) => {
  const videoRef = useRef(null);
  const cardRef = useRef(null);
  const [isPaused, setIsPaused] = useState(true);
  const [videoError, setVideoError] = useState('');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = cardRef.current;
    const vid = videoRef.current;
    if (!el || !vid) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
          vid.play().catch(() => {
            setIsPaused(true);
          });
        } else {
          vid.pause();
        }
      },
      { threshold: [0.55] }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleTogglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    setVideoError('');
    if (vid.paused) {
      vid.play().catch((err) => {
        console.error('Video play error:', err);
        setVideoError('Không thể phát video này. Bấm thử lại hoặc kiểm tra kết nối mạng.');
        setIsPaused(true);
      });
    } else {
      vid.pause();
    }
  };

  return (
    <div
      ref={cardRef}
      style={{
        height: '100%',
        minHeight: 540,
        scrollSnapAlign: 'start',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0.75rem 0',
      }}
    >
      <div
        style={{
          position: 'relative',
          height: '100%',
          width: 'min(420px, 94vw)',
          background: '#000000',
          borderRadius: 20,
          overflow: 'hidden',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.38)',
        }}
      >
        <video
          ref={videoRef}
          src={resolveMediaUrl(video.video_url)}
          poster={video.thumbnail_url || undefined}
          muted={isMuted}
          loop
          playsInline
          preload="metadata"
          onClick={handleTogglePlay}
          onPlay={() => {
            setIsPaused(false);
            setVideoError('');
          }}
          onPause={() => setIsPaused(true)}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration > 0) setProgress((v.currentTime / v.duration) * 100);
          }}
          onError={() => {
            setIsPaused(true);
            setVideoError('Không tải được nguồn video. Kiểm tra lại kết nối hoặc file video.');
          }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            cursor: 'pointer',
            display: 'block',
          }}
        />

        {/* Video Error Overlay */}
        {videoError && (
          <div
            onClick={handleTogglePlay}
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(15, 23, 42, 0.78)',
              color: '#ffffff',
              padding: '1.5rem',
              textAlign: 'center',
              cursor: 'pointer',
              zIndex: 4,
            }}
          >
            <p style={{ fontSize: '0.88rem', marginBottom: '0.75rem', color: '#fecaca' }}>{videoError}</p>
            <span style={{ background: '#2563eb', padding: '6px 14px', borderRadius: 8, fontSize: '0.82rem', fontWeight: 700 }}>
              Bấm để thử phát lại
            </span>
          </div>
        )}

        {/* Play indicator when paused */}
        {isPaused && !videoError && (
          <div
            onClick={handleTogglePlay}
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(15, 23, 42, 0.25)',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: '50%',
                background: 'rgba(15, 23, 42, 0.65)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Play size={32} fill="#ffffff" />
            </div>
          </div>
        )}

        {/* Top bar: duration + mute */}
        <div
          style={{
            position: 'absolute',
            top: 14,
            left: 14,
            right: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              background: 'rgba(15, 23, 42, 0.6)',
              color: '#ffffff',
              padding: '4px 10px',
              borderRadius: 999,
              fontSize: '0.75rem',
              fontWeight: 700,
              backdropFilter: 'blur(6px)',
            }}
          >
            ⏱ {formatDuration(video.duration_seconds)}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            style={{
              pointerEvents: 'auto',
              width: 36,
              height: 36,
              borderRadius: '50%',
              border: 'none',
              background: 'rgba(15, 23, 42, 0.6)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
            title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>

        {/* Right TikTok-style Action Bar */}
        <div
          style={{
            position: 'absolute',
            right: 12,
            bottom: 95,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1.1rem',
            zIndex: 5,
          }}
        >
          {/* Like Button */}
          <button
            type="button"
            onClick={() => onLike(video.id)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span
              style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                background: video.is_liked ? 'rgba(225, 29, 72, 0.9)' : 'rgba(15, 23, 42, 0.55)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'transform 0.15s ease',
              }}
            >
              <Heart
                size={24}
                color="#ffffff"
                fill={video.is_liked ? '#ffffff' : 'none'}
              />
            </span>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
              {video.likes_count}
            </span>
          </button>

          {/* Comment Button */}
          <button
            type="button"
            onClick={() => onOpenComments(video)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span
              style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                background: 'rgba(15, 23, 42, 0.55)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MessageCircle size={23} color="#ffffff" />
            </span>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
              {video.comments_count}
            </span>
          </button>

          {/* Share Button */}
          <button
            type="button"
            onClick={() => onShare(video)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span
              style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                background: 'rgba(15, 23, 42, 0.55)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {copiedId === video.id ? <Check size={22} color="#34d399" /> : <Share2 size={22} color="#ffffff" />}
            </span>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
              {copiedId === video.id ? 'Đã chép' : 'Chia sẻ'}
            </span>
          </button>
        </div>

        {/* Bottom-left Info & Attached Tour CTA */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            padding: '2.5rem 4.2rem 1.25rem 1.1rem',
            background: 'linear-gradient(to top, rgba(15, 23, 42, 0.92) 0%, rgba(15, 23, 42, 0.5) 55%, transparent 100%)',
            color: '#ffffff',
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #2563eb, #06b6d4)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.8rem',
              }}
            >
              {(video.author_name || 'V').charAt(0).toUpperCase()}
            </span>
            <strong style={{ fontSize: '0.9rem' }}>@{video.author_username}</strong>
            {video.location && (
              <span
                style={{
                  fontSize: '0.74rem',
                  background: 'rgba(255,255,255,0.18)',
                  padding: '2px 8px',
                  borderRadius: 999,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                <MapPin size={11} /> {video.location}
              </span>
            )}
          </div>

          <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.25rem', lineHeight: 1.35 }}>
            {video.title}
          </div>
          {video.description && (
            <p style={{ margin: '0 0 0.65rem', fontSize: '0.8rem', color: '#e2e8f0', lineHeight: 1.4 }}>
              {video.description}
            </p>
          )}

          {video.tour_id && video.tour_title && (
            <Link
              to={`/tours/${video.tour_id}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: 'rgba(37, 99, 235, 0.92)',
                color: '#ffffff',
                textDecoration: 'none',
                padding: '6px 12px',
                borderRadius: 10,
                fontSize: '0.8rem',
                fontWeight: 700,
                pointerEvents: 'auto',
              }}
            >
              <Compass size={15} />
              <span>Đặt Tour: {video.tour_destination || video.tour_title}</span>
              {video.tour_price && (
                <span style={{ background: 'rgba(255,255,255,0.2)', padding: '1px 6px', borderRadius: 6 }}>
                  {formatCurrency(video.tour_price)}
                </span>
              )}
            </Link>
          )}
        </div>

        {/* Thin TikTok progress bar at bottom */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 3,
            background: 'rgba(255, 255, 255, 0.2)',
            zIndex: 6,
          }}
        >
          <div
            style={{
              width: `${progress}%`,
              height: '100%',
              background: '#38bdf8',
              transition: 'width 0.15s linear',
            }}
          />
        </div>
      </div>
    </div>
  );
};

const VideoFeedPage = () => {
  const { isAuthenticated, isProvider, isAdmin } = useAuth();
  const navigate = useNavigate();
  const feedRef = useRef(null);

  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState('');
  const [isMuted, setIsMuted] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  // Comments drawer state
  const [activeVideo, setActiveVideo] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentSending, setCommentSending] = useState(false);

  const loadFeed = async () => {
    setLoading(true);
    setFeedError('');
    try {
      const res = await videoService.getFeed();
      if (res.success && res.data) {
        setVideos(res.data.videos || []);
      }
    } catch (err) {
      console.error('Failed to load videos:', err);
      setFeedError(err.message || 'Không thể tải danh sách video. Hãy đảm bảo server backend đã khởi động lại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, [isAuthenticated]);

  const handleLike = async (videoId) => {
    if (!isAuthenticated) {
      if (window.confirm('Bạn cần đăng nhập để thả tim video. Chuyển đến trang Đăng nhập ngay?')) {
        navigate('/login');
      }
      return;
    }
    try {
      const res = await videoService.toggleLike(videoId);
      if (res.success && res.data) {
        setVideos((prev) =>
          prev.map((v) =>
            v.id === videoId
              ? { ...v, is_liked: res.data.liked, likes_count: res.data.likes_count }
              : v
          )
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenComments = async (video) => {
    if (activeVideo?.id === video.id) {
      setActiveVideo(null);
      return;
    }
    setActiveVideo(video);
    setComments([]);
    setCommentsLoading(true);
    try {
      const res = await videoService.getComments(video.id);
      if (res.success && res.data) {
        setComments(res.data.comments || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCommentsLoading(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      if (window.confirm('Bạn cần đăng nhập để bình luận. Chuyển đến trang Đăng nhập ngay?')) {
        navigate('/login');
      }
      return;
    }
    if (!commentText.trim() || !activeVideo) return;

    setCommentSending(true);
    try {
      const res = await videoService.addComment(activeVideo.id, commentText.trim());
      if (res.success && res.data) {
        setComments((prev) => [res.data, ...prev]);
        setVideos((prev) =>
          prev.map((v) =>
            v.id === activeVideo.id ? { ...v, comments_count: (v.comments_count || 0) + 1 } : v
          )
        );
        setCommentText('');
      }
    } catch (err) {
      alert(err.message || 'Không thể gửi bình luận.');
    } finally {
      setCommentSending(false);
    }
  };

  const handleShare = (video) => {
    const url = `${window.location.origin}/videos#v-${video.id}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(video.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const scrollFeed = (direction) => {
    const el = feedRef.current;
    if (!el) return;
    const itemHeight = el.clientHeight || 600;
    const currentIndex = Math.round(el.scrollTop / itemHeight);
    const nextIndex = Math.max(0, Math.min(videos.length - 1, currentIndex + direction));
    el.scrollTo({ top: nextIndex * itemHeight, behavior: 'smooth' });
  };

  return (
    <div
      style={{
        background: '#000000',
        flex: 1,
        height: '100%',
        minHeight: 0,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top-Right Upload Button (Provider / Admin) */}
      {(isProvider || isAdmin) && (
        <div
          style={{
            position: 'absolute',
            top: 16,
            right: 24,
            zIndex: 40,
          }}
        >
          <Link to="/provider/videos" style={{ textDecoration: 'none' }}>
            <Button variant="primary" icon={Plus} style={{ boxShadow: '0 8px 20px rgba(37,99,235,0.4)' }}>
              Đăng Video Ngắn
            </Button>
          </Link>
        </div>
      )}

      {/* Vertically Centered Up/Down Controls */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          right: 24,
          transform: 'translateY(-50%)',
          zIndex: 40,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
        }}
      >
        <button
          type="button"
          onClick={() => scrollFeed(-1)}
          style={{
            width: 44,
            height: 44,
            padding: 0,
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(15, 23, 42, 0.75)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            outline: 'none',
            userSelect: 'none',
          }}
          title="Video trước"
        >
          <ChevronUp size={20} style={{ pointerEvents: 'none' }} />
        </button>
        <button
          type="button"
          onClick={() => scrollFeed(1)}
          style={{
            width: 44,
            height: 44,
            padding: 0,
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(15, 23, 42, 0.75)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            outline: 'none',
            userSelect: 'none',
          }}
          title="Video tiếp theo"
        >
          <ChevronDown size={20} style={{ pointerEvents: 'none' }} />
        </button>
      </div>

      {/* Vertical TikTok Scroll-Snap Feed */}
      {loading ? (
        <div style={{ color: '#cbd5e1', textAlign: 'center', padding: '5rem 1rem' }}>
          Đang tải video khám phá...
        </div>
      ) : feedError ? (
        <div style={{ color: '#fecaca', textAlign: 'center', padding: '5rem 1rem', maxWidth: 480, margin: '0 auto' }}>
          <Clapperboard size={48} style={{ opacity: 0.6, marginBottom: '0.8rem' }} />
          <p style={{ marginBottom: '1rem', fontWeight: 600 }}>{feedError}</p>
          <Button variant="primary" onClick={loadFeed}>Thử tải lại</Button>
        </div>
      ) : videos.length === 0 ? (
        <div style={{ color: '#cbd5e1', textAlign: 'center', padding: '5rem 1rem' }}>
          <Clapperboard size={48} style={{ opacity: 0.5, marginBottom: '0.8rem' }} />
          <p>Chưa có video nào được đăng tải.</p>
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            height: '100%',
            minHeight: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1rem',
            padding: '0 1rem',
            overflow: 'hidden',
          }}
        >
          <div
            ref={feedRef}
            style={{
              width: 'min(420px, 94vw)',
              height: '100%',
              overflowY: 'scroll',
              scrollSnapType: 'y mandatory',
              scrollBehavior: 'smooth',
              scrollbarWidth: 'none',
              flexShrink: 0,
            }}
          >
            {videos.map((v) => (
              <VideoReelCard
                key={v.id}
                video={v}
                isMuted={isMuted}
                onToggleMute={() => setIsMuted((m) => !m)}
                onLike={handleLike}
                onOpenComments={handleOpenComments}
                onShare={handleShare}
                copiedId={copiedId}
              />
            ))}
          </div>

          {/* Side-by-side Comments Panel next to Video */}
          {activeVideo && (
            <div
              style={{
                width: 'min(380px, 90vw)',
                height: 'calc(100% - 1.5rem)',
                minHeight: 540,
                background: '#ffffff',
                borderRadius: 20,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  padding: '1rem 1.2rem',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>
                    Bình luận ({comments.length})
                  </h3>
                  <div
                    style={{
                      fontSize: '0.78rem',
                      color: '#64748b',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {activeVideo.title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  style={{
                    background: '#f1f5f9',
                    border: 'none',
                    borderRadius: 8,
                    width: 32,
                    height: 32,
                    flexShrink: 0,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 1.2rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {commentsLoading ? (
                  <p style={{ color: '#64748b', textAlign: 'center' }}>Đang tải bình luận...</p>
                ) : comments.length === 0 ? (
                  <p style={{ color: '#94a3b8', textAlign: 'center', paddingTop: '2rem' }}>
                    Chưa có bình luận nào. Hãy là người đầu tiên bình luận nhé!
                  </p>
                ) : (
                  comments.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        background: '#f8fafc',
                        border: '1px solid #f1f5f9',
                        borderRadius: 10,
                        padding: '0.75rem 0.9rem',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#0f172a', marginBottom: 3 }}>
                        {c.author_name}
                      </div>
                      <div style={{ fontSize: '0.88rem', color: '#334155', lineHeight: 1.45 }}>
                        {c.content}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={handleAddComment}
                style={{
                  padding: '0.9rem 1rem',
                  borderTop: '1px solid #e2e8f0',
                  display: 'flex',
                  gap: '0.5rem',
                  background: '#ffffff',
                }}
              >
                <input
                  type="text"
                  className="input-field"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={isAuthenticated ? 'Viết bình luận...' : 'Đăng nhập để bình luận...'}
                  style={{ flex: 1 }}
                />
                <Button type="submit" variant="primary" icon={Send} loading={commentSending}>
                  Gửi
                </Button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default VideoFeedPage;
