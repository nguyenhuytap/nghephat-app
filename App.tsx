import React, { useEffect, useState, useCallback } from 'react';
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
  Image,
  ImageBackground,
  Modal,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';

// --- BUNDLED ZEN ARTWORK ASSETS (Instant zero-latency offline & online rendering) ---
const IMG_LOTUS_AVATAR = require('./assets/lotus_avatar.jpg');
const IMG_HERO_LOTUS_POND = require('./assets/hero_lotus_pond.jpg');
const IMG_THUMB_LOTUS = require('./assets/thumb_lotus.jpg');
const IMG_THUMB_RIVER = require('./assets/thumb_river.jpg');
const IMG_THUMB_FOREST = require('./assets/thumb_forest.jpg');
const IMG_THUMB_BUDDHA = require('./assets/thumb_buddha.jpg');
const IMG_THUMB_LOTUS_PINK = require('./assets/thumb_lotus_pink.jpg');
const IMG_THUMB_STONES = require('./assets/thumb_stones.jpg');
const IMG_THUMB_CANDLE = require('./assets/thumb_candle.jpg');

const LOCAL_THUMBS = [
  IMG_THUMB_LOTUS,
  IMG_THUMB_RIVER,
  IMG_THUMB_FOREST,
  IMG_THUMB_BUDDHA,
  IMG_THUMB_LOTUS_PINK,
  IMG_THUMB_STONES,
  IMG_THUMB_CANDLE,
];

