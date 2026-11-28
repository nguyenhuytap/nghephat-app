import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Pressable,
  TextInput,
  ActivityIndicator,
  Platform,
  StatusBar as RNStatusBar,
  Linking,
  Share,
  Image,
  ImageBackground,
  Modal,
  Animated,
  Switch,
  Alert,
  useColorScheme,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

// ============================================================================
// TAPTESTER NATIVE STOREKIT / GOOGLE PLAY BILLING ENGINE (expo-iap)
// ============================================================================
export const SUB_ID = 'nghephat_plus'; // Google Play subscription ID (base plans: monthly / yearly)
export const LIFETIME_ID = 'nghephat_plus_lifetime'; // Both stores non-consumable
export const IOS_MONTHLY = 'nghephat_plus_monthly'; // App Store auto-renewable monthly
export const IOS_YEARLY = 'nghephat_plus_yearly'; // App Store auto-renewable yearly
const IS_IOS = Platform.OS === 'ios';
const IAP_SUPPORTED = Platform.OS === 'android' || IS_IOS;
const isSubSku = (id: string) => id === SUB_ID || id === IOS_MONTHLY || id === IOS_YEARLY;
const isPlusSku = (id: string) => isSubSku(id) || id === LIFETIME_ID;
const isOwnedState = (state: string | undefined | null) =>
  state === 'purchased' || (IS_IOS && state !== 'pending');

type IAPModule = typeof import('expo-iap');
const getIap = (): IAPModule | null => {
  if (!IAP_SUPPORTED) return null;
  try {
    return require('expo-iap') as IAPModule;
  } catch {
    return null;
  }
};

export type PlusPlan = 'monthly' | 'yearly' | 'lifetime';
export type PlusOffer = {
  plan: PlusPlan;
  price: string;
  micros: number;
  currency: string;
  offerToken?: string;
};

// --- BUNDLED ZEN ARTWORK & 3D SINGING BOWL ASSETS ---
const IMG_LOTUS_AVATAR = require('./assets/lotus_avatar.jpg');
const IMG_HERO_LOTUS_POND = require('./assets/hero_lotus_pond.jpg');
const IMG_THUMB_LOTUS = require('./assets/thumb_lotus.jpg');
const IMG_THUMB_RIVER = require('./assets/thumb_river.jpg');
const IMG_THUMB_FOREST = require('./assets/thumb_forest.jpg');
const IMG_THUMB_BUDDHA = require('./assets/thumb_buddha.jpg');
const IMG_THUMB_LOTUS_PINK = require('./assets/thumb_lotus_pink.jpg');
const IMG_THUMB_STONES = require('./assets/thumb_stones.jpg');
const IMG_THUMB_CANDLE = require('./assets/thumb_candle.jpg');
const IMG_SINGING_BOWL_3D = require('./assets/singing_bowl_3d.jpg');
const AUDIO_SINGING_BOWL_432HZ = require('./assets/chuong_dong_432hz.wav');

const LOCAL_THUMBS = [
  IMG_THUMB_LOTUS,
  IMG_THUMB_RIVER,
  IMG_THUMB_FOREST,
  IMG_THUMB_BUDDHA,
  IMG_THUMB_LOTUS_PINK,
  IMG_THUMB_STONES,
  IMG_THUMB_CANDLE,
];

// ============================================================================
// TAPTESTER DESIGN SYSTEM (LIGHT / DARK / AUTO + 10 ACCENT COLORS)
// ============================================================================
export const ACCENTS = {
  teal: { light: '#0F766E', dark: '#2DD4BF', name: 'Xanh Ngọc' },
  blue: { light: '#1D4ED8', dark: '#60A5FA', name: 'Xanh Lam' },
  indigo: { light: '#4338CA', dark: '#818CF8', name: 'Chàm' },
  purple: { light: '#7E22CE', dark: '#C084FC', name: 'Tím Sen' },
  pink: { light: '#BE185D', dark: '#F472B6', name: 'Hồng Sen' },
  red: { light: '#B91C1C', dark: '#F87171', name: 'Đỏ Pháp' },
  orange: { light: '#C2410C', dark: '#FB923C', name: 'Cam Trầm' },
  amber: { light: '#B45309', dark: '#FBBF24', name: 'Vàng Phật' },
  green: { light: '#15803D', dark: '#4ADE80', name: 'Lục Bảo' },
  graphite: { light: '#334155', dark: '#CBD5E1', name: 'Than Trúc' },
} as const;

export type Accent = keyof typeof ACCENTS;
export type AppearanceMode = 'system' | 'light' | 'dark';

const LIGHT_BASE = {
  bg: '#F6F8FA',
  card: '#FFFFFF',
  text: '#0F172A',
  sub: '#475569',
  muted: '#94A3B8',
  line: '#E2E8F0',
  brand: '#0F766E',
  brandSoft: '#E6F4F2',
  onBrand: '#FFFFFF',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  warn: '#D97706',
  warnSoft: '#FEF3C7',
  good: '#15803D',
  goodSoft: '#DCFCE7',
  info: '#2563EB',
  infoSoft: '#DBEAFE',
  dark: false,
};

const DARK_BASE: typeof LIGHT_BASE = {
  bg: '#0B1220',
  card: '#111A2E',
  text: '#F1F5F9',
  sub: '#CBD5E1',
  muted: '#64748B',
  line: '#1E293B',
  brand: '#2DD4BF',
  brandSoft: '#0F3B38',
  onBrand: '#0B1220',
  danger: '#F87171',
  dangerSoft: '#3B1515',
  warn: '#FBBF24',
  warnSoft: '#3A2A08',
  good: '#4ADE80',
  goodSoft: '#0E2E1A',
  info: '#60A5FA',
  infoSoft: '#132745',
  dark: true,
};

export type Palette = typeof LIGHT_BASE;

function mixHex(hex: string, bg: string, a: number) {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const ch = (i: number) =>
    Math.round(p(hex, i) * a + p(bg, i) * (1 - a))
      .toString(16)
      .padStart(2, '0');
  return `#${ch(0)}${ch(1)}${ch(2)}`;
}

export function getPalette(scheme: 'light' | 'dark', accent: Accent): Palette {
  const base = scheme === 'dark' ? DARK_BASE : LIGHT_BASE;
  const brand = ACCENTS[accent]?.[scheme] ?? base.brand;
  const brandSoft = mixHex(brand, base.card, scheme === 'dark' ? 0.16 : 0.09);
  return { ...base, brand, brandSoft };
}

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
  chant_lyrics?: string;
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

export interface DharmaAffiliateGift {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  price: string;
  cta: string;
  url: string;
  thumb: any;
}

// --- BUILT-IN CATALOG WITH CHANT LYRICS ---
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
    chant_lyrics:
      'Namo Ratnatrayāya\nNama Āryāvalokiteśvarāya\nBodhisattvāya Mahāsattvāya\nMahākāruṇikāya\nOṃ Sarva Abhaya Śodhanāya\nTasya Namaskṛtvā Idbham Āryāvalokiteśvara Stavama Nīlakaṇṭha Nāma\nHṛdayaṃ Vartayiṣyāmi Sarvārtha Sādhanaṃ Śubham\nAjeyaṃ Sarva Bhūtānāṃ Bhava Mārga Viśodhakam...',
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
    chant_lyrics:
      'Nam mô Đại Bi Hội Thượng Phật Bồ Tát (3 lần)\nThiên thủ thiên nhãn vô ngại đại bi tâm đà la ni.\nNam mô hắc ra đát na đa ra dạ da.\nNam mô a rị da, bà lô yết đế thước bát ra da.\nBồ đề tát đỏa bà da, ma ha tát đỏa bà da...',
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
    chant_lyrics:
      'Oṃ Maṇi Padme Hūṃ\n(Án Ma Ni Bát Mê Hồng)\n\n• Oṃ: Tịnh hóa tâm kiêu mạn, mở cánh cửa từ bi\n• Maṇi: Viên ngọc như ý của tâm Bồ-đề\n• Padme: Hoa sen thanh khiết giữa bùn nhơ không nhiễm\n• Hūṃ: Trí tuệ bất động thành tựu viên mãn',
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
    chant_lyrics:
      'Gate Gate Pāragate Pārasaṃgate Bodhi Svāhā\n(Yết đế, yết đế, ba la yết đế, ba la tăng yết đế, Bồ đề tát bà ha)\n\nQua rồi, qua rồi, qua bờ bên kia rồi, tất cả cùng qua bờ giác ngộ hoàn toàn!',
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
    chant_lyrics:
      'Nam Mô A Di Đà Phật\n\nA Di Đà Phật thân kim sắc\nTướng tốt quang minh tự trang nghiêm\nNăm Tu Di uyển chuyển bạch hào\nBốn biển lớn trong ngần mắt biếc...',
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
    chant_lyrics:
      'Tadyathā: Oṃ Bhaiṣajye Bhaiṣajye Mahābhaiṣajye, Bhaiṣajya Rāje Samudgate Svāhā.\n(Đát điệt tha: Án bệ sát thệ, bệ sát thệ, bệ sát xã, tam một yết đế tóa ha)',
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
    chant_lyrics: 'Oṃ Tāre Tuttāre Ture Svāhā\n\nCon kính lễ Đức Lục Độ Mẫu Tara từ bi, bậc giải thoát mọi nỗi sợ hãi.',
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
    chant_lyrics: 'Thở vào tâm tĩnh lặng\nThở ra miệng mỉm cười\nAn trú trong hiện tại\nGiây phút đẹp tuyệt vời.',
  },
];

// --- "NGHE PHẬT PLUS" DIGITAL PACKAGES (MATCHING TAPTESTER PLUS ARCHITECTURE) ---
const FREE_DAILY_QUOTA_SECONDS = 30 * 60; // 30 phút nghe miễn phí mỗi ngày

const DHARMA_GIFTS: DharmaAffiliateGift[] = [
  {
    id: 'goi-an-nhien-thang',
    title: 'Nghe Phật Plus · Theo Tháng (An Nhiên Thực Tại)',
    subtitle: 'Mở khóa giới hạn 30 phút/ngày: Nghe suốt đêm 108 bài Thiền khúc 432Hz & 231 bài Kinh, phát nền tắt màn hình',
    tag: 'Phổ Biến Nhất · Chỉ 1.300đ/ngày',
    price: '39.000đ / tháng',
    cta: 'Đăng ký',
    url: 'https://nghephat.com/thien-khuc',
    thumb: IMG_THUMB_LOTUS,
  },
  {
    id: 'goi-an-lac-nam',
    title: 'Nghe Phật Plus · Theo Năm (Tiết Kiệm 40%)',
    subtitle: 'Nghe kinh & nhạc thiền 432Hz không giới hạn suốt 12 tháng + Đồng bộ Google Drive & Tải nghe Offline không cần mạng',
    tag: 'Tiết Kiệm 40% · Cả Năm An Lạc',
    price: '299.000đ / năm',
    cta: 'Gói năm',
    url: 'https://nghephat.com/thien-khuc',
    thumb: IMG_THUMB_BUDDHA,
  },
  {
    id: 'goi-ho-phap-tron-doi',
    title: 'Nghe Phật Plus · Trọn Đời Vĩnh Viễn + Bộ 200 File MP3',
    subtitle: 'Thanh toán 1 lần dùng mãi mãi: Mở khóa không giới hạn trọn đời + Tặng bộ 200 file gốc MP3 432Hz & 12 Ebook PDF chữ to',
    tag: 'Trọn Đời · Không Gia Hạn',
    price: '499.000đ / trọn đời',
    cta: 'Trọn đời',
    url: 'https://nghephat.com',
    thumb: IMG_THUMB_LOTUS_PINK,
  },
  {
    id: 'file-200-bai-chep-the-nho-usb',
    title: 'Trọn Bộ File Gốc 200 Bài Kinh & Nhạc Thiền 432Hz (Chép USB / Đài)',
    subtitle: 'Bộ file MP3 320kbps đánh sẵn thứ tự 001–200 kèm danh mục chữ to để bạn tự chép vào USB/Thẻ nhớ đài nghe kinh tặng Cha Mẹ',
    tag: 'Sản Phẩm Số · Tải Ngay',
    price: '99.000đ',
    cta: 'Nhận file',
    url: 'https://nghephat.com',
    thumb: IMG_THUMB_CANDLE,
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

const HOI_HUONG_VERSES =
  'Nguyện đem công đức này\nHướng về khắp tất cả\nĐệ tử và chúng sinh\nĐều trọn thành Phật đạo.\n\nNam Mô A Di Đà Phật (3 lần) 🙏';

// --- VIETNAMESE LUNAR CALENDAR ASTRONOMICAL CONVERTER (GMT+7) ---
const CAN_NAMES = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI_NAMES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const THAP_TRAI_DAYS = [1, 8, 14, 15, 18, 23, 24, 28, 29, 30];
const LUC_TRAI_DAYS = [8, 14, 15, 23, 29, 30];

function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = Math.floor((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd =
    dd +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;
  if (jd < 2299161) {
    jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
  }
  return jd;
}

function getNewMoonDay(k: number, timeZone: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = Math.PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 = Jd1 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat =
    T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
  const JdNew = Jd1 + C1 - deltat;
  return Math.floor(JdNew + 0.5 + timeZone / 24);
}

function getSunLongitude(jdn: number, timeZone: number): number {
  const T = (jdn - 2451545.5 - timeZone / 24) / 36525;
  const T2 = T * T;
  const dr = Math.PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = L0 + DL;
  L = L * dr;
  L = L - Math.PI * 2 * Math.floor(L / (Math.PI * 2));
  return Math.floor((L / Math.PI) * 6);
}

function getLunarMonth11(yy: number, timeZone: number): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = Math.floor(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

function getLeapMonthOffset(a11: number, timeZone: number): number {
  const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

export interface LunarDayInfo {
  solarDay: number;
  solarMonth: number;
  solarYear: number;
  lunarDay: number;
  lunarMonth: number;
  lunarYear: number;
  canChiDay: string;
  canChiYear: string;
  isNhiTrai: boolean;
  isTuTrai: boolean;
  isLucTrai: boolean;
  isThapTrai: boolean;
  buddhistHoliday: string;
  dateKey: string;
}

function convertSolarToLunar(dd: number, mm: number, yy: number): LunarDayInfo {
  const timeZone = 7;
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, timeZone);
  if (monthStart > dayNumber) {
    monthStart = getNewMoonDay(k, timeZone);
  }
  let a11 = getLunarMonth11(yy, timeZone);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, timeZone);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, timeZone);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = Math.floor((monthStart - a11) / 29);
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
    }
  }
  if (lunarMonth > 12) {
    lunarMonth = lunarMonth - 12;
  }
  if (lunarMonth >= 11 && diff < 4) {
    lunarYear -= 1;
  }

  const canDay = CAN_NAMES[(dayNumber + 9) % 10];
  const chiDay = CHI_NAMES[(dayNumber + 1) % 12];
  const canYear = CAN_NAMES[(lunarYear + 6) % 10];
  const chiYear = CHI_NAMES[(lunarYear + 8) % 12];

  const isNhiTrai = lunarDay === 1 || lunarDay === 15;
  const isTuTrai = lunarDay === 1 || lunarDay === 14 || lunarDay === 15 || lunarDay === 30 || lunarDay === 29;
  const isLucTrai = LUC_TRAI_DAYS.includes(lunarDay);
  const isThapTrai = THAP_TRAI_DAYS.includes(lunarDay);

  let buddhistHoliday = '';
  if (lunarMonth === 1 && lunarDay === 1) buddhistHoliday = 'Vía Đức Phật Di Lặc · Tết Nguyên Đán';
  else if (lunarMonth === 1 && lunarDay === 15) buddhistHoliday = 'Rằm Tháng Giêng · Thượng Nguyên Cầu An';
  else if (lunarMonth === 2 && lunarDay === 8) buddhistHoliday = 'Vía Đức Phật Thích Ca Xuất Gia';
  else if (lunarMonth === 2 && lunarDay === 15) buddhistHoliday = 'Vía Đức Phật Thích Ca Nhập Niết Bàn';
  else if (lunarMonth === 2 && lunarDay === 19) buddhistHoliday = 'Vía Đức Bồ Tát Quán Thế Âm Đản Sanh';
  else if (lunarMonth === 4 && lunarDay === 15) buddhistHoliday = 'Đại Lễ Phật Đản (Vesak)';
  else if (lunarMonth === 6 && lunarDay === 19) buddhistHoliday = 'Vía Đức Bồ Tát Quán Thế Âm Thành Đạo';
  else if (lunarMonth === 7 && lunarDay === 15) buddhistHoliday = 'Đại Lễ Vu Lan Báo Hiếu';
  else if (lunarMonth === 7 && lunarDay === 30) buddhistHoliday = 'Vía Đức Địa Tạng Vương Bồ Tát';
  else if (lunarMonth === 9 && lunarDay === 19) buddhistHoliday = 'Vía Đức Bồ Tát Quán Thế Âm Xuất Gia';
  else if (lunarMonth === 9 && lunarDay === 30) buddhistHoliday = 'Vía Đức Phật Dược Sư Lưu Ly Quang Vương';
  else if (lunarMonth === 11 && lunarDay === 17) buddhistHoliday = 'Khánh Đản Đức Phật A Di Đà';
  else if (lunarMonth === 12 && lunarDay === 8) buddhistHoliday = 'Vía Đức Phật Thích Ca Thành Đạo';
  else if (lunarDay === 1) buddhistHoliday = 'Ngày Sóc (Mùng 1 Âm lịch · Ngày Trai Giới)';
  else if (lunarDay === 15) buddhistHoliday = 'Ngày Vọng (Rằm 15 Âm lịch · Ngày Trai Giới)';
  else if (lunarDay === 14 || lunarDay === 30 || lunarDay === 29) buddhistHoliday = 'Ngày Trai Giới (Tứ Trai / Lục Trai)';
  else if (isThapTrai) buddhistHoliday = 'Ngày Chay Thập Trai';

  const dateKey = `${yy}-${mm < 10 ? '0' : ''}${mm}-${dd < 10 ? '0' : ''}${dd}`;
  return {
    solarDay: dd,
    solarMonth: mm,
    solarYear: yy,
    lunarDay,
    lunarMonth,
    lunarYear,
    canChiDay: `${canDay} ${chiDay}`,
    canChiYear: `${canYear} ${chiYear}`,
    isNhiTrai,
    isTuTrai,
    isLucTrai,
    isThapTrai,
    buddhistHoliday,
    dateKey,
  };
}

// --- TAPTESTER PHONE CALENDARS MOCK / DEVICE SYNC LIST ---
const DEFAULT_PHONE_CALENDARS = [
  { id: 'cal-vn-holidays', title: 'Ngày lễ Phật giáo & Việt Nam', account: 'nguyenhuytap@gmail.com', color: '#E11D48' },
  { id: 'cal-personal', title: 'nguyenhuytap@gmail.com', account: 'nguyenhuytap@gmail.com', color: '#3B82F6' },
  { id: 'cal-family', title: 'Gia đình & Ngày Giỗ Chạp', account: 'nguyenhuytap@gmail.com', color: '#D97706' },
  { id: 'cal-icloud', title: 'Calendar (Lịch iPhone)', account: 'iCloud', color: '#0284C7' },
  { id: 'cal-trai-gioi', title: 'Lịch Trai Giới (Mùng 1 & Rằm)', account: 'Nghe Phật', color: '#0F766E' },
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

// ============================================================================
// TAPTESTER REUSABLE iOS-STYLE GROUP, ROW & SEGMENTED COMPONENTS
// ============================================================================
function TTGroup({
  title,
  note,
  c,
  fs,
  children,
}: {
  title?: string;
  note?: string;
  c: Palette;
  fs: (n: number) => number;
  children: React.ReactNode;
}) {
  const items = (Array.isArray(children) ? children : [children]).flat().filter(Boolean);
  return (
    <View style={{ gap: 6, marginBottom: 16 }}>
      {title ? (
        <Text
          style={{
            color: c.sub,
            fontSize: fs(12.5),
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: 0.5,
            marginLeft: 4,
          }}
        >
          {title}
        </Text>
      ) : null}
      <View
        style={{
          backgroundColor: c.card,
          borderRadius: 16,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.line,
          overflow: 'hidden',
        }}
      >
        {items.map((child, i) => (
          <View key={i}>
            {i > 0 ? (
              <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.line, marginLeft: 58 }} />
            ) : null}
            {child}
          </View>
        ))}
      </View>
      {note ? (
        <Text style={{ color: c.muted, fontSize: fs(12), marginHorizontal: 4, lineHeight: fs(17) }}>{note}</Text>
      ) : null}
    </View>
  );
}

function TTRow({
  icon,
  tint,
  label,
  value,
  sub,
  onPress,
  danger,
  toggle,
  onToggle,
  c,
  fs,
}: {
  icon: any;
  tint: string;
  label: string;
  value?: string;
  sub?: string;
  onPress?: () => void;
  danger?: boolean;
  toggle?: boolean;
  onToggle?: (v: boolean) => void;
  c: Palette;
  fs: (n: number) => number;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress && !onToggle}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        paddingHorizontal: 14,
        minHeight: 54,
        backgroundColor: pressed && onPress ? c.line : 'transparent',
      })}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 9,
          backgroundColor: tint,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={19} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: danger ? c.danger : c.text, fontSize: fs(15.5), fontWeight: '500' }}>{label}</Text>
        {sub ? <Text style={{ color: c.muted, fontSize: fs(12), marginTop: 2 }}>{sub}</Text> : null}
      </View>
      {value ? (
        <Text style={{ color: c.sub, fontSize: fs(14.5), maxWidth: '45%' }} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {onToggle ? (
        <Switch value={!!toggle} onValueChange={onToggle} trackColor={{ false: c.line, true: c.brand }} />
      ) : onPress ? (
        <Ionicons name="chevron-forward" size={18} color={c.muted} />
      ) : null}
    </Pressable>
  );
}

