import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
  StatusBar as RNStatusBar,
  Linking,
  Share,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';

// --- TYPES ---
export interface MusicTrack {
  id: number;
  title: string;
  audio_url: string;
  group: string;
  description: string;
  cover_url: string;
  seconds: number;
  credit: string;
  youtube_id?: string;
}

export interface BookItem {
  id: number;
  title: string;
  slug: string;
  author: string;
  summary: string;
  category: string;
  category_slug: string;
  chapter_count: number;
  audio_count: number;
  first_audio_url: string;
}

export interface ChapterItem {
  id: number;
  position: number;
  title: string;
  content: string;
  audio_url: string;
}

// --- BUILT-IN FALLBACK CATALOG (Instant load even offline / before network finishes) ---
const FALLBACK_TRACKS: MusicTrack[] = [
  {
    id: 67,
    title: 'Chú Đại Bi Phạn Ngữ & Thiền Khúc Cổ Tự (Bản Dài 1 Giờ — Tâm Bình Bách Bệnh Tiêu)',
    audio_url: 'https://nghephat.com/uploads/music/tieng-suoi-chay-chu-dai-bi-phan-ngu-tinh-tam-1-gio.mp3?v=3',
    group: 'Thần chú & Tụng niệm',
    description: 'Bản hòa âm dài 1 giờ trong vắt kết hợp Thần Chú Đại Bi Phạn ngữ giọng nữ thanh khiết (tần số 432Hz thư giãn sâu), giúp tâm trí tĩnh lặng từ bi và an giấc.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/thien-hanh-rung-truc.webp',
    seconds: 3660,
    credit: 'Phạn âm 432Hz · NghePhat.com biên tập',
    youtube_id: '9dufUpWxuE8',
  },
  {
    id: 60,
    title: 'Thần Chú Đại Bi Phạn Ngữ — Namo Ratnatrayaya (Bản Tụng Thanh Tịnh 10 Phút)',
    audio_url: 'https://nghephat.com/uploads/music/than-chu-dai-bi-phan-ngu-thanh-tinh.mp3?v=3',
    group: 'Thần chú & Tụng niệm',
    description: 'Giai điệu Thần Chú Đại Bi tiếng Phạn cổ (Namo Ratnatrayaya, Namo Arya Jnana...) trong trẻo, từ bi, giúp tịnh hóa thân tâm.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/tu-bi-quan-am.webp',
    seconds: 594,
    credit: 'Phạn âm cổ truyền · NghePhat.com',
  },
  {
    id: 61,
    title: 'Lục Tự Đại Minh Chân Ngôn — Om Mani Padme Hum (Tâm Chú Quán Thế Âm)',
    audio_url: 'https://nghephat.com/uploads/music/luc-tu-dai-minh-chan-ngon-om-mani-padme-hum.mp3',
    group: 'Thần chú & Tụng niệm',
    description: 'Sáu âm tự từ bi của Đức Bồ Tát Quán Thế Âm ngân vang nhẹ nhàng trên nền nhạc thiền tĩnh lặng.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/sen-no-tinh-do.webp',
    seconds: 540,
    credit: 'Phạn âm truyền thống · NghePhat.com',
  },
  {
    id: 62,
    title: 'Tâm Chú Bát Nhã Ba La Mật Đa — Gate Gate Paragate Parasamgate Bodhi Svaha',
    audio_url: 'https://nghephat.com/uploads/music/bat-nha-tam-kinh-phan-ngu-gate-gate-paragate.mp3',
    group: 'Thần chú & Tụng niệm',
    description: 'Khúc tụng Tâm Chú Bát Nhã bằng tiếng Phạn trầm lắng, nhẹ nhàng đưa tâm trí vượt qua bờ mê muộn phiền.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/trang-ram-ho-sen.webp',
    seconds: 540,
    credit: 'Phạn âm truyền thống · NghePhat.com',
  },
  {
    id: 63,
    title: 'Thần Chú Phật Dược Sư — Tayatha Om Bekanze (Cầu An & Chữa Lành Thân Tâm)',
    audio_url: 'https://nghephat.com/uploads/music/than-chu-duoc-su-luu-ly-quang-vuong-phat.mp3',
    group: 'Thần chú & Tụng niệm',
    description: 'Tâm chú Đức Phật Dược Sư Lưu Ly Quang Vương cầu nguyện sức khỏe, bình an và tiêu trừ bệnh khổ.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/chuong-chua-buoi-som.webp',
    seconds: 196,
    credit: 'Phạn âm truyền thống · NghePhat.com',
  },
  {
    id: 64,
    title: 'Tâm Chú Lục Độ Mẫu Tara — Om Tare Tuttare Ture Soha (Hộ Trì Bình An)',
    audio_url: 'https://nghephat.com/uploads/music/tam-chu-luc-do-mau-tara-om-tare-tuttare.mp3',
    group: 'Thần chú & Tụng niệm',
    description: 'Khúc trì tụng Tâm Chú Lục Độ Mẫu êm dịu như dòng suối mát, giải trừ sợ hãi và đem lại sự an ổn.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/thien-ca-dan-tranh.webp',
    seconds: 540,
    credit: 'Phạn âm truyền thống · NghePhat.com',
  },
  {
    id: 65,
    title: 'Tâm Chú Bồ Tát Văn Thù Sư Lợi — Om Arapachana Dhih (Khai Mở Trí Tuệ)',
    audio_url: 'https://nghephat.com/uploads/music/tam-chu-van-thu-su-loi-om-arapachana-dhih.mp3',
    group: 'Thần chú & Tụng niệm',
    description: 'Thanh âm trong sáng của Tâm Chú Đức Văn Thù Sư Lợi Bồ Tát giúp tâm trí định tĩnh, sáng suốt.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/sao-truc-thien.webp',
    seconds: 138,
    credit: 'Phạn âm truyền thống · NghePhat.com',
  },
  {
    id: 52,
    title: 'Cổ Tranh & Tiêu Trúc Giữa Sương Sớm Cổ Tự',
    audio_url: 'https://nghephat.com/uploads/music/flow-co-tranh-tieu-truc-suong-som-co-tu.mp3',
    group: 'Thiền định',
    description: 'Nhạc thiền cổ tranh và tiêu trúc không lời thanh tịnh cho giờ thiền định và thưởng trà.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/thien-ca-dan-tranh.webp',
    seconds: 1800,
    credit: 'Ban biên tập NghePhat.com',
  },
];