// --- TYPES ---
export interface MusicTrack {
  id: number;
  title: string;
  subtitle?: string;
  audio_url: string;
  group: string;
  category_tag?: 'than_chu' | 'tung_niem' | 'nhac_thien';
  description: string;
  cover_url: string;
  local_thumb?: any;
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

// --- BUILT-IN CATALOG MATCHING THE DESIGN ---
const FALLBACK_TRACKS: MusicTrack[] = [
  {
    id: 67,
    title: 'Chú Đại Bi Phạn Ngữ & Thiền Khúc Cổ Tự',
    subtitle: '432Hz · Tịnh Tâm · An Lạc',
    audio_url: 'https://nghephat.com/uploads/music/tieng-suoi-chay-chu-dai-bi-phan-ngu-tinh-tam-1-gio.mp3?v=3',
    group: 'Thần chú',
    category_tag: 'than_chu',
    description:
      'Bản hòa âm dài 1 giờ trong vắt kết hợp Thần Chú Đại Bi Phạn ngữ giọng nữ thanh khiết (tần số 432Hz thư giãn sâu), giúp tâm trí tĩnh lặng từ bi và an giấc.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/thien-hanh-rung-truc.webp',
    local_thumb: IMG_THUMB_LOTUS,
    seconds: 3660,
    credit: 'Phạn âm 432Hz · NghePhat.com biên tập',
    youtube_id: '9dufUpWxuE8',
  },
  {
    id: 60,
    title: 'Namo Ratnatrayaya (Bản Tụng Thanh Tịnh)',
    subtitle: 'Thần Chú Đại Bi Phạn Ngữ Cổ Truyền',
    audio_url: 'https://nghephat.com/uploads/music/than-chu-dai-bi-phan-ngu-thanh-tinh.mp3?v=3',
    group: 'Thần chú',
    category_tag: 'than_chu',
    description:
      'Giai điệu Thần Chú Đại Bi tiếng Phạn cổ (Namo Ratnatrayaya, Namo Arya Jnana...) trong trẻo, từ bi, giúp tịnh hóa thân tâm.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/tu-bi-quan-am.webp',
    local_thumb: IMG_THUMB_RIVER,
    seconds: 594,
    credit: 'Phạn âm cổ truyền · NghePhat.com',
  },
  {
    id: 61,
    title: 'Lục Tự Đại Minh Chân Ngôn (Om Mani Padme Hum)',
    subtitle: 'Tâm Chú Đức Bồ Tát Quán Thế Âm',
    audio_url: 'https://nghephat.com/uploads/music/luc-tu-dai-minh-chan-ngon-om-mani-padme-hum.mp3',
    group: 'Thần chú',
    category_tag: 'than_chu',
    description: 'Sáu âm tự từ bi của Đức Bồ Tát Quán Thế Âm ngân vang nhẹ nhàng trên nền nhạc thiền tĩnh lặng.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/sen-no-tinh-do.webp',
    local_thumb: IMG_THUMB_FOREST,
    seconds: 540,
    credit: 'Phạn âm truyền thống · NghePhat.com',
  },
  {
    id: 62,
    title: 'Tâm Kinh Bát Nhã (Thiền Khúc)',
    subtitle: 'Gate Gate Paragate Parasamgate Bodhi Svaha',
    audio_url: 'https://nghephat.com/uploads/music/bat-nha-tam-kinh-phan-ngu-gate-gate-paragate.mp3',
    group: 'Tụng niệm',
    category_tag: 'tung_niem',
    description: 'Khúc tụng Tâm Chú Bát Nhã bằng tiếng Phạn trầm lắng, nhẹ nhàng đưa tâm trí vượt qua bờ mê muộn phiền.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/trang-ram-ho-sen.webp',
    local_thumb: IMG_THUMB_BUDDHA,
    seconds: 540,
    credit: 'Phạn âm truyền thống · NghePhat.com',
  },
  {
    id: 66,
    title: 'A Di Đà Phật (Niệm Phật Tịnh Tâm)',
    subtitle: 'Khúc Niệm Phật Trầm Lắng An Lạc',
    audio_url: 'https://nghephat.com/uploads/music/khuc-thien-duyen-co-tu-tinh-tam.mp3',
    group: 'Tụng niệm',
    category_tag: 'tung_niem',
    description: 'Thanh âm niệm Phật và nhạc thiền cổ tự giúp buông bỏ tạp niệm, quay về hơi thở chánh niệm.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/niem-phat-an-lac.webp',
    local_thumb: IMG_THUMB_LOTUS_PINK,
    seconds: 1800,
    credit: 'Phạn âm truyền thống · NghePhat.com',
  },
  {
    id: 63,
    title: 'Dược Sư Tâm Chú (An Lạc Thân Tâm)',
    subtitle: 'Tayatha Om Bekanze Bekanze Maha Bekanze',
    audio_url: 'https://nghephat.com/uploads/music/than-chu-duoc-su-luu-ly-quang-vuong-phat.mp3',
    group: 'Thần chú',
    category_tag: 'than_chu',
    description: 'Tâm chú Đức Phật Dược Sư Lưu Ly Quang Vương cầu nguyện sức khỏe, bình an và tiêu trừ bệnh khổ.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/chuong-chua-buoi-som.webp',
    local_thumb: IMG_THUMB_STONES,
    seconds: 735,
    credit: 'Phạn âm truyền thống · NghePhat.com',
  },
  {
    id: 64,
    title: 'Tâm Chú Lục Độ Mẫu Tara (Hộ Trì Bình An)',
    subtitle: 'Om Tare Tuttare Ture Soha',
    audio_url: 'https://nghephat.com/uploads/music/tam-chu-luc-do-mau-tara-om-tare-tuttare.mp3',
    group: 'Thần chú',
    category_tag: 'than_chu',
    description: 'Khúc trì tụng Tâm Chú Lục Độ Mẫu êm dịu như dòng suối mát, giải trừ sợ hãi và đem lại sự an ổn.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/thien-ca-dan-tranh.webp',
    local_thumb: IMG_THUMB_CANDLE,
    seconds: 540,
    credit: 'Phạn âm truyền thống · NghePhat.com',
  },
  {
    id: 65,
    title: 'Tâm Chú Bồ Tát Văn Thù Sư Lợi (Khai Mở Trí Tuệ)',
    subtitle: 'Om Arapachana Dhih',
    audio_url: 'https://nghephat.com/uploads/music/tam-chu-van-thu-su-loi-om-arapachana-dhih.mp3',
    group: 'Thần chú',
    category_tag: 'than_chu',
    description: 'Thanh âm trong sáng của Tâm Chú Đức Văn Thù Sư Lợi Bồ Tát giúp tâm trí định tĩnh, sáng suốt.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/sao-truc-thien.webp',
    local_thumb: IMG_THUMB_RIVER,
    seconds: 540,
    credit: 'Phạn âm truyền thống · NghePhat.com',
  },
  {
    id: 52,
    title: 'Cổ Tranh & Tiêu Trúc Giữa Sương Sớm Cổ Tự',
    subtitle: 'Nhạc Thiền Không Lời Thanh Tịnh',
    audio_url: 'https://nghephat.com/uploads/music/flow-co-tranh-tieu-truc-suong-som-co-tu.mp3',
    group: 'Nhạc thiền',
    category_tag: 'nhac_thien',
    description: 'Nhạc thiền cổ tranh và tiêu trúc không lời thanh tịnh cho giờ thiền định và thưởng trà.',
    cover_url: 'https://nghephat.com/uploads/images/thien-khuc/thien-ca-dan-tranh.webp',
    local_thumb: IMG_THUMB_FOREST,
    seconds: 1800,
    credit: 'Ban biên tập NghePhat.com',
  },
];

const DHARMA_QUOTES = [
  {
    verse: 'Không làm mọi điều ác, thành tựu các hạnh lành, giữ tâm ý trong sạch — ấy là lời Chư Phật dạy.',
    source: 'Kinh Pháp Cú (Kệ số 183)',
  },
  {
    verse: 'Tâm dẫn đầu các pháp, tâm làm chủ, tâm tạo. Nếu nói hay hành động với tâm thanh tịnh, an lạc sẽ theo sau như bóng không rời hình.',
    source: 'Kinh Pháp Cú (Kệ số 2)',
  },
  {
    verse: 'Hận thù diệt hận thù, đời này không có được. Từ bi diệt hận thù, là định luật ngàn thu.',
    source: 'Kinh Pháp Cú (Kệ số 5)',
  },
  {
    verse: 'Chiến thắng vạn quân binh trên chiến trường không bằng tự chiến thắng chính mình. Tự thắng mình mới là chiến công oanh liệt nhất.',
    source: 'Kinh Pháp Cú (Kệ số 103)',
  },
  {
    verse: 'Sức khỏe là lợi đắc lớn nhất, tri túc là giàu sang lớn nhất, thành tín là quyến thuộc lớn nhất, Niết-bàn là an lạc tối thượng.',
    source: 'Kinh Pháp Cú (Kệ số 204)',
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
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

function getThumbForTrack(tr: MusicTrack, idx: number): any {
  if (tr.local_thumb) return tr.local_thumb;
  const t = (tr.title || '').toLowerCase();
  if (t.includes('chú đại bi') && t.includes('1 giờ')) return IMG_THUMB_LOTUS;
  if (t.includes('ratnatrayaya') || t.includes('10 phút')) return IMG_THUMB_RIVER;
  if (t.includes('lục tự') || t.includes('om mani')) return IMG_THUMB_FOREST;
  if (t.includes('bát nhã')) return IMG_THUMB_BUDDHA;
  if (t.includes('a di đà') || t.includes('niệm phật')) return IMG_THUMB_LOTUS_PINK;
  if (t.includes('dược sư')) return IMG_THUMB_STONES;
  return LOCAL_THUMBS[idx % LOCAL_THUMBS.length];
}

function matchMusicCategory(tr: MusicTrack, cat: 'all' | 'than_chu' | 'tung_niem' | 'nhac_thien'): boolean {
  if (cat === 'all') return true;
  if (tr.category_tag === cat) return true;
  const g = `${tr.group} ${tr.title}`.toLowerCase();
  if (cat === 'than_chu') return g.includes('chú') || g.includes('mani') || g.includes('ratnatrayaya') || g.includes('tara');
  if (cat === 'tung_niem') return g.includes('tụng') || g.includes('kinh') || g.includes('niệm phật') || g.includes('a di đà');
  if (cat === 'nhac_thien') return g.includes('thiền') || g.includes('cổ tranh') || g.includes('tiêu trúc') || g.includes('suối');
  return true;
}

export default function App() {
  // 5 Primary Tabs matching the mockup: 'home' | 'library' | 'music' | 'practice' | 'profile'
  const [tab, setTab] = useState<'home' | 'library' | 'music' | 'practice' | 'profile'>('home');
  const [tracks, setTracks] = useState<MusicTrack[]>(FALLBACK_TRACKS);
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(true);

  // Audio player state
  const [currentTrack, setCurrentTrack] = useState<MusicTrack>(FALLBACK_TRACKS[0]);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string>(FALLBACK_TRACKS[0].audio_url);
  const [activeAudioTitle, setActiveAudioTitle] = useState<string>(FALLBACK_TRACKS[0].title);
  const [activeAudioSub, setActiveAudioSub] = useState<string>(FALLBACK_TRACKS[0].subtitle || '432Hz · Tịnh Tâm · An Lạc');
  const [activeThumb, setActiveThumb] = useState<any>(IMG_THUMB_LOTUS);
  const [loopList, setLoopList] = useState<boolean>(true);
  const [sleepMinutes, setSleepMinutes] = useState<number>(0);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number>(0);

  // Music page filter & search
  const [musicCat, setMusicCat] = useState<'all' | 'than_chu' | 'tung_niem' | 'nhac_thien'>('all');
  const [musicSearchOpen, setMusicSearchOpen] = useState<boolean>(false);
  const [musicSearchQuery, setMusicSearchQuery] = useState<string>('');

  // Library / Books & Reader state
  const [bookSearch, setBookSearch] = useState<string>('');
  const [bookFilter, setBookFilter] = useState<'all' | 'truyen' | 'kinh' | 'audio'>('all');
  const [openBook, setOpenBook] = useState<{ id: number; title: string; author: string; summary: string } | null>(null);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0);
  const [loadingBook, setLoadingBook] = useState<boolean>(false);
  const [readerFontSize, setReaderFontSize] = useState<number>(20);

  // 108 Mala Beads & Wooden Fish Chanting state
  const [selectedMantraIdx, setSelectedMantraIdx] = useState<number>(0);
  const [beadCount, setBeadCount] = useState<number>(0);
  const [malaRounds, setMalaRounds] = useState<number>(0);
  const [lifetimeChants, setLifetimeChants] = useState<number>(0);
  const [autoChant, setAutoChant] = useState<boolean>(false);

  // Modals (Fasting Calendar & Track Actions)
  const [fastingModalVisible, setFastingModalVisible] = useState<boolean>(false);

  // Daily Dharma Quote (Default to Kệ 183 as shown on Home mockup)
  const [quoteIdx, setQuoteIdx] = useState<number>(0);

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
        if (savedFont) setReaderFontSize(parseInt(savedFont, 10) || 20);
      } catch {}
    })();
  }, []);

  // Fetch live catalog from https://nghephat.com/api/mobile-catalog and merge with local artwork
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch('https://nghephat.com/api/mobile-catalog');
        const data = await res.json();
        if (mounted && data && data.ok) {
          if (Array.isArray(data.music) && data.music.length > 0) {
            const enriched: MusicTrack[] = data.music.map((m: MusicTrack, i: number) => ({
              ...m,
              local_thumb: getThumbForTrack(m, i),
            }));
            setTracks(enriched);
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
          playTrack(tracks[nextIdx], nextIdx);
        } else if (loopList && tracks.length > 0) {
          playTrack(tracks[0], 0);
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

  // Auto-chant interval (every 2.4 seconds)
  useEffect(() => {
    if (!autoChant) return;
    const iv = setInterval(() => {
      tapWoodenFish();
    }, 2400);
    return () => clearInterval(iv);
  }, [autoChant, beadCount, malaRounds, lifetimeChants]);

  const playTrack = useCallback(
    (tr: MusicTrack, idx: number = 0) => {
      Haptics.selectionAsync().catch(() => {});
      const thumb = getThumbForTrack(tr, idx);
      setCurrentTrack(tr);
      setActiveAudioTitle(tr.title);
      setActiveAudioSub(tr.subtitle || '432Hz · Tịnh Tâm · An Lạc');
      setActiveThumb(thumb);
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
        }, 240);
      }
    },
    [activeAudioUrl, status.playing, player]
  );

  const playPrevTrack = () => {
    Haptics.selectionAsync().catch(() => {});
    const idx = tracks.findIndex((t) => t.audio_url === activeAudioUrl);
    const prevIdx = idx > 0 ? idx - 1 : tracks.length - 1;
    if (tracks[prevIdx]) playTrack(tracks[prevIdx], prevIdx);
  };

  const playNextTrack = () => {
    Haptics.selectionAsync().catch(() => {});
    const idx = tracks.findIndex((t) => t.audio_url === activeAudioUrl);
    const nextIdx = (idx + 1) % tracks.length;
    if (tracks[nextIdx]) playTrack(tracks[nextIdx], nextIdx);
  };

  const playCustomAudio = useCallback(
    (url: string, title: string, sub: string) => {
      if (!url) return;
      Haptics.selectionAsync().catch(() => {});
      setActiveAudioTitle(title);
      setActiveAudioSub(sub);
      setActiveThumb(IMG_THUMB_BUDDHA);
      if (activeAudioUrl === url) {
        if (status.playing) player.pause();
        else player.play();
      } else {
        setActiveAudioUrl(url);
        setTimeout(() => {
          try {
            player.play();
          } catch {}
        }, 240);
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

  const shareTrack = (tr: MusicTrack) => {
    Haptics.selectionAsync().catch(() => {});
    Share.share({
      message: `🪷 Mời bạn nghe "${tr.title}" (${formatDuration(tr.seconds)}) thanh tịnh trên Nghe Phật:\nhttps://nghephat.com/thien-khuc`,
    }).catch(() => {});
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

  // Filtered tracks for Music page
  const filteredTracks = tracks.filter((tr) => {
    if (!matchMusicCategory(tr, musicCat)) return false;
    if (musicSearchQuery.trim()) {
      const q = musicSearchQuery.toLowerCase().trim();
      return tr.title.toLowerCase().includes(q) || (tr.description || '').toLowerCase().includes(q);
    }
    return true;
  });

  // Filtered books for Library page
  const filteredBooks = books.filter((b) => {
    if (
      bookFilter === 'truyen' &&
      !b.category.toLowerCase().includes('truyện') &&
      !b.title.toLowerCase().includes('truyện') &&
      !b.title.toLowerCase().includes('sự tích')
    ) {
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

  // Compute live playback progress
  const currentSec = status.currentTime ? Math.floor(status.currentTime) : 0;
  const totalSec =
    status.duration && status.duration > 0
      ? Math.floor(status.duration)
      : currentTrack?.seconds || 3660;
  const progressRatio = totalSec > 0 ? Math.min(1, Math.max(0.04, currentSec / totalSec)) : 0.2;

  const topPad = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 28) + 8 : 50;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <StatusBar style="light" />

      {/* ===================================================================== */}
      {/* SCREEN 1: TRANG CHỦ (HOME DASHBOARD — EXACT MATCH TO MOCKUP 2)        */}
      {/* ===================================================================== */}
      {tab === 'home' && (
        <ScrollView contentContainerStyle={styles.homeScroll} showsVerticalScrollIndicator={false}>
          {/* Top Brand Header */}
          <View style={styles.homeHeader}>
            <View style={styles.homeBrandLeft}>
              <View style={styles.avatarRing}>
                <Image source={IMG_LOTUS_AVATAR} style={styles.avatarImg} />
              </View>
              <View>
                <Text style={styles.homeBrandTitle}>Nghe Phật</Text>
                <Text style={styles.homeBrandSub}>Kinh điển · Thiền khúc · Truyện Phật</Text>
              </View>
            </View>
            <View style={styles.homeHeaderBtns}>
              <TouchableOpacity
                style={styles.circleIconBtn}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setTab('music');
                  setMusicSearchOpen(true);
                }}
              >
                <Ionicons name="search" size={20} color="#e7f3ec" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.circleIconBtn}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setTab('profile');
                }}
              >
                <Ionicons name="settings-outline" size={20} color="#e7f3ec" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Hero "Đang nghe" Lotus Pond Banner Card */}
          <View style={styles.heroCardWrap}>
            <ImageBackground
              source={IMG_HERO_LOTUS_POND}
              style={styles.heroBg}
              imageStyle={styles.heroBgImage}
            >
              <View style={styles.heroOverlay}>
                <View style={styles.nowPlayingPill}>
                  <Text style={styles.nowPlayingPillText}>
                    {status.playing ? 'Đang nghe' : 'Thiền khúc nổi bật'}
                  </Text>
                </View>

                <Text style={styles.heroSerifTitle} numberOfLines={2}>
                  {activeAudioTitle.includes('&')
                    ? activeAudioTitle.replace(' (Bản Dài 1 Giờ — Tâm Bình Bách Bệnh Tiêu)', '')
                    : 'Chú Đại Bi\nPhạn Ngữ & Thiền Khúc'}
                </Text>
                <Text style={styles.heroSubtitleText}>{activeAudioSub}</Text>

                {/* Gold Play/Pause + Time + Progress Bar + 3-Dots */}
                <View style={styles.heroPlayerRow}>
                  <TouchableOpacity
                    style={styles.heroGoldPlayBtn}
                    onPress={() => playTrack(currentTrack, 0)}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name={status.playing ? 'pause' : 'play'}
                      size={22}
                      color="#132a1f"
                    />
                  </TouchableOpacity>

                  <View style={styles.heroProgressWrap}>
                    <Text style={styles.heroTimeText}>
                      {formatDuration(currentSec)} / {formatDuration(totalSec)}
                    </Text>
                    <View style={styles.heroSliderTrack}>
                      <View
                        style={[
                          styles.heroSliderFill,
                          { width: `${Math.round(progressRatio * 100)}%` },
                        ]}
                      />
                      <View
                        style={[
                          styles.heroSliderThumb,
                          { left: `${Math.min(94, Math.max(2, Math.round(progressRatio * 100)))}%` },
                        ]}
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.heroMoreBtn}
                    onPress={() => shareTrack(currentTrack)}
                  >
                    <Ionicons name="ellipsis-vertical" size={18} color="#eef6f0" />
                  </TouchableOpacity>
                </View>
              </View>
            </ImageBackground>
          </View>

          {/* 4 Square Category Action Tiles (Thiền khúc highlighted in warm gold) */}
          <View style={styles.quickGridRow}>
            <TouchableOpacity
              style={[styles.quickTile, styles.quickTileGold]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setTab('music');
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="headset-outline" size={28} color="#162c21" />
              <Text style={styles.quickTileTextDark}>Thiền khúc</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickTile}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setBookFilter('kinh');
                setTab('library');
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="book-outline" size={27} color="#e5f2ea" />
              <Text style={styles.quickTileTextLight}>Kinh điển</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickTile}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setBookFilter('truyen');
                setTab('library');
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="layers-outline" size={27} color="#e5f2ea" />
              <Text style={styles.quickTileTextLight}>Truyện Phật</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickTile}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setTab('practice');
              }}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons name="necklace" size={27} color="#f3d47c" />
              <Text style={styles.quickTileTextLight}>Tụng niệm{'\n'}108</Text>
            </TouchableOpacity>
          </View>

          {/* Dharma Quote Card ("Không làm mọi điều ác...") */}
          <TouchableOpacity
            style={styles.homeQuoteCard}
            activeOpacity={0.9}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setQuoteIdx((quoteIdx + 1) % DHARMA_QUOTES.length);
            }}
          >
            <View style={styles.quoteRow}>
              <Text style={styles.bigQuoteMark}>“</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.homeQuoteVerse}>
                  “{DHARMA_QUOTES[quoteIdx].verse}”
                </Text>
                <Text style={styles.homeQuoteSource}>
                  — {DHARMA_QUOTES[quoteIdx].source}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* "Nghe tiếp" Horizontal 3-Column Section */}
          <View style={styles.listenNextCard}>
            <View style={styles.listenNextHeader}>
              <View style={styles.listenNextTitleRow}>
                <View style={styles.smallGoldPlayCircle}>
                  <Ionicons name="play" size={12} color="#152b20" />
                </View>
                <Text style={styles.listenNextHeading}>Nghe tiếp</Text>
              </View>
              <TouchableOpacity
                style={styles.seeAllBtn}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setTab('music');
                }}
              >
                <Text style={styles.seeAllText}>Xem tất cả</Text>
                <Ionicons name="chevron-forward" size={15} color="#c8ddd1" />
              </TouchableOpacity>
            </View>

            <View style={styles.listenNextRow}>
              {[
                {
                  track: tracks[0] || FALLBACK_TRACKS[0],
                  shortTitle: 'Chú Đại Bi\nPhạn Ngữ',
                  thumb: IMG_THUMB_LOTUS,
                  dur: '61:00',
                },
                {
                  track: tracks[1] || FALLBACK_TRACKS[1],
                  shortTitle: 'Namo\nRatnatrayaya',
                  thumb: IMG_THUMB_CANDLE,
                  dur: '9:54',
                },
                {
                  track: tracks[2] || FALLBACK_TRACKS[2],
                  shortTitle: 'Lục Tự Đại Minh\nChân Ngôn',
                  thumb: IMG_THUMB_FOREST,
                  dur: '9:00',
                },
              ].map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.listenNextItem}
                  onPress={() => playTrack(item.track, idx)}
                  activeOpacity={0.85}
                >
                  <View style={styles.listenNextThumbWrap}>
                    <Image source={item.thumb} style={styles.listenNextThumb} />
                    <View style={styles.durationBadge}>
                      <Text style={styles.durationBadgeText}>{item.dur}</Text>
                    </View>
                  </View>
                  <Text style={styles.listenNextItemTitle} numberOfLines={2}>
                    {item.shortTitle}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Bottom 2 Utility Cards: Lịch Trai Giới & Hẹn giờ ngủ */}
          <View style={styles.utilityRow}>
            <TouchableOpacity
              style={styles.utilityCard}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setFastingModalVisible(true);
              }}
              activeOpacity={0.85}
            >
              <View style={styles.utilityIconBox}>
                <Ionicons name="calendar" size={24} color="#f5d47a" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.utilityCardTitle}>Lịch Trai Giới{'\n'}&amp; Ngày Chay</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#9ab6a7" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.utilityCard}
              onPress={cycleSleepTimer}
              activeOpacity={0.85}
            >
              <View style={styles.utilityIconBox}>
                <Ionicons name="moon" size={24} color="#f5d47a" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.utilityCardTitle}>Hẹn giờ ngủ</Text>
                <Text style={styles.utilityCardSub}>
                  {sleepRemainingSec > 0
                    ? `Tắt sau ${formatDuration(sleepRemainingSec)}`
                    : 'Tự động dừng'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#9ab6a7" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* ===================================================================== */}
      {/* SCREEN 2: THIỀN KHÚC (MUSIC LIST — EXACT MATCH TO MOCKUP 1)           */}
      {/* ===================================================================== */}
      {tab === 'music' && (
        <View style={{ flex: 1 }}>
          {/* Top Navigation Bar: < | Thiền khúc | Search | Filter */}
          <View style={styles.pageTopBar}>
            <View style={styles.pageTopLeft}>
              <TouchableOpacity
                style={styles.backArrowBtn}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setTab('home');
                }}
              >
                <Ionicons name="chevron-back" size={24} color="#eef7f2" />
              </TouchableOpacity>
              <Text style={styles.pageTopTitle}>Thiền khúc</Text>
            </View>
            <View style={styles.pageTopRight}>
              <TouchableOpacity
                style={styles.topIconSimple}
                onPress={() => setMusicSearchOpen(!musicSearchOpen)}
              >
                <Ionicons name="search" size={22} color="#e7f3ec" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.circleFilterBtn}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  const order: Array<'all' | 'than_chu' | 'tung_niem' | 'nhac_thien'> = [
                    'all',
                    'than_chu',
                    'tung_niem',
                    'nhac_thien',
                  ];
                  setMusicCat(order[(order.indexOf(musicCat) + 1) % order.length]);
                }}
              >
                <Feather name="filter" size={18} color="#e7f3ec" />
              </TouchableOpacity>
            </View>
          </View>

          {musicSearchOpen && (
            <View style={styles.inlineSearchWrap}>
              <Ionicons name="search" size={18} color="#8fa89b" />
              <TextInput
                style={styles.inlineSearchInput}
                placeholder="Tìm Chú Đại Bi, Lục Tự Đại Minh, Bát Nhã, Dược Sư..."
                placeholderTextColor="#7a9487"
                value={musicSearchQuery}
                onChangeText={setMusicSearchQuery}
                autoFocus
              />
              {musicSearchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setMusicSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color="#8fa89b" />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Filter Pills Row: Tất cả (108) | Thần chú | Tụng niệm | Nhạc thiền */}
          <View style={styles.pillsRowWrap}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsScrollContent}>
              {[
                { key: 'all', label: `Tất cả (${tracks.length >= 16 ? '108' : tracks.length})` },
                { key: 'than_chu', label: 'Thần chú' },
                { key: 'tung_niem', label: 'Tụng niệm' },
                { key: 'nhac_thien', label: 'Nhạc thiền' },
              ].map((p) => {
                const active = musicCat === p.key;
                return (
                  <TouchableOpacity
                    key={p.key}
                    style={[styles.filterPill, active && styles.filterPillGold]}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setMusicCat(p.key as any);
                    }}
                  >
                    <Text style={[styles.filterPillText, active && styles.filterPillTextGold]}>
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Track Cards List (Active track highlighted in warm cream #F5E8C7!) */}
          <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
            {filteredTracks.map((tr, idx) => {
              const isCurrent = activeAudioUrl === tr.audio_url;
              const isPlaying = isCurrent && status.playing;
              const thumb = getThumbForTrack(tr, idx);

              if (isCurrent) {
                // ACTIVE CREAM CARD (Exact match to Mockup 1 top item)
                return (
                  <TouchableOpacity
                    key={tr.id}
                    style={styles.trackCardCream}
                    onPress={() => playTrack(tr, idx)}
                    activeOpacity={0.9}
                  >
                    <View style={styles.creamPlayCircle}>
                      <Ionicons
                        name={isPlaying ? 'pause' : 'play'}
                        size={20}
                        color="#f5e8c7"
                      />
                    </View>

                    <Image source={thumb} style={styles.trackThumbCream} />

                    <View style={styles.trackInfoCream}>
                      <Text style={styles.trackTitleCream} numberOfLines={2}>
                        {tr.title.replace(' (Bản Dài 1 Giờ — Tâm Bình Bách Bệnh Tiêu)', '')}
                      </Text>
                      <Text style={styles.trackTimeCream}>
                        {formatDuration(currentSec)} / {formatDuration(totalSec)}
                      </Text>
                      <View style={styles.creamProgressTrack}>
                        <View
                          style={[
                            styles.creamProgressFill,
                            { width: `${Math.round(progressRatio * 100)}%` },
                          ]}
                        />
                        <View
                          style={[
                            styles.creamProgressDot,
                            { left: `${Math.min(93, Math.max(2, Math.round(progressRatio * 100)))}%` },
                          ]}
                        />
                      </View>
                    </View>

                    <TouchableOpacity
                      style={styles.cardMoreBtn}
                      onPress={() => shareTrack(tr)}
                    >
                      <Ionicons name="ellipsis-vertical" size={18} color="#283618" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                );
              }

              // INACTIVE DARK EMERALD CARD (Exact match to Mockup 1 rows 2..6)
              return (
                <TouchableOpacity
                  key={tr.id}
                  style={styles.trackCardEmerald}
                  onPress={() => playTrack(tr, idx)}
                  activeOpacity={0.85}
                >
                  <View style={styles.emeraldPlayCircle}>
                    <Ionicons name="play" size={18} color="#e7f3ec" style={{ marginLeft: 2 }} />
                  </View>

                  <Image source={thumb} style={styles.trackThumbEmerald} />

                  <View style={styles.trackInfoEmerald}>
                    <Text style={styles.trackTitleEmerald} numberOfLines={2}>
                      {tr.title}
                    </Text>
                    <Text style={styles.trackDurEmerald}>{formatDuration(tr.seconds)}</Text>
                  </View>

                  <TouchableOpacity
                    style={styles.cardMoreBtn}
                    onPress={() => shareTrack(tr)}
                  >
                    <Ionicons name="ellipsis-vertical" size={18} color="#bdd3c7" />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* ===================================================================== */}
      {/* SCREEN 3: THƯ VIỆN (KINH ĐIỂN & TRUYỆN PHẬT + CHỮ TO READER)          */}
      {/* ===================================================================== */}
      {tab === 'library' && !openBook && (
        <View style={{ flex: 1 }}>
          <View style={styles.pageTopBar}>
            <View style={styles.pageTopLeft}>
              <TouchableOpacity
                style={styles.backArrowBtn}
                onPress={() => setTab('home')}
              >
                <Ionicons name="chevron-back" size={24} color="#eef7f2" />
              </TouchableOpacity>
              <Text style={styles.pageTopTitle}>Thư viện Kinh &amp; Truyện</Text>
            </View>
          </View>

          <View style={styles.inlineSearchWrap}>
            <Ionicons name="search" size={18} color="#8fa89b" />
            <TextInput
              style={styles.inlineSearchInput}
              placeholder="Tìm Kinh Pháp Cú, Địa Tạng, Truyện Nhân Quả..."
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

          <View style={styles.pillsRowWrap}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsScrollContent}>
              {[
                { key: 'all', label: `Tất cả (${books.length || 8})` },
                { key: 'kinh', label: 'Kinh điển' },
                { key: 'truyen', label: 'Truyện Phật' },
                { key: 'audio', label: 'Có giọng đọc' },
              ].map((f) => {
                const active = bookFilter === f.key;
                return (
                  <TouchableOpacity
                    key={f.key}
                    style={[styles.filterPill, active && styles.filterPillGold]}
                    onPress={() => setBookFilter(f.key as any)}
                  >
                    <Text style={[styles.filterPillText, active && styles.filterPillTextGold]}>
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {loadingCatalog && books.length === 0 ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color="#f5d47a" />
              <Text style={styles.mutedText}>Đang tải thư viện Kinh Điển &amp; Truyện Phật...</Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
              {filteredBooks.map((b, idx) => (
                <TouchableOpacity
                  key={b.id}
                  style={styles.trackCardEmerald}
                  onPress={() => openBookReader(b)}
                  activeOpacity={0.85}
                >
                  <Image
                    source={LOCAL_THUMBS[(idx + 3) % LOCAL_THUMBS.length]}
                    style={styles.trackThumbEmerald}
                  />
                  <View style={styles.trackInfoEmerald}>
                    <Text style={styles.bookCategoryTag}>
                      {b.category} · {b.chapter_count} chương
                    </Text>
                    <Text style={styles.trackTitleEmerald} numberOfLines={2}>
                      {b.title}
                    </Text>
                    <Text style={styles.trackDurEmerald} numberOfLines={1}>
                      {b.author}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#f5d47a" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      {/* BOOK READER VIEW */}
      {tab === 'library' && openBook && (
        <View style={{ flex: 1 }}>
          <View style={styles.pageTopBar}>
            <TouchableOpacity style={styles.pageTopLeft} onPress={() => setOpenBook(null)}>
              <Ionicons name="chevron-back" size={24} color="#f5d47a" />
              <Text style={[styles.pageTopTitle, { fontSize: 18 }]}>Quay lại Thư viện</Text>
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
              <ActivityIndicator size="large" color="#f5d47a" />
              <Text style={styles.mutedText}>Đang mở kinh văn...</Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.readerBookTitle}>{openBook.title}</Text>
              <Text style={styles.readerBookAuthor}>{openBook.author}</Text>

              {chapters.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
                  {chapters.map((ch, idx) => (
                    <TouchableOpacity
                      key={ch.id}
                      style={[styles.filterPill, activeChapterIdx === idx && styles.filterPillGold]}
                      onPress={() => setActiveChapterIdx(idx)}
                    >
                      <Text
                        style={[
                          styles.filterPillText,
                          activeChapterIdx === idx && styles.filterPillTextGold,
                        ]}
                      >
                        {ch.position}. {ch.title.slice(0, 26)}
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
                        color="#152b20"
                      />
                      <Text style={styles.listenChapterBtnText}>
                        {activeAudioUrl === chapters[activeChapterIdx].audio_url && status.playing
                          ? 'Đang phát giọng đọc chương này'
                          : 'Nghe giọng đọc chương này'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <Text
                    style={[
                      styles.readerParagraph,
                      { fontSize: readerFontSize, lineHeight: readerFontSize * 1.68 },
                    ]}
                  >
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
                <Text style={styles.mutedText}>Đang cập nhật nội dung chương.</Text>
              )}
            </ScrollView>
          )}
        </View>
      )}

      {/* ===================================================================== */}
      {/* SCREEN 4: TU TẬP (TRÀNG HẠT 108 & MÕ GỖ TỊNH TÂM)                     */}
      {/* ===================================================================== */}
      {tab === 'practice' && (
        <View style={{ flex: 1 }}>
          <View style={styles.pageTopBar}>
            <View style={styles.pageTopLeft}>
              <TouchableOpacity style={styles.backArrowBtn} onPress={() => setTab('home')}>
                <Ionicons name="chevron-back" size={24} color="#eef7f2" />
              </TouchableOpacity>
              <Text style={styles.pageTopTitle}>Tu tập &amp; Tụng niệm 108</Text>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.chantCard}>
              <Text style={styles.chantEyebrow}>TRÀNG HẠT 108 &amp; MÕ GỖ CHÁNH NIỆM</Text>
              <Text style={styles.chantMantraTitle}>{CHANT_MANTRAS[selectedMantraIdx]}</Text>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
                {CHANT_MANTRAS.map((m, idx) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.filterPill, selectedMantraIdx === idx && styles.filterPillGold]}
                    onPress={() => setSelectedMantraIdx(idx)}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        selectedMantraIdx === idx && styles.filterPillTextGold,
                      ]}
                    >
                      {m}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{beadCount} / 108</Text>
                  <Text style={styles.statLabel}>Chuỗi hiện tại</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{malaRounds}</Text>
                  <Text style={styles.statLabel}>Tràng hoàn mãn</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{lifetimeChants}</Text>
                  <Text style={styles.statLabel}>Tổng tích lũy</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.woodenFishBtn}
                onPress={tapWoodenFish}
                activeOpacity={0.78}
              >
                <MaterialCommunityIcons name="necklace" size={58} color="#f5d47a" />
                <Text style={styles.woodenFishText}>CHẠM ĐỂ GÕ MÕ &amp; LẦN HẠT</Text>
                <Text style={styles.woodenFishSub}>Mỗi nhịp chạm là một niệm lành tỉnh thức</Text>
              </TouchableOpacity>

              <View style={styles.chantBottomRow}>
                <TouchableOpacity
                  style={[styles.filterPill, autoChant && styles.filterPillGold]}
                  onPress={() => setAutoChant(!autoChant)}
                >
                  <Text style={[styles.filterPillText, autoChant && styles.filterPillTextGold]}>
                    {autoChant ? '⏱ Đang tự gõ nhịp 2.4s' : '⏱ Tự động gõ theo nhịp thở'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.resetBeadBtn}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setBeadCount(0);
                  }}
                >
                  <Text style={styles.resetBeadText}>Đặt lại</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      )}

      {/* ===================================================================== */}
      {/* SCREEN 5: CÁ NHÂN (CÔNG ĐỨC, HẸN GIỜ NGỦ, LỊCH CHAY & LIÊN KẾT)       */}
      {/* ===================================================================== */}
      {tab === 'profile' && (
        <View style={{ flex: 1 }}>
          <View style={styles.pageTopBar}>
            <View style={styles.pageTopLeft}>
              <TouchableOpacity style={styles.backArrowBtn} onPress={() => setTab('home')}>
                <Ionicons name="chevron-back" size={24} color="#eef7f2" />
              </TouchableOpacity>
              <Text style={styles.pageTopTitle}>Cá nhân &amp; Tiện ích</Text>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
            {/* User Merit Card */}
            <View style={styles.profileHeaderCard}>
              <View style={styles.avatarRing}>
                <Image source={IMG_LOTUS_AVATAR} style={styles.avatarImg} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.profileName}>Phật Tử An Lạc</Text>
                <Text style={styles.profileSub}>
                  Đã trì niệm {lifetimeChants} biến · {malaRounds} tràng 108 hạt
                </Text>
              </View>
            </View>

            {/* Quick settings rows */}
            <TouchableOpacity style={styles.trackCardEmerald} onPress={cycleSleepTimer}>
              <View style={styles.utilityIconBox}>
                <Ionicons name="moon" size={22} color="#f5d47a" />
              </View>
              <View style={[styles.trackInfoEmerald, { marginLeft: 12 }]}>
                <Text style={styles.trackTitleEmerald}>Hẹn giờ ngủ tự động</Text>
                <Text style={styles.trackDurEmerald}>
                  {sleepRemainingSec > 0
                    ? `Đang bật: Tự tắt nhạc sau ${formatDuration(sleepRemainingSec)}`
                    : 'Chạm để đặt 15p · 30p · 45p · 60p · 90p'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#9ab6a7" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.trackCardEmerald}
              onPress={() => setFastingModalVisible(true)}
            >
              <View style={styles.utilityIconBox}>
                <Ionicons name="calendar" size={22} color="#f5d47a" />
              </View>
              <View style={[styles.trackInfoEmerald, { marginLeft: 12 }]}>
                <Text style={styles.trackTitleEmerald}>Lịch Trai Giới &amp; Ngày Chay Âm Lịch</Text>
                <Text style={styles.trackDurEmerald}>Nhị trai, Tứ trai, Lục trai &amp; Thập trai</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#9ab6a7" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.trackCardEmerald}
              onPress={() => Linking.openURL('https://nghephat.com')}
            >
              <View style={styles.utilityIconBox}>
                <Ionicons name="globe-outline" size={22} color="#f5d47a" />
              </View>
              <View style={[styles.trackInfoEmerald, { marginLeft: 12 }]}>
                <Text style={styles.trackTitleEmerald}>Thư Viện Web NghePhat.com</Text>
                <Text style={styles.trackDurEmerald}>Đồng bộ Kinh điển, Thiền khúc &amp; Video</Text>
              </View>
              <Ionicons name="open-outline" size={20} color="#9ab6a7" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.trackCardEmerald}
              onPress={() => Linking.openURL('https://www.youtube.com/@nghephat.official')}
            >
              <View style={styles.utilityIconBox}>
                <Ionicons name="logo-youtube" size={22} color="#ff6b6b" />
              </View>
              <View style={[styles.trackInfoEmerald, { marginLeft: 12 }]}>
                <Text style={styles.trackTitleEmerald}>Kênh YouTube Nghe Phật Chính Thức</Text>
                <Text style={styles.trackDurEmerald}>@nghephat.official</Text>
              </View>
              <Ionicons name="open-outline" size={20} color="#9ab6a7" />
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      {/* ===================================================================== */}
      {/* FLOATING MINI PLAYER BAR (Shown on Thiền khúc / Thư viện / Tu tập)    */}
      {/* EXACT MATCH TO MOCKUP 1 FLOATING ROUNDED PLAYER                       */}
      {/* ===================================================================== */}
      {tab !== 'home' && (
        <View style={styles.floatingMiniPlayer}>
          <Image source={activeThumb} style={styles.miniThumb} />

          <View style={styles.miniCenterInfo}>
            <Text style={styles.miniTrackTitle} numberOfLines={1}>
              {activeAudioTitle}
            </Text>
            <Text style={styles.miniTrackTime}>
              {formatDuration(currentSec)} / {formatDuration(totalSec)}
            </Text>
            <View style={styles.miniProgressTrack}>
              <View
                style={[
                  styles.miniProgressFill,
                  { width: `${Math.round(progressRatio * 100)}%` },
                ]}
              />
              <View
                style={[
                  styles.miniProgressDot,
                  { left: `${Math.min(93, Math.max(2, Math.round(progressRatio * 100)))}%` },
                ]}
              />
            </View>
          </View>

          <View style={styles.miniControlsRow}>
            <TouchableOpacity style={styles.miniSkipBtn} onPress={playPrevTrack}>
              <Ionicons name="play-skip-back" size={16} color="#e7f3ec" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.miniGoldPlayBtn}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                if (status.playing) player.pause();
                else player.play();
              }}
            >
              <Ionicons
                name={status.playing ? 'pause' : 'play'}
                size={20}
                color="#142b20"
              />
            </TouchableOpacity>

            <TouchableOpacity style={styles.miniSkipBtn} onPress={playNextTrack}>
              <Ionicons name="play-skip-forward" size={16} color="#e7f3ec" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ===================================================================== */}
      {/* BOTTOM NAVIGATION BAR (5 TABS MATCHING MOCKUPS 1 & 2)                 */}
      {/* ===================================================================== */}
      <View style={styles.bottomNav}>
        {[
          { key: 'home', label: 'Trang chủ', iconType: 'ion', icon: 'home-outline', activeIcon: 'home' },
          { key: 'library', label: 'Thư viện', iconType: 'ion', icon: 'book-outline', activeIcon: 'book' },
          { key: 'music', label: 'Thiền khúc', iconType: 'mci', icon: 'flower-tulip-outline', activeIcon: 'flower' },
          { key: 'practice', label: 'Tu tập', iconType: 'mci', icon: 'meditation', activeIcon: 'meditation' },
          { key: 'profile', label: 'Cá nhân', iconType: 'ion', icon: 'person-outline', activeIcon: 'person' },
        ].map((item) => {
          const active = tab === item.key;
          const color = active ? '#f5d47a' : '#b7cfc2';
          return (
            <TouchableOpacity
              key={item.key}
              style={styles.navTab}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setTab(item.key as any);
              }}
              activeOpacity={0.8}
            >
              {item.iconType === 'mci' ? (
                <MaterialCommunityIcons
                  name={(active ? item.activeIcon : item.icon) as any}
                  size={24}
                  color={color}
                />
              ) : (
                <Ionicons
                  name={(active ? item.activeIcon : item.icon) as any}
                  size={22}
                  color={color}
                />
              )}
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ===================================================================== */}
      {/* MODAL: LỊCH TRAI GIỚI & NGÀY CHAY TRONG THÁNG ÂM LỊCH                 */}
      {/* ===================================================================== */}
      <Modal
        visible={fastingModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFastingModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🌙 Lịch Trai Giới &amp; Ngày Chay</Text>
              <TouchableOpacity onPress={() => setFastingModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color="#f5d47a" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalBodyText}>
              • <Text style={{ color: '#f5d47a', fontWeight: '700' }}>Nhị trai (2 ngày/tháng):</Text> Mùng 1 và Ngày Rằm (15 Âm lịch){'\n\n'}
              • <Text style={{ color: '#f5d47a', fontWeight: '700' }}>Tứ trai (4 ngày/tháng):</Text> Mùng 1, 14, 15 và 30 (hoặc 29 tháng thiếu){'\n\n'}
              • <Text style={{ color: '#f5d47a', fontWeight: '700' }}>Lục trai (6 ngày/tháng):</Text> Mùng 8, 14, 15, 23, 29, 30 Âm lịch{'\n\n'}
              • <Text style={{ color: '#f5d47a', fontWeight: '700' }}>Thập trai (10 ngày/tháng):</Text> Mùng 1, 8, 14, 15, 18, 23, 24, 28, 29, 30 Âm lịch
            </Text>
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setFastingModalVisible(false)}
            >
              <Text style={styles.modalCloseBtnText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const SERIF_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'serif',
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f281d',
  },

  // --- HOME SCREEN STYLES ---
  homeScroll: {
    paddingHorizontal: 14,
    paddingBottom: 24,
  },
  homeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    marginTop: 4,
  },
  homeBrandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  avatarRing: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#d9be6b',
    overflow: 'hidden',
    backgroundColor: '#173829',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  homeBrandTitle: {
    color: '#ffffff',
    fontSize: 25,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    letterSpacing: 0.3,
  },
  homeBrandSub: {
    color: '#c8ddd1',
    fontSize: 12.5,
    marginTop: 1,
  },
  homeHeaderBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  circleIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#193d2d',
    borderWidth: 1,
    borderColor: '#37614d',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Hero "Đang nghe" Lotus Banner
  heroCardWrap: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#3d6954',
    marginBottom: 14,
    backgroundColor: '#173a2b',
  },
  heroBg: {
    width: '100%',
    minHeight: 184,
  },
  heroBgImage: {
    borderRadius: 20,
    resizeMode: 'cover',
  },
  heroOverlay: {
    padding: 16,
    justifyContent: 'space-between',
  },
  nowPlayingPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(26, 66, 48, 0.88)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#487a61',
    marginBottom: 8,
  },
  nowPlayingPillText: {
    color: '#d8ece0',
    fontSize: 11.5,
    fontWeight: '600',
  },
  heroSerifTitle: {
    color: '#ffffff',
    fontSize: 21,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    lineHeight: 27,
    maxWidth: '68%',
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  heroSubtitleText: {
    color: '#d4e8dc',
    fontSize: 12.5,
    marginTop: 4,
    marginBottom: 12,
  },
  heroPlayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 2,
  },
  heroGoldPlayBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f5d47a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroProgressWrap: {
    flex: 1,
  },
  heroTimeText: {
    color: '#e5f2ea',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  heroSliderTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
    position: 'relative',
    justifyContent: 'center',
  },
  heroSliderFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#f5d47a',
  },
  heroSliderThumb: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#f5d47a',
    position: 'absolute',
    top: -4,
  },
  heroMoreBtn: {
    padding: 6,
  },

  // 4 Quick Category Tiles
  quickGridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 9,
    marginBottom: 14,
  },
  quickTile: {
    flex: 1,
    minHeight: 92,
    borderRadius: 16,
    backgroundColor: '#173b2b',
    borderWidth: 1,
    borderColor: '#315a47',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    gap: 7,
  },
  quickTileGold: {
    backgroundColor: '#f5d782',
    borderColor: '#f5d782',
  },
  quickTileTextDark: {
    color: '#162c21',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  quickTileTextLight: {
    color: '#eef6f1',
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 16,
  },

  // Dharma Quote Card on Home
  homeQuoteCard: {
    backgroundColor: '#173b2b',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#315a47',
    marginBottom: 14,
  },
  quoteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bigQuoteMark: {
    color: '#f5d47a',
    fontSize: 38,
    fontWeight: '800',
    fontFamily: SERIF_FONT,
    lineHeight: 38,
    marginRight: 10,
    marginTop: -2,
  },
  homeQuoteVerse: {
    color: '#eef7f2',
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 21,
  },
  homeQuoteSource: {
    color: '#f5d47a',
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 6,
    textAlign: 'center',
  },

  // "Nghe tiếp" 3-Column Section
  listenNextCard: {
    backgroundColor: '#163828',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#305845',
    marginBottom: 14,
  },
  listenNextHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  listenNextTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  smallGoldPlayCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#f5d47a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  listenNextHeading: {
    color: '#ffffff',
    fontSize: 17.5,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    color: '#c8ddd1',
    fontSize: 13,
  },
  listenNextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  listenNextItem: {
    flex: 1,
  },
  listenNextThumbWrap: {
    width: '100%',
    height: 78,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 7,
    position: 'relative',
    borderWidth: 1,
    borderColor: '#355f4b',
  },
  listenNextThumb: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  durationBadge: {
    position: 'absolute',
    right: 5,
    bottom: 5,
    backgroundColor: 'rgba(10, 24, 18, 0.82)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  durationBadgeText: {
    color: '#ffffff',
    fontSize: 10.5,
    fontWeight: '700',
  },
  listenNextItemTitle: {
    color: '#eaf4ee',
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 17,
  },

  // Bottom 2 Utility Cards
  utilityRow: {
    flexDirection: 'row',
    gap: 10,
  },
  utilityCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#173b2b',
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#315a47',
    gap: 9,
  },
  utilityIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(245, 212, 122, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  utilityCardTitle: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 18,
  },
  utilityCardSub: {
    color: '#b6cec1',
    fontSize: 11.5,
    marginTop: 2,
  },

  // --- THIỀN KHÚC (MUSIC PAGE — MOCKUP 1) ---
  pageTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  pageTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backArrowBtn: {
    padding: 4,
  },
  pageTopTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
  },
  pageTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topIconSimple: {
    padding: 6,
  },
  circleFilterBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1b4030',
    borderWidth: 1,
    borderColor: '#365f4c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#163829',
    marginHorizontal: 14,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#315a47',
  },
  inlineSearchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
    marginLeft: 8,
  },
  pillsRowWrap: {
    marginBottom: 10,
  },
  pillsScrollContent: {
    paddingHorizontal: 14,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#173a2b',
    borderWidth: 1,
    borderColor: '#2f5744',
  },
  filterPillGold: {
    backgroundColor: '#f6df98',
    borderColor: '#f6df98',
  },
  filterPillText: {
    color: '#d2e5da',
    fontSize: 13.5,
    fontWeight: '600',
  },
  filterPillTextGold: {
    color: '#172d22',
    fontWeight: '700',
  },
  musicListScroll: {
    paddingHorizontal: 14,
    paddingBottom: 100,
  },

  // Active Track Card in Warm Cream (#F5E8C7)
  trackCardCream: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5e8c7',
    borderRadius: 18,
    padding: 12,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: '#ebd59e',
  },
  creamPlayCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1a3a2a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  trackThumbCream: {
    width: 68,
    height: 68,
    borderRadius: 14,
    marginRight: 12,
  },
  trackInfoCream: {
    flex: 1,
  },
  trackTitleCream: {
    color: '#182b20',
    fontSize: 15.5,
    fontWeight: '700',
    lineHeight: 21,
    marginBottom: 4,
  },
  trackTimeCream: {
    color: '#3c5244',
    fontSize: 12.5,
    fontWeight: '600',
    marginBottom: 6,
  },
  creamProgressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#d8ccb0',
    position: 'relative',
    justifyContent: 'center',
  },
  creamProgressFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#2d7a4d',
  },
  creamProgressDot: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: '#40916c',
    position: 'absolute',
    top: -3.5,
  },

  // Inactive Track Card in Deep Emerald (#173A2B)
  trackCardEmerald: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#173a2b',
    borderRadius: 18,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2c5441',
  },
  emeraldPlayCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#214c39',
    borderWidth: 1,
    borderColor: '#487861',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  trackThumbEmerald: {
    width: 62,
    height: 62,
    borderRadius: 13,
    marginRight: 12,
  },
  trackInfoEmerald: {
    flex: 1,
  },
  trackTitleEmerald: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
    marginBottom: 4,
  },
  trackDurEmerald: {
    color: '#b4ccc0',
    fontSize: 13,
  },
  cardMoreBtn: {
    paddingHorizontal: 6,
    paddingVertical: 10,
  },

  // Floating Mini Audio Player (Mockup 1 bottom rounded card)
  floatingMiniPlayer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b4332',
    marginHorizontal: 12,
    marginBottom: 8,
    padding: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#3b6b54',
  },
  miniThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    marginRight: 10,
  },
  miniCenterInfo: {
    flex: 1,
    marginRight: 10,
  },
  miniTrackTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  miniTrackTime: {
    color: '#c2d9cd',
    fontSize: 11.5,
    marginBottom: 5,
  },
  miniProgressTrack: {
    height: 3.5,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
    position: 'relative',
    justifyContent: 'center',
  },
  miniProgressFill: {
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#f5e6c4',
  },
  miniProgressDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#f5e8c7',
    position: 'absolute',
    top: -3.2,
  },
  miniControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniSkipBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#173829',
    borderWidth: 1,
    borderColor: '#345e4a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniGoldPlayBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#f5d782',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Bottom Navigation Bar
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#0d2319',
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    borderTopWidth: 1,
    borderTopColor: '#214434',
  },
  navTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  navLabel: {
    color: '#b7cfc2',
    fontSize: 11.5,
    fontWeight: '500',
  },
  navLabelActive: {
    color: '#f5d47a',
    fontWeight: '700',
  },

  // --- LIBRARY & READER STYLES ---
  bookCategoryTag: {
    color: '#f5d47a',
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 2,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  mutedText: {
    color: '#a3BEB0',
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
  },
  fontControls: {
    flexDirection: 'row',
    gap: 8,
  },
  fontBtn: {
    backgroundColor: '#1b4030',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#3a6350',
  },
  fontBtnText: {
    color: '#f5d47a',
    fontWeight: '800',
    fontSize: 13.5,
  },
  readerBookTitle: {
    color: '#f5d47a',
    fontSize: 22,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    marginBottom: 4,
  },
  readerBookAuthor: {
    color: '#b6cec1',
    fontSize: 13.5,
    marginBottom: 12,
  },
  readerContentCard: {
    backgroundColor: '#163628',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2e5744',
  },
  chapterHeading: {
    color: '#ffffff',
    fontSize: 18.5,
    fontWeight: '700',
    marginBottom: 12,
  },
  listenChapterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f5d782',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    marginBottom: 16,
  },
  listenChapterBtnText: {
    color: '#152b20',
    fontWeight: '800',
    fontSize: 14,
  },
  readerParagraph: {
    color: '#eef6f1',
  },
  chapterNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 22,
  },
  chapterNavBtn: {
    backgroundColor: '#214a37',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3b6652',
  },
  chapterNavText: {
    color: '#f5d47a',
    fontWeight: '700',
    fontSize: 13.5,
  },

  // --- TU TẬP (108 MALA BEADS) STYLES ---
  chantCard: {
    backgroundColor: '#173a2b',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#315a47',
    alignItems: 'center',
  },
  chantEyebrow: {
    color: '#f5d47a',
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  chantMantraTitle: {
    color: '#ffffff',
    fontSize: 21,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    textAlign: 'center',
    marginVertical: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 14,
    width: '100%',
  },
  statBox: {
    flex: 1,
    backgroundColor: '#122e22',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2b5240',
  },
  statNumber: {
    color: '#f5d47a',
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: '#b4ccc0',
    fontSize: 11.5,
    marginTop: 3,
    textAlign: 'center',
  },
  woodenFishBtn: {
    width: 216,
    height: 216,
    borderRadius: 108,
    backgroundColor: '#1f4937',
    borderWidth: 3,
    borderColor: '#f5d47a',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
    padding: 16,
  },
  woodenFishText: {
    color: '#f5d47a',
    fontSize: 13.5,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 10,
  },
  woodenFishSub: {
    color: '#c2d9cd',
    fontSize: 11.5,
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
    color: '#b4ccc0',
    fontSize: 13,
    textDecorationLine: 'underline',
  },

  // --- PROFILE & MODAL STYLES ---
  profileHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#173a2b',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#315a47',
  },
  profileName: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
  },
  profileSub: {
    color: '#f5d47a',
    fontSize: 13,
    marginTop: 3,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 16, 12, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#173a2b',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#3d6954',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    color: '#f5d47a',
    fontSize: 18,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
  },
  modalBodyText: {
    color: '#eef6f1',
    fontSize: 14.5,
    lineHeight: 22,
    marginBottom: 18,
  },
  modalCloseBtn: {
    backgroundColor: '#f5d782',
    paddingVertical: 11,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    color: '#162c21',
    fontSize: 15,
    fontWeight: '800',
  },
});