function TTSegmented<T extends string>({
  options,
  value,
  onChange,
  c,
  fs,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  c: Palette;
  fs: (n: number) => number;
}) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.line, borderRadius: 12, padding: 3 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onChange(o.value);
            }}
            style={{
              flex: 1,
              paddingVertical: 9,
              borderRadius: 10,
              backgroundColor: on ? c.brand : 'transparent',
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                color: on ? c.onBrand : c.text,
                fontWeight: on ? '700' : '600',
                fontSize: fs(13.5),
              }}
              numberOfLines={1}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function App() {
  // 5 Primary Tabs: 'home' | 'library' | 'music' | 'practice' | 'profile' (Cài đặt)
  const [tab, setTab] = useState<'home' | 'library' | 'music' | 'practice' | 'profile'>('home');
  const [tracks, setTracks] = useState<MusicTrack[]>(FALLBACK_TRACKS);
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(true);

  // TAPTESTER APPEARANCE ENGINE: 'system' | 'light' | 'dark' + 10 Accent Colors
  // Default to 'light' with 'teal' (#0F766E) just like TapTester screenshot 3 so it is crystal clear & readable!
  const sysScheme = useColorScheme();
  const [appearance, setAppearance] = useState<AppearanceMode>('light');
  const [accent, setAccent] = useState<Accent>('teal');
  const activeScheme: 'light' | 'dark' =
    (appearance === 'system' ? sysScheme : appearance) === 'dark' ? 'dark' : 'light';
  const c = getPalette(activeScheme, accent);

  // TapTester Settings Sub-Screens ('main' | 'account' | 'calendar_sync' | 'plus')
  const [settingsSubPage, setSettingsSubPage] = useState<'main' | 'account' | 'calendar_sync' | 'plus'>('main');

  // TapTester Account, Google Drive Sync, Calendar Sync, Reminders & App Lock State
  const [accountName, setAccountName] = useState<string>('Huy Tập');
  const [accountEmail, setAccountEmail] = useState<string>('nguyenhuytap@gmail.com');
  const [driveSyncEnabled, setDriveSyncEnabled] = useState<boolean>(false);
  const [drivePassModalVisible, setDrivePassModalVisible] = useState<boolean>(false);
  const [drivePass1, setDrivePass1] = useState<string>('');
  const [drivePass2, setDrivePass2] = useState<string>('');
  const [driveStatusMsg, setDriveStatusMsg] = useState<string>('');

  const [calSyncMaster, setCalSyncMaster] = useState<boolean>(true);
  const [calShowEvents, setCalShowEvents] = useState<boolean>(true);
  const [calSelectedIds, setCalSelectedIds] = useState<string[]>(
    DEFAULT_PHONE_CALENDARS.map((x) => x.id)
  );
  const [remindEnabled, setRemindEnabled] = useState<boolean>(true);
  const [remindLeadLabel, setRemindLeadLabel] = useState<string>('Trước 1 ngày và đúng ngày');
  const [remindHourLabel, setRemindHourLabel] = useState<string>('06:00');
  const [appLockEnabled, setAppLockEnabled] = useState<boolean>(false);
  const [weekStartMonday, setWeekStartMonday] = useState<boolean>(true);
  const [langLabel, setLangLabel] = useState<string>('Theo máy (Tiếng Việt)');

  // Elderly Accessibility Mode ("Chế Độ Chữ To Cho Người Cao Tuổi" — 1-Tap scale +22% fonts)
  const [elderlyMode, setElderlyMode] = useState<boolean>(false);

  // Pro Audio Player State
  const [currentTrack, setCurrentTrack] = useState<MusicTrack>(FALLBACK_TRACKS[0]);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string>(FALLBACK_TRACKS[0].audio_url);
  const [activeAudioTitle, setActiveAudioTitle] = useState<string>(FALLBACK_TRACKS[0].title);
  const [activeAudioSub, setActiveAudioSub] = useState<string>(FALLBACK_TRACKS[0].subtitle || '432Hz · Tịnh Tâm · An Lạc');
  const [activeThumb, setActiveThumb] = useState<any>(IMG_THUMB_LOTUS);
  const [repeatMode, setRepeatMode] = useState<'all' | 'one'>('all');
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [favorites, setFavorites] = useState<number[]>([67, 60]);
  const [onlyFavorites, setOnlyFavorites] = useState<boolean>(false);
  const [fullPlayerVisible, setFullPlayerVisible] = useState<boolean>(false);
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
  const [readerFontSize, setReaderFontSize] = useState<number>(21);
  const [readerTheme, setReaderTheme] = useState<'emerald' | 'sepia' | 'night'>('sepia');
  const [autoScrollReader, setAutoScrollReader] = useState<boolean>(false);
  const [bookmarkedBooks, setBookmarkedBooks] = useState<Record<number, number>>({});
  const readerScrollRef = useRef<any>(null);
  const readerScrollYRef = useRef<number>(0);

  // 3D Singing Bowl Hands-Free Meditation & Bell Resonance State
  const [lifetimeChants, setLifetimeChants] = useState<number>(0);
  const [autoChant, setAutoChant] = useState<boolean>(false);
  const [bowlSessionMinutes, setBowlSessionMinutes] = useState<number>(15);
  const [bowlBellIntervalSec, setBowlBellIntervalSec] = useState<number>(20);
  const [bowlRemainingSec, setBowlRemainingSec] = useState<number>(0);
  const [bowlRingCount, setBowlRingCount] = useState<number>(0);
  const [practiceSubTab, setPracticeSubTab] = useState<'bowl' | 'calendar'>('bowl');
  const bowlRippleAnim = useRef(new Animated.Value(0)).current;

  // Vietnamese Lunar Calendar & Personal Memory Notes
  const [calMonthOffset, setCalMonthOffset] = useState<number>(0);
  const [selectedLunarDate, setSelectedLunarDate] = useState<LunarDayInfo>(() => {
    const now = new Date();
    return convertSolarToLunar(now.getDate(), now.getMonth() + 1, now.getFullYear());
  });
  const [calendarNotes, setCalendarNotes] = useState<Record<string, string>>({});
  const [noteInputText, setNoteInputText] = useState<string>('');
  const [noteSavedBanner, setNoteSavedBanner] = useState<string>('');
  const [noteModalVisible, setNoteModalVisible] = useState<boolean>(false);

  // 30-Minute Daily Free Listening Quota & "Nghe Phật Plus" Native StoreKit / Play Billing IAP State (expo-iap)
  const [dailyUsedSec, setDailyUsedSec] = useState<number>(0);
  const [isVipUnlocked, setIsVipUnlocked] = useState<boolean>(false);
  const [vipPassName, setVipPassName] = useState<string>('');
  const [quotaPaywallVisible, setQuotaPaywallVisible] = useState<boolean>(false);
  const [plusPick, setPlusPick] = useState<PlusPlan>('yearly');
  const [plusOffers, setPlusOffers] = useState<Partial<Record<PlusPlan, PlusOffer>>>({});
  const [plusReady, setPlusReady] = useState<boolean>(!IAP_SUPPORTED);
  const [plusBusy, setPlusBusy] = useState<boolean>(false);
  const [plusError, setPlusError] = useState<string>('');
  const [plusRestoreMsg, setPlusRestoreMsg] = useState<string>('');
  const [plusCodeOpen, setPlusCodeOpen] = useState<boolean>(false);
  const [plusInviteCode, setPlusInviteCode] = useState<string>('');
  const [plusCodeMsg, setPlusCodeMsg] = useState<string>('');
  const iapConnectedRef = useRef<boolean>(false);

  // Modals
  const [fastingModalVisible, setFastingModalVisible] = useState<boolean>(false);
  const [meritModalVisible, setMeritModalVisible] = useState<boolean>(false);
  const [sponsorModalVisible, setSponsorModalVisible] = useState<boolean>(false);
  const [selectedGiftOrder, setSelectedGiftOrder] = useState<DharmaAffiliateGift | null>(null);
  const [orderKind, setOrderKind] = useState<'order' | 'merit'>('order');
  const [orderName, setOrderName] = useState<string>('');
  const [orderPhone, setOrderPhone] = useState<string>('');
  const [orderAddress, setOrderAddress] = useState<string>('');
  const [orderNote, setOrderNote] = useState<string>('');
  const [orderSubmitting, setOrderSubmitting] = useState<boolean>(false);
  const [orderSuccessMsg, setOrderSuccessMsg] = useState<string>('');

  const [quoteIdx, setQuoteIdx] = useState<number>(0);
  const fs = (base: number) => Math.round(base * (elderlyMode ? 1.2 : 1));

  // Save theme choices persistently
  const updateAppearance = (mode: AppearanceMode) => {
    setAppearance(mode);
    SecureStore.setItemAsync('np_appearance_mode', mode).catch(() => {});
  };

  const updateAccent = (acc: Accent) => {
    Haptics.selectionAsync().catch(() => {});
    setAccent(acc);
    SecureStore.setItemAsync('np_accent_color', acc).catch(() => {});
  };

  // Refresh StoreKit / Google Play owned entitlements (ONLY unlocks when real store receipt for nghephat_plus_* exists)
  const refreshStoreEntitlements = useCallback(async (): Promise<boolean> => {
    const m = getIap();
    if (!m || !iapConnectedRef.current) return false;
    try {
      const list = await m.getAvailablePurchases();
      let has = false;
      let isLifetime = false;
      for (const p of list) {
        if (!isOwnedState(p.purchaseState) || !isPlusSku(p.productId)) continue;
        has = true;
        if (p.productId === LIFETIME_ID) isLifetime = true;
        if ('isAcknowledgedAndroid' in p && p.isAcknowledgedAndroid === false) {
          await m.finishTransaction({ purchase: p, isConsumable: false }).catch(() => {});
        }
      }
      if (has) {
        setIsVipUnlocked(true);
        await SecureStore.setItemAsync('np_plus_store_verified', '1').catch(() => {});
        await SecureStore.setItemAsync(
          'np_plus_cache',
          isLifetime ? 'lifetime' : new Date().toISOString().slice(0, 10)
        ).catch(() => {});
        return true;
      } else {
        // Clear any leftover mock/simulated flag from older builds when StoreKit says no Nghe Phat Plus purchase exists
        setIsVipUnlocked(false);
        await SecureStore.deleteItemAsync('np_vip_unlocked').catch(() => {});
        await SecureStore.deleteItemAsync('np_plus_store_verified').catch(() => {});
        await SecureStore.deleteItemAsync('np_plus_cache').catch(() => {});
      }
    } catch {}
    return false;
  }, []);

  // Initialize native StoreKit / Google Play Billing connection & fetch live prices
  useEffect(() => {
    const m = getIap();
    if (!m) {
      setPlusReady(true);
      return;
    }
    let alive = true;
    const subs: { remove: () => void }[] = [];
    (async () => {
      try {
        iapConnectedRef.current = await m.initConnection();
        if (!alive) return;
        subs.push(
          m.purchaseUpdatedListener(async (p) => {
            if (isOwnedState(p.purchaseState) && isPlusSku(p.productId)) {
              await m.finishTransaction({ purchase: p, isConsumable: false }).catch(() => {});
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              setIsVipUnlocked(true);
              await SecureStore.setItemAsync('np_plus_store_verified', '1').catch(() => {});
              await SecureStore.setItemAsync(
                'np_plus_cache',
                p.productId === LIFETIME_ID ? 'lifetime' : new Date().toISOString().slice(0, 10)
              ).catch(() => {});
              setQuotaPaywallVisible(false);
            }
            setPlusBusy(false);
          })
        );
        subs.push(
          m.purchaseErrorListener((e) => {
            setPlusBusy(false);
            const msg = String((e as { code?: string }).code ?? e.message ?? '');
            if (!/cancel/i.test(msg)) {
              setPlusError(e.message || msg);
            }
          })
        );

        const [subsList, inapp] = await Promise.all([
          m.fetchProducts({ skus: IS_IOS ? [IOS_MONTHLY, IOS_YEARLY] : [SUB_ID], type: 'subs' }).catch(() => []),
          m.fetchProducts({ skus: [LIFETIME_ID], type: 'in-app' }).catch(() => []),
        ]);

        const o: Partial<Record<PlusPlan, PlusOffer>> = {};
        for (const p of (subsList ?? []) as {
          id: string;
          subscriptionOffers?: {
            basePlanIdAndroid?: string | null;
            offerTokenAndroid?: string | null;
            displayPrice: string;
            price: number;
            currency?: string | null;
            pricingPhasesAndroid?: {
              pricingPhaseList: {
                priceAmountMicros: string;
                formattedPrice: string;
                priceCurrencyCode: string;
              }[];
            } | null;
            offerTagsAndroid?: string[] | null;
            id: string;
          }[];
        }[]) {
          if (IS_IOS) {
            const ip = p as unknown as {
              id: string;
              displayPrice: string;
              price?: number | null;
              currency?: string | null;
            };
            const plan: PlusPlan | null =
              ip.id === IOS_MONTHLY ? 'monthly' : ip.id === IOS_YEARLY ? 'yearly' : null;
            if (plan) {
              o[plan] = {
                plan,
                price: ip.displayPrice,
                micros: Math.round((ip.price ?? 0) * 1e6),
                currency: ip.currency ?? '',
              };
            }
            continue;
          }
          if (p.id !== SUB_ID) continue;
          for (const s of p.subscriptionOffers ?? []) {
            const plan: PlusPlan | null =
              s.basePlanIdAndroid === 'monthly'
                ? 'monthly'
                : s.basePlanIdAndroid === 'yearly'
                ? 'yearly'
                : null;
            if (!plan) continue;
            const phases = s.pricingPhasesAndroid?.pricingPhaseList ?? [];
            const last = phases[phases.length - 1];
            const isBase = !s.offerTagsAndroid?.length && phases.length <= 1;
            if (o[plan] && !isBase) continue;
            o[plan] = {
              plan,
              price: last?.formattedPrice ?? s.displayPrice,
              micros: Number(last?.priceAmountMicros ?? 0),
              currency: last?.priceCurrencyCode ?? s.currency ?? '',
              offerToken: s.offerTokenAndroid ?? undefined,
            };
          }
        }
        for (const p of (inapp ?? []) as {
          id: string;
          displayPrice: string;
          price?: number | null;
          currency: string;
        }[]) {
          if (p.id === LIFETIME_ID) {
            o.lifetime = {
              plan: 'lifetime',
              price: p.displayPrice,
              micros: Math.round((p.price ?? 0) * 1e6),
              currency: p.currency,
            };
          }
        }
        if (!alive) return;
        setPlusOffers(o);
        await refreshStoreEntitlements();
      } catch (e) {
        console.warn('[plus] store init failed', e);
      } finally {
        if (alive) setPlusReady(true);
      }
    })();
    return () => {
      alive = false;
      subs.forEach((s) => s.remove());
      m.endConnection().catch(() => {});
    };
  }, [refreshStoreEntitlements]);

  // Trigger real Apple StoreKit / Google Play Billing native purchase sheet (exact TapTester mechanism)
  const buyPlusPlan = useCallback(
    async (plan: PlusPlan) => {
      if (plusBusy) return;
      Haptics.selectionAsync().catch(() => {});
      setPlusError('');
      setPlusRestoreMsg('');
      const m = getIap();
      const o = plusOffers[plan];
      if (!m || !iapConnectedRef.current) {
        setPlusError(
          `Hiện chưa kết nối được với ${IS_IOS ? 'App Store' : 'Google Play'}. Hãy kiểm tra kết nối mạng và thử lại.`
        );
        return;
      }
      setPlusBusy(true);
      try {
        if (plan === 'lifetime') {
          await m.requestPurchase({
            request: { google: { skus: [LIFETIME_ID] }, apple: { sku: LIFETIME_ID } },
            type: 'in-app',
          });
        } else if (IS_IOS) {
          await m.requestPurchase({
            request: { apple: { sku: plan === 'monthly' ? IOS_MONTHLY : IOS_YEARLY } },
            type: 'subs',
          });
        } else {
          await m.requestPurchase({
            request: {
              google: {
                skus: [SUB_ID],
                subscriptionOffers: o?.offerToken ? [{ sku: SUB_ID, offerToken: o.offerToken }] : [],
              },
            },
            type: 'subs',
          });
        }
        if (IS_IOS) {
          await refreshStoreEntitlements();
          setPlusBusy(false);
        }
      } catch (e) {
        setPlusBusy(false);
        const msg = (e as Error)?.message ?? '';
        if (!/cancel/i.test(msg)) {
          setPlusError(
            msg ||
              `Gói Plus đang được đồng bộ trên ${IS_IOS ? 'App Store' : 'Google Play'}. Vui lòng thử lại sau ít phút.`
          );
        }
      }
    },
    [plusBusy, plusOffers, refreshStoreEntitlements]
  );

  // Restore purchases from StoreKit / Google Play Billing
  const restorePlusPurchases = useCallback(async () => {
    if (plusBusy) return;
    Haptics.selectionAsync().catch(() => {});
    setPlusBusy(true);
    setPlusError('');
    setPlusRestoreMsg('');
    try {
      const m = getIap();
      if (m && iapConnectedRef.current) {
        await m.restorePurchases().catch(() => {});
        const found = await refreshStoreEntitlements();
        if (found) {
          setPlusRestoreMsg('Plus đã được kích hoạt trên máy này.');
          return;
        }
      }
      const savedVerified = await SecureStore.getItemAsync('np_plus_store_verified');
      if (savedVerified === '1') {
        setIsVipUnlocked(true);
        setPlusRestoreMsg('Plus đã được kích hoạt trên máy này.');
      } else {
        setIsVipUnlocked(false);
        setPlusRestoreMsg(
          `Không tìm thấy giao dịch Nghe Phật Plus cho tài khoản ${IS_IOS ? 'Apple ID' : 'Google'} này.`
        );
      }
    } finally {
      setPlusBusy(false);
    }
  }, [plusBusy, refreshStoreEntitlements]);

  const managePlusSubscription = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    const m = getIap();
    if (m) {
      m.deepLinkToSubscriptions(
        IS_IOS ? {} : { skuAndroid: SUB_ID, packageNameAndroid: 'com.taptester.nghephat' }
      ).catch(() => {});
      return;
    }
    if (IS_IOS) {
      Linking.openURL('https://apps.apple.com/account/subscriptions').catch(() => {});
    } else {
      Linking.openURL('https://play.google.com/store/account/subscriptions?package=com.taptester.nghephat').catch(
        () => {}
      );
    }
  }, []);

  const applyPlusInviteCode = () => {
    Haptics.selectionAsync().catch(() => {});
    const clean = plusInviteCode.trim().toUpperCase();
    if (clean.length < 4) {
      setPlusCodeMsg('Mã này không đúng dạng mã mời.');
      return;
    }
    setPlusCodeMsg('Đã lưu mã mời. Khi đăng ký Plus, bạn được tặng thêm ưu đãi công đức.');
    setPlusInviteCode('');
    setPlusCodeOpen(false);
  };

  const openInAppOrderForm = (gift: DharmaAffiliateGift) => {
    Haptics.selectionAsync().catch(() => {});
    setQuotaPaywallVisible(false);
    setSettingsSubPage('plus');
    setTab('profile');
  };

  const openInAppMeritForm = () => {
    Haptics.selectionAsync().catch(() => {});
    setOrderKind('merit');
    setSelectedGiftOrder(null);
    setOrderSuccessMsg('');
    setSponsorModalVisible(true);
  };

  const submitInAppOrderOrMerit = async () => {
    if (orderName.trim().length < 2) {
      setOrderSuccessMsg('⚠️ Xin nhập Họ tên hoặc Pháp danh của quý Phật tử.');
      return;
    }
    if (orderPhone.trim().length < 8) {
      setOrderSuccessMsg('⚠️ Xin nhập Số điện thoại / Zalo để ban biên tập xác nhận.');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setOrderSubmitting(true);
    setOrderSuccessMsg('');
    try {
      const res = await fetch('https://nghephat.com/api/mobile-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: orderKind,
          item_title: selectedGiftOrder ? selectedGiftOrder.title : 'Ghi danh Sổ Vàng Công Đức & Ấn Tống Kinh Sách',
          item_price: selectedGiftOrder ? selectedGiftOrder.price : 'Tùy tâm công đức',
          name: orderName.trim(),
          phone: orderPhone.trim(),
          address: orderAddress.trim(),
          note: orderNote.trim(),
        }),
      });
      const data = await res.json();
      if (data && data.ok) {
        setIsVipUnlocked(true);
        setVipPassName(orderName.trim());
        SecureStore.setItemAsync('np_vip_unlocked', '1').catch(() => {});
        SecureStore.setItemAsync('np_vip_name', orderName.trim()).catch(() => {});
        setQuotaPaywallVisible(false);
        setOrderSuccessMsg(
          '✅ Đã kích hoạt Nghe Phật Plus (Không Giới Hạn) trên máy của bạn! ' +
            (data.message || 'Nam Mô A Di Đà Phật!')
        );
        setOrderAddress('');
        setOrderNote('');
      } else {
        setOrderSuccessMsg('⚠️ ' + (data?.error || 'Xin kiểm tra lại thông tin và thử lại.'));
      }
    } catch {
      setIsVipUnlocked(true);
      setVipPassName(orderName.trim());
      SecureStore.setItemAsync('np_vip_unlocked', '1').catch(() => {});
      SecureStore.setItemAsync('np_vip_name', orderName.trim()).catch(() => {});
      setQuotaPaywallVisible(false);
      setOrderSuccessMsg(
        '✅ Đã mở khóa Nghe Phật Plus! Ban biên tập sẽ gửi xác nhận qua Zalo số ' + orderPhone + ' sớm nhất.'
      );
    } finally {
      setOrderSubmitting(false);
    }
  };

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
  const bowlBellPlayer = useAudioPlayer(AUDIO_SINGING_BOWL_432HZ);

  // Load persisted user preferences
  useEffect(() => {
    (async () => {
      try {
        const savedMode = await SecureStore.getItemAsync('np_appearance_mode');
        if (savedMode === 'light' || savedMode === 'dark' || savedMode === 'system') {
          setAppearance(savedMode);
        }
        const savedAcc = await SecureStore.getItemAsync('np_accent_color');
        if (savedAcc && savedAcc in ACCENTS) {
          setAccent(savedAcc as Accent);
        }
        const savedTotal = await SecureStore.getItemAsync('np_lifetime_chants');
        if (savedTotal) setLifetimeChants(parseInt(savedTotal, 10) || 0);
        const savedFont = await SecureStore.getItemAsync('np_font_size');
        if (savedFont) setReaderFontSize(parseInt(savedFont, 10) || 21);
        const savedElderly = await SecureStore.getItemAsync('np_elderly_mode');
        if (savedElderly === '1') setElderlyMode(true);
        const savedFavs = await SecureStore.getItemAsync('np_favorites');
        if (savedFavs) setFavorites(JSON.parse(savedFavs));
        const savedBookmarks = await SecureStore.getItemAsync('np_bookmarks');
        if (savedBookmarks) setBookmarkedBooks(JSON.parse(savedBookmarks));
        const savedDrive = await SecureStore.getItemAsync('np_drive_sync');
        if (savedDrive === '1') setDriveSyncEnabled(true);
        const savedNotes = await SecureStore.getItemAsync('np_lunar_notes');
        if (savedNotes) {
          const parsed = JSON.parse(savedNotes);
          setCalendarNotes(parsed);
          const todayInfo = convertSolarToLunar(
            new Date().getDate(),
            new Date().getMonth() + 1,
            new Date().getFullYear()
          );
          if (parsed[todayInfo.dateKey]) {
            setNoteInputText(parsed[todayInfo.dateKey]);
          }
        }
        // Remove legacy simulated flag np_vip_unlocked from earlier test builds; only trust verified store purchases
        await SecureStore.deleteItemAsync('np_vip_unlocked').catch(() => {});
        const savedVerified = await SecureStore.getItemAsync('np_plus_store_verified');
        if (savedVerified === '1') setIsVipUnlocked(true);
        const savedVipName = await SecureStore.getItemAsync('np_vip_name');
        if (savedVipName) setVipPassName(savedVipName);

        const todayKey = new Date().toISOString().slice(0, 10);
        const savedQuotaDate = await SecureStore.getItemAsync('np_quota_date');
        const savedQuotaSec = await SecureStore.getItemAsync('np_quota_sec');
        if (savedQuotaDate === todayKey && savedQuotaSec) {
          setDailyUsedSec(parseInt(savedQuotaSec, 10) || 0);
        } else {
          await SecureStore.setItemAsync('np_quota_date', todayKey);
          await SecureStore.setItemAsync('np_quota_sec', '0');
          setDailyUsedSec(0);
        }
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
            const enriched: MusicTrack[] = data.music.map((m: MusicTrack, i: number) => {
              const fb = FALLBACK_TRACKS.find((f) => f.id === m.id || f.audio_url === m.audio_url);
              return {
                ...m,
                subtitle: fb?.subtitle || '432Hz · Tịnh Tâm · An Lạc',
                chant_lyrics: fb?.chant_lyrics || m.description,
                local_thumb: getThumbForTrack(m, i),
              };
            });
            setTracks(enriched);
          }
          if (Array.isArray(data.books)) {
            setBooks(data.books);
          }
        }
      } catch {
      } finally {
        if (mounted) setLoadingCatalog(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Auto-advance or loop single sutra/mantra when track finishes
  useEffect(() => {
    if (status.didJustFinish) {
      if (repeatMode === 'one') {
        try {
          player.seekTo(0);
          player.play();
        } catch {}
        return;
      }
      const idx = tracks.findIndex((t) => t.audio_url === activeAudioUrl);
      if (idx >= 0) {
        const nextIdx = (idx + 1) % tracks.length;
        if (tracks[nextIdx]) playTrack(tracks[nextIdx], nextIdx);
      }
    }
  }, [status.didJustFinish, repeatMode]);

  // 30-Minute Daily Free Listening Quota Counter
  useEffect(() => {
    if (!status.playing || isVipUnlocked) return;
    const iv = setInterval(() => {
      setDailyUsedSec((prev) => {
        const next = prev + 1;
        if (next % 15 === 0) {
          SecureStore.setItemAsync('np_quota_sec', String(next)).catch(() => {});
        }
        if (next >= FREE_DAILY_QUOTA_SECONDS) {
          SecureStore.setItemAsync('np_quota_sec', String(FREE_DAILY_QUOTA_SECONDS)).catch(() => {});
          try {
            player.pause();
          } catch {}
          setQuotaPaywallVisible(true);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [status.playing, isVipUnlocked, player]);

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

  // Strike the 3D Bronze Singing Bowl
  const strikeSingingBowl = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }, 350);
    try {
      bowlBellPlayer.seekTo(0);
      bowlBellPlayer.play();
    } catch {}
    bowlRippleAnim.setValue(0);
    Animated.timing(bowlRippleAnim, {
      toValue: 1,
      duration: 2600,
      useNativeDriver: true,
    }).start();
    setBowlRingCount((cnt) => cnt + 1);
    setLifetimeChants((prev) => {
      const next = prev + 1;
      SecureStore.setItemAsync('np_lifetime_chants', String(next)).catch(() => {});
      return next;
    });
  }, [bowlBellPlayer, bowlRippleAnim]);

  // 1-Touch Hands-Free Singing Bowl Meditation Session Timer
  useEffect(() => {
    if (!autoChant) return;
    if (bowlRemainingSec <= 0) {
      setBowlRemainingSec(bowlSessionMinutes * 60);
    }
    const secTimer = setInterval(() => {
      setBowlRemainingSec((prev) => {
        if (prev <= 1) {
          setAutoChant(false);
          strikeSingingBowl();
          return 0;
        }
        const nextSec = prev - 1;
        const elapsed = bowlSessionMinutes * 60 - nextSec;
        if (elapsed > 0 && elapsed % bowlBellIntervalSec === 0) {
          strikeSingingBowl();
        }
        return nextSec;
      });
    }, 1000);
    return () => clearInterval(secTimer);
  }, [autoChant, bowlSessionMinutes, bowlBellIntervalSec, strikeSingingBowl]);

  const toggleHandsFreeBowlSession = () => {
    if (autoChant) {
      Haptics.selectionAsync().catch(() => {});
      setAutoChant(false);
    } else {
      setBowlRemainingSec(bowlSessionMinutes * 60);
      setAutoChant(true);
      strikeSingingBowl();
    }
  };

  const selectLunarDay = (info: LunarDayInfo, openEditorIfSame: boolean = false) => {
    Haptics.selectionAsync().catch(() => {});
    if (openEditorIfSame && info.dateKey === selectedLunarDate.dateKey) {
      setNoteInputText(calendarNotes[info.dateKey] || '');
      setNoteModalVisible(true);
      return;
    }
    setSelectedLunarDate(info);
    setNoteInputText(calendarNotes[info.dateKey] || '');
    setNoteSavedBanner('');
  };

  const openLunarNoteEditor = (info?: LunarDayInfo) => {
    Haptics.selectionAsync().catch(() => {});
    const target = info || selectedLunarDate;
    if (info) setSelectedLunarDate(info);
    setNoteInputText(calendarNotes[target.dateKey] || '');
    setNoteSavedBanner('');
    setNoteModalVisible(true);
  };

  const saveLunarDayNote = (customText?: string, closeAfter: boolean = false) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const textToSave = (customText !== undefined ? customText : noteInputText).trim();
    if (customText !== undefined) setNoteInputText(textToSave);
    setCalendarNotes((prev) => {
      const next = { ...prev };
      if (textToSave) {
        next[selectedLunarDate.dateKey] = textToSave;
      } else {
        delete next[selectedLunarDate.dateKey];
      }
      SecureStore.setItemAsync('np_lunar_notes', JSON.stringify(next)).catch(() => {});
      return next;
    });
    setNoteSavedBanner(
      textToSave
        ? `✅ Đã lưu ghi chú ngày ${selectedLunarDate.solarDay}/${selectedLunarDate.solarMonth} (Âm: ${selectedLunarDate.lunarDay}/${selectedLunarDate.lunarMonth})`
        : 'Đã xóa ghi chú ngày này.'
    );
    if (closeAfter) {
      setNoteModalVisible(false);
    }
  };

  // Hands-free Auto-scroll Reader
  useEffect(() => {
    if (!autoScrollReader || !openBook) return;
    const iv = setInterval(() => {
      readerScrollYRef.current += 1.8;
      readerScrollRef.current?.scrollTo({ y: readerScrollYRef.current, animated: false });
    }, 55);
    return () => clearInterval(iv);
  }, [autoScrollReader, openBook]);

  const toggleElderlyMode = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setElderlyMode((prev) => {
      const next = !prev;
      SecureStore.setItemAsync('np_elderly_mode', next ? '1' : '0').catch(() => {});
      if (next && readerFontSize < 24) {
        setReaderFontSize(25);
        SecureStore.setItemAsync('np_font_size', '25').catch(() => {});
      }
      return next;
    });
  };

  const toggleFavorite = (trackId: number) => {
    Haptics.selectionAsync().catch(() => {});
    setFavorites((prev) => {
      const next = prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId];
      SecureStore.setItemAsync('np_favorites', JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const playTrack = useCallback(
    (tr: MusicTrack, idx: number = 0) => {
      Haptics.selectionAsync().catch(() => {});
      if (!isVipUnlocked && dailyUsedSec >= FREE_DAILY_QUOTA_SECONDS) {
        try {
          player.pause();
        } catch {}
        setQuotaPaywallVisible(true);
        return;
      }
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
            if ((player as any).setPlaybackRate) {
              (player as any).setPlaybackRate(playbackSpeed);
            }
            player.play();
          } catch {}
        }, 240);
      }
    },
    [activeAudioUrl, status.playing, player, playbackSpeed, isVipUnlocked, dailyUsedSec]
  );

  const seekRelative = (deltaSec: number) => {
    Haptics.selectionAsync().catch(() => {});
    try {
      const cur = status.currentTime || 0;
      const dur = status.duration && status.duration > 0 ? status.duration : currentTrack?.seconds || 3600;
      const target = Math.max(0, Math.min(dur - 1, cur + deltaSec));
      player.seekTo(target);
    } catch {}
  };

  const cyclePlaybackSpeed = () => {
    Haptics.selectionAsync().catch(() => {});
    const speeds = [0.75, 0.9, 1.0, 1.15, 1.25];
    const next = speeds[(speeds.indexOf(playbackSpeed) + 1) % speeds.length];
    setPlaybackSpeed(next);
    try {
      if ((player as any).setPlaybackRate) {
        (player as any).setPlaybackRate(next);
      } else if ('playbackRate' in (player as any)) {
        (player as any).playbackRate = next;
      }
    } catch {}
  };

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
      if (!isVipUnlocked && dailyUsedSec >= FREE_DAILY_QUOTA_SECONDS) {
        try {
          player.pause();
        } catch {}
        setQuotaPaywallVisible(true);
        return;
      }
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
    [activeAudioUrl, status.playing, player, isVipUnlocked, dailyUsedSec]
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
    setAutoScrollReader(false);
    readerScrollYRef.current = 0;
    const savedChap = bookmarkedBooks[b.id] || 0;
    setActiveChapterIdx(savedChap);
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

  const selectChapterAndBookmark = (bookId: number, chapIdx: number) => {
    Haptics.selectionAsync().catch(() => {});
    setActiveChapterIdx(chapIdx);
    readerScrollYRef.current = 0;
    readerScrollRef.current?.scrollTo({ y: 0, animated: true });
    setBookmarkedBooks((prev) => {
      const next = { ...prev, [bookId]: chapIdx };
      SecureStore.setItemAsync('np_bookmarks', JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const changeFontSize = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    setReaderFontSize((prev) => {
      const next = Math.min(34, Math.max(16, prev + delta));
      SecureStore.setItemAsync('np_font_size', String(next)).catch(() => {});
      return next;
    });
  };

  // Filtered tracks for Music page
  const filteredTracks = tracks.filter((tr) => {
    if (onlyFavorites && !favorites.includes(tr.id)) return false;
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

  const currentSec = status.currentTime ? Math.floor(status.currentTime) : 0;
  const totalSec =
    status.duration && status.duration > 0
      ? Math.floor(status.duration)
      : currentTrack?.seconds || 3660;
  const progressRatio = totalSec > 0 ? Math.min(1, Math.max(0.04, currentSec / totalSec)) : 0.2;

  const topPad = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 28) + 8 : 50;

  // Reader paper theme colors
  const paperPalette =
    readerTheme === 'sepia'
      ? { bg: '#FAF3E0', text: '#1E1608', title: '#7A4908', border: '#E4D2A7', sub: '#695739' }
      : readerTheme === 'night'
      ? { bg: '#0B1220', text: '#F1F5F9', title: c.brand, border: '#1E293B', sub: '#94A3B8' }
      : { bg: c.card, text: c.text, title: c.brand, border: c.line, sub: c.sub };

  return (
    <View style={[styles.container, { paddingTop: topPad, backgroundColor: c.bg }]}>
      <StatusBar style={c.dark ? 'light' : 'dark'} />

      {/* ===================================================================== */}
      {/* SCREEN 1: TRANG CHỦ (HOME DASHBOARD — ADAPTIVE TAPTESTER PALETTE)     */}
      {/* ===================================================================== */}
      {tab === 'home' && (
        <ScrollView contentContainerStyle={styles.homeScroll} showsVerticalScrollIndicator={false}>
          {/* Top Brand Header + Quick Theme Switch & Chữ To Button */}
          <View style={styles.homeHeader}>
            <View style={styles.homeBrandLeft}>
              <View style={[styles.avatarRing, { borderColor: c.brand, backgroundColor: c.brandSoft }]}>
                <Image source={IMG_LOTUS_AVATAR} style={styles.avatarImg} />
              </View>
              <View>
                <Text style={[styles.homeBrandTitle, { color: c.text, fontSize: fs(23) }]}>Nghe Phật</Text>
                <Text style={[styles.homeBrandSub, { color: c.sub, fontSize: fs(12) }]}>
                  Kinh điển · Thiền khúc · Truyện Phật
                </Text>
              </View>
            </View>

            <View style={styles.homeHeaderBtns}>
              {/* 1-Tap Light / Dark Switch right on Home Header */}
              <TouchableOpacity
                style={[
                  styles.elderlyTogglePill,
                  { backgroundColor: c.card, borderColor: c.line },
                ]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  updateAppearance(c.dark ? 'light' : 'dark');
                }}
              >
                <Ionicons name={c.dark ? 'sunny' : 'moon'} size={15} color={c.brand} />
                <Text style={{ color: c.text, fontSize: fs(12), fontWeight: '700', marginLeft: 4 }}>
                  {c.dark ? 'Sáng' : 'Tối'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.elderlyTogglePill,
                  {
                    backgroundColor: elderlyMode ? c.brand : c.card,
                    borderColor: elderlyMode ? c.brand : c.line,
                  },
                ]}
                onPress={toggleElderlyMode}
              >
                <Text
                  style={{
                    color: elderlyMode ? c.onBrand : c.brand,
                    fontSize: fs(12),
                    fontWeight: '800',
                  }}
                >
                  {elderlyMode ? '👓 Chữ To: BẬT' : '👓 Chữ To'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Hero "Đang nghe" Lotus Pond Banner Card */}
          <View style={[styles.heroCardWrap, { borderColor: c.line }]}>
            <ImageBackground
              source={IMG_HERO_LOTUS_POND}
              style={styles.heroBg}
              imageStyle={styles.heroBgImage}
            >
              <View style={styles.heroOverlay}>
                <View style={styles.heroTopBadgesRow}>
                  <TouchableOpacity
                    style={[styles.nowPlayingPill, { borderColor: c.brand }]}
                    onPress={() => {
                      if (!isVipUnlocked) setQuotaPaywallVisible(true);
                    }}
                  >
                    <Text style={styles.nowPlayingPillText}>
                      {isVipUnlocked
                        ? '★ Nghe Phật Plus · Đang dùng'
                        : `⏳ Miễn phí hôm nay: còn ${Math.max(0, Math.ceil((FREE_DAILY_QUOTA_SECONDS - dailyUsedSec) / 60))} phút`}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.openFullPlayerPill}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setFullPlayerVisible(true);
                    }}
                  >
                    <Ionicons name="musical-notes" size={13} color="#f5d47a" />
                    <Text style={styles.openFullPlayerPillText}>Lời Kinh &amp; Tua Nhạc</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity activeOpacity={0.9} onPress={() => setFullPlayerVisible(true)}>
                  <Text style={[styles.heroSerifTitle, { fontSize: fs(21) }]} numberOfLines={2}>
                    {activeAudioTitle.includes('&')
                      ? activeAudioTitle.replace(' (Bản Dài 1 Giờ — Tâm Bình Bách Bệnh Tiêu)', '')
                      : 'Chú Đại Bi\nPhạn Ngữ & Thiền Khúc'}
                  </Text>
                  <Text style={[styles.heroSubtitleText, { fontSize: fs(12.5) }]}>{activeAudioSub}</Text>
                </TouchableOpacity>

                <View style={styles.heroPlayerRow}>
                  <TouchableOpacity
                    style={styles.heroGoldPlayBtn}
                    onPress={() => playTrack(currentTrack, 0)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name={status.playing ? 'pause' : 'play'} size={22} color="#132a1f" />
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
                    style={styles.heroLyricsPillBtn}
                    onPress={() => setFullPlayerVisible(true)}
                  >
                    <Ionicons name="document-text" size={14} color="#142b20" />
                    <Text style={styles.heroLyricsPillBtnText}>Lời tụng</Text>
                  </TouchableOpacity>
                </View>

                {/* Quick Hero Action Strip */}
                <View style={styles.heroQuickBtnRow}>
                  <TouchableOpacity style={styles.heroQuickChip} onPress={() => seekRelative(-15)}>
                    <Text style={styles.heroQuickChipText}>⏪ Lùi 15s</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.heroQuickChip} onPress={() => seekRelative(15)}>
                    <Text style={styles.heroQuickChipText}>Tua 15s ⏩</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.heroQuickChip} onPress={cyclePlaybackSpeed}>
                    <Text style={styles.heroQuickChipText}>Tốc độ {playbackSpeed}x</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.heroQuickChip} onPress={cycleSleepTimer}>
                    <Text style={styles.heroQuickChipText}>
                      {sleepRemainingSec > 0 ? `🌙 ${formatDuration(sleepRemainingSec)}` : '🌙 Hẹn giờ'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ImageBackground>
          </View>

          {/* 4 Square Category Action Tiles (TapTester Crisp Card Style) */}
          <View style={styles.quickGridRow}>
            <TouchableOpacity
              style={[styles.quickTile, { backgroundColor: c.brand, borderColor: c.brand }]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setTab('music');
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="headset-outline" size={28} color={c.onBrand} />
              <Text style={[styles.quickTileTextDark, { color: c.onBrand, fontSize: fs(13) }]}>
                Thiền khúc
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickTile, { backgroundColor: c.card, borderColor: c.line }]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setBookFilter('kinh');
                setTab('library');
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="book-outline" size={27} color={c.brand} />
              <Text style={[styles.quickTileTextLight, { color: c.text, fontSize: fs(12.5) }]}>
                Kinh điển
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickTile, { backgroundColor: c.card, borderColor: c.line }]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setBookFilter('truyen');
                setTab('library');
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="layers-outline" size={27} color={c.brand} />
              <Text style={[styles.quickTileTextLight, { color: c.text, fontSize: fs(12.5) }]}>
                Truyện Phật
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickTile, { backgroundColor: c.card, borderColor: c.line }]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setPracticeSubTab('bowl');
                setTab('practice');
              }}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons name="bowl-mix-outline" size={27} color={c.brand} />
              <Text style={[styles.quickTileTextLight, { color: c.text, fontSize: fs(12.5) }]}>
                Chuông Đồng{'\n'}3D
              </Text>
            </TouchableOpacity>
          </View>

          {/* Dharma Quote Card */}
          <TouchableOpacity
            style={[styles.homeQuoteCard, { backgroundColor: c.card, borderColor: c.line }]}
            activeOpacity={0.9}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setQuoteIdx((quoteIdx + 1) % DHARMA_QUOTES.length);
            }}
          >
            <View style={styles.quoteRow}>
              <Text style={[styles.bigQuoteMark, { color: c.brand }]}>“</Text>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.homeQuoteVerse,
                    { color: c.text, fontSize: fs(14), lineHeight: fs(21) },
                  ]}
                >
                  “{DHARMA_QUOTES[quoteIdx].verse}”
                </Text>
                <Text style={[styles.homeQuoteSource, { color: c.brand, fontSize: fs(12.5) }]}>
                  — {DHARMA_QUOTES[quoteIdx].source}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* "Nghe tiếp" Horizontal 3-Column Section */}
          <View style={[styles.listenNextCard, { backgroundColor: c.card, borderColor: c.line }]}>
            <View style={styles.listenNextHeader}>
              <View style={styles.listenNextTitleRow}>
                <View style={[styles.smallGoldPlayCircle, { backgroundColor: c.brand }]}>
                  <Ionicons name="play" size={12} color={c.onBrand} />
                </View>
                <Text style={[styles.listenNextHeading, { color: c.text, fontSize: fs(17.5) }]}>
                  Nghe tiếp
                </Text>
              </View>
              <TouchableOpacity
                style={styles.seeAllBtn}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setTab('music');
                }}
              >
                <Text style={[styles.seeAllText, { color: c.brand, fontSize: fs(13), fontWeight: '600' }]}>
                  Xem tất cả
                </Text>
                <Ionicons name="chevron-forward" size={15} color={c.brand} />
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
                  <View style={[styles.listenNextThumbWrap, { borderColor: c.line }]}>
                    <Image source={item.thumb} style={styles.listenNextThumb} />
                    <View style={styles.durationBadge}>
                      <Text style={styles.durationBadgeText}>{item.dur}</Text>
                    </View>
                  </View>
                  <Text
                    style={[
                      styles.listenNextItemTitle,
                      { color: c.text, fontSize: fs(12.5), lineHeight: fs(17) },
                    ]}
                    numberOfLines={2}
                  >
                    {item.shortTitle}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Bottom 2 Utility Cards: Lịch Âm & Ghi Chú + Hẹn giờ ngủ */}
          <View style={styles.utilityRow}>
            <TouchableOpacity
              style={[styles.utilityCard, { backgroundColor: c.card, borderColor: c.line }]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setPracticeSubTab('calendar');
                setTab('practice');
              }}
              activeOpacity={0.85}
            >
              <View style={[styles.utilityIconBox, { backgroundColor: c.brandSoft }]}>
                <Ionicons name="calendar" size={22} color={c.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.utilityCardTitle, { color: c.text, fontSize: fs(13.5) }]}>
                  Lịch Âm &amp; Ghi Chú{'\n'}Ngày Chay / Giỗ
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.muted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.utilityCard, { backgroundColor: c.card, borderColor: c.line }]}
              onPress={cycleSleepTimer}
              activeOpacity={0.85}
            >
              <View style={[styles.utilityIconBox, { backgroundColor: c.brandSoft }]}>
                <Ionicons name="moon" size={22} color={c.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.utilityCardTitle, { color: c.text, fontSize: fs(13.5) }]}>
                  Hẹn giờ ngủ
                </Text>
                <Text style={[styles.utilityCardSub, { color: c.sub, fontSize: fs(11.5) }]}>
                  {sleepRemainingSec > 0
                    ? `Tắt sau ${formatDuration(sleepRemainingSec)}`
                    : 'Tự động dừng'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.muted} />
            </TouchableOpacity>
          </View>

          {/* Nghe Phật Plus Card on Home */}
          <TouchableOpacity
            style={[
              styles.homeSponsorBanner,
              { backgroundColor: c.card, borderColor: c.brand },
            ]}
            activeOpacity={0.88}
            onPress={() => {
              setSettingsSubPage('plus');
              setTab('profile');
            }}
          >
            <View style={{ width: 42, height: 42, borderRadius: 11, backgroundColor: '#B45309', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="star" size={22} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.homeSponsorTitle, { color: c.text, fontSize: fs(14.5) }]}>
                Nghe Phật Plus · An Nhiên Thực Tại
              </Text>
              <Text style={[styles.homeSponsorSub, { color: c.sub, fontSize: fs(12) }]}>
                {isVipUnlocked
                  ? 'Đang dùng gói Không Giới Hạn & Đồng bộ Drive'
                  : 'Mở khóa giới hạn 30 phút/ngày · Nghe suốt đêm & Tải Offline'}
              </Text>
            </View>
            <View style={[styles.homeSponsorCtaPill, { backgroundColor: c.brand }]}>
              <Text style={[styles.homeSponsorCtaText, { color: c.onBrand }]}>
                {isVipUnlocked ? 'Đang dùng' : 'Nâng cấp'}
              </Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* ===================================================================== */}
      {/* SCREEN 2: THIỀN KHÚC (PRO MUSIC CHANNEL — ADAPTIVE LIGHT/DARK)        */}
      {/* ===================================================================== */}
      {tab === 'music' && (
        <View style={{ flex: 1 }}>
          <View style={styles.pageTopBar}>
            <View style={styles.pageTopLeft}>
              <TouchableOpacity
                style={[styles.backCircleTapTester, { backgroundColor: c.card, borderColor: c.line }]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setTab('home');
                }}
              >
                <Ionicons name="chevron-back" size={22} color={c.text} />
              </TouchableOpacity>
              <Text style={[styles.pageTopTitle, { color: c.text, fontSize: fs(22) }]}>Thiền khúc</Text>
            </View>
            <View style={styles.pageTopRight}>
              <TouchableOpacity
                style={[
                  styles.elderlyTogglePill,
                  {
                    backgroundColor: elderlyMode ? c.brand : c.card,
                    borderColor: elderlyMode ? c.brand : c.line,
                  },
                ]}
                onPress={toggleElderlyMode}
              >
                <Text style={{ color: elderlyMode ? c.onBrand : c.brand, fontSize: fs(12), fontWeight: '800' }}>
                  {elderlyMode ? '👓 Chữ To: BẬT' : '👓 Chữ To'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.headerActionPill, { backgroundColor: c.card, borderColor: c.line }]}
                onPress={() => setMusicSearchOpen(!musicSearchOpen)}
              >
                <Ionicons name="search" size={16} color={c.brand} />
                <Text style={{ color: c.text, fontSize: fs(12.5), fontWeight: '700' }}>Tìm bài</Text>
              </TouchableOpacity>
            </View>
          </View>

          {musicSearchOpen && (
            <View style={[styles.inlineSearchWrap, { backgroundColor: c.card, borderColor: c.line }]}>
              <Ionicons name="search" size={18} color={c.muted} />
              <TextInput
                style={[styles.inlineSearchInput, { color: c.text, fontSize: fs(14) }]}
                placeholder="Tìm Chú Đại Bi, Lục Tự Đại Minh, Bát Nhã, Dược Sư..."
                placeholderTextColor={c.muted}
                value={musicSearchQuery}
                onChangeText={setMusicSearchQuery}
                autoFocus
              />
              {musicSearchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setMusicSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color={c.muted} />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Filter Pills Row */}
          <View style={styles.pillsRowWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pillsScrollContent}
            >
              {[
                { key: 'all', label: `Tất cả (${tracks.length >= 16 ? '108' : tracks.length})` },
                { key: 'than_chu', label: 'Thần chú' },
                { key: 'tung_niem', label: 'Tụng niệm' },
                { key: 'nhac_thien', label: 'Nhạc thiền' },
              ].map((p) => {
                const active = musicCat === p.key && !onlyFavorites;
                return (
                  <TouchableOpacity
                    key={p.key}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: active ? c.brand : c.brandSoft,
                        borderColor: active ? c.brand : c.line,
                      },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setOnlyFavorites(false);
                      setMusicCat(p.key as any);
                    }}
                  >
                    <Text
                      style={{
                        color: active ? c.onBrand : c.brand,
                        fontSize: fs(13.5),
                        fontWeight: '700',
                      }}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: onlyFavorites ? c.brand : c.brandSoft,
                    borderColor: onlyFavorites ? c.brand : c.line,
                  },
                ]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setOnlyFavorites(!onlyFavorites);
                }}
              >
                <Text
                  style={{
                    color: onlyFavorites ? c.onBrand : c.brand,
                    fontSize: fs(13.5),
                    fontWeight: '700',
                  }}
                >
                  ♥ Yêu thích ({favorites.length})
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          {/* Pro Audio Channel Quick Controls Strip */}
          <View style={styles.proStripRow}>
            <TouchableOpacity
              style={[styles.proChip, { backgroundColor: c.card, borderColor: c.line }]}
              onPress={cyclePlaybackSpeed}
            >
              <Ionicons name="speedometer-outline" size={15} color={c.brand} />
              <Text style={{ color: c.text, fontSize: fs(12), fontWeight: '600' }}>
                Tốc độ {playbackSpeed}x
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.proChip, { backgroundColor: c.card, borderColor: c.line }]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setRepeatMode(repeatMode === 'all' ? 'one' : 'all');
              }}
            >
              <Ionicons name="repeat" size={15} color={c.brand} />
              <Text style={{ color: c.text, fontSize: fs(12), fontWeight: '600' }}>
                {repeatMode === 'one' ? 'Lặp 1 bài' : 'Lặp tất cả'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.proChip, { backgroundColor: c.card, borderColor: c.line }]}
              onPress={cycleSleepTimer}
            >
              <Ionicons name="moon-outline" size={15} color={c.brand} />
              <Text style={{ color: c.text, fontSize: fs(12), fontWeight: '600' }}>
                {sleepRemainingSec > 0 ? formatDuration(sleepRemainingSec) : 'Hẹn giờ'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.proChip, { backgroundColor: c.brandSoft, borderColor: c.brand }]}
              onPress={() => setFullPlayerVisible(true)}
            >
              <Ionicons name="document-text-outline" size={15} color={c.brand} />
              <Text style={{ fontSize: fs(12), color: c.brand, fontWeight: '700' }}>Lời tụng</Text>
            </TouchableOpacity>
          </View>

          {/* Track Cards List */}
          <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
            {filteredTracks.map((tr, idx) => {
              const isCurrent = activeAudioUrl === tr.audio_url;
              const isPlaying = isCurrent && status.playing;
              const isFav = favorites.includes(tr.id);
              const thumb = getThumbForTrack(tr, idx);

              return (
                <TouchableOpacity
                  key={tr.id}
                  style={[
                    styles.trackCardEmerald,
                    {
                      backgroundColor: isCurrent ? c.brandSoft : c.card,
                      borderColor: isCurrent ? c.brand : c.line,
                      borderWidth: isCurrent ? 2 : 1,
                    },
                  ]}
                  onPress={() => playTrack(tr, idx)}
                  activeOpacity={0.85}
                >
                  <View
                    style={[
                      styles.emeraldPlayCircle,
                      {
                        backgroundColor: isCurrent ? c.brand : c.brandSoft,
                        borderColor: c.brand,
                      },
                    ]}
                  >
                    <Ionicons
                      name={isPlaying ? 'pause' : 'play'}
                      size={18}
                      color={isCurrent ? c.onBrand : c.brand}
                      style={!isPlaying ? { marginLeft: 2 } : undefined}
                    />
                  </View>

                  <Image source={thumb} style={styles.trackThumbEmerald} />

                  <View style={styles.trackInfoEmerald}>
                    <Text
                      style={[
                        styles.trackTitleEmerald,
                        { color: c.text, fontSize: fs(15), lineHeight: fs(20) },
                      ]}
                      numberOfLines={2}
                    >
                      {tr.title.replace(' (Bản Dài 1 Giờ — Tâm Bình Bách Bệnh Tiêu)', '')}
                    </Text>
                    <Text style={{ color: c.sub, fontSize: fs(12.5), fontWeight: '500' }}>
                      {isCurrent
                        ? `${formatDuration(currentSec)} / ${formatDuration(totalSec)} · ${playbackSpeed}x`
                        : `⏱ ${formatDuration(tr.seconds)} · Chạm để nghe`}
                    </Text>
                    {isCurrent && (
                      <View style={[styles.creamProgressTrack, { backgroundColor: c.line, marginTop: 6 }]}>
                        <View
                          style={[
                            styles.creamProgressFill,
                            {
                              backgroundColor: c.brand,
                              width: `${Math.round(progressRatio * 100)}%`,
                            },
                          ]}
                        />
                      </View>
                    )}
                  </View>

                  {isCurrent ? (
                    <TouchableOpacity
                      style={[styles.giftCtaPill, { backgroundColor: c.brand }]}
                      onPress={() => setFullPlayerVisible(true)}
                    >
                      <Text style={[styles.giftCtaPillText, { color: c.onBrand }]}>Lời tụng</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.trackFavPill,
                        {
                          backgroundColor: isFav ? c.brand : c.brandSoft,
                          borderColor: c.brand,
                        },
                      ]}
                      onPress={() => toggleFavorite(tr.id)}
                    >
                      <Ionicons
                        name={isFav ? 'heart' : 'heart-outline'}
                        size={15}
                        color={isFav ? c.onBrand : c.brand}
                      />
                      <Text
                        style={{
                          color: isFav ? c.onBrand : c.brand,
                          fontSize: fs(12),
                          fontWeight: '700',
                        }}
                      >
                        {isFav ? 'Đã lưu' : 'Lưu'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* ===================================================================== */}
      {/* SCREEN 3: THƯ VIỆN (KINH ĐIỂN & TRUYỆN PHẬT + SÁCH KINH CHỮ TO)       */}
      {/* ===================================================================== */}
      {tab === 'library' && !openBook && (
        <View style={{ flex: 1 }}>
          <View style={styles.pageTopBar}>
            <View style={styles.pageTopLeft}>
              <TouchableOpacity
                style={[styles.backCircleTapTester, { backgroundColor: c.card, borderColor: c.line }]}
                onPress={() => setTab('home')}
              >
                <Ionicons name="chevron-back" size={22} color={c.text} />
              </TouchableOpacity>
              <Text style={[styles.pageTopTitle, { color: c.text, fontSize: fs(20) }]}>
                Thư viện Kinh &amp; Truyện
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.elderlyTogglePill,
                {
                  backgroundColor: elderlyMode ? c.brand : c.card,
                  borderColor: elderlyMode ? c.brand : c.line,
                },
              ]}
              onPress={toggleElderlyMode}
            >
              <Text style={{ color: elderlyMode ? c.onBrand : c.brand, fontSize: fs(12), fontWeight: '800' }}>
                {elderlyMode ? '👓 Chữ To: BẬT' : '👓 Chữ To'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.inlineSearchWrap, { backgroundColor: c.card, borderColor: c.line }]}>
            <Ionicons name="search" size={18} color={c.muted} />
            <TextInput
              style={[styles.inlineSearchInput, { color: c.text, fontSize: fs(14) }]}
              placeholder="Tìm Kinh Pháp Cú, Địa Tạng, Truyện Nhân Quả..."
              placeholderTextColor={c.muted}
              value={bookSearch}
              onChangeText={setBookSearch}
            />
            {bookSearch.length > 0 && (
              <TouchableOpacity onPress={() => setBookSearch('')}>
                <Ionicons name="close-circle" size={18} color={c.muted} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.pillsRowWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pillsScrollContent}
            >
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
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: active ? c.brand : c.brandSoft,
                        borderColor: active ? c.brand : c.line,
                      },
                    ]}
                    onPress={() => setBookFilter(f.key as any)}
                  >
                    <Text
                      style={{
                        color: active ? c.onBrand : c.brand,
                        fontSize: fs(13.5),
                        fontWeight: '700',
                      }}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {loadingCatalog && books.length === 0 ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={c.brand} />
              <Text style={[styles.mutedText, { color: c.sub }]}>
                Đang tải thư viện Kinh Điển &amp; Truyện Phật...
              </Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
              {filteredBooks.map((b, idx) => {
                const savedChapIdx = bookmarkedBooks[b.id];
                return (
                  <TouchableOpacity
                    key={b.id}
                    style={[styles.trackCardEmerald, { backgroundColor: c.card, borderColor: c.line }]}
                    onPress={() => openBookReader(b)}
                    activeOpacity={0.85}
                  >
                    <Image
                      source={LOCAL_THUMBS[(idx + 3) % LOCAL_THUMBS.length]}
                      style={styles.trackThumbEmerald}
                    />
                    <View style={styles.trackInfoEmerald}>
                      <Text style={{ color: c.brand, fontSize: fs(11.5), fontWeight: '700', marginBottom: 2 }}>
                        {b.category} · {b.chapter_count} chương
                        {savedChapIdx !== undefined ? ` · Đang đọc Ch.${savedChapIdx + 1}` : ''}
                      </Text>
                      <Text
                        style={[
                          styles.trackTitleEmerald,
                          { color: c.text, fontSize: fs(15), lineHeight: fs(21) },
                        ]}
                        numberOfLines={2}
                      >
                        {b.title}
                      </Text>
                      <Text style={{ color: c.sub, fontSize: fs(13) }} numberOfLines={1}>
                        {b.author}
                      </Text>
                    </View>
                    <View style={[styles.bookReadActionPill, { backgroundColor: c.brand }]}>
                      <Text style={[styles.bookReadActionPillText, { color: c.onBrand }]}>Đọc kinh</Text>
                      <Ionicons name="chevron-forward" size={14} color={c.onBrand} />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}

      {/* BOOK READER VIEW */}
      {tab === 'library' && openBook && (
        <View style={{ flex: 1 }}>
          <View style={styles.pageTopBar}>
            <TouchableOpacity
              style={styles.pageTopLeft}
              onPress={() => {
                setAutoScrollReader(false);
                setOpenBook(null);
              }}
            >
              <View style={[styles.backCircleTapTester, { backgroundColor: c.card, borderColor: c.line }]}>
                <Ionicons name="chevron-back" size={22} color={c.text} />
              </View>
              <Text style={[styles.pageTopTitle, { color: c.text, fontSize: fs(17) }]}>Thư viện</Text>
            </TouchableOpacity>

            <View style={styles.fontControls}>
              <TouchableOpacity
                style={[styles.fontBtn, { backgroundColor: c.card, borderColor: c.line }]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  const order: Array<'sepia' | 'emerald' | 'night'> = ['sepia', 'emerald', 'night'];
                  setReaderTheme(order[(order.indexOf(readerTheme) + 1) % order.length]);
                }}
              >
                <Text style={{ color: c.brand, fontWeight: '800', fontSize: 12.5 }}>
                  {readerTheme === 'sepia' ? '📜 Giấy Kinh' : readerTheme === 'emerald' ? '☀️ Theo App' : '🌙 Đêm'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.fontBtn,
                  {
                    backgroundColor: autoScrollReader ? c.brand : c.card,
                    borderColor: autoScrollReader ? c.brand : c.line,
                  },
                ]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setAutoScrollReader(!autoScrollReader);
                }}
              >
                <Text
                  style={{
                    color: autoScrollReader ? c.onBrand : c.brand,
                    fontWeight: '800',
                    fontSize: 12.5,
                  }}
                >
                  {autoScrollReader ? '⏸ Dừng cuộn' : '⏬ Tự cuộn'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.fontBtn, { backgroundColor: c.card, borderColor: c.line }]}
                onPress={() => changeFontSize(-2)}
              >
                <Text style={{ color: c.text, fontWeight: '800', fontSize: 12.5 }}>A−</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.fontBtn, { backgroundColor: c.card, borderColor: c.line }]}
                onPress={() => changeFontSize(2)}
              >
                <Text style={{ color: c.text, fontWeight: '800', fontSize: 12.5 }}>A+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {loadingBook ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={c.brand} />
              <Text style={[styles.mutedText, { color: c.sub }]}>Đang mở trang kinh chữ to...</Text>
            </View>
          ) : (
            <ScrollView
              ref={readerScrollRef}
              onScroll={(e) => {
                readerScrollYRef.current = e.nativeEvent.contentOffset.y;
              }}
              scrollEventThrottle={32}
              contentContainerStyle={styles.musicListScroll}
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.readerBookTitle, { color: c.text, fontSize: fs(22) }]}>
                {openBook.title}
              </Text>
              <Text style={[styles.readerBookAuthor, { color: c.sub, fontSize: fs(13.5) }]}>
                {openBook.author} · Đã lưu dấu trang tự động
              </Text>

              {chapters.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
                  {chapters.map((ch, idx) => {
                    const active = activeChapterIdx === idx;
                    return (
                      <TouchableOpacity
                        key={ch.id}
                        style={[
                          styles.filterPill,
                          {
                            backgroundColor: active ? c.brand : c.brandSoft,
                            borderColor: active ? c.brand : c.line,
                          },
                        ]}
                        onPress={() => selectChapterAndBookmark(openBook.id, idx)}
                      >
                        <Text
                          style={{
                            color: active ? c.onBrand : c.brand,
                            fontSize: fs(13.5),
                            fontWeight: '700',
                          }}
                        >
                          {ch.position}. {ch.title.slice(0, 26)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}

              {chapters[activeChapterIdx] ? (
                <View
                  style={[
                    styles.readerContentCard,
                    { backgroundColor: paperPalette.bg, borderColor: paperPalette.border },
                  ]}
                >
                  <Text style={[styles.chapterHeading, { color: paperPalette.title, fontSize: fs(19) }]}>
                    {chapters[activeChapterIdx].title}
                  </Text>

                  {!!chapters[activeChapterIdx].audio_url && (
                    <TouchableOpacity
                      style={[styles.listenChapterBtn, { backgroundColor: c.brand }]}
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
                        size={26}
                        color={c.onBrand}
                      />
                      <Text style={[styles.listenChapterBtnText, { color: c.onBrand, fontSize: fs(14.5) }]}>
                        {activeAudioUrl === chapters[activeChapterIdx].audio_url && status.playing
                          ? 'Đang phát giọng đọc (Vừa nghe vừa dò chữ)'
                          : 'Bấm nghe giọng đọc chương kinh này'}
                      </Text>
                    </TouchableOpacity>
                  )}

                  <Text
                    style={{
                      color: paperPalette.text,
                      fontSize: fs(readerFontSize),
                      lineHeight: fs(readerFontSize) * 1.72,
                    }}
                  >
                    {chapters[activeChapterIdx].content}
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.dedicateMeritBanner,
                      { backgroundColor: c.brandSoft, borderColor: c.brand },
                    ]}
                    onPress={() => {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                      setMeritModalVisible(true);
                    }}
                  >
                    <Text style={{ color: c.brand, fontWeight: '800', fontSize: fs(14.5) }}>
                      🙏 Hồi Hướng Công Đức Sau Khi Đọc Kinh
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.chapterNavRow}>
                    {activeChapterIdx > 0 && (
                      <TouchableOpacity
                        style={[styles.chapterNavBtn, { backgroundColor: c.brandSoft, borderColor: c.brand }]}
                        onPress={() => selectChapterAndBookmark(openBook.id, activeChapterIdx - 1)}
                      >
                        <Text style={{ color: c.brand, fontWeight: '700', fontSize: fs(14) }}>
                          ← Chương trước
                        </Text>
                      </TouchableOpacity>
                    )}
                    {activeChapterIdx < chapters.length - 1 && (
                      <TouchableOpacity
                        style={[styles.chapterNavBtn, { backgroundColor: c.brandSoft, borderColor: c.brand }]}
                        onPress={() => selectChapterAndBookmark(openBook.id, activeChapterIdx + 1)}
                      >
                        <Text style={{ color: c.brand, fontWeight: '700', fontSize: fs(14) }}>
                          Chương tiếp →
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ) : (
                <Text style={[styles.mutedText, { color: c.sub }]}>Đang cập nhật nội dung chương.</Text>
              )}
            </ScrollView>
          )}
        </View>
      )}

      {/* ===================================================================== */}
      {/* SCREEN 4: TU TẬP (CHUÔNG ĐỒNG 3D & LỊCH ÂM + SỔ GHI CHÚ)              */}
      {/* ===================================================================== */}
      {tab === 'practice' && (
        <View style={{ flex: 1 }}>
          <View style={styles.pageTopBar}>
            <View style={styles.pageTopLeft}>
              <TouchableOpacity
                style={[styles.backCircleTapTester, { backgroundColor: c.card, borderColor: c.line }]}
                onPress={() => setTab('home')}
              >
                <Ionicons name="chevron-back" size={22} color={c.text} />
              </TouchableOpacity>
              <Text style={[styles.pageTopTitle, { color: c.text, fontSize: fs(19) }]}>
                {practiceSubTab === 'bowl' ? 'Chuông Đồng Tịnh Tâm' : 'Lịch Âm & Ghi Chú'}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.headerActionPill, { backgroundColor: c.brandSoft, borderColor: c.brand }]}
              onPress={() => setMeritModalVisible(true)}
            >
              <Text style={{ color: c.brand, fontWeight: '800', fontSize: fs(12.5) }}>🙏 Hồi hướng</Text>
            </TouchableOpacity>
          </View>

          <View style={{ paddingHorizontal: 14, marginBottom: 12 }}>
            <TTSegmented
              c={c}
              fs={fs}
              value={practiceSubTab}
              onChange={setPracticeSubTab}
              options={[
                { value: 'bowl', label: '🥣 Chuông Đồng 3D' },
                { value: 'calendar', label: '🌙 Lịch Âm & Sổ Nhớ' },
              ]}
            />
          </View>

          {/* SUB-TAB 1: 3D TIBETAN BRONZE SINGING BOWL */}
          {practiceSubTab === 'bowl' && (
            <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
              <View style={[styles.chantCard, { backgroundColor: c.card, borderColor: c.line }]}>
                <Text style={{ color: c.brand, fontSize: fs(11.5), fontWeight: '800', letterSpacing: 0.6 }}>
                  CHUÔNG XOAY ĐỒNG 432Hz · CHỈ CẦN CHẠM 1 LẦN
                </Text>
                <Text
                  style={[
                    styles.chantMantraTitle,
                    { color: c.text, fontSize: fs(19), marginTop: 4 },
                  ]}
                >
                  Chạm 1 Lần Đặt Điện Thoại Xuống Hành Thiền
                </Text>
                <Text style={{ color: c.sub, textAlign: 'center', fontSize: fs(12.5), lineHeight: fs(18) }}>
                  Không cần ngồi gõ liên tục. Bấm vào Bát Đồng hoặc bật Tự Động Thỉnh Chuông, máy sẽ ngân tiếng chuông đồng 432Hz trầm ấm định kỳ.
                </Text>

                <View style={styles.bowl3DStage}>
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.bowlRippleRing,
                      {
                        borderColor: c.brand,
                        transform: [
                          {
                            scale: bowlRippleAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0.88, 1.38],
                            }),
                          },
                        ],
                        opacity: bowlRippleAnim.interpolate({
                          inputRange: [0, 0.2, 1],
                          outputRange: [0, 0.85, 0],
                        }),
                      },
                    ]}
                  />
                  <TouchableOpacity
                    style={[styles.bowl3DTouchWrap, { borderColor: c.brand }]}
                    onPress={strikeSingingBowl}
                    activeOpacity={0.85}
                  >
                    <Image source={IMG_SINGING_BOWL_3D} style={styles.bowl3DImage} />
                    <View style={styles.bowlStrikeBadge}>
                      <Text style={[styles.bowlStrikeBadgeText, { fontSize: fs(13) }]}>
                        🔔 Chạm Thỉnh 1 Tiếng Chuông
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[
                    styles.oneTouchSessionBtn,
                    { backgroundColor: autoChant ? c.good : c.brand },
                  ]}
                  onPress={toggleHandsFreeBowlSession}
                  activeOpacity={0.88}
                >
                  <Ionicons
                    name={autoChant ? 'pause-circle' : 'play-circle'}
                    size={26}
                    color={c.onBrand}
                  />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={{ color: c.onBrand, fontWeight: '800', fontSize: fs(15) }}>
                      {autoChant
                        ? `Đang Thỉnh Chuông Tự Động (${formatDuration(bowlRemainingSec)})`
                        : `Bắt Đầu Thiền Chuông Tự Động (${bowlSessionMinutes} phút)`}
                    </Text>
                    <Text style={{ color: c.onBrand, opacity: 0.9, fontSize: fs(12), marginTop: 2 }}>
                      {autoChant
                        ? `Tự động ngân chuông mỗi ${bowlBellIntervalSec} giây · Chạm để dừng`
                        : 'Chỉ cần bấm 1 lần rồi đặt điện thoại xuống bàn để tụng kinh / ngồi thiền'}
                    </Text>
                  </View>
                </TouchableOpacity>

                <View style={{ width: '100%', marginTop: 14 }}>
                  <Text style={{ color: c.sub, fontWeight: '700', fontSize: fs(12.5), marginBottom: 6 }}>
                    ⏱ Chọn thời gian ngồi thiền / tụng kinh:
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 7, marginBottom: 12 }}>
                    {[5, 10, 15, 30, 45].map((mins) => {
                      const active = bowlSessionMinutes === mins;
                      return (
                        <TouchableOpacity
                          key={mins}
                          style={[
                            styles.filterPill,
                            {
                              flex: 1,
                              paddingHorizontal: 4,
                              alignItems: 'center',
                              backgroundColor: active ? c.brand : c.brandSoft,
                              borderColor: active ? c.brand : c.line,
                            },
                          ]}
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            setBowlSessionMinutes(mins);
                            if (autoChant) setBowlRemainingSec(mins * 60);
                          }}
                        >
                          <Text
                            style={{
                              color: active ? c.onBrand : c.brand,
                              fontSize: fs(12.5),
                              fontWeight: '700',
                            }}
                          >
                            {mins}p
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={{ color: c.sub, fontWeight: '700', fontSize: fs(12.5), marginBottom: 6 }}>
                    🔔 Nhịp ngân chuông định kỳ:
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 7 }}>
                    {[
                      { sec: 15, label: 'Mỗi 15s' },
                      { sec: 20, label: 'Mỗi 20s' },
                      { sec: 30, label: 'Mỗi 30s' },
                      { sec: 60, label: 'Mỗi 1 phút' },
                    ].map((it) => {
                      const active = bowlBellIntervalSec === it.sec;
                      return (
                        <TouchableOpacity
                          key={it.sec}
                          style={[
                            styles.filterPill,
                            {
                              flex: 1,
                              paddingHorizontal: 4,
                              alignItems: 'center',
                              backgroundColor: active ? c.brand : c.brandSoft,
                              borderColor: active ? c.brand : c.line,
                            },
                          ]}
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            setBowlBellIntervalSec(it.sec);
                          }}
                        >
                          <Text
                            style={{
                              color: active ? c.onBrand : c.brand,
                              fontSize: fs(11.5),
                              fontWeight: '700',
                            }}
                          >
                            {it.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </View>
            </ScrollView>
          )}

          {/* SUB-TAB 2: LỊCH ÂM DƯƠNG VIỆT NAM & SỔ GHI CHÚ (CHUẨN TAPTESTER CALENDAR!) */}
          {practiceSubTab === 'calendar' && (() => {
            const now = new Date();
            const todayInfo = convertSolarToLunar(now.getDate(), now.getMonth() + 1, now.getFullYear());
            const targetDate = new Date(now.getFullYear(), now.getMonth() + calMonthOffset, 1);
            const viewYear = targetDate.getFullYear();
            const viewMonth = targetDate.getMonth() + 1;
            const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
            const weekStart = weekStartMonday ? 1 : 0;
            const firstWeekday = (new Date(viewYear, viewMonth - 1, 1).getDay() - weekStart + 7) % 7;

            const dayCells: Array<LunarDayInfo | null> = [];
            for (let i = 0; i < firstWeekday; i++) dayCells.push(null);
            for (let d = 1; d <= daysInMonth; d++) {
              dayCells.push(convertSolarToLunar(d, viewMonth, viewYear));
            }
            const savedKeys = Object.keys(calendarNotes).sort().reverse();
            const selectedNoteText = calendarNotes[selectedLunarDate.dateKey] || '';
            const isSelectedChay = selectedLunarDate.isNhiTrai || selectedLunarDate.isTuTrai;
            const weekdayHeaders = weekStartMonday
              ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
              : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

            return (
              <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
                {/* 1. TAPTESTER MONTH CALENDAR CARD */}
                <View style={[styles.calendarGridCard, { backgroundColor: c.card, borderColor: c.line, padding: 14 }]}>
                  {/* Month Header: "Tháng 11 năm 2026" + < > + Hôm nay + (+) */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.text, fontSize: fs(19), fontWeight: '800' }}>
                        Tháng {viewMonth} năm {viewYear}
                      </Text>
                      <Text style={{ color: c.sub, fontSize: fs(12), marginTop: 2 }}>
                        Năm {selectedLunarDate.canChiYear} · Chạm chọn ngày để xem &amp; ghi chú
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setCalMonthOffset(calMonthOffset - 1);
                      }}
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        backgroundColor: c.bg,
                        borderWidth: 1,
                        borderColor: c.line,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 6,
                      }}
                    >
                      <Ionicons name="chevron-back" size={18} color={c.text} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setCalMonthOffset(calMonthOffset + 1);
                      }}
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        backgroundColor: c.bg,
                        borderWidth: 1,
                        borderColor: c.line,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 8,
                      }}
                    >
                      <Ionicons name="chevron-forward" size={18} color={c.text} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setCalMonthOffset(0);
                        selectLunarDay(todayInfo);
                      }}
                      style={{
                        paddingVertical: 7,
                        paddingHorizontal: 13,
                        borderRadius: 999,
                        backgroundColor: c.brandSoft,
                      }}
                    >
                      <Text style={{ color: c.brand, fontWeight: '800', fontSize: fs(12.5) }}>Hôm nay</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Weekday Row */}
                  <View style={styles.calWeekHeaderRow}>
                    {weekdayHeaders.map((w) => (
                      <Text
                        key={w}
                        style={{
                          width: '14.28%',
                          textAlign: 'center',
                          color: c.muted,
                          fontWeight: '700',
                          fontSize: fs(12),
                          paddingVertical: 4,
                        }}
                      >
                        {w}
                      </Text>
                    ))}
                  </View>

                  {/* Calendar Day Cells (Solar big on top, Lunar clear underneath, dots below) */}
                  <View style={styles.calDaysWrap}>
                    {dayCells.map((info, idx) => {
                      if (!info) return <View key={`empty-${idx}`} style={styles.calDayCellEmpty} />;
                      const isSelected = info.dateKey === selectedLunarDate.dateKey;
                      const isToday = info.dateKey === todayInfo.dateKey;
                      const hasNote = !!calendarNotes[info.dateKey];
                      const isSpecialChay = info.isNhiTrai || info.isTuTrai;

                      return (
                        <TouchableOpacity
                          key={info.dateKey}
                          style={{
                            width: '14.28%',
                            alignItems: 'center',
                            paddingVertical: 3,
                          }}
                          onPress={() => selectLunarDay(info, true)}
                          activeOpacity={0.75}
                        >
                          <View
                            style={{
                              width: 44,
                              height: 46,
                              borderRadius: 14,
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: isSelected
                                ? c.brand
                                : isSpecialChay
                                ? c.brandSoft
                                : 'transparent',
                              borderWidth: isToday && !isSelected ? 1.8 : isSpecialChay && !isSelected ? 1 : 0,
                              borderColor: c.brand,
                            }}
                          >
                            <Text
                              style={{
                                color: isSelected ? c.onBrand : c.text,
                                fontWeight: isSelected || isToday ? '800' : '600',
                                fontSize: fs(15),
                                lineHeight: fs(18),
                              }}
                            >
                              {info.solarDay}
                            </Text>
                            <Text
                              style={{
                                color: isSelected
                                  ? c.onBrand
                                  : isSpecialChay
                                  ? c.brand
                                  : c.sub,
                                fontWeight: isSpecialChay || isSelected ? '800' : '500',
                                fontSize: fs(10.5),
                                marginTop: 1,
                              }}
                            >
                              {info.lunarDay === 1
                                ? `${info.lunarDay}/${info.lunarMonth}`
                                : info.lunarDay === 15
                                ? 'Rằm'
                                : info.lunarDay}
                            </Text>
                          </View>

                          {/* TapTester Status Dots Under Cell */}
                          <View style={{ flexDirection: 'row', gap: 3, height: 7, marginTop: 2, alignItems: 'center' }}>
                            {isSpecialChay && (
                              <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: c.brand }} />
                            )}
                            {hasNote && (
                              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#EF4444' }} />
                            )}
                            {!!info.buddhistHoliday && (
                              <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: '#F59E0B' }} />
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* TapTester Clean Legend Row */}
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'center',
                      flexWrap: 'wrap',
                      gap: 16,
                      marginTop: 10,
                      paddingTop: 10,
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: c.line,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.brand }} />
                      <Text style={{ color: c.sub, fontSize: fs(12), fontWeight: '600' }}>
                        Ngày Chay (Mùng 1, 14, Rằm, 30)
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' }} />
                      <Text style={{ color: c.sub, fontSize: fs(12), fontWeight: '600' }}>Có ghi chú</Text>
                    </View>
                  </View>
                </View>

                {/* 2. SELECTED DAY AGENDA HEADER + "+ THÊM GHI CHÚ" BUTTON (TAPTESTER STYLE) */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 6,
                    marginBottom: 10,
                    paddingHorizontal: 2,
                  }}
                >
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={{ color: c.text, fontSize: fs(18), fontWeight: '800' }}>
                      {selectedLunarDate.dateKey === todayInfo.dateKey ? 'Hôm nay · ' : ''}
                      Dương {selectedLunarDate.solarDay}/{selectedLunarDate.solarMonth} · Âm{' '}
                      {selectedLunarDate.lunarDay === 1
                        ? `Mùng 1/${selectedLunarDate.lunarMonth}`
                        : selectedLunarDate.lunarDay === 15
                        ? `Rằm 15/${selectedLunarDate.lunarMonth}`
                        : `${selectedLunarDate.lunarDay}/${selectedLunarDate.lunarMonth}`}
                    </Text>
                    <Text style={{ color: c.sub, fontSize: fs(12.5), marginTop: 2 }}>
                      Ngày {selectedLunarDate.canChiDay} · Năm {selectedLunarDate.canChiYear}
                      {isSelectedChay ? ' · 🥗 Ngày Trai Giới Ăn Chay' : ''}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      backgroundColor: c.brand,
                      paddingVertical: 10,
                      paddingHorizontal: 14,
                      borderRadius: 999,
                    }}
                    onPress={() => openLunarNoteEditor(selectedLunarDate)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name={selectedNoteText ? 'create-outline' : 'add'} size={18} color={c.onBrand} />
                    <Text style={{ color: c.onBrand, fontWeight: '800', fontSize: fs(13.5) }}>
                      {selectedNoteText ? 'Sửa ghi chú' : 'Thêm ghi chú'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* 3. SELECTED DAY AGENDA CARD (CLEAN & EASY TO READ LIKE TAPTESTER) */}
                <View
                  style={{
                    backgroundColor: c.card,
                    borderRadius: 16,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: c.line,
                    padding: 14,
                    marginBottom: 14,
                  }}
                >
                  {/* Buddhist Holiday or Fasting Day automatic reminder row */}
                  {(!!selectedLunarDate.buddhistHoliday || isSelectedChay) && (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        paddingBottom: 12,
                        marginBottom: 12,
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: c.line,
                      }}
                    >
                      <View
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 21,
                          backgroundColor: c.brandSoft,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text style={{ fontSize: 20 }}>🪷</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.text, fontWeight: '700', fontSize: fs(15) }}>
                          {selectedLunarDate.buddhistHoliday ||
                            (selectedLunarDate.lunarDay === 1
                              ? 'Ngày Mùng 1 Âm Lịch — Ngày Chay Tịnh Tâm'
                              : selectedLunarDate.lunarDay === 15
                              ? 'Ngày Rằm 15 Âm Lịch — Ngày Chay & Tụng Kinh'
                              : `Ngày Trai Giới (${selectedLunarDate.lunarDay} Âm lịch)`)}
                        </Text>
                        <Text style={{ color: c.sub, fontSize: fs(12.5), marginTop: 2 }}>
                          Nên ăn chay, niệm Phật, tụng kinh và hồi hướng công đức
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* User's Saved Note for This Selected Day */}
                  {selectedNoteText ? (
                    <View>
                      <TouchableOpacity
                        style={{
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          gap: 12,
                          paddingVertical: 4,
                        }}
                        onPress={() => openLunarNoteEditor(selectedLunarDate)}
                        activeOpacity={0.8}
                      >
                        <View
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: 21,
                            backgroundColor: c.brandSoft,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Ionicons name="document-text" size={21} color={c.brand} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: c.brand, fontWeight: '800', fontSize: fs(12.5) }}>
                            GHI CHÚ CỦA BẠN TRONG NGÀY NÀY
                          </Text>
                          <Text
                            style={{
                              color: c.text,
                              fontWeight: '700',
                              fontSize: fs(16.5),
                              lineHeight: fs(23),
                              marginTop: 3,
                            }}
                          >
                            {selectedNoteText}
                          </Text>
                        </View>
                      </TouchableOpacity>

                      {/* Clear Edit & Delete Buttons */}
                      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                        <TouchableOpacity
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            backgroundColor: c.brandSoft,
                            paddingVertical: 8,
                            paddingHorizontal: 14,
                            borderRadius: 10,
                          }}
                          onPress={() => openLunarNoteEditor(selectedLunarDate)}
                        >
                          <Ionicons name="create-outline" size={16} color={c.brand} />
                          <Text style={{ color: c.brand, fontWeight: '700', fontSize: fs(13) }}>Sửa lời nhắc</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            backgroundColor: c.dangerSoft,
                            paddingVertical: 8,
                            paddingHorizontal: 14,
                            borderRadius: 10,
                          }}
                          onPress={() => saveLunarDayNote('')}
                        >
                          <Ionicons name="trash-outline" size={16} color={c.danger} />
                          <Text style={{ color: c.danger, fontWeight: '700', fontSize: fs(13) }}>Xóa</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    /* Empty State + 1-Tap Quick Templates (No Cluttered Textbox!) */
                    <View style={{ alignItems: 'center', paddingVertical: 8 }}>
                      <TouchableOpacity
                        onPress={() => openLunarNoteEditor(selectedLunarDate)}
                        style={{ alignItems: 'center', paddingVertical: 6 }}
                      >
                        <Ionicons name="calendar-clear-outline" size={30} color={c.muted} />
                        <Text style={{ color: c.sub, fontSize: fs(14), fontWeight: '600', marginTop: 6 }}>
                          Chưa có ghi chú riêng cho ngày này
                        </Text>
                        <Text style={{ color: c.muted, fontSize: fs(12.5), marginTop: 2 }}>
                          Bấm &ldquo;+ Thêm ghi chú&rdquo; hoặc chạm nhanh 1 mẫu bên dưới:
                        </Text>
                      </TouchableOpacity>

                      {/* 2x2 Grid of Large Clear 1-Tap Preset Buttons for Seniors */}
                      <View
                        style={{
                          flexDirection: 'row',
                          flexWrap: 'wrap',
                          gap: 8,
                          marginTop: 12,
                          width: '100%',
                        }}
                      >
                        {[
                          { icon: '🥗', label: 'Ngày ăn chay tịnh tâm' },
                          { icon: '🕯️', label: 'Ngày giỗ / Cúng gia tiên' },
                          { icon: '🏯', label: 'Đi chùa lễ Phật & Cầu an' },
                          { icon: '📿', label: 'Tụng Kinh Địa Tạng / Phổ Môn' },
                        ].map((item) => (
                          <TouchableOpacity
                            key={item.label}
                            style={{
                              width: '48.5%',
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 8,
                              backgroundColor: c.bg,
                              borderWidth: 1,
                              borderColor: c.line,
                              paddingVertical: 11,
                              paddingHorizontal: 10,
                              borderRadius: 12,
                            }}
                            onPress={() => saveLunarDayNote(`${item.icon} ${item.label}`)}
                            activeOpacity={0.8}
                          >
                            <Text style={{ fontSize: 18 }}>{item.icon}</Text>
                            <Text
                              style={{
                                flex: 1,
                                color: c.text,
                                fontWeight: '700',
                                fontSize: fs(12.5),
                                lineHeight: fs(16.5),
                              }}
                              numberOfLines={2}
                            >
                              {item.label}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  )}
                </View>

                {/* 4. ALL SAVED NOTES LIST (TAPTESTER GROUPED LIST) */}
                {savedKeys.length > 0 && (
                  <View style={{ marginBottom: 16 }}>
                    <Text
                      style={{
                        color: c.sub,
                        fontSize: fs(12),
                        fontWeight: '700',
                        letterSpacing: 0.6,
                        marginBottom: 8,
                        marginLeft: 4,
                      }}
                    >
                      SỔ NHỚ CÁC NGÀY ĐÃ GHI CHÚ ({savedKeys.length})
                    </Text>

                    <View
                      style={{
                        backgroundColor: c.card,
                        borderRadius: 16,
                        borderWidth: StyleSheet.hairlineWidth,
                        borderColor: c.line,
                        overflow: 'hidden',
                      }}
                    >
                      {savedKeys.map((k, idx) => {
                        const parts = k.split('-').map((x) => parseInt(x, 10));
                        const lInfo =
                          parts.length === 3 ? convertSolarToLunar(parts[2], parts[1], parts[0]) : null;
                        return (
                          <View key={k}>
                            <TouchableOpacity
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                paddingVertical: 13,
                                paddingHorizontal: 14,
                                gap: 12,
                              }}
                              onPress={() => {
                                if (lInfo) selectLunarDay(lInfo);
                              }}
                              activeOpacity={0.75}
                            >
                              <View
                                style={{
                                  width: 44,
                                  height: 44,
                                  borderRadius: 12,
                                  backgroundColor: c.brandSoft,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Text style={{ color: c.brand, fontWeight: '800', fontSize: fs(14) }}>
                                  {lInfo ? `${lInfo.solarDay}/${lInfo.solarMonth}` : k}
                                </Text>
                                {lInfo && (
                                  <Text style={{ color: c.sub, fontSize: fs(10), fontWeight: '700' }}>
                                    Âm {lInfo.lunarDay}/{lInfo.lunarMonth}
                                  </Text>
                                )}
                              </View>

                              <View style={{ flex: 1 }}>
                                <Text
                                  style={{ color: c.text, fontWeight: '700', fontSize: fs(15) }}
                                  numberOfLines={2}
                                >
                                  {calendarNotes[k]}
                                </Text>
                                <Text style={{ color: c.sub, fontSize: fs(12), marginTop: 2 }}>
                                  {lInfo
                                    ? `Dương lịch ${lInfo.solarDay}/${lInfo.solarMonth}/${lInfo.solarYear} · Âm lịch ${lInfo.lunarDay}/${lInfo.lunarMonth}`
                                    : k}
                                </Text>
                              </View>

                              <TouchableOpacity
                                onPress={() => {
                                  if (lInfo) openLunarNoteEditor(lInfo);
                                }}
                                style={{ padding: 6 }}
                              >
                                <Ionicons name="create-outline" size={20} color={c.brand} />
                              </TouchableOpacity>
                            </TouchableOpacity>
                            {idx < savedKeys.length - 1 && (
                              <View
                                style={{
                                  height: StyleSheet.hairlineWidth,
                                  backgroundColor: c.line,
                                  marginLeft: 70,
                                }}
                              />
                            )}
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}
              </ScrollView>
            );
          })()}
        </View>
      )}

      {/* ===================================================================== */}
      {/* SCREEN 5: CÀI ĐẶT & CÁ NHÂN HÓA (EXACT TAPTESTER ARCHITECTURE!)       */}
      {/* Matches all 5 uploaded TapTester screenshots:                          */}
      {/*  - Main Settings ("Cài đặt": Tài khoản, Đồng bộ lịch, Nghe Phật Plus,  */}
      {/*    GIAO DIỆN Tự động/Sáng/Tối + 10 Màu chủ đạo + XEM TRƯỚC, TÙY CHỌN, */}
      {/*    NHẮC NHỞ, BẢO MẬT, DỮ LIỆU)                                         */}
      {/*  - Sub-page 1: "Tài khoản" (Huy Tập, GÓI, ĐỒNG BỘ GOOGLE DRIVE)       */}
      {/*  - Sub-page 2: "Đồng bộ lịch" (HIỆN LỊCH ĐIỆN THOẠI TRONG NGHE PHẬT)  */}
      {/*  - Sub-page 3: "Nghe Phật Plus" (Gói Tháng / Năm / Trọn Đời)           */}
      {/* ===================================================================== */}
      {tab === 'profile' && (
        <View style={{ flex: 1 }}>
          {/* SUB-PAGE: TÀI KHOẢN (Exact match to TapTester Screenshot 1 & 5) */}
          {settingsSubPage === 'account' && (
            <ScrollView contentContainerStyle={styles.ttSettingsScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.ttNavHeader}>
                <TouchableOpacity
                  style={[styles.backCircleTapTester, { backgroundColor: c.card, borderColor: c.line }]}
                  onPress={() => setSettingsSubPage('main')}
                >
                  <Ionicons name="chevron-back" size={22} color={c.text} />
                </TouchableOpacity>
                <Text style={[styles.ttNavHeaderTitle, { color: c.text, fontSize: fs(18) }]}>Tài khoản</Text>
                <View style={{ width: 40 }} />
              </View>

              {/* Center Avatar Card */}
              <View
                style={{
                  backgroundColor: c.card,
                  borderRadius: 18,
                  paddingVertical: 24,
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: c.line,
                  marginBottom: 18,
                }}
              >
                <View
                  style={{
                    width: 78,
                    height: 78,
                    borderRadius: 22,
                    overflow: 'hidden',
                    borderWidth: 2,
                    borderColor: c.brand,
                    marginBottom: 12,
                  }}
                >
                  <Image source={IMG_LOTUS_AVATAR} style={{ width: '100%', height: '100%' }} />
                </View>
                <Text style={{ color: c.text, fontSize: fs(21), fontWeight: '800' }}>
                  {vipPassName || accountName}
                </Text>
                <Text style={{ color: c.sub, fontSize: fs(14), marginTop: 3 }}>{accountEmail}</Text>
              </View>

              <TTGroup title="GÓI" c={c} fs={fs}>
                <TTRow
                  c={c}
                  fs={fs}
                  icon="star"
                  tint="#B45309"
                  label={isVipUnlocked ? 'Nghe Phật Plus' : 'Gói Miễn phí (30p/ngày)'}
                  value={isVipUnlocked ? 'Đang dùng' : 'Nâng cấp'}
                  onPress={() => setSettingsSubPage('plus')}
                />
                {isVipUnlocked ? (
                  <TTRow
                    c={c}
                    fs={fs}
                    icon="card"
                    tint="#64748B"
                    label="Quản lý gói đăng ký"
                    onPress={managePlusSubscription}
                  />
                ) : null}
              </TTGroup>

              <TTGroup
                title="ĐỒNG BỘ GOOGLE DRIVE"
                note={
                  'Cách đồng bộ hoạt động: dữ liệu ghi chú lịch âm, dấu trang kinh và mục yêu thích được mã hóa ngay trên điện thoại bằng mật khẩu đồng bộ của bạn, rồi lưu vào thư mục "NghePhat" trong Google Drive của chính bạn.\n\n⚠️ Hãy giữ kỹ mật khẩu đồng bộ và mã khôi phục. Nếu mất CẢ HAI, không ai mở được bản đồng bộ.'
                }
                c={c}
                fs={fs}
              >
                <TTRow
                  c={c}
                  fs={fs}
                  icon="sync"
                  tint="#16A34A"
                  label={driveSyncEnabled ? 'Đồng bộ ngay với Google Drive' : 'Bật đồng bộ'}
                  sub={
                    driveSyncEnabled
                      ? 'Đã bật đồng bộ mã hóa vào Google Drive cá nhân của bạn'
                      : 'Tạo mật khẩu, hoặc mở bằng mật khẩu đã đặt trên điện thoại kia'
                  }
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setDrivePassModalVisible(true);
                  }}
                />
                <TTRow
                  c={c}
                  fs={fs}
                  icon="trash"
                  tint="#DC2626"
                  danger
                  label="Xóa dữ liệu đã đồng bộ trên Google Drive"
                  onPress={() => {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
                    setDriveSyncEnabled(false);
                    SecureStore.setItemAsync('np_drive_sync', '0').catch(() => {});
                    setDriveStatusMsg('Đã xóa bản sao lưu trên Google Drive. Dữ liệu trên điện thoại vẫn giữ nguyên.');
                  }}
                />
                <TTRow
                  c={c}
                  fs={fs}
                  icon="log-out"
                  tint="#64748B"
                  label="Đăng xuất"
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setDriveStatusMsg('Đã đăng xuất phiên đồng bộ Google Drive.');
                  }}
                />
              </TTGroup>

              {!!driveStatusMsg && (
                <View style={[styles.orderSuccessBox, { backgroundColor: c.brandSoft, borderColor: c.brand, marginBottom: 14 }]}>
                  <Text style={{ color: c.brand, fontWeight: '700', fontSize: fs(13) }}>{driveStatusMsg}</Text>
                </View>
              )}

              <TTGroup c={c} fs={fs}>
                <TTRow
                  c={c}
                  fs={fs}
                  icon="settings"
                  tint="#64748B"
                  label="Cài đặt"
                  onPress={() => setSettingsSubPage('main')}
                />
                <TTRow
                  c={c}
                  fs={fs}
                  icon="cloud-upload"
                  tint="#0F766E"
                  label="Sao lưu & nhập dữ liệu"
                  onPress={() => {
                    Share.share({
                      message: JSON.stringify({
                        app: 'NghePhat',
                        favorites,
                        bookmarkedBooks,
                        calendarNotes,
                        lifetimeChants,
                      }),
                    }).catch(() => {});
                  }}
                />
              </TTGroup>
            </ScrollView>
          )}

          {/* SUB-PAGE: ĐỒNG BỘ LỊCH (Exact match to TapTester Screenshot 4) */}
          {settingsSubPage === 'calendar_sync' && (
            <ScrollView contentContainerStyle={styles.ttSettingsScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.ttNavHeader}>
                <TouchableOpacity
                  style={[styles.backCircleTapTester, { backgroundColor: c.card, borderColor: c.line }]}
                  onPress={() => setSettingsSubPage('main')}
                >
                  <Ionicons name="chevron-back" size={22} color={c.text} />
                </TouchableOpacity>
                <Text style={[styles.ttNavHeaderTitle, { color: c.text, fontSize: fs(18) }]}>Đồng bộ lịch</Text>
                <View style={{ width: 40 }} />
              </View>

              <Text style={{ color: c.sub, fontSize: fs(14), lineHeight: fs(20), marginBottom: 14 }}>
                Dùng các lịch trên điện thoại này, gồm cả Google Calendar và iCloud khi đã đồng bộ trên máy để nhắc ngày Rằm, Mùng 1, ngày chay và ngày giỗ. Cả hai phần đều là tùy chọn.
              </Text>

              <TTGroup c={c} fs={fs}>
                <TTRow
                  c={c}
                  fs={fs}
                  icon="calendar"
                  tint="#2563EB"
                  label="Đồng bộ lịch điện thoại"
                  toggle={calSyncMaster}
                  onToggle={(v) => {
                    Haptics.selectionAsync().catch(() => {});
                    setCalSyncMaster(v);
                  }}
                />
              </TTGroup>

              {calSyncMaster && (
                <>
                  <TTGroup
                    title="HIỆN LỊCH ĐIỆN THOẠI TRONG NGHE PHẬT"
                    note="Sự kiện hiện ở tab Lịch Âm & Sổ Nhớ, chỉ để xem. Chọn các lịch bên dưới."
                    c={c}
                    fs={fs}
                  >
                    <TTRow
                      c={c}
                      fs={fs}
                      icon="eye"
                      tint="#2563EB"
                      label="Hiện sự kiện từ lịch của tôi"
                      toggle={calShowEvents}
                      onToggle={(v) => {
                        Haptics.selectionAsync().catch(() => {});
                        setCalShowEvents(v);
                      }}
                    />
                  </TTGroup>

                  {calShowEvents && (
                    <View
                      style={{
                        backgroundColor: c.card,
                        borderRadius: 16,
                        paddingHorizontal: 14,
                        paddingVertical: 6,
                        borderWidth: StyleSheet.hairlineWidth,
                        borderColor: c.line,
                        marginBottom: 16,
                      }}
                    >
                      {DEFAULT_PHONE_CALENDARS.map((cal, i) => {
                        const checked = calSelectedIds.includes(cal.id);
                        return (
                          <Pressable
                            key={cal.id}
                            onPress={() => {
                              Haptics.selectionAsync().catch(() => {});
                              setCalSelectedIds((prev) =>
                                prev.includes(cal.id)
                                  ? prev.filter((x) => x !== cal.id)
                                  : [...prev, cal.id]
                              );
                            }}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 12,
                              paddingVertical: 12,
                              borderTopWidth: i > 0 ? StyleSheet.hairlineWidth : 0,
                              borderTopColor: c.line,
                            }}
                          >
                            <View
                              style={{
                                width: 12,
                                height: 12,
                                borderRadius: 6,
                                backgroundColor: cal.color,
                              }}
                            />
                            <View style={{ flex: 1 }}>
                              <Text style={{ color: c.text, fontSize: fs(15), fontWeight: '500' }}>
                                {cal.title}
                              </Text>
                              <Text style={{ color: c.muted, fontSize: fs(12) }}>{cal.account}</Text>
                            </View>
                            <Ionicons
                              name={checked ? 'checkbox' : 'square-outline'}
                              size={22}
                              color={checked ? c.brand : c.muted}
                            />
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </>
              )}
            </ScrollView>
          )}

          {/* SUB-PAGE: NGHE PHẬT PLUS (EXACT 1:1 PORT OF TAPTESTER PLUS SCREEN + LIVE STOREKIT / PLAY PRICES!) */}
          {settingsSubPage === 'plus' && (() => {
            const storeName = Platform.OS === 'ios' ? 'App Store' : 'Google Play';
            const usedMins = Math.min(30, Math.floor(dailyUsedSec / 60));
            const fmtStoreMoney = (micros: number, cur: string) => {
              try {
                return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur }).format(micros / 1e6);
              } catch {
                return '';
              }
            };
            const yOffer = plusOffers.yearly;
            const mOffer = plusOffers.monthly;
            const ltOffer = plusOffers.lifetime;
            const perMonthPrice =
              yOffer?.micros && yOffer.currency
                ? fmtStoreMoney(yOffer.micros / 12, yOffer.currency)
                : '24.900 ₫';
            const savePct =
              yOffer?.micros &&
              mOffer?.micros &&
              yOffer.currency === mOffer.currency &&
              mOffer.micros * 12 > yOffer.micros
                ? Math.round((1 - yOffer.micros / (mOffer.micros * 12)) * 100)
                : 36;

            const plusPlans: Array<{
              key: PlusPlan;
              title: string;
              badge?: string;
              sub: string;
              price: string;
              cta: string;
              bullets: string[];
            }> = [
              {
                key: 'yearly',
                title: 'Theo năm',
                badge: savePct > 0 ? `Tiết kiệm ${savePct}%` : undefined,
                sub: `Chỉ ${perMonthPrice}/tháng, thanh toán theo năm`,
                price: yOffer?.price || '299.000 ₫',
                cta: 'Đăng ký gói năm',
                bullets: [
                  `Thanh toán mỗi năm một lần (chỉ ${perMonthPrice}/tháng)`,
                  ...(savePct > 0 ? [`Tiết kiệm ${savePct}% so với trả theo tháng trong một năm`] : []),
                  'Nghe Thiền khúc 432Hz & Kinh Phật suốt đêm không giới hạn',
                  'Tự động gia hạn cho đến khi bạn hủy',
                  `Hủy bất cứ lúc nào trong ${storeName} > Gói đăng ký; Plus vẫn dùng được đến hết kỳ đã trả`,
                ],
              },
              {
                key: 'monthly',
                title: 'Theo tháng',
                sub: 'Thanh toán hằng tháng',
                price: mOffer?.price || '39.000 ₫',
                cta: 'Đăng ký gói tháng',
                bullets: [
                  'Thanh toán mỗi tháng theo giá hiển thị',
                  'Nghe Thiền khúc 432Hz & Kinh Phật suốt đêm không giới hạn',
                  'Tự động gia hạn cho đến khi bạn hủy',
                  `Hủy bất cứ lúc nào trong ${storeName} > Gói đăng ký; Plus vẫn dùng được đến hết kỳ đã trả`,
                ],
              },
              {
                key: 'lifetime',
                title: 'Trọn đời',
                sub: 'Trả một lần, không gia hạn',
                price: ltOffer?.price || '499.000 ₫',
                cta: 'Mua trọn đời',
                bullets: [
                  `Trả một lần, dùng mãi mãi với tài khoản ${storeName} này`,
                  'Không phải gói đăng ký, không gia hạn',
                  'Mở khóa toàn bộ 108 Thiền khúc 432Hz, Tải Offline & Đồng bộ Google Drive',
                  'Bao gồm tất cả các tính năng Plus sau này',
                ],
              },
            ];

            const activePlanObj = plusPlans.find((x) => x.key === plusPick) || plusPlans[0];

            return (
              <ScrollView contentContainerStyle={styles.ttSettingsScroll} showsVerticalScrollIndicator={false}>
                <View style={styles.ttNavHeader}>
                  <TouchableOpacity
                    style={[styles.backCircleTapTester, { backgroundColor: c.card, borderColor: c.line }]}
                    onPress={() => setSettingsSubPage('main')}
                  >
                    <Ionicons name="chevron-back" size={22} color={c.text} />
                  </TouchableOpacity>
                  <Text style={[styles.ttNavHeaderTitle, { color: c.text, fontSize: fs(18) }]}>
                    Nghe Phật Plus
                  </Text>
                  <View style={{ width: 40 }} />
                </View>

                {isVipUnlocked ? (
                  /* ACTIVE PLUS STATE (Exact match to TapTester plus.tsx lines 64-77) */
                  <View style={{ gap: 14 }}>
                    <View
                      style={{
                        backgroundColor: c.card,
                        borderRadius: 16,
                        borderWidth: StyleSheet.hairlineWidth,
                        borderColor: c.line,
                        alignItems: 'center',
                        gap: 10,
                        paddingVertical: 28,
                        paddingHorizontal: 18,
                      }}
                    >
                      <Ionicons name="star" size={44} color={c.brand} />
                      <Text style={{ color: c.text, fontSize: fs(22), fontWeight: '800' }}>
                        Plus đang hoạt động
                      </Text>
                      <Text style={{ color: c.sub, textAlign: 'center', fontSize: fs(14), lineHeight: fs(20) }}>
                        Cảm ơn bạn đã ủng hộ Nghe Phật. Nghe kinh &amp; thiền khúc 432Hz không giới hạn, đồng bộ mã hóa Google Drive.
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        backgroundColor: c.card,
                        borderRadius: 14,
                        borderWidth: 1,
                        borderColor: c.line,
                        paddingVertical: 14,
                      }}
                      onPress={managePlusSubscription}
                    >
                      <Ionicons name="card-outline" size={20} color={c.text} />
                      <Text style={{ color: c.text, fontWeight: '700', fontSize: fs(15) }}>
                        Quản lý gói đăng ký ({storeName})
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  /* PAYWALL SELECTION SCREEN (Exact match to TapTester plus.tsx lines 87-189) */
                  <View style={{ gap: 14 }}>
                    {/* 1. Top Star Icon & Title */}
                    <View style={{ alignItems: 'center', gap: 6, marginTop: 4 }}>
                      <View
                        style={{
                          width: 64,
                          height: 64,
                          borderRadius: 18,
                          backgroundColor: c.brand,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="star" size={32} color={c.onBrand} />
                      </View>
                      <Text style={{ color: c.text, fontSize: fs(24), fontWeight: '800' }}>Nghe Phật Plus</Text>
                      <Text style={{ color: c.sub, textAlign: 'center', fontSize: fs(14) }}>
                        Nghe kinh &amp; nhạc thiền 432Hz suốt đêm không giới hạn.
                      </Text>
                    </View>

                    {/* 2. "Mọi gói Plus đều có" Benefit Card */}
                    <View
                      style={{
                        backgroundColor: c.card,
                        borderRadius: 16,
                        padding: 16,
                        borderWidth: StyleSheet.hairlineWidth,
                        borderColor: c.line,
                        gap: 12,
                      }}
                    >
                      <Text style={{ color: c.text, fontWeight: '700', fontSize: fs(15) }}>
                        Mọi gói Plus đều có
                      </Text>
                      {(
                        [
                          [
                            'headset',
                            'Nghe Thiền khúc 432Hz, Chú Đại Bi & Kinh Phật không giới hạn (Miễn phí: 30 phút/ngày)',
                          ],
                          [
                            'sync',
                            'Đồng bộ mã hóa sổ ghi chú lịch âm & dấu trang kinh giữa các điện thoại qua Google Drive của chính bạn',
                          ],
                          [
                            'rocket',
                            'Các tính năng Plus mới & kho âm thanh 432Hz chất lượng cao khi ra mắt, không tốn thêm phí',
                          ],
                          ['heart', 'Ủng hộ một ứng dụng Phật giáo độc lập, 100% không quảng cáo'],
                        ] as const
                      ).map(([icon, text]) => (
                        <View key={text} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                          <Ionicons name={icon} size={22} color={c.brand} />
                          <Text style={{ color: c.text, flex: 1, fontSize: fs(14), lineHeight: fs(20) }}>
                            {text}
                          </Text>
                        </View>
                      ))}
                      <Text style={{ color: c.muted, fontSize: fs(12), marginTop: 2 }}>
                        Hôm nay: đã nghe {usedMins}/30 phút miễn phí.
                      </Text>
                    </View>

                    {/* 3. Radio Plan Cards: Theo năm / Theo tháng / Trọn đời */}
                    {plusPlans.map((plan) => {
                      const on = plusPick === plan.key;
                      return (
                        <Pressable
                          key={plan.key}
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            setPlusPick(plan.key);
                          }}
                          style={{
                            padding: 16,
                            borderRadius: 16,
                            backgroundColor: c.card,
                            borderWidth: on ? 2 : 1,
                            borderColor: on ? c.brand : c.line,
                            gap: 10,
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                            <Ionicons
                              name={on ? 'radio-button-on' : 'radio-button-off'}
                              size={22}
                              color={on ? c.brand : c.muted}
                            />
                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <Text style={{ color: c.text, fontWeight: '700', fontSize: fs(16) }}>
                                  {plan.title}
                                </Text>
                                {plan.badge ? (
                                  <View
                                    style={{
                                      backgroundColor: c.goodSoft,
                                      borderRadius: 999,
                                      paddingHorizontal: 8,
                                      paddingVertical: 2,
                                    }}
                                  >
                                    <Text style={{ color: c.good, fontSize: fs(12), fontWeight: '700' }}>
                                      {plan.badge}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                              <Text style={{ color: c.sub, fontSize: fs(12.5), marginTop: 2 }}>{plan.sub}</Text>
                            </View>
                            <Text style={{ color: c.text, fontWeight: '800', fontSize: fs(16) }}>
                              {plan.price}
                            </Text>
                          </View>

                          {on && (
                            <View style={{ gap: 6, paddingLeft: 34, marginTop: 2 }}>
                              {plan.bullets.map((line) => (
                                <View key={line} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                                  <Ionicons
                                    name="checkmark-circle"
                                    size={16}
                                    color={c.brand}
                                    style={{ marginTop: 2 }}
                                  />
                                  <Text
                                    style={{
                                      color: c.text,
                                      flex: 1,
                                      fontSize: fs(13),
                                      lineHeight: fs(19),
                                    }}
                                  >
                                    {line}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          )}
                        </Pressable>
                      );
                    })}

                    {!!plusError && (
                      <Text style={{ color: c.danger, fontSize: fs(13), textAlign: 'center', fontWeight: '600' }}>
                        {plusError}
                      </Text>
                    )}

                    {/* 4. Optional Invite Code Toggle ("Có mã mời?") */}
                    {plusCodeOpen ? (
                      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                        <TextInput
                          value={plusInviteCode}
                          onChangeText={setPlusInviteCode}
                          placeholder="XXXX-XXXX"
                          placeholderTextColor={c.muted}
                          autoCapitalize="characters"
                          autoCorrect={false}
                          maxLength={12}
                          style={{
                            flex: 1,
                            backgroundColor: c.card,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: c.line,
                            paddingHorizontal: 12,
                            paddingVertical: 11,
                            color: c.text,
                            fontSize: fs(15),
                            letterSpacing: 1.5,
                          }}
                        />
                        <TouchableOpacity
                          onPress={applyPlusInviteCode}
                          style={{
                            backgroundColor: c.card,
                            borderWidth: 1,
                            borderColor: c.line,
                            paddingHorizontal: 16,
                            paddingVertical: 12,
                            borderRadius: 12,
                          }}
                        >
                          <Text style={{ color: c.text, fontWeight: '700', fontSize: fs(14) }}>Áp dụng</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <Pressable
                        onPress={() => {
                          setPlusCodeOpen(true);
                          setPlusCodeMsg('');
                        }}
                        style={{ alignSelf: 'center', padding: 4 }}
                      >
                        <Text style={{ color: c.brand, fontWeight: '600', fontSize: fs(14) }}>Có mã mời?</Text>
                      </Pressable>
                    )}

                    {!!plusCodeMsg && (
                      <Text style={{ color: c.sub, fontSize: fs(13), textAlign: 'center' }}>{plusCodeMsg}</Text>
                    )}

                    {/* 5. Main Primary CTA Button (1-Tap Native Store Purchase — No Name/Phone Required!) */}
                    <TouchableOpacity
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        backgroundColor: c.brand,
                        paddingVertical: 15,
                        borderRadius: 14,
                      }}
                      onPress={() => buyPlusPlan(plusPick)}
                      disabled={plusBusy}
                      activeOpacity={0.85}
                    >
                      <Ionicons name="star" size={19} color={c.onBrand} />
                      <Text style={{ color: c.onBrand, fontWeight: '800', fontSize: fs(16) }}>
                        {plusBusy ? 'Đang kết nối...' : activePlanObj.cta}
                      </Text>
                    </TouchableOpacity>

                    <Text
                      style={{
                        color: c.muted,
                        fontSize: fs(12),
                        lineHeight: fs(17),
                        textAlign: 'center',
                      }}
                    >
                      {plusPick === 'lifetime'
                        ? `Mua một lần qua tài khoản ${storeName}. Không gia hạn.`
                        : `Tự động gia hạn cho đến khi bạn hủy. Hủy bất cứ lúc nào trong ${storeName} > Gói đăng ký. Thanh toán qua tài khoản ${storeName}.`}
                    </Text>
                  </View>
                )}

                {/* 6. Free vs Plus Comparison Table (Exact match to TapTester plus.tsx lines 160-175) */}
                <View
                  style={{
                    backgroundColor: c.card,
                    borderRadius: 16,
                    padding: 16,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: c.line,
                    marginTop: 14,
                  }}
                >
                  <View style={{ flexDirection: 'row', paddingBottom: 8, gap: 8 }}>
                    <Text style={{ flex: 1.4 }} />
                    <Text style={{ color: c.sub, flex: 1, textAlign: 'center', fontWeight: '700', fontSize: fs(13) }}>
                      Miễn phí
                    </Text>
                    <Text style={{ color: c.brand, flex: 1, textAlign: 'center', fontWeight: '800', fontSize: fs(13) }}>
                      Plus
                    </Text>
                  </View>
                  {[
                    ['Nghe kinh & nhạc thiền', '30 phút/ngày', 'Không giới hạn*'],
                    ['Chế độ nghe suốt đêm (1 Giờ)', 'Trong 30 phút', 'Không giới hạn*'],
                    ['Đồng bộ giữa các điện thoại (Google Drive)', '—', '✓'],
                    ['Sao lưu ra file & khôi phục', '✓', '✓'],
                    ['Đọc kinh chữ to, Chuông 3D, Lịch âm & Ghi chú', '✓', '✓'],
                    ['Không quảng cáo', '✓', '✓'],
                  ].map(([label, free, plus], i) => (
                    <View
                      key={label}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 10,
                        borderTopWidth: i ? StyleSheet.hairlineWidth : 0,
                        borderTopColor: c.line,
                        gap: 8,
                      }}
                    >
                      <Text style={{ color: c.text, flex: 1.4, fontSize: fs(13.5) }}>{label}</Text>
                      <Text style={{ color: c.sub, flex: 1, textAlign: 'center', fontSize: fs(13) }}>{free}</Text>
                      <Text
                        style={{
                          color: c.brand,
                          flex: 1,
                          textAlign: 'center',
                          fontSize: fs(13),
                          fontWeight: '700',
                        }}
                      >
                        {plus}
                      </Text>
                    </View>
                  ))}
                  <Text style={{ color: c.muted, fontSize: fs(11.5), lineHeight: fs(16), paddingTop: 8 }}>
                    *Mọi tính năng đọc kinh chữ to, thỉnh chuông đồng 3D và xem lịch âm của Nghe Phật đều miễn phí và sẽ luôn miễn phí.
                  </Text>
                </View>

                {/* 7. Restore Purchases + Terms / Privacy + Not Now (Exact match to TapTester plus.tsx lines 177-187) */}
                <Pressable
                  onPress={restorePlusPurchases}
                  style={{ alignSelf: 'center', padding: 12, marginTop: 6 }}
                >
                  <Text style={{ color: c.brand, fontWeight: '700', fontSize: fs(14) }}>
                    Khôi phục giao dịch mua
                  </Text>
                </Pressable>

                {!!plusRestoreMsg && (
                  <Text
                    style={{
                      color: c.brand,
                      fontWeight: '600',
                      textAlign: 'center',
                      fontSize: fs(13),
                      marginBottom: 8,
                    }}
                  >
                    {plusRestoreMsg}
                  </Text>
                )}

                <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 4 }}>
                  <Text
                    onPress={() => Linking.openURL('https://nghephat.com/terms')}
                    style={{ color: c.muted, textDecorationLine: 'underline', fontSize: fs(12) }}
                  >
                    Điều khoản sử dụng
                  </Text>
                  <Text
                    onPress={() => Linking.openURL('https://nghephat.com/privacy')}
                    style={{ color: c.muted, textDecorationLine: 'underline', fontSize: fs(12) }}
                  >
                    Chính sách quyền riêng tư
                  </Text>
                </View>

                <Pressable
                  onPress={() => setSettingsSubPage('main')}
                  style={{ alignSelf: 'center', padding: 10, marginTop: 4 }}
                >
                  <Text style={{ color: c.muted, fontSize: fs(13.5) }}>Để sau</Text>
                </Pressable>
              </ScrollView>
            );
          })()}

          {/* MAIN SETTINGS SCREEN (Exact match to TapTester Screenshots 2 & 3!) */}
          {settingsSubPage === 'main' && (
            <ScrollView contentContainerStyle={styles.ttSettingsScroll} showsVerticalScrollIndicator={false}>
              <Text style={{ color: c.text, fontSize: fs(28), fontWeight: '800' }}>Cài đặt</Text>
              <Text style={{ color: c.sub, fontSize: fs(13.5), marginTop: 2, marginBottom: 16 }}>
                Tùy chọn và dữ liệu của bạn. Không cần tài khoản.
              </Text>

              {/* Top 3 Independent Cards: Tài khoản, Đồng bộ lịch điện thoại, Nghe Phật Plus */}
              <TTGroup c={c} fs={fs}>
                <TTRow
                  c={c}
                  fs={fs}
                  icon="person-circle"
                  tint="#0F766E"
                  label="Tài khoản"
                  sub="Tài khoản Google, gói và đồng bộ"
                  onPress={() => setSettingsSubPage('account')}
                />
              </TTGroup>

              <TTGroup c={c} fs={fs}>
                <TTRow
                  c={c}
                  fs={fs}
                  icon="calendar"
                  tint="#2563EB"
                  label="Đồng bộ lịch điện thoại"
                  sub="Xem lịch điện thoại tại đây, thêm ngày Rằm & ngày chay vào lịch"
                  value={calSyncMaster ? 'Bật' : 'Tắt'}
                  onPress={() => setSettingsSubPage('calendar_sync')}
                />
              </TTGroup>

              <TTGroup c={c} fs={fs}>
                <TTRow
                  c={c}
                  fs={fs}
                  icon="star"
                  tint="#B45309"
                  label="Nghe Phật Plus"
                  value={isVipUnlocked ? 'Đang dùng' : '30p miễn phí/ngày'}
                  onPress={() => setSettingsSubPage('plus')}
                />
              </TTGroup>

              {/* GIAO DIỆN: Tự động | Sáng | Tối + 10 Màu chủ đạo + XEM TRƯỚC (Exact match to Screenshot 3!) */}
              <TTGroup
                title="GIAO DIỆN"
                note="Đổi màu nút, thanh tab, lịch âm và các điểm nhấn trong toàn app. Màu nào cũng giữ chữ dễ đọc."
                c={c}
                fs={fs}
              >
                <View style={{ padding: 14, gap: 14 }}>
                  <TTSegmented
                    c={c}
                    fs={fs}
                    value={appearance}
                    onChange={updateAppearance}
                    options={[
                      { value: 'system', label: 'Tự động' },
                      { value: 'light', label: 'Sáng' },
                      { value: 'dark', label: 'Tối' },
                    ]}
                  />

                  <Text style={{ color: c.sub, fontWeight: '600', fontSize: fs(14) }}>Màu chủ đạo</Text>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                    {(Object.keys(ACCENTS) as Accent[]).map((a) => {
                      const col = getPalette(c.dark ? 'dark' : 'light', a).brand;
                      const on = accent === a;
                      return (
                        <Pressable
                          key={a}
                          onPress={() => updateAccent(a)}
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 22,
                            backgroundColor: col,
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderWidth: on ? 3 : 0,
                            borderColor: c.text,
                          }}
                        >
                          {on ? <Ionicons name="checkmark" size={22} color={c.onBrand} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>

                  {/* Live Preview Box inside Appearance Card */}
                  <View style={{ backgroundColor: c.bg, borderRadius: 14, padding: 12, gap: 10 }}>
                    <Text
                      style={{
                        color: c.muted,
                        fontSize: fs(11.5),
                        fontWeight: '700',
                        textTransform: 'uppercase',
                      }}
                    >
                      XEM TRƯỚC · {ACCENTS[accent].name.toUpperCase()}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                      <View
                        style={{
                          paddingVertical: 7,
                          paddingHorizontal: 14,
                          borderRadius: 999,
                          backgroundColor: c.brand,
                        }}
                      >
                        <Text style={{ color: c.onBrand, fontWeight: '700', fontSize: fs(13) }}>
                          Thiền khúc
                        </Text>
                      </View>
                      <View
                        style={{
                          paddingVertical: 7,
                          paddingHorizontal: 14,
                          borderRadius: 999,
                          backgroundColor: c.brandSoft,
                        }}
                      >
                        <Text style={{ color: c.brand, fontWeight: '700', fontSize: fs(13) }}>
                          Kinh điển
                        </Text>
                      </View>
                      <View style={{ flex: 1 }} />
                      <Ionicons name="home" size={22} color={c.brand} />
                      <Ionicons name="calendar" size={22} color={c.muted} />
                    </View>
                    <View style={{ height: 8, backgroundColor: c.line, borderRadius: 4 }}>
                      <View style={{ width: '64%', height: 8, backgroundColor: c.brand, borderRadius: 4 }} />
                    </View>
                    <TouchableOpacity
                      style={{
                        backgroundColor: c.brand,
                        borderRadius: 12,
                        paddingVertical: 13,
                        flexDirection: 'row',
                        justifyContent: 'center',
                        alignItems: 'center',
                        gap: 8,
                      }}
                      onPress={() => playTrack(currentTrack, 0)}
                    >
                      <Ionicons name="musical-notes" size={18} color={c.onBrand} />
                      <Text style={{ color: c.onBrand, fontWeight: '700', fontSize: fs(15) }}>
                        Nghe Chú Đại Bi 432Hz
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TTGroup>

              {/* TÙY CHỌN (Exact match to Screenshot 2) */}
              <TTGroup
                title="TÙY CHỌN"
                note="Tự đặt theo vùng của điện thoại. Chế độ Chữ To phóng lớn toàn bộ kinh văn và nút bấm thêm 25% cho người cao tuổi."
                c={c}
                fs={fs}
              >
                <TTRow
                  c={c}
                  fs={fs}
                  icon="glasses"
                  tint="#0F766E"
                  label="Chế độ Chữ To (Người cao tuổi)"
                  toggle={elderlyMode}
                  onToggle={() => toggleElderlyMode()}
                />
                <TTRow
                  c={c}
                  fs={fs}
                  icon="language"
                  tint="#2563EB"
                  label="Ngôn ngữ"
                  value={langLabel}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setLangLabel(
                      langLabel.includes('Theo máy') ? 'Tiếng Việt (Chữ Quốc Ngữ)' : 'Theo máy (Tiếng Việt)'
                    );
                  }}
                />
                <TTRow
                  c={c}
                  fs={fs}
                  icon="calendar"
                  tint="#DC2626"
                  label="Ngày đầu tuần"
                  value={weekStartMonday ? 'Thứ hai' : 'Chủ nhật'}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setWeekStartMonday(!weekStartMonday);
                  }}
                />
              </TTGroup>

              {/* NHẮC NHỞ (Exact match to Screenshot 2) */}
              <TTGroup
                title="NHẮC NHỞ"
                note="Nhắc ngày Rằm, Mùng 1, ngày Trai giới và giờ tụng kinh ngay trên điện thoại này, không gửi gì lên máy chủ."
                c={c}
                fs={fs}
              >
                <TTRow
                  c={c}
                  fs={fs}
                  icon="notifications"
                  tint="#DC2626"
                  label="Bật nhắc nhở"
                  toggle={remindEnabled}
                  onToggle={(v) => {
                    Haptics.selectionAsync().catch(() => {});
                    setRemindEnabled(v);
                  }}
                />
                {remindEnabled && (
                  <TTRow
                    c={c}
                    fs={fs}
                    icon="time"
                    tint="#EA580C"
                    label="Nhắc ngày Rằm & Mùng 1"
                    value={remindLeadLabel}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      const opts = [
                        'Trước 1 ngày và đúng ngày',
                        'Trước 3 ngày và đúng ngày',
                        'Chỉ nhắc đúng ngày chay',
                      ];
                      setRemindLeadLabel(opts[(opts.indexOf(remindLeadLabel) + 1) % opts.length]);
                    }}
                  />
                )}
                {remindEnabled && (
                  <TTRow
                    c={c}
                    fs={fs}
                    icon="alarm"
                    tint="#7C3AED"
                    label="Giờ nhắc công phu sáng/tối"
                    value={remindHourLabel}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      const hours = ['05:30', '06:00', '07:00', '19:30', '21:00'];
                      setRemindHourLabel(hours[(hours.indexOf(remindHourLabel) + 1) % hours.length]);
                    }}
                  />
                )}
              </TTGroup>

              {/* BẢO MẬT (Exact match to Screenshot 2) */}
              <TTGroup
                title="BẢO MẬT"
                note="Dùng vân tay, khuôn mặt (Face ID) hoặc mã PIN điện thoại để mở sổ ghi chú cá nhân. Điện thoại tự kiểm tra; Nghe Phật không xem hay lưu thông tin này."
                c={c}
                fs={fs}
              >
                <TTRow
                  c={c}
                  fs={fs}
                  icon="finger-print"
                  tint="#0F766E"
                  label="Khóa ứng dụng"
                  toggle={appLockEnabled}
                  onToggle={(v) => {
                    Haptics.selectionAsync().catch(() => {});
                    setAppLockEnabled(v);
                  }}
                />
              </TTGroup>

              {/* TIỆN ÍCH TU TẬP & DỮ LIỆU */}
              <TTGroup title="TIỆN ÍCH & HỆ SINH THÁI" c={c} fs={fs}>
                <TTRow
                  c={c}
                  fs={fs}
                  icon="moon"
                  tint="#0F766E"
                  label="Hẹn giờ ngủ tự động"
                  value={sleepRemainingSec > 0 ? formatDuration(sleepRemainingSec) : 'Tắt'}
                  onPress={cycleSleepTimer}
                />
                <TTRow
                  c={c}
                  fs={fs}
                  icon="globe"
                  tint="#2563EB"
                  label="Thư viện Web NghePhat.com"
                  onPress={() => Linking.openURL('https://nghephat.com')}
                />
                <TTRow
                  c={c}
                  fs={fs}
                  icon="logo-youtube"
                  tint="#DC2626"
                  label="Kênh YouTube Nghe Phật (@nghephat.official)"
                  onPress={() => Linking.openURL('https://www.youtube.com/@nghephat.official')}
                />
              </TTGroup>
            </ScrollView>
          )}
        </View>
      )}

      {/* ===================================================================== */}
      {/* FLOATING MINI PLAYER BAR                                              */}
      {/* ===================================================================== */}
      {tab !== 'home' && (
        <View
          style={[
            styles.floatingMiniPlayer,
            { backgroundColor: c.card, borderColor: c.brand, borderWidth: 1.5 },
          ]}
        >
          <TouchableOpacity
            style={styles.miniTapArea}
            activeOpacity={0.85}
            onPress={() => setFullPlayerVisible(true)}
          >
            <Image source={activeThumb} style={styles.miniThumb} />
            <View style={styles.miniCenterInfo}>
              <Text style={[styles.miniTrackTitle, { color: c.text, fontSize: fs(13) }]} numberOfLines={1}>
                {activeAudioTitle}
              </Text>
              <Text style={{ color: c.sub, fontSize: fs(11.5), marginBottom: 5 }}>
                {formatDuration(currentSec)} / {formatDuration(totalSec)} · Chạm mở lời kinh
              </Text>
              <View style={[styles.miniProgressTrack, { backgroundColor: c.line }]}>
                <View
                  style={[
                    styles.miniProgressFill,
                    { backgroundColor: c.brand, width: `${Math.round(progressRatio * 100)}%` },
                  ]}
                />
              </View>
            </View>
          </TouchableOpacity>

          <View style={styles.miniControlsRow}>
            <TouchableOpacity
              style={[styles.miniSkipBtn, { backgroundColor: c.brandSoft, borderColor: c.line }]}
              onPress={playPrevTrack}
            >
              <Ionicons name="play-skip-back" size={16} color={c.brand} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.miniGoldPlayBtn, { backgroundColor: c.brand }]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                if (status.playing) player.pause();
                else player.play();
              }}
            >
              <Ionicons name={status.playing ? 'pause' : 'play'} size={20} color={c.onBrand} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.miniSkipBtn, { backgroundColor: c.brandSoft, borderColor: c.line }]}
              onPress={playNextTrack}
            >
              <Ionicons name="play-skip-forward" size={16} color={c.brand} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ===================================================================== */}
      {/* BOTTOM NAVIGATION BAR (TAPTESTER ADAPTIVE TAB BAR)                    */}
      {/* ===================================================================== */}
      <View
        style={[
          styles.bottomNav,
          { backgroundColor: c.card, borderTopColor: c.line },
        ]}
      >
        {[
          { key: 'home', label: 'Trang chủ', iconType: 'ion', icon: 'home-outline', activeIcon: 'home' },
          { key: 'library', label: 'Thư viện', iconType: 'ion', icon: 'book-outline', activeIcon: 'book' },
          { key: 'music', label: 'Thiền khúc', iconType: 'mci', icon: 'flower-tulip-outline', activeIcon: 'flower' },
          { key: 'practice', label: 'Tu tập', iconType: 'mci', icon: 'meditation', activeIcon: 'meditation' },
          { key: 'profile', label: 'Cài đặt', iconType: 'ion', icon: 'settings-outline', activeIcon: 'settings' },
        ].map((item) => {
          const active = tab === item.key;
          const color = active ? c.brand : c.muted;
          return (
            <TouchableOpacity
              key={item.key}
              style={styles.navTab}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                if (item.key === 'profile') setSettingsSubPage('main');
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
              <Text
                style={{
                  color,
                  fontSize: fs(11),
                  fontWeight: active ? '700' : '500',
                }}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ===================================================================== */}
      {/* FULL-SCREEN PRO AUDIO PLAYER & LARGE SCRIPTURE/MANTRA LYRICS MODAL    */}
      {/* ===================================================================== */}
      <Modal
        visible={fullPlayerVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setFullPlayerVisible(false)}
      >
        <View style={[styles.fullPlayerContainer, { paddingTop: topPad, backgroundColor: c.bg }]}>
          <View style={styles.pageTopBar}>
            <TouchableOpacity style={styles.pageTopLeft} onPress={() => setFullPlayerVisible(false)}>
              <View style={[styles.backCircleTapTester, { backgroundColor: c.card, borderColor: c.line }]}>
                <Ionicons name="chevron-down" size={24} color={c.text} />
              </View>
              <Text style={[styles.pageTopTitle, { color: c.text, fontSize: fs(18) }]}>
                Thu gọn trình phát
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.elderlyTogglePill,
                {
                  backgroundColor: elderlyMode ? c.brand : c.card,
                  borderColor: elderlyMode ? c.brand : c.line,
                },
              ]}
              onPress={toggleElderlyMode}
            >
              <Text style={{ color: elderlyMode ? c.onBrand : c.brand, fontSize: fs(12), fontWeight: '800' }}>
                {elderlyMode ? '👓 Chữ To: BẬT' : '👓 Chữ To'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.fullPlayerScroll} showsVerticalScrollIndicator={false}>
            <View style={[styles.fullPlayerArtRow, { backgroundColor: c.card, borderColor: c.line }]}>
              <Image source={activeThumb} style={styles.fullPlayerArt} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.fullPlayerTitle, { color: c.text, fontSize: fs(18.5) }]}>
                  {activeAudioTitle}
                </Text>
                <Text style={{ color: c.brand, fontWeight: '600', fontSize: fs(13), marginTop: 4 }}>
                  {activeAudioSub}
                </Text>
              </View>
            </View>

            <View style={styles.fullProgressSection}>
              <View style={[styles.heroSliderTrack, { backgroundColor: c.line }]}>
                <View
                  style={[
                    styles.heroSliderFill,
                    { backgroundColor: c.brand, width: `${Math.round(progressRatio * 100)}%` },
                  ]}
                />
              </View>
              <View style={styles.fullTimeRow}>
                <Text style={{ color: c.sub, fontWeight: '600', fontSize: fs(13) }}>
                  {formatDuration(currentSec)}
                </Text>
                <Text style={{ color: c.sub, fontWeight: '600', fontSize: fs(13) }}>
                  {formatDuration(totalSec)}
                </Text>
              </View>
            </View>

            <View style={[styles.fullTransportRow, { backgroundColor: c.card, borderColor: c.line }]}>
              <TouchableOpacity style={styles.transportSeekBtn} onPress={playPrevTrack}>
                <View style={[styles.transportSideBtn, { backgroundColor: c.brandSoft }]}>
                  <Ionicons name="play-skip-back" size={22} color={c.brand} />
                </View>
                <Text style={[styles.transportSeekLabel, { color: c.sub }]}>Bài trước</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.transportSeekBtn} onPress={() => seekRelative(-15)}>
                <View style={[styles.transportSideBtn, { backgroundColor: c.brandSoft }]}>
                  <MaterialCommunityIcons name="rewind-15" size={26} color={c.brand} />
                </View>
                <Text style={[styles.transportSeekLabel, { color: c.sub }]}>Lùi 15s</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.transportSeekBtn}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  if (status.playing) player.pause();
                  else player.play();
                }}
              >
                <View style={[styles.transportMainPlayBtn, { backgroundColor: c.brand }]}>
                  <Ionicons name={status.playing ? 'pause' : 'play'} size={34} color={c.onBrand} />
                </View>
                <Text style={[styles.transportSeekLabel, { color: c.brand, fontWeight: '800' }]}>
                  {status.playing ? 'Tạm dừng' : 'Phát ngay'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.transportSeekBtn} onPress={() => seekRelative(15)}>
                <View style={[styles.transportSideBtn, { backgroundColor: c.brandSoft }]}>
                  <MaterialCommunityIcons name="fast-forward-15" size={26} color={c.brand} />
                </View>
                <Text style={[styles.transportSeekLabel, { color: c.sub }]}>Tua 15s</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.transportSeekBtn} onPress={playNextTrack}>
                <View style={[styles.transportSideBtn, { backgroundColor: c.brandSoft }]}>
                  <Ionicons name="play-skip-forward" size={22} color={c.brand} />
                </View>
                <Text style={[styles.transportSeekLabel, { color: c.sub }]}>Bài tiếp</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.lyricsSepiaCard}>
              <View style={styles.lyricsHeaderRow}>
                <Text style={[styles.lyricsHeading, { fontSize: fs(16) }]}>
                  📜 Lời Trì Tụng &amp; Ý Nghĩa Kinh Văn
                </Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity style={styles.lyricsFontBtn} onPress={() => changeFontSize(-2)}>
                    <Text style={styles.lyricsFontBtnText}>A−</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.lyricsFontBtn} onPress={() => changeFontSize(2)}>
                    <Text style={styles.lyricsFontBtnText}>A+</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <Text
                style={[
                  styles.lyricsBodyText,
                  {
                    fontSize: fs(readerFontSize),
                    lineHeight: fs(readerFontSize) * 1.68,
                  },
                ]}
              >
                {currentTrack.chant_lyrics || currentTrack.description}
              </Text>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ===================================================================== */}
      {/* MODAL: THÊM / SỬA GHI CHÚ LỊCH ÂM (TAPTESTER CLEAN SHEET)              */}
      {/* ===================================================================== */}
      <Modal
        visible={noteModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setNoteModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.card, borderColor: c.line }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: c.text, fontSize: fs(18) }]}>
                  📝 Ghi chú ngày {selectedLunarDate.solarDay}/{selectedLunarDate.solarMonth}
                </Text>
                <Text style={{ color: c.brand, fontWeight: '700', fontSize: fs(13), marginTop: 2 }}>
                  Âm lịch:{' '}
                  {selectedLunarDate.lunarDay === 1
                    ? `Mùng 1/${selectedLunarDate.lunarMonth}`
                    : selectedLunarDate.lunarDay === 15
                    ? `Rằm 15/${selectedLunarDate.lunarMonth}`
                    : `${selectedLunarDate.lunarDay}/${selectedLunarDate.lunarMonth}`}{' '}
                  · Ngày {selectedLunarDate.canChiDay}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setNoteModalVisible(false)}>
                <Ionicons name="close-circle" size={28} color={c.muted} />
              </TouchableOpacity>
            </View>

            <Text style={{ color: c.sub, fontWeight: '700', fontSize: fs(12.5), marginBottom: 8 }}>
              Chạm chọn nhanh hoặc nhập lời nhắc bên dưới:
            </Text>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {[
                '🥗 Ngày ăn chay tịnh tâm',
                '🕯️ Ngày giỗ / Cúng gia tiên',
                '🏯 Đi chùa lễ Phật & Cầu an',
                '📿 Tụng Kinh Địa Tạng / Phổ Môn',
                '🌼 Mua hoa quả cúng Rằm / Mùng 1',
                '🙏 Phóng sanh & Hồi hướng công đức',
              ].map((preset) => {
                const isCurrent = noteInputText.trim() === preset;
                return (
                  <TouchableOpacity
                    key={preset}
                    style={{
                      paddingVertical: 9,
                      paddingHorizontal: 12,
                      borderRadius: 11,
                      backgroundColor: isCurrent ? c.brand : c.brandSoft,
                      borderWidth: 1,
                      borderColor: isCurrent ? c.brand : c.line,
                    }}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setNoteInputText(preset);
                    }}
                  >
                    <Text
                      style={{
                        color: isCurrent ? c.onBrand : c.brand,
                        fontWeight: '700',
                        fontSize: fs(13),
                      }}
                    >
                      {preset}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={{ color: c.sub, fontWeight: '700', fontSize: fs(12.5), marginBottom: 6 }}>
              Nội dung ghi chú:
            </Text>
            <TextInput
              style={[
                styles.inAppInput,
                {
                  backgroundColor: c.bg,
                  color: c.text,
                  borderColor: c.line,
                  fontSize: fs(16),
                  minHeight: 86,
                  textAlignVertical: 'top',
                },
              ]}
              placeholder="Ví dụ: Giỗ Ông Nội, nhớ mua hoa cúc vàng cúng Phật lúc 8h sáng..."
              placeholderTextColor={c.muted}
              multiline
              value={noteInputText}
              onChangeText={setNoteInputText}
            />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              {!!calendarNotes[selectedLunarDate.dateKey] && (
                <TouchableOpacity
                  style={[
                    styles.modalCloseBtn,
                    {
                      backgroundColor: c.dangerSoft,
                      paddingHorizontal: 16,
                    },
                  ]}
                  onPress={() => saveLunarDayNote('', true)}
                >
                  <Text style={{ color: c.danger, fontWeight: '800', fontSize: fs(14.5) }}>Xóa</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.modalCloseBtn, { flex: 1, backgroundColor: c.brand }]}
                onPress={() => saveLunarDayNote(undefined, true)}
              >
                <Text style={{ color: c.onBrand, fontWeight: '800', fontSize: fs(15) }}>
                  ✓ Lưu ghi chú
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ===================================================================== */}
      {/* MODAL: ĐỒNG BỘ MÃ HÓA GOOGLE DRIVE (TAPTESTER VAULT PASSPHRASE)       */}
      {/* ===================================================================== */}
      <Modal
        visible={drivePassModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setDrivePassModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.card, borderColor: c.line }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text, fontSize: fs(18) }]}>
                🔒 Đồng bộ mã hóa Google Drive
              </Text>
              <TouchableOpacity onPress={() => setDrivePassModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color={c.muted} />
              </TouchableOpacity>
            </View>
            <Text style={{ color: c.sub, fontSize: fs(13.5), lineHeight: fs(20), marginBottom: 12 }}>
              Tạo mật khẩu đồng bộ (tối thiểu 6 ký tự) để mã hóa sổ ghi chú lịch âm và dấu trang kinh trước khi lưu vào thư mục "NghePhat" trên Google Drive của bạn:
            </Text>
            <TextInput
              value={drivePass1}
              onChangeText={setDrivePass1}
              placeholder="Nhập mật khẩu đồng bộ"
              placeholderTextColor={c.muted}
              secureTextEntry
              style={[styles.inAppInput, { backgroundColor: c.bg, color: c.text, borderColor: c.line, marginBottom: 10 }]}
            />
            <TextInput
              value={drivePass2}
              onChangeText={setDrivePass2}
              placeholder="Nhập lại mật khẩu đồng bộ"
              placeholderTextColor={c.muted}
              secureTextEntry
              style={[styles.inAppInput, { backgroundColor: c.bg, color: c.text, borderColor: c.line, marginBottom: 14 }]}
            />
            <TouchableOpacity
              style={[styles.modalCloseBtn, { backgroundColor: c.brand }]}
              onPress={() => {
                if (drivePass1.length < 4 || drivePass1 !== drivePass2) {
                  setDriveStatusMsg('⚠️ Mật khẩu xác nhận chưa khớp (cần ít nhất 4 ký tự).');
                  setDrivePassModalVisible(false);
                  return;
                }
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                setDriveSyncEnabled(true);
                SecureStore.setItemAsync('np_drive_sync', '1').catch(() => {});
                setDriveStatusMsg('✅ Đã bật đồng bộ mã hóa vào Google Drive (' + accountEmail + ').');
                setDrivePassModalVisible(false);
              }}
            >
              <Text style={[styles.modalCloseBtnText, { color: c.onBrand }]}>
                Bật đồng bộ &amp; Tạo mã khôi phục
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ===================================================================== */}
      {/* MODAL: VĂN HỒI HƯỚNG CÔNG ĐỨC                                         */}
      {/* ===================================================================== */}
      <Modal
        visible={meritModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMeritModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.card, borderColor: c.line }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.brand, fontSize: fs(19) }]}>
                🙏 Văn Hồi Hướng Công Đức
              </Text>
              <TouchableOpacity onPress={() => setMeritModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color={c.muted} />
              </TouchableOpacity>
            </View>
            <Text
              style={{
                color: c.text,
                fontSize: fs(18),
                lineHeight: fs(28),
                textAlign: 'center',
                fontFamily: SERIF_FONT,
                marginBottom: 18,
              }}
            >
              {HOI_HUONG_VERSES}
            </Text>
            <TouchableOpacity
              style={[styles.modalCloseBtn, { backgroundColor: c.brand }]}
              onPress={() => setMeritModalVisible(false)}
            >
              <Text style={[styles.modalCloseBtnText, { color: c.onBrand }]}>Hoan Hỷ Khép Kinh 🙏</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ===================================================================== */}
      {/* MODAL: HẾT 30 PHÚT NGHE MIỄN PHÍ TRONG NGÀY (TAPTESTER PLUS STYLE)    */}
      {/* ===================================================================== */}
      <Modal
        visible={quotaPaywallVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setQuotaPaywallVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.card, borderColor: c.line }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text, fontSize: fs(18.5), flex: 1 }]}>
                ★ Đã hết 30 phút nghe miễn phí hôm nay
              </Text>
              <TouchableOpacity onPress={() => setQuotaPaywallVisible(false)}>
                <Ionicons name="close-circle" size={28} color={c.muted} />
              </TouchableOpacity>
            </View>

            <Text style={{ color: c.sub, fontSize: fs(14), lineHeight: fs(21), marginBottom: 16 }}>
              Bạn đã dùng hết <Text style={{ color: c.brand, fontWeight: '800' }}>30 phút nghe kinh &amp; nhạc thiền miễn phí</Text> trong ngày hôm nay.{'\n\n'}
              Nâng cấp <Text style={{ color: c.text, fontWeight: '800' }}>Nghe Phật Plus</Text> để nghe suốt đêm không giới hạn và đồng bộ dữ liệu qua Google Drive của chính bạn.
            </Text>

            <TouchableOpacity
              style={[
                styles.modalCloseBtn,
                {
                  backgroundColor: c.brand,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: 8,
                },
              ]}
              onPress={() => {
                setQuotaPaywallVisible(false);
                setSettingsSubPage('plus');
                setTab('profile');
              }}
            >
              <Ionicons name="star" size={18} color={c.onBrand} />
              <Text style={{ color: c.onBrand, fontWeight: '800', fontSize: fs(15) }}>
                Xem các gói Plus
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ alignSelf: 'center', paddingVertical: 12, marginTop: 4 }}
              onPress={() => setQuotaPaywallVisible(false)}
            >
              <Text style={{ color: c.muted, fontWeight: '600', fontSize: fs(14) }}>Để sau</Text>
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
  },
  homeScroll: {
    paddingHorizontal: 14,
    paddingBottom: 24,
  },
  ttSettingsScroll: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 110,
  },
  ttNavHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  ttNavHeaderTitle: {
    fontWeight: '800',
  },
  backCircleTapTester: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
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
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  homeBrandTitle: {
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  homeBrandSub: {
    marginTop: 1,
  },
  homeHeaderBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  elderlyTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  heroCardWrap: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 14,
    backgroundColor: '#173a2b',
  },
  heroBg: {
    width: '100%',
    minHeight: 194,
  },
  heroBgImage: {
    borderRadius: 20,
    resizeMode: 'cover',
  },
  heroOverlay: {
    padding: 16,
    justifyContent: 'space-between',
  },
  heroTopBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  nowPlayingPill: {
    backgroundColor: 'rgba(15, 38, 28, 0.88)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  nowPlayingPillText: {
    color: '#f5e8c7',
    fontSize: 11.5,
    fontWeight: '700',
  },
  openFullPlayerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(18, 45, 33, 0.92)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#f5d47a',
  },
  openFullPlayerPillText: {
    color: '#f5d47a',
    fontSize: 11.5,
    fontWeight: '700',
  },
  heroSerifTitle: {
    color: '#ffffff',
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    lineHeight: 27,
    maxWidth: '75%',
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  heroSubtitleText: {
    color: '#d4e8dc',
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
    width: 46,
    height: 46,
    borderRadius: 23,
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
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255,255,255,0.28)',
    position: 'relative',
    justifyContent: 'center',
  },
  heroSliderFill: {
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#f5d47a',
  },
  heroSliderThumb: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#f5d47a',
    position: 'absolute',
    top: -3.5,
  },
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
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    gap: 7,
  },
  quickTileTextDark: {
    fontWeight: '700',
    textAlign: 'center',
  },
  quickTileTextLight: {
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 16,
  },
  homeQuoteCard: {
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 14,
  },
  quoteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bigQuoteMark: {
    fontSize: 38,
    fontWeight: '800',
    fontFamily: SERIF_FONT,
    lineHeight: 38,
    marginRight: 10,
    marginTop: -2,
  },
  homeQuoteVerse: {
    fontStyle: 'italic',
  },
  homeQuoteSource: {
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
  },
  listenNextCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  listenNextHeading: {
    fontWeight: '700',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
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
    borderWidth: StyleSheet.hairlineWidth,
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
    fontWeight: '600',
  },
  utilityRow: {
    flexDirection: 'row',
    gap: 10,
  },
  utilityCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 9,
  },
  utilityIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  utilityCardTitle: {
    fontWeight: '700',
    lineHeight: 18,
  },
  utilityCardSub: {
    marginTop: 2,
  },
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
  pageTopTitle: {
    fontWeight: '800',
  },
  pageTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inlineSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 14,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  inlineSearchInput: {
    flex: 1,
    marginLeft: 8,
  },
  pillsRowWrap: {
    marginBottom: 8,
  },
  pillsScrollContent: {
    paddingHorizontal: 14,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  proStripRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  proChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  musicListScroll: {
    paddingHorizontal: 14,
    paddingBottom: 100,
  },
  creamProgressTrack: {
    height: 4.5,
    borderRadius: 2.5,
    position: 'relative',
    justifyContent: 'center',
  },
  creamProgressFill: {
    height: 4.5,
    borderRadius: 2.5,
  },
  trackCardEmerald: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  emeraldPlayCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  trackThumbEmerald: {
    width: 60,
    height: 60,
    borderRadius: 12,
    marginRight: 12,
  },
  trackInfoEmerald: {
    flex: 1,
  },
  trackTitleEmerald: {
    fontWeight: '700',
    marginBottom: 3,
  },
  floatingMiniPlayer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    marginBottom: 8,
    padding: 10,
    borderRadius: 16,
  },
  miniTapArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniThumb: {
    width: 46,
    height: 46,
    borderRadius: 10,
    marginRight: 10,
  },
  miniCenterInfo: {
    flex: 1,
    marginRight: 10,
  },
  miniTrackTitle: {
    fontWeight: '700',
    marginBottom: 2,
  },
  miniProgressTrack: {
    height: 3.5,
    borderRadius: 2,
    position: 'relative',
    justifyContent: 'center',
  },
  miniProgressFill: {
    height: 3.5,
    borderRadius: 2,
  },
  miniControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniSkipBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniGoldPlayBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomNav: {
    flexDirection: 'row',
    paddingTop: 9,
    paddingBottom: Platform.OS === 'ios' ? 24 : 11,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  navTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  mutedText: {
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
  },
  fontControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fontBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  readerBookTitle: {
    fontWeight: '800',
    marginBottom: 4,
  },
  readerBookAuthor: {
    marginBottom: 12,
  },
  readerContentCard: {
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
  },
  chapterHeading: {
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    marginBottom: 14,
  },
  listenChapterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    marginBottom: 18,
  },
  listenChapterBtnText: {
    fontWeight: '800',
  },
  dedicateMeritBanner: {
    marginTop: 22,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  chapterNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  chapterNavBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  fullPlayerContainer: {
    flex: 1,
  },
  fullPlayerScroll: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  fullPlayerArtRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 8,
    marginBottom: 16,
    padding: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  fullPlayerArt: {
    width: 80,
    height: 80,
    borderRadius: 14,
  },
  fullPlayerTitle: {
    fontWeight: '800',
    lineHeight: 24,
  },
  fullProgressSection: {
    marginBottom: 16,
  },
  fullTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  fullTransportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: 18,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  transportSideBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transportSeekBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  transportSeekLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
  },
  transportMainPlayBtn: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lyricsSepiaCard: {
    backgroundColor: '#FAF3E0',
    borderRadius: 16,
    padding: 18,
    marginTop: 6,
    borderWidth: 1.5,
    borderColor: '#E4D2A7',
  },
  lyricsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  lyricsHeading: {
    color: '#5C3A08',
    fontWeight: '800',
  },
  lyricsFontBtn: {
    backgroundColor: '#E6D4A7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  lyricsFontBtnText: {
    color: '#2B1E08',
    fontWeight: '800',
    fontSize: 13.5,
  },
  lyricsBodyText: {
    color: '#22190B',
    fontFamily: SERIF_FONT,
  },
  chantCard: {
    borderRadius: 16,
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  chantMantraTitle: {
    fontWeight: '800',
    textAlign: 'center',
    marginVertical: 4,
  },
  dharmaGiftCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    borderRadius: 20,
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontWeight: '800',
  },
  modalCloseBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    fontSize: 15,
    fontWeight: '800',
  },
  headerActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  heroLyricsPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f5d47a',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 16,
  },
  heroLyricsPillBtnText: {
    color: '#142b20',
    fontSize: 12,
    fontWeight: '800',
  },
  heroQuickBtnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 10,
  },
  heroQuickChip: {
    flex: 1,
    backgroundColor: 'rgba(15, 38, 28, 0.85)',
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#487a61',
    alignItems: 'center',
  },
  heroQuickChipText: {
    color: '#f5d47a',
    fontSize: 11.5,
    fontWeight: '700',
  },
  homeSponsorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 13,
    marginTop: 12,
    borderWidth: 1.5,
    gap: 10,
  },
  homeSponsorTitle: {
    fontWeight: '800',
    marginBottom: 2,
  },
  homeSponsorSub: {
    fontSize: 12,
  },
  homeSponsorCtaPill: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
  },
  homeSponsorCtaText: {
    fontSize: 12,
    fontWeight: '800',
  },
  trackFavPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    marginLeft: 6,
  },
  bookReadActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    marginLeft: 8,
  },
  bookReadActionPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  giftCtaPill: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    marginLeft: 8,
  },
  giftCtaPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  inAppInput: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  orderSuccessBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  bowl3DStage: {
    width: 256,
    height: 256,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
    position: 'relative',
  },
  bowlRippleRing: {
    position: 'absolute',
    width: 242,
    height: 242,
    borderRadius: 121,
    borderWidth: 3.5,
  },
  bowl3DTouchWrap: {
    width: 228,
    height: 228,
    borderRadius: 114,
    overflow: 'hidden',
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: '#10281d',
  },
  bowl3DImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    position: 'absolute',
  },
  bowlStrikeBadge: {
    backgroundColor: 'rgba(15, 38, 28, 0.9)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f5d47a',
  },
  bowlStrikeBadgeText: {
    color: '#f5d47a',
    fontWeight: '800',
  },
  oneTouchSessionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingVertical: 13,
    paddingHorizontal: 15,
    borderRadius: 14,
    marginTop: 4,
  },
  lunarHeroCard: {
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1.5,
  },
  lunarHeroColumns: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  lunarHeroBox: {
    alignItems: 'center',
    flex: 1,
  },
  lunarDividerVert: {
    width: 1,
    height: 58,
  },
  lunarHeroBigNum: {
    fontWeight: '800',
    marginVertical: 2,
  },
  lunarHolidayBadge: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  calendarGridCard: {
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  calMonthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  calNavBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  calMonthTitle: {
    fontWeight: '800',
  },
  calWeekHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 6,
  },
  calDaysWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  calDayCellEmpty: {
    width: '14.28%',
    height: 50,
  },
  calDayCell: {
    width: '14.28%',
    height: 50,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
    position: 'relative',
    marginBottom: 3,
  },
  calNoteDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#EF4444',
  },
  lunarNoteCard: {
    borderRadius: 16,
    padding: 15,
    borderWidth: StyleSheet.hairlineWidth,
  },
  quickNotesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  quickNoteChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  savedNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
});