const DHARMA_QUOTES = [
  {
    verse: 'Tâm dẫn đầu các pháp, tâm làm chủ, tâm tạo. Nếu nói hay hành động với tâm thanh tịnh, an lạc sẽ theo sau như bóng không rời hình.',
    source: 'Kinh Pháp Cú — Phẩm Song Yếu (Kệ số 2)',
  },
  {
    verse: 'Hận thù diệt hận thù, đời này không có được. Từ bi diệt hận thù, là định luật ngàn thu.',
    source: 'Kinh Pháp Cú — Phẩm Song Yếu (Kệ số 5)',
  },
  {
    verse: 'Chiến thắng vạn quân binh trên chiến trường không bằng tự chiến thắng chính mình. Tự thắng mình mới là chiến công oanh liệt nhất.',
    source: 'Kinh Pháp Cú — Phẩm Ngàn (Kệ số 103)',
  },
  {
    verse: 'Không làm mọi điều ác, thành tựu các hạnh lành, giữ tâm ý trong sạch — ấy là lời Chư Phật dạy.',
    source: 'Kinh Pháp Cú — Phẩm Phật Đà (Kệ số 183)',
  },
  {
    verse: 'Sức khỏe là lợi đắc lớn nhất, tri túc (biết đủ) là giàu sang lớn nhất, thành tín là quyến thuộc lớn nhất, Niết-bàn là an lạc tối thượng.',
    source: 'Kinh Pháp Cú — Phẩm An Lạc (Kệ số 204)',
  },
];

const CHANT_MANTRAS = [
  'Nam Mô A Di Đà Phật',
  'Nam Mô Bổn Sư Thích Ca Mâu Ni Phật',
  'Nam Mô Đại Bi Quán Thế Âm Bồ Tát',
  'Nam Mô Đại Nguyện Địa Tạng Vương Bồ Tát',
  'Om Mani Padme Hum',
  'Nam Mô Dược Sư Lưu Ly Quang Vương Phật',
];

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

export default function App() {
  const [tab, setTab] = useState<'music' | 'books' | 'chant' | 'dharma'>('music');
  const [tracks, setTracks] = useState<MusicTrack[]>(FALLBACK_TRACKS);
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(true);

  // Audio player state (Native background audio via expo-audio)
  const [currentTrack, setCurrentTrack] = useState<MusicTrack>(FALLBACK_TRACKS[0]);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string>(FALLBACK_TRACKS[0].audio_url);
  const [activeAudioTitle, setActiveAudioTitle] = useState<string>(FALLBACK_TRACKS[0].title);
  const [activeAudioSub, setActiveAudioSub] = useState<string>(FALLBACK_TRACKS[0].group);
  const [loopList, setLoopList] = useState<boolean>(true);
  const [sleepMinutes, setSleepMinutes] = useState<number>(0);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number>(0);

  // Music filter
  const [selectedGroup, setSelectedGroup] = useState<string>('');

  // Books & Reader state
  const [bookSearch, setBookSearch] = useState<string>('');
  const [bookFilter, setBookFilter] = useState<'all' | 'truyen' | 'kinh' | 'audio'>('all');
  const [openBook, setOpenBook] = useState<{ id: number; title: string; author: string; summary: string } | null>(null);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0);
  const [loadingBook, setLoadingBook] = useState<boolean>(false);
  const [readerFontSize, setReaderFontSize] = useState<number>(19);

  // 108 Mala Beads & Wooden Fish Chanting state
  const [selectedMantraIdx, setSelectedMantraIdx] = useState<number>(0);
  const [beadCount, setBeadCount] = useState<number>(0);
  const [malaRounds, setMalaRounds] = useState<number>(0);
  const [lifetimeChants, setLifetimeChants] = useState<number>(0);
  const [autoChant, setAutoChant] = useState<boolean>(false);

  // Daily quote index
  const [quoteIdx, setQuoteIdx] = useState<number>(() => new Date().getDate() % DHARMA_QUOTES.length);

  // Initialize background audio mode
  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    }).catch(() => {});
  }, []);

  const player = useAudioPlayer(activeAudioUrl);
  const status = useAudioPlayerStatus(player);

  // Load persisted chanting merit & font size
  useEffect(() => {
    (async () => {
      try {
        const savedTotal = await SecureStore.getItemAsync('np_lifetime_chants');
        if (savedTotal) setLifetimeChants(parseInt(savedTotal, 10) || 0);
        const savedFont = await SecureStore.getItemAsync('np_font_size');
        if (savedFont) setReaderFontSize(parseInt(savedFont, 10) || 19);
      } catch {}
    })();
  }, []);

  // Fetch live catalog from https://nghephat.com/api/mobile-catalog
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch('https://nghephat.com/api/mobile-catalog');
        const data = await res.json();
        if (mounted && data && data.ok) {
          if (Array.isArray(data.music) && data.music.length > 0) {
            setTracks(data.music);
          }
          if (Array.isArray(data.books)) {
            setBooks(data.books);
          }
        }
      } catch {
        // Offline or network slow: FALLBACK_TRACKS is already loaded
      } finally {
        if (mounted) setLoadingCatalog(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Auto-advance to next track when current finishes
  useEffect(() => {
    if (status.didJustFinish) {
      const idx = tracks.findIndex((t) => t.audio_url === activeAudioUrl);
      if (idx >= 0) {
        const nextIdx = idx + 1;
        if (nextIdx < tracks.length) {
          playTrack(tracks[nextIdx]);
        } else if (loopList && tracks.length > 0) {
          playTrack(tracks[0]);
        }
      }
    }
  }, [status.didJustFinish]);

  // Sleep Timer countdown
  useEffect(() => {
    if (sleepRemainingSec <= 0) return;
    const timer = setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev <= 1) {
          try {
            player.pause();
          } catch {}
          setSleepMinutes(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [sleepRemainingSec > 0]);

  // Auto-chant interval (every 2.5 seconds)
  useEffect(() => {
    if (!autoChant) return;
    const iv = setInterval(() => {
      tapWoodenFish();
    }, 2400);
    return () => clearInterval(iv);
  }, [autoChant, beadCount, malaRounds, lifetimeChants]);

  const playTrack = useCallback(
    (tr: MusicTrack) => {
      Haptics.selectionAsync().catch(() => {});
      setCurrentTrack(tr);
      setActiveAudioTitle(tr.title);
      setActiveAudioSub(tr.group);
      if (activeAudioUrl === tr.audio_url) {
        if (status.playing) {
          player.pause();
        } else {
          player.play();
        }
      } else {
        setActiveAudioUrl(tr.audio_url);
        setTimeout(() => {
          try {
            player.play();
          } catch {}
        }, 250);
      }
    },
    [activeAudioUrl, status.playing, player]
  );

  const playCustomAudio = useCallback(
    (url: string, title: string, sub: string) => {
      if (!url) return;
      Haptics.selectionAsync().catch(() => {});
      setActiveAudioTitle(title);
      setActiveAudioSub(sub);
      if (activeAudioUrl === url) {
        if (status.playing) player.pause();
        else player.play();
      } else {
        setActiveAudioUrl(url);
        setTimeout(() => {
          try {
            player.play();
          } catch {}
        }, 250);
      }
    },
    [activeAudioUrl, status.playing, player]
  );

  const cycleSleepTimer = () => {
    Haptics.selectionAsync().catch(() => {});
    const opts = [0, 15, 30, 45, 60, 90];
    const next = opts[(opts.indexOf(sleepMinutes) + 1) % opts.length];
    setSleepMinutes(next);
    setSleepRemainingSec(next * 60);
  };

  const openBookReader = async (b: BookItem) => {
    Haptics.selectionAsync().catch(() => {});
    setOpenBook({ id: b.id, title: b.title, author: b.author, summary: b.summary });
    setLoadingBook(true);
    setActiveChapterIdx(0);
    try {
      const res = await fetch(`https://nghephat.com/api/mobile-book?id=${b.id}`);
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.chapters)) {
        setChapters(data.chapters);
      } else {
        setChapters([]);
      }
    } catch {
      setChapters([]);
    } finally {
      setLoadingBook(false);
    }
  };

  const tapWoodenFish = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setBeadCount((prev) => {
      if (prev + 1 >= 108) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setMalaRounds((r) => r + 1);
        return 0;
      }
      return prev + 1;
    });
    setLifetimeChants((prev) => {
      const next = prev + 1;
      SecureStore.setItemAsync('np_lifetime_chants', String(next)).catch(() => {});
      return next;
    });
  }, []);

  const changeFontSize = (delta: number) => {
    setReaderFontSize((prev) => {
      const next = Math.min(30, Math.max(15, prev + delta));
      SecureStore.setItemAsync('np_font_size', String(next)).catch(() => {});
      return next;
    });
  };

  const groups = Array.from(new Set(tracks.map((t) => t.group)));
  const filteredTracks = selectedGroup ? tracks.filter((t) => t.group === selectedGroup) : tracks;

  const filteredBooks = books.filter((b) => {
    if (bookFilter === 'truyen' && !b.category.toLowerCase().includes('truyện') && !b.title.toLowerCase().includes('truyện') && !b.title.toLowerCase().includes('sự tích')) {
      return false;
    }
    if (bookFilter === 'kinh' && !b.title.toLowerCase().includes('kinh') && !b.category.toLowerCase().includes('kinh')) {
      return false;
    }
    if (bookFilter === 'audio' && b.audio_count <= 0) {
      return false;
    }
    if (bookSearch.trim()) {
      const q = bookSearch.toLowerCase().trim();
      return b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.category.toLowerCase().includes(q);
    }
    return true;
  });

  const topPad = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 28) + 8 : 50;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <StatusBar style="light" />

      {/* TOP HEADER */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.lotusBadge}>
            <Text style={styles.lotusEmoji}>🪷</Text>
          </View>
          <View>
            <Text style={styles.brandTitle}>NGHE PHẬT</Text>
            <Text style={styles.brandSub}>Thư viện Kinh Điển · Thiền Khúc · Truyện Phật</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.sleepBtn} onPress={cycleSleepTimer}>
          <Ionicons name="moon" size={15} color="#f5d487" />
          <Text style={styles.sleepBtnText}>
            {sleepRemainingSec > 0 ? `Tắt: ${formatDuration(sleepRemainingSec)}` : 'Hẹn giờ ngủ'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* MAIN CONTENT AREA */}
      <View style={styles.body}>
        {/* TAB 1: THIỀN KHÚC & THẦN CHÚ 1 GIỜ */}
        {tab === 'music' && (
          <ScrollView contentContainerStyle={styles.scrollPad} showsVerticalScrollIndicator={false}>
            <View style={styles.heroCard}>
              <Text style={styles.heroEyebrow}>PHÁT NỀN KHI TẮT MÀN HÌNH · 432Hz TỊNH TÂM</Text>
              <Text style={styles.heroTitle}>Thần Chú Phạn Ngữ &amp; Nhạc Thiền Cho Tâm An</Text>
              <Text style={styles.heroDesc}>
                Bấm chọn một bài để nghe liên tục không quảng cáo. Nhạc vẫn phát mượt mà khi bạn khóa màn hình điện thoại hoặc chuyển sang đọc kinh, lần chuỗi.
              </Text>
              <View style={styles.heroActions}>
                <TouchableOpacity
                  style={styles.primaryPlayBtn}
                  onPress={() => playTrack(filteredTracks[0] || tracks[0])}
                >
                  <Ionicons name={status.playing ? 'pause' : 'play'} size={18} color="#162921" />
                  <Text style={styles.primaryPlayBtnText}>
                    {status.playing ? 'Đang phát Thiền khúc' : 'Phát tất cả (Liên tục)'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.loopChip, loopList && styles.loopChipActive]}
                  onPress={() => setLoopList(!loopList)}
                >
                  <Ionicons name="repeat" size={16} color={loopList ? '#f5d487' : '#a8bdb2'} />
                  <Text style={[styles.loopChipText, loopList && { color: '#f5d487' }]}>Lặp lại</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Category filter chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
              <TouchableOpacity
                style={[styles.chip, selectedGroup === '' && styles.chipSelected]}
                onPress={() => setSelectedGroup('')}
              >
                <Text style={[styles.chipText, selectedGroup === '' && styles.chipTextSelected]}>
                  Tất cả ({tracks.length})
                </Text>
              </TouchableOpacity>
              {groups.map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[styles.chip, selectedGroup === g && styles.chipSelected]}
                  onPress={() => setSelectedGroup(g)}
                >
                  <Text style={[styles.chipText, selectedGroup === g && styles.chipTextSelected]}>{g}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Track list */}
            {filteredTracks.map((tr) => {
              const isCurrent = activeAudioUrl === tr.audio_url;
              const isPlaying = isCurrent && status.playing;
              return (
                <TouchableOpacity
                  key={tr.id}
                  style={[styles.trackCard, isCurrent && styles.trackCardActive]}
                  onPress={() => playTrack(tr)}
                  activeOpacity={0.85}
                >
                  <View style={[styles.trackPlayCircle, isPlaying && styles.trackPlayCircleActive]}>
                    <Ionicons
                      name={isPlaying ? 'pause' : 'play'}
                      size={20}
                      color={isPlaying ? '#162921' : '#f5d487'}
                    />
                  </View>
                  <View style={styles.trackInfo}>
                    <View style={styles.trackTagRow}>
                      <Text style={styles.trackTag}>{tr.group}</Text>
                      <Text style={styles.trackDur}>⏱ {formatDuration(tr.seconds)}</Text>
                    </View>
                    <Text style={styles.trackTitle} numberOfLines={2}>
                      {tr.title}
                    </Text>
                    {!!tr.description && (
                      <Text style={styles.trackDesc} numberOfLines={2}>
                        {tr.description}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* TAB 2: KINH ĐIỂN & TRUYỆN PHẬT (READER + AUDIO NARRATION) */}
        {tab === 'books' && !openBook && (
          <View style={{ flex: 1 }}>
            <View style={styles.searchBarWrap}>
              <View style={styles.searchBox}>
                <Ionicons name="search" size={18} color="#8fa89b" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Tìm truyện Phật, Kinh Pháp Hoa, Địa Tạng, Nikāya..."
                  placeholderTextColor="#7a9487"
                  value={bookSearch}
                  onChangeText={setBookSearch}
                />
                {bookSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setBookSearch('')}>
                    <Ionicons name="close-circle" size={18} color="#8fa89b" />
                  </TouchableOpacity>
                )}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                {[
                  { key: 'all', label: `Tất cả (${books.length})` },
                  { key: 'audio', label: '🎧 Có giọng đọc' },
                  { key: 'truyen', label: '🪷 Truyện Phật giáo' },
                  { key: 'kinh', label: '📖 Kinh điển Tam Tạng' },
                ].map((f) => (
                  <TouchableOpacity
                    key={f.key}
                    style={[styles.chip, bookFilter === f.key && styles.chipSelected]}
                    onPress={() => setBookFilter(f.key as any)}
                  >
                    <Text style={[styles.chipText, bookFilter === f.key && styles.chipTextSelected]}>
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {loadingCatalog && books.length === 0 ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color="#f5d487" />
                <Text style={styles.mutedText}>Đang tải thư viện Kinh Điển &amp; Truyện Phật...</Text>
              </View>
            ) : (
              <ScrollView contentContainerStyle={styles.scrollPad} showsVerticalScrollIndicator={false}>
                {filteredBooks.map((b) => (
                  <TouchableOpacity
                    key={b.id}
                    style={styles.bookCard}
                    onPress={() => openBookReader(b)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.bookIconWrap}>
                      <Text style={{ fontSize: 24 }}>{b.audio_count > 0 ? '🎧' : '📖'}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.trackTagRow}>
                        <Text style={styles.trackTag}>{b.category}</Text>
                        <Text style={styles.trackDur}>
                          {b.chapter_count} chương {b.audio_count > 0 ? `· ${b.audio_count} bản nghe` : ''}
                        </Text>
                      </View>
                      <Text style={styles.trackTitle}>{b.title}</Text>
                      <Text style={styles.bookAuthor}>{b.author}</Text>
                      {!!b.summary && (
                        <Text style={styles.trackDesc} numberOfLines={2}>
                          {b.summary}
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        )}

        {/* BOOK READER VIEW */}
        {tab === 'books' && openBook && (
          <View style={{ flex: 1 }}>
            <View style={styles.readerTopBar}>
              <TouchableOpacity style={styles.backBtn} onPress={() => setOpenBook(null)}>
                <Ionicons name="arrow-back" size={20} color="#f5d487" />
                <Text style={styles.backBtnText}>Thư viện</Text>
              </TouchableOpacity>
              <View style={styles.fontControls}>
                <TouchableOpacity style={styles.fontBtn} onPress={() => changeFontSize(-2)}>
                  <Text style={styles.fontBtnText}>A−</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.fontBtn} onPress={() => changeFontSize(2)}>
                  <Text style={styles.fontBtnText}>A+</Text>
                </TouchableOpacity>
              </View>
            </View>

            {loadingBook ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color="#f5d487" />
                <Text style={styles.mutedText}>Đang mở kinh văn chữ to...</Text>
              </View>
            ) : (
              <ScrollView contentContainerStyle={styles.scrollPad} showsVerticalScrollIndicator={false}>
                <Text style={styles.readerBookTitle}>{openBook.title}</Text>
                <Text style={styles.readerBookAuthor}>{openBook.author}</Text>

                {chapters.length > 1 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
                    {chapters.map((ch, idx) => (
                      <TouchableOpacity
                        key={ch.id}
                        style={[styles.chip, activeChapterIdx === idx && styles.chipSelected]}
                        onPress={() => setActiveChapterIdx(idx)}
                      >
                        <Text style={[styles.chipText, activeChapterIdx === idx && styles.chipTextSelected]}>
                          {ch.position}. {ch.title.slice(0, 28)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}

                {chapters[activeChapterIdx] ? (
                  <View style={styles.readerContentCard}>
                    <Text style={styles.chapterHeading}>{chapters[activeChapterIdx].title}</Text>
                    {!!chapters[activeChapterIdx].audio_url && (
                      <TouchableOpacity
                        style={styles.listenChapterBtn}
                        onPress={() =>
                          playCustomAudio(
                            chapters[activeChapterIdx].audio_url,
                            `${openBook.title} — ${chapters[activeChapterIdx].title}`,
                            openBook.author
                          )
                        }
                      >
                        <Ionicons
                          name={
                            activeAudioUrl === chapters[activeChapterIdx].audio_url && status.playing
                              ? 'pause-circle'
                              : 'play-circle'
                          }
                          size={24}
                          color="#162921"
                        />
                        <Text style={styles.listenChapterBtnText}>
                          {activeAudioUrl === chapters[activeChapterIdx].audio_url && status.playing
                            ? 'Đang phát giọng đọc chương này'
                            : 'Bấm nghe giọng đọc chương này'}
                        </Text>
                      </TouchableOpacity>
                    )}
                    <Text style={[styles.readerParagraph, { fontSize: readerFontSize, lineHeight: readerFontSize * 1.68 }]}>
                      {chapters[activeChapterIdx].content}
                    </Text>

                    <View style={styles.chapterNavRow}>
                      {activeChapterIdx > 0 && (
                        <TouchableOpacity
                          style={styles.chapterNavBtn}
                          onPress={() => setActiveChapterIdx(activeChapterIdx - 1)}
                        >
                          <Text style={styles.chapterNavText}>← Chương trước</Text>
                        </TouchableOpacity>
                      )}
                      {activeChapterIdx < chapters.length - 1 && (
                        <TouchableOpacity
                          style={styles.chapterNavBtn}
                          onPress={() => setActiveChapterIdx(activeChapterIdx + 1)}
                        >
                          <Text style={styles.chapterNavText}>Chương tiếp →</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ) : (
                  <Text style={styles.mutedText}>Chưa có nội dung chương.</Text>
                )}
              </ScrollView>
            )}
          </View>
        )}

        {/* TAB 3: TỤNG NIỆM 108 HẠT & GÕ MÕ TỊNH TÂM */}
        {tab === 'chant' && (
          <ScrollView contentContainerStyle={styles.scrollPad} showsVerticalScrollIndicator={false}>
            <View style={styles.chantCard}>
              <Text style={styles.heroEyebrow}>TRÀNG HẠT 108 &amp; MÕ GỖ CHÁNH NIỆM</Text>
              <Text style={styles.chantMantraTitle}>{CHANT_MANTRAS[selectedMantraIdx]}</Text>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
                {CHANT_MANTRAS.map((m, idx) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.chip, selectedMantraIdx === idx && styles.chipSelected]}
                    onPress={() => setSelectedMantraIdx(idx)}
                  >
                    <Text style={[styles.chipText, selectedMantraIdx === idx && styles.chipTextSelected]}>
                      {m}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{beadCount} / 108</Text>
                  <Text style={styles.statLabel}>Hạt chuỗi hiện tại</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{malaRounds}</Text>
                  <Text style={styles.statLabel}>Tràng 108 hoàn mãn</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{lifetimeChants}</Text>
                  <Text style={styles.statLabel}>Tổng câu niệm tích lũy</Text>
                </View>
              </View>

              <TouchableOpacity style={styles.woodenFishBtn} onPress={tapWoodenFish} activeOpacity={0.75}>
                <Text style={styles.woodenFishEmoji}>📿</Text>
                <Text style={styles.woodenFishText}>CHẠM ĐỂ GÕ MÕ &amp; LẦN HẠT</Text>
                <Text style={styles.woodenFishSub}>Mỗi nhịp chạm là một niệm lành tỉnh thức</Text>
              </TouchableOpacity>

              <View style={styles.chantBottomRow}>
                <TouchableOpacity
                  style={[styles.loopChip, autoChant && styles.loopChipActive]}
                  onPress={() => setAutoChant(!autoChant)}
                >
                  <Ionicons name="timer-outline" size={17} color={autoChant ? '#f5d487' : '#a8bdb2'} />
                  <Text style={[styles.loopChipText, autoChant && { color: '#f5d487' }]}>
                    {autoChant ? 'Đang tự gõ nhịp 2.4s' : 'Tự động gõ theo nhịp thở'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.resetBeadBtn}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setBeadCount(0);
                  }}
                >
                  <Text style={styles.resetBeadText}>Đặt lại tràng hiện tại</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        )}

        {/* TAB 4: LỜI PHẬT DẠY & TIỆN ÍCH PHẬT TỬ */}
        {tab === 'dharma' && (
          <ScrollView contentContainerStyle={styles.scrollPad} showsVerticalScrollIndicator={false}>
            <View style={styles.quoteCard}>
              <Text style={styles.heroEyebrow}>PHÁP CÚ MỖI NGÀY · SOI SÁNG NỘI TÂM</Text>
              <Text style={styles.quoteVerse}>“{DHARMA_QUOTES[quoteIdx].verse}”</Text>
              <Text style={styles.quoteSource}>— {DHARMA_QUOTES[quoteIdx].source}</Text>
              <View style={styles.heroActions}>
                <TouchableOpacity
                  style={styles.primaryPlayBtn}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setQuoteIdx((quoteIdx + 1) % DHARMA_QUOTES.length);
                  }}
                >
                  <Ionicons name="sparkles" size={16} color="#162921" />
                  <Text style={styles.primaryPlayBtnText}>Rút câu Pháp Cú tiếp theo</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.loopChip}
                  onPress={() => {
                    const q = DHARMA_QUOTES[quoteIdx];
                    Share.share({
                      message: `🪷 “${q.verse}”\n(${q.source})\n— Thư viện Phật học Nghe Phật: https://nghephat.com`,
                    }).catch(() => {});
                  }}
                >
                  <Ionicons name="share-social-outline" size={16} color="#f5d487" />
                  <Text style={[styles.loopChipText, { color: '#f5d487' }]}>Gieo duyên</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>🌙 Lịch Trai Giới &amp; Ngày Chay Trong Tháng Âm Lịch</Text>
              <Text style={styles.infoDesc}>
                • Nhị trai (2 ngày/tháng): Mùng 1 và Ngày Rằm (15 Âm lịch){'\n'}
                • Tứ trai (4 ngày/tháng): Mùng 1, 14, 15 và 30 (hoặc 29 tháng thiếu){'\n'}
                • Lục trai (6 ngày/tháng): Mùng 8, 14, 15, 23, 29, 30 Âm lịch{'\n'}
                • Thập trai (10 ngày/tháng): Mùng 1, 8, 14, 15, 18, 23, 24, 28, 29, 30 Âm lịch
              </Text>
            </View>

            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>🌐 Kết Nối Toàn Bộ Hệ Sinh Thái Nghe Phật</Text>
              <TouchableOpacity
                style={styles.extLinkBtn}
                onPress={() => Linking.openURL('https://nghephat.com')}
              >
                <Ionicons name="globe-outline" size={20} color="#f5d487" />
                <Text style={styles.extLinkText}>Mở Thư Viện Web Đầy Đủ (nghephat.com)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.extLinkBtn}
                onPress={() => Linking.openURL('https://www.youtube.com/@nghephat.official')}
              >
                <Ionicons name="logo-youtube" size={20} color="#ff6b6b" />
                <Text style={styles.extLinkText}>Kênh YouTube Chính Chủ: Nghe Phật (@nghephat.official)</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </View>

      {/* PERSISTENT MINI AUDIO PLAYER BAR */}
      <View style={styles.miniPlayer}>
        <TouchableOpacity
          style={styles.miniPlayBtn}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            if (status.playing) player.pause();
            else player.play();
          }}
        >
          <Ionicons name={status.playing ? 'pause' : 'play'} size={20} color="#162921" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginHorizontal: 10 }}>
          <Text style={styles.miniTitle} numberOfLines={1}>
            {activeAudioTitle}
          </Text>
          <Text style={styles.miniSub} numberOfLines={1}>
            {status.playing ? 'Đang phát (Hỗ trợ tắt màn hình)' : 'Tạm dừng'} · {activeAudioSub}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.miniNextBtn}
          onPress={() => {
            const idx = tracks.findIndex((t) => t.audio_url === activeAudioUrl);
            const next = tracks[(idx + 1) % tracks.length] || tracks[0];
            if (next) playTrack(next);
          }}
        >
          <Ionicons name="play-skip-forward" size={20} color="#f5d487" />
        </TouchableOpacity>
      </View>

      {/* BOTTOM NAVIGATION TABS */}
      <View style={styles.bottomNav}>
        {[
          { key: 'music', icon: 'musical-notes', label: 'Thiền khúc' },
          { key: 'books', icon: 'book', label: 'Kinh & Truyện' },
          { key: 'chant', icon: 'radio-button-on', label: 'Tụng niệm 108' },
          { key: 'dharma', icon: 'sunny', label: 'Pháp cú & Chay' },
        ].map((item) => {
          const active = tab === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={styles.navTab}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setTab(item.key as any);
              }}
            >
              <Ionicons name={item.icon as any} size={21} color={active ? '#f5d487' : '#85a193'} />
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#12221b',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#213a2f',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  lotusBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#213d30',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#3b6652',
  },
  lotusEmoji: {
    fontSize: 20,
  },
  brandTitle: {
    color: '#f5d487',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  brandSub: {
    color: '#9bb5a8',
    fontSize: 11.5,
  },
  sleepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#1e372c',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#365c4a',
  },
  sleepBtnText: {
    color: '#f5d487',
    fontSize: 12,
    fontWeight: '600',
  },
  body: {
    flex: 1,
  },
  scrollPad: {
    padding: 15,
    paddingBottom: 30,
  },
  heroCard: {
    backgroundColor: '#1b3228',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2f5443',
    marginBottom: 14,
  },
  heroEyebrow: {
    color: '#f5d487',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 5,
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 6,
  },
  heroDesc: {
    color: '#bfd4c9',
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 13,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  primaryPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#f5d487',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 22,
  },
  primaryPlayBtnText: {
    color: '#162921',
    fontWeight: '800',
    fontSize: 13.5,
  },
  loopChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: '#162921',
    borderWidth: 1,
    borderColor: '#345948',
  },
  loopChipActive: {
    borderColor: '#f5d487',
  },
  loopChipText: {
    color: '#a8bdb2',
    fontSize: 12.5,
    fontWeight: '600',
  },
  chipsScroll: {
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: '#1b3127',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#2c4d3e',
  },
  chipSelected: {
    backgroundColor: '#f5d487',
    borderColor: '#f5d487',
  },
  chipText: {
    color: '#c2d6cc',
    fontSize: 12.5,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: '#162921',
    fontWeight: '800',
  },
  trackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#182c23',
    borderRadius: 14,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#264437',
  },
  trackCardActive: {
    borderColor: '#f5d487',
    backgroundColor: '#203b2f',
  },
  trackPlayCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#234033',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#3c6954',
  },
  trackPlayCircleActive: {
    backgroundColor: '#f5d487',
    borderColor: '#f5d487',
  },
  trackInfo: {
    flex: 1,
  },
  trackTagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  trackTag: {
    color: '#f5d487',
    fontSize: 11,
    fontWeight: '700',
  },
  trackDur: {
    color: '#8ca699',
    fontSize: 11,
  },
  trackTitle: {
    color: '#f4f9f6',
    fontSize: 14.5,
    fontWeight: '700',
    marginBottom: 3,
  },
  trackDesc: {
    color: '#9db5a9',
    fontSize: 12,
    lineHeight: 17,
  },
  searchBarWrap: {
    paddingHorizontal: 15,
    paddingTop: 12,
    paddingBottom: 6,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b3127',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#2f5242',
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
    marginLeft: 8,
  },
  bookCard: {
    flexDirection: 'row',
    backgroundColor: '#182c23',
    borderRadius: 14,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#264437',
  },
  bookIconWrap: {
    width: 46,
    height: 54,
    borderRadius: 10,
    backgroundColor: '#213c30',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  bookAuthor: {
    color: '#b8d1c4',
    fontSize: 12,
    marginBottom: 3,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  mutedText: {
    color: '#9ab3a6',
    fontSize: 13.5,
    marginTop: 10,
    textAlign: 'center',
  },
  readerTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#172b22',
    borderBottomWidth: 1,
    borderBottomColor: '#284638',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backBtnText: {
    color: '#f5d487',
    fontSize: 14,
    fontWeight: '700',
  },
  fontControls: {
    flexDirection: 'row',
    gap: 8,
  },
  fontBtn: {
    backgroundColor: '#233f32',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3a6350',
  },
  fontBtnText: {
    color: '#f5d487',
    fontWeight: '800',
    fontSize: 13,
  },
  readerBookTitle: {
    color: '#f5d487',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  readerBookAuthor: {
    color: '#a8c2b5',
    fontSize: 13,
    marginBottom: 10,
  },
  readerContentCard: {
    backgroundColor: '#182c23',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2b4c3d',
  },
  chapterHeading: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  listenChapterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f5d487',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 16,
  },
  listenChapterBtnText: {
    color: '#162921',
    fontWeight: '800',
    fontSize: 13.5,
  },
  readerParagraph: {
    color: '#eef5f1',
  },
  chapterNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 22,
  },
  chapterNavBtn: {
    backgroundColor: '#234033',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#3b6652',
  },
  chapterNavText: {
    color: '#f5d487',
    fontWeight: '700',
    fontSize: 13.5,
  },
  chantCard: {
    backgroundColor: '#1b3228',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#2f5443',
    alignItems: 'center',
  },
  chantMantraTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginVertical: 6,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 14,
    width: '100%',
  },
  statBox: {
    flex: 1,
    backgroundColor: '#14261e',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#294a3b',
  },
  statNumber: {
    color: '#f5d487',
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: '#9bb5a8',
    fontSize: 11,
    marginTop: 3,
    textAlign: 'center',
  },
  woodenFishBtn: {
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: '#244235',
    borderWidth: 3,
    borderColor: '#f5d487',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
    padding: 16,
  },
  woodenFishEmoji: {
    fontSize: 54,
    marginBottom: 8,
  },
  woodenFishText: {
    color: '#f5d487',
    fontSize: 13.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  woodenFishSub: {
    color: '#b4ccc0',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
  chantBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 8,
  },
  resetBeadBtn: {
    padding: 8,
  },
  resetBeadText: {
    color: '#9bb5a8',
    fontSize: 12,
    textDecorationLine: 'underline',
  },
  quoteCard: {
    backgroundColor: '#1b3228',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#365e4c',
    marginBottom: 14,
  },
  quoteVerse: {
    color: '#ffffff',
    fontSize: 17.5,
    fontStyle: 'italic',
    lineHeight: 27,
    marginVertical: 10,
  },
  quoteSource: {
    color: '#f5d487',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 14,
  },
  infoSection: {
    backgroundColor: '#182c23',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#274537',
  },
  sectionTitle: {
    color: '#f5d487',
    fontSize: 15.5,
    fontWeight: '800',
    marginBottom: 8,
  },
  infoDesc: {
    color: '#cde0d6',
    fontSize: 13.5,
    lineHeight: 22,
  },
  extLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#203a2e',
    padding: 12,
    borderRadius: 10,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#335947',
  },
  extLinkText: {
    color: '#eef6f2',
    fontSize: 13.5,
    fontWeight: '600',
  },
  miniPlayer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1c352a',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#315746',
  },
  miniPlayBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f5d487',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniTitle: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  miniSub: {
    color: '#9fc0b0',
    fontSize: 11.5,
  },
  miniNextBtn: {
    padding: 6,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#0f1d17',
    paddingVertical: 9,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
    borderTopWidth: 1,
    borderTopColor: '#20382d',
  },
  navTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  navLabel: {
    color: '#85a193',
    fontSize: 11,
    fontWeight: '600',
  },
  navLabelActive: {
    color: '#f5d487',
    fontWeight: '800',
  },
});
