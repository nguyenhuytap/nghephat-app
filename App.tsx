import React, { useEffect, useState, useCallback, useRef } from 'react';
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
  Animated,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';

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

// --- BUILT-IN CATALOG WITH CHANT LYRICS FOR ELDERLY & CHANTING PRACTITIONERS ---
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
      'Nam mô Đại Bi Hội Thượng Phật Bồ Tát (3 lần)\nThiên thủ thiên nhãn vô ngại đại bi tâm đà la ni.\nNam mô hắc ra đát na đa ra dạ da.\nNam mô a rị da, bà lô yết đế thước bát ra da.\nBồ đề tát đỏa bà da, ma ha tát đỏa bà da.\nMa ha ca lô ni ca da, án, tát bàn ra phạt曳, số đát na đát tỏa...',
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
      'Gate Gate Pāragate Pārasaṃgate Bodhi Svāhā\n(Yết đế, yết đế, ba la yết đế, ba la tăng yết đế, Bồ đề tát bà ha)\n\nQua rồi, qua rồi, qua bờ bên kia rồi, tất cả cùng qua bờ giác ngộ hoàn toàn, thành tựu viên mãn!',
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
      'Nam Mô A Di Đà Phật\n\nA Di Đà Phật thân kim sắc\nTướng tốt quang minh tự trang nghiêm\nNăm Tu Di uyển chuyển bạch hào\nBốn biển lớn trong ngần mắt biếc\nTrong hào quang hóa vô số Phật\nVô số Bồ Tát hiện ở trong\nBốn mươi tám nguyện độ chúng sinh\nChín phẩm sen vàng lên giải thoát.',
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
      'Tadyathā: Oṃ Bhaiṣajye Bhaiṣajye Mahābhaiṣajye, Bhaiṣajya Rāje Samudgate Svāhā.\n(Đát điệt tha: Án bệ sát thệ, bệ sát thệ, bệ sát xã, tam một yết đế tóa ha)\n\nNguyện đem công đức trì niệm chú Dược Sư cầu nguyện bá bệnh tiêu trừ, thân tâm an lạc.',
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
    chant_lyrics:
      'Oṃ Tāre Tuttāre Ture Svāhā\n\nCon kính lễ Đức Lục Độ Mẫu Tara từ bi, bậc giải thoát mọi nỗi sợ hãi, tai ương và ban trải bình an vô lượng.',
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
    chant_lyrics:
      'Oṃ Ara Pa Ca Na Dhīḥ\n\nNguyện nương ánh sáng đại trí tuệ của Đức Văn Thù Sư Lợi Bồ Tát soi tỏ tâm thức, ghi nhớ kinh điển sâu sắc.',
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
    chant_lyrics:
      'Thở vào tâm tĩnh lặng\nThở ra miệng mỉm cười\nAn trú trong hiện tại\nGiây phút đẹp tuyệt vời.',
  },
];

// --- 100% PURE DIGITAL DHARMA PACKAGES ("AN NHIÊN THỰC TẠI" SUBSCRIPTION & LIFETIME TIERS) ---
const FREE_DAILY_QUOTA_SECONDS = 30 * 60; // 30 phút nghe tịnh tâm miễn phí mỗi ngày

const DHARMA_GIFTS: DharmaAffiliateGift[] = [
  {
    id: 'goi-an-nhien-thang',
    title: 'Gói An Nhiên Thực Tại · Nghe Không Giới Hạn (Theo Tháng)',
    subtitle: 'Mở khóa giới hạn 30 phút/ngày: Nghe suốt đêm 108 bài Thiền khúc 432Hz & 231 bài Kinh, phát nền tắt màn hình không gián đoạn',
    tag: 'Phổ Biến Nhất · Chỉ 1.300đ/ngày',
    price: '39.000đ / tháng',
    cta: 'Đăng ký',
    url: 'https://nghephat.com/thien-khuc',
    thumb: IMG_THUMB_LOTUS,
  },
  {
    id: 'goi-an-lac-nam',
    title: 'Gói An Lạc Trọn Năm · Nghe Không Giới Hạn & Tải Offline 365 Ngày',
    subtitle: 'Tiết kiệm 40%: Nghe kinh & nhạc thiền 432Hz không giới hạn suốt 12 tháng, hỗ trợ tải nghe offline khi đi hành hương không cần mạng',
    tag: 'Tiết Kiệm 40% · Cả Năm An Lạc',
    price: '299.000đ / năm',
    cta: 'Mở khóa 1 năm',
    url: 'https://nghephat.com/thien-khuc',
    thumb: IMG_THUMB_BUDDHA,
  },
  {
    id: 'goi-ho-phap-tron-doi',
    title: 'Gói Phật Tử Hộ Pháp · Mở Khóa Vĩnh Viễn Trọn Đời + Bộ 200 File MP3',
    subtitle: 'Thanh toán 1 lần dùng mãi mãi: Mở khóa không giới hạn trọn đời + Tặng bộ 200 file gốc MP3 432Hz & 12 Ebook PDF chữ to',
    tag: 'Trọn Đời Vĩnh Viễn · Tặng Bộ File',
    price: '499.000đ / trọn đời',
    cta: 'Mở trọn đời',
    url: 'https://nghephat.com',
    thumb: IMG_THUMB_LOTUS_PINK,
  },
  {
    id: 'file-200-bai-chep-the-nho-usb',
    title: 'Trọn Bộ File Gốc 200 Bài Kinh & Nhạc Thiền 432Hz (Chép USB / Đài)',
    subtitle: 'Bộ file MP3 320kbps đánh sẵn thứ tự 001–200 kèm danh mục chữ to để bạn tự chép vào USB/Thẻ nhớ đài nghe kinh tặng Cha Mẹ',
    tag: 'Sản Phẩm Số · Tải Ngay',
    price: '99.000đ',
    cta: 'Nhận bộ file',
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

const CHANT_MANTRAS = [
  'Nam Mô A Di Đà Phật',
  'Nam Mô Bổn Sư Thích Ca Mâu Ni Phật',
  'Nam Mô Đại Bi Quán Thế Âm Bồ Tát',
  'Nam Mô Đại Nguyện Địa Tạng Vương Bồ Tát',
  'Om Mani Padme Hum',
  'Nam Mô Dược Sư Lưu Ly Quang Vương Phật',
];

const HOI_HUONG_VERSES =
  'Nguyện đem công đức này\nHướng về khắp tất cả\nĐệ tử và chúng sinh\nĐều trọn thành Phật đạo.\n\nNam Mô A Di Đà Phật (3 lần) 🙏';

// --- VIETNAMESE LUNAR CALENDAR ASTRONOMICAL CONVERTER (HỒ NGỌC ĐỨC / GMT+7) ---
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

  // Elderly Accessibility Mode ("Chế Độ Chữ To Cho Người Cao Tuổi" — 1-Tap scale +25% fonts & buttons)
  const [elderlyMode, setElderlyMode] = useState<boolean>(false);

  // Pro Audio Player State
  const [currentTrack, setCurrentTrack] = useState<MusicTrack>(FALLBACK_TRACKS[0]);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string>(FALLBACK_TRACKS[0].audio_url);
  const [activeAudioTitle, setActiveAudioTitle] = useState<string>(FALLBACK_TRACKS[0].title);
  const [activeAudioSub, setActiveAudioSub] = useState<string>(FALLBACK_TRACKS[0].subtitle || '432Hz · Tịnh Tâm · An Lạc');
  const [activeThumb, setActiveThumb] = useState<any>(IMG_THUMB_LOTUS);
  const [repeatMode, setRepeatMode] = useState<'all' | 'one'>('all'); // Lặp 1 bài kinh suốt đêm hoặc chuyển bài
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0); // 0.75x (chậm rõ), 0.9x, 1.0x, 1.15x, 1.25x
  const [favorites, setFavorites] = useState<number[]>([67, 60]);
  const [onlyFavorites, setOnlyFavorites] = useState<boolean>(false);
  const [fullPlayerVisible, setFullPlayerVisible] = useState<boolean>(false);
  const [sleepMinutes, setSleepMinutes] = useState<number>(0);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number>(0);

  // Music page filter & search
  const [musicCat, setMusicCat] = useState<'all' | 'than_chu' | 'tung_niem' | 'nhac_thien'>('all');
  const [musicSearchOpen, setMusicSearchOpen] = useState<boolean>(false);
  const [musicSearchQuery, setMusicSearchQuery] = useState<string>('');

  // Library / Books & Reader state (Optimized for Scripture Readers & Seniors)
  const [bookSearch, setBookSearch] = useState<string>('');
  const [bookFilter, setBookFilter] = useState<'all' | 'truyen' | 'kinh' | 'audio'>('all');
  const [openBook, setOpenBook] = useState<{ id: number; title: string; author: string; summary: string } | null>(null);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0);
  const [loadingBook, setLoadingBook] = useState<boolean>(false);
  const [readerFontSize, setReaderFontSize] = useState<number>(21);
  const [readerTheme, setReaderTheme] = useState<'emerald' | 'sepia' | 'night'>('sepia'); // Mặc định trang giấy kinh vàng ấm dịu mắt
  const [autoScrollReader, setAutoScrollReader] = useState<boolean>(false);
  const [bookmarkedBooks, setBookmarkedBooks] = useState<Record<number, number>>({});
  const readerScrollRef = useRef<any>(null);
  const readerScrollYRef = useRef<number>(0);

  // 3D Singing Bowl Hands-Free Meditation & Bell Resonance State
  const [selectedMantraIdx, setSelectedMantraIdx] = useState<number>(0);
  const [beadCount, setBeadCount] = useState<number>(0);
  const [malaRounds, setMalaRounds] = useState<number>(0);
  const [lifetimeChants, setLifetimeChants] = useState<number>(0);
  const [autoChant, setAutoChant] = useState<boolean>(false);
  const [bowlSessionMinutes, setBowlSessionMinutes] = useState<number>(15); // 5p, 10p, 15p, 30p, 45p
  const [bowlBellIntervalSec, setBowlBellIntervalSec] = useState<number>(20); // 15s, 20s, 30s, 60s
  const [bowlRemainingSec, setBowlRemainingSec] = useState<number>(0);
  const [bowlRingCount, setBowlRingCount] = useState<number>(0);
  const [practiceSubTab, setPracticeSubTab] = useState<'bowl' | 'calendar'>('bowl');
  const bowlRippleAnim = useRef(new Animated.Value(0)).current;

  // Vietnamese Lunar Calendar & Personal Memory Notes for Seniors
  const [calMonthOffset, setCalMonthOffset] = useState<number>(0);
  const [selectedLunarDate, setSelectedLunarDate] = useState<LunarDayInfo>(() => {
    const now = new Date();
    return convertSolarToLunar(now.getDate(), now.getMonth() + 1, now.getFullYear());
  });
  const [calendarNotes, setCalendarNotes] = useState<Record<string, string>>({});
  const [noteInputText, setNoteInputText] = useState<string>('');
  const [noteSavedBanner, setNoteSavedBanner] = useState<string>('');

  // 30-Minute Daily Free Listening Quota & "An Nhiên Thực Tại" VIP Unlock State
  const [dailyUsedSec, setDailyUsedSec] = useState<number>(0);
  const [isVipUnlocked, setIsVipUnlocked] = useState<boolean>(false);
  const [vipPassName, setVipPassName] = useState<string>('');
  const [quotaPaywallVisible, setQuotaPaywallVisible] = useState<boolean>(false);

  // Modals (Fasting Calendar & Merit Dedication / Hồi Hướng Công Đức & Hộ Trì / Thỉnh Pháp Khí)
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

  const openInAppOrderForm = (gift: DharmaAffiliateGift) => {
    Haptics.selectionAsync().catch(() => {});
    setOrderKind('order');
    setSelectedGiftOrder(gift);
    setOrderSuccessMsg('');
    setSponsorModalVisible(true);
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
          '✅ Đã kích hoạt Gói An Nhiên Không Giới Hạn trên máy của bạn! ' +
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
        '✅ Đã mở khóa Gói An Nhiên Không Giới Hạn! Ban biên tập sẽ gửi xác nhận qua Zalo số ' +
          orderPhone +
          ' sớm nhất.'
      );
    } finally {
      setOrderSubmitting(false);
    }
  };

  // Daily Dharma Quote
  const [quoteIdx, setQuoteIdx] = useState<number>(0);

  // Font scaler helper for Elderly Mode (+22% larger across the entire app)
  const fs = (base: number) => Math.round(base * (elderlyMode ? 1.2 : 1));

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

  // Load persisted user preferences (Elderly mode, favorites, bookmarks, chanting merit, font size, lunar notes)
  useEffect(() => {
    (async () => {
      try {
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
        const savedVip = await SecureStore.getItemAsync('np_vip_unlocked');
        if (savedVip === '1') setIsVipUnlocked(true);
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

  // Fetch live catalog from https://nghephat.com/api/mobile-catalog and merge with local artwork & lyrics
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
        // Offline or network slow: FALLBACK_TRACKS is already loaded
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

  // 30-Minute Daily Free Listening Quota Counter (Tracks actual listening seconds per day)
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

  // Strike the 3D Bronze Singing Bowl (Real 432Hz Bell Audio + Haptic Vibration + Golden Ripple Wave)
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
    setBowlRingCount((c) => c + 1);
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

  const selectLunarDay = (info: LunarDayInfo) => {
    Haptics.selectionAsync().catch(() => {});
    setSelectedLunarDate(info);
    setNoteInputText(calendarNotes[info.dateKey] || '');
    setNoteSavedBanner('');
  };

  const saveLunarDayNote = (customText?: string) => {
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
        ? `✅ Đã lưu ghi chú cho ngày ${selectedLunarDate.solarDay}/${selectedLunarDate.solarMonth} (Âm lịch: ${selectedLunarDate.lunarDay}/${selectedLunarDate.lunarMonth})`
        : 'Đã xóa ghi chú ngày này.'
    );
  };

  // Hands-free Auto-scroll Reader for chanting scriptures without touching the screen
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

  // Seek +/- 15 seconds (Essential for scripture listeners & seniors)
  const seekRelative = (deltaSec: number) => {
    Haptics.selectionAsync().catch(() => {});
    try {
      const cur = status.currentTime || 0;
      const dur = status.duration && status.duration > 0 ? status.duration : currentTrack?.seconds || 3600;
      const target = Math.max(0, Math.min(dur - 1, cur + deltaSec));
      player.seekTo(target);
    } catch {}
  };

  // Cycle playback speed: 0.75x (Chậm rõ để tụng theo) -> 0.9x -> 1.0x -> 1.15x -> 1.25x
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

  // Compute live playback progress
  const currentSec = status.currentTime ? Math.floor(status.currentTime) : 0;
  const totalSec =
    status.duration && status.duration > 0
      ? Math.floor(status.duration)
      : currentTrack?.seconds || 3660;
  const progressRatio = totalSec > 0 ? Math.min(1, Math.max(0.04, currentSec / totalSec)) : 0.2;

  const topPad = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 28) + 8 : 50;

  // Reader paper theme colors (Sepia sutra paper, Emerald temple, Night black)
  const paperPalette =
    readerTheme === 'sepia'
      ? { bg: '#f6ecd3', text: '#241c0e', title: '#5c3a08', border: '#e3cf9f', sub: '#695739' }
      : readerTheme === 'night'
      ? { bg: '#0c1410', text: '#dce8e1', title: '#f5d47a', border: '#20382c', sub: '#92ab9e' }
      : { bg: '#163628', text: '#eef6f1', title: '#f5d47a', border: '#2e5744', sub: '#b6cec1' };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <StatusBar style="light" />

      {/* ===================================================================== */}
      {/* SCREEN 1: TRANG CHỦ (HOME DASHBOARD — EXACT MATCH TO MOCKUP 2)        */}
      {/* ===================================================================== */}
      {tab === 'home' && (
        <ScrollView contentContainerStyle={styles.homeScroll} showsVerticalScrollIndicator={false}>
          {/* Top Brand Header + Elderly Mode 1-Tap Button */}
          <View style={styles.homeHeader}>
            <View style={styles.homeBrandLeft}>
              <View style={styles.avatarRing}>
                <Image source={IMG_LOTUS_AVATAR} style={styles.avatarImg} />
              </View>
              <View>
                <Text style={[styles.homeBrandTitle, { fontSize: fs(24) }]}>Nghe Phật</Text>
                <Text style={[styles.homeBrandSub, { fontSize: fs(12) }]}>
                  Kinh điển · Thiền khúc · Truyện Phật
                </Text>
              </View>
            </View>
            <View style={styles.homeHeaderBtns}>
              <TouchableOpacity
                style={[styles.elderlyTogglePill, elderlyMode && styles.elderlyTogglePillActive]}
                onPress={toggleElderlyMode}
              >
                <Text style={[styles.elderlyToggleText, elderlyMode && styles.elderlyToggleTextActive]}>
                  {elderlyMode ? '👓 Chữ To: BẬT' : '👓 Chữ To'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headerActionPill}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setTab('music');
                  setMusicSearchOpen(true);
                }}
              >
                <Ionicons name="search" size={16} color="#f5d47a" />
                <Text style={styles.headerActionPillText}>Tìm</Text>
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
                <View style={styles.heroTopBadgesRow}>
                  <TouchableOpacity
                    style={styles.nowPlayingPill}
                    onPress={() => {
                      if (!isVipUnlocked) setQuotaPaywallVisible(true);
                    }}
                  >
                    <Text style={styles.nowPlayingPillText}>
                      {isVipUnlocked
                        ? '🪷 Hội Viên An Nhiên (Không giới hạn)'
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

                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => setFullPlayerVisible(true)}
                >
                  <Text style={[styles.heroSerifTitle, { fontSize: fs(21) }]} numberOfLines={2}>
                    {activeAudioTitle.includes('&')
                      ? activeAudioTitle.replace(' (Bản Dài 1 Giờ — Tâm Bình Bách Bệnh Tiêu)', '')
                      : 'Chú Đại Bi\nPhạn Ngữ & Thiền Khúc'}
                  </Text>
                  <Text style={[styles.heroSubtitleText, { fontSize: fs(12.5) }]}>
                    {activeAudioSub}
                  </Text>
                </TouchableOpacity>

                {/* Gold Play/Pause + Time + Progress Bar + Pro Controls */}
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
                    style={styles.heroLyricsPillBtn}
                    onPress={() => setFullPlayerVisible(true)}
                  >
                    <Ionicons name="document-text" size={14} color="#142b20" />
                    <Text style={styles.heroLyricsPillBtnText}>Lời tụng</Text>
                  </TouchableOpacity>
                </View>

                {/* Quick Hero Action Strip: Lùi 15s | Tua 15s | Tốc độ | Hẹn giờ */}
                <View style={styles.heroQuickBtnRow}>
                  <TouchableOpacity
                    style={styles.heroQuickChip}
                    onPress={() => seekRelative(-15)}
                  >
                    <Text style={styles.heroQuickChipText}>⏪ Lùi 15s</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.heroQuickChip}
                    onPress={() => seekRelative(15)}
                  >
                    <Text style={styles.heroQuickChipText}>Tua 15s ⏩</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.heroQuickChip}
                    onPress={cyclePlaybackSpeed}
                  >
                    <Text style={styles.heroQuickChipText}>Tốc độ {playbackSpeed}x</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.heroQuickChip}
                    onPress={cycleSleepTimer}
                  >
                    <Text style={styles.heroQuickChipText}>
                      {sleepRemainingSec > 0 ? `🌙 ${formatDuration(sleepRemainingSec)}` : '🌙 Hẹn giờ'}
                    </Text>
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
              <Text style={[styles.quickTileTextDark, { fontSize: fs(13) }]}>Thiền khúc</Text>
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
              <Text style={[styles.quickTileTextLight, { fontSize: fs(12.5) }]}>Kinh điển</Text>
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
              <Text style={[styles.quickTileTextLight, { fontSize: fs(12.5) }]}>Truyện Phật</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickTile}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setPracticeSubTab('bowl');
                setTab('practice');
              }}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons name="bowl-mix-outline" size={27} color="#f3d47c" />
              <Text style={[styles.quickTileTextLight, { fontSize: fs(12.5) }]}>
                Chuông Đồng{'\n'}Tịnh Tâm
              </Text>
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
                <Text style={[styles.homeQuoteVerse, { fontSize: fs(14), lineHeight: fs(21) }]}>
                  “{DHARMA_QUOTES[quoteIdx].verse}”
                </Text>
                <Text style={[styles.homeQuoteSource, { fontSize: fs(12.5) }]}>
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
                <Text style={[styles.listenNextHeading, { fontSize: fs(17.5) }]}>Nghe tiếp</Text>
              </View>
              <TouchableOpacity
                style={styles.seeAllBtn}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setTab('music');
                }}
              >
                <Text style={[styles.seeAllText, { fontSize: fs(13) }]}>Xem tất cả</Text>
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
                  <Text
                    style={[styles.listenNextItemTitle, { fontSize: fs(12.5), lineHeight: fs(17) }]}
                    numberOfLines={2}
                  >
                    {item.shortTitle}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Bottom 2 Utility Cards: Lịch Âm & Ghi Chú Ngày Chay + Hẹn giờ ngủ */}
          <View style={styles.utilityRow}>
            <TouchableOpacity
              style={styles.utilityCard}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setPracticeSubTab('calendar');
                setTab('practice');
              }}
              activeOpacity={0.85}
            >
              <View style={styles.utilityIconBox}>
                <Ionicons name="calendar" size={24} color="#f5d47a" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.utilityCardTitle, { fontSize: fs(13.5) }]}>
                  Lịch Âm &amp; Ghi Chú{'\n'}Ngày Chay / Giỗ
                </Text>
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
                <Text style={[styles.utilityCardTitle, { fontSize: fs(13.5) }]}>Hẹn giờ ngủ</Text>
                <Text style={[styles.utilityCardSub, { fontSize: fs(11.5) }]}>
                  {sleepRemainingSec > 0
                    ? `Tắt sau ${formatDuration(sleepRemainingSec)}`
                    : 'Tự động dừng'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#9ab6a7" />
            </TouchableOpacity>
          </View>

          {/* Tasteful Home Digital Monetization Card: Gói Tải Offline & Bộ File 200 Bài Kinh Số */}
          <TouchableOpacity
            style={styles.homeSponsorBanner}
            activeOpacity={0.88}
            onPress={() => openInAppOrderForm(DHARMA_GIFTS[0])}
          >
            <View style={styles.homeSponsorIconWrap}>
              <Text style={{ fontSize: 24 }}>🪷</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.homeSponsorTitle, { fontSize: fs(14.5) }]}>
                Tải Trọn Bộ 200 Bài Kinh Offline &amp; Hộ Trì Máy Chủ
              </Text>
              <Text style={[styles.homeSponsorSub, { fontSize: fs(12) }]}>
                Nghe không cần mạng Wifi/4G · Bộ file gốc MP3 &amp; Ebook chữ to
              </Text>
            </View>
            <View style={styles.homeSponsorCtaPill}>
              <Text style={styles.homeSponsorCtaText}>Mở khóa</Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* ===================================================================== */}
      {/* SCREEN 2: THIỀN KHÚC (PRO MUSIC CHANNEL — EXACT MATCH TO MOCKUP 1)    */}
      {/* ===================================================================== */}
      {tab === 'music' && (
        <View style={{ flex: 1 }}>
          {/* Top Navigation Bar: < | Thiền khúc | Elderly A+ | Search | Filter */}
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
              <Text style={[styles.pageTopTitle, { fontSize: fs(21) }]}>Thiền khúc</Text>
            </View>
            <View style={styles.pageTopRight}>
              <TouchableOpacity
                style={[styles.elderlyTogglePill, elderlyMode && styles.elderlyTogglePillActive]}
                onPress={toggleElderlyMode}
              >
                <Text style={[styles.elderlyToggleText, elderlyMode && styles.elderlyToggleTextActive]}>
                  {elderlyMode ? '👓 Chữ To: BẬT' : '👓 Chữ To'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headerActionPill}
                onPress={() => setMusicSearchOpen(!musicSearchOpen)}
              >
                <Ionicons name="search" size={16} color="#f5d47a" />
                <Text style={styles.headerActionPillText}>Tìm bài</Text>
              </TouchableOpacity>
            </View>
          </View>

          {musicSearchOpen && (
            <View style={styles.inlineSearchWrap}>
              <Ionicons name="search" size={18} color="#8fa89b" />
              <TextInput
                style={[styles.inlineSearchInput, { fontSize: fs(14) }]}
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

          {/* Filter Pills Row: Tất cả (108) | Thần chú | Tụng niệm | Nhạc thiền | Yêu thích */}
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
                    style={[styles.filterPill, active && styles.filterPillGold]}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setOnlyFavorites(false);
                      setMusicCat(p.key as any);
                    }}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        { fontSize: fs(13.5) },
                        active && styles.filterPillTextGold,
                      ]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                style={[styles.filterPill, onlyFavorites && styles.filterPillGold]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setOnlyFavorites(!onlyFavorites);
                }}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    { fontSize: fs(13.5) },
                    onlyFavorites && styles.filterPillTextGold,
                  ]}
                >
                  ♥ Yêu thích ({favorites.length})
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          {/* Pro Audio Channel Quick Controls Strip (Speed, Repeat 1 / All, Sleep Timer, Lyrics) */}
          <View style={styles.proStripRow}>
            <TouchableOpacity style={styles.proChip} onPress={cyclePlaybackSpeed}>
              <Ionicons name="speedometer-outline" size={15} color="#f5d47a" />
              <Text style={[styles.proChipText, { fontSize: fs(12) }]}>Tốc độ {playbackSpeed}x</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.proChip}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setRepeatMode(repeatMode === 'all' ? 'one' : 'all');
              }}
            >
              <Ionicons name="repeat" size={15} color="#f5d47a" />
              <Text style={[styles.proChipText, { fontSize: fs(12) }]}>
                {repeatMode === 'one' ? 'Lặp 1 bài' : 'Lặp tất cả'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.proChip} onPress={cycleSleepTimer}>
              <Ionicons name="moon-outline" size={15} color="#f5d47a" />
              <Text style={[styles.proChipText, { fontSize: fs(12) }]}>
                {sleepRemainingSec > 0 ? formatDuration(sleepRemainingSec) : 'Hẹn giờ'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.proChip, { borderColor: '#f5d47a' }]}
              onPress={() => setFullPlayerVisible(true)}
            >
              <Ionicons name="document-text-outline" size={15} color="#f5d47a" />
              <Text style={[styles.proChipText, { fontSize: fs(12), color: '#f5d47a' }]}>
                Lời tụng
              </Text>
            </TouchableOpacity>
          </View>

          {/* Track Cards List (Active track highlighted in warm cream #F5E8C7!) */}
          <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
            {filteredTracks.map((tr, idx) => {
              const isCurrent = activeAudioUrl === tr.audio_url;
              const isPlaying = isCurrent && status.playing;
              const isFav = favorites.includes(tr.id);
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
                      <Text
                        style={[styles.trackTitleCream, { fontSize: fs(15.5), lineHeight: fs(21) }]}
                        numberOfLines={2}
                      >
                        {tr.title.replace(' (Bản Dài 1 Giờ — Tâm Bình Bách Bệnh Tiêu)', '')}
                      </Text>
                      <Text style={[styles.trackTimeCream, { fontSize: fs(12.5) }]}>
                        {formatDuration(currentSec)} / {formatDuration(totalSec)} · {playbackSpeed}x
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
                      style={styles.trackActionPillCream}
                      onPress={() => setFullPlayerVisible(true)}
                    >
                      <Ionicons name="document-text" size={14} color="#173325" />
                      <Text style={styles.trackActionPillCreamText}>Lời tụng</Text>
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
                    <Text
                      style={[styles.trackTitleEmerald, { fontSize: fs(15), lineHeight: fs(20) }]}
                      numberOfLines={2}
                    >
                      {tr.title}
                    </Text>
                    <Text style={[styles.trackDurEmerald, { fontSize: fs(13) }]}>
                      ⏱ {formatDuration(tr.seconds)} · Chạm để nghe
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.trackFavPill, isFav && styles.trackFavPillActive]}
                    onPress={() => toggleFavorite(tr.id)}
                  >
                    <Ionicons
                      name={isFav ? 'heart' : 'heart-outline'}
                      size={15}
                      color={isFav ? '#152b20' : '#f5d47a'}
                    />
                    <Text style={[styles.trackFavPillText, isFav && styles.trackFavPillTextActive]}>
                      {isFav ? 'Đã lưu' : 'Lưu'}
                    </Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* ===================================================================== */}
      {/* SCREEN 3: THƯ VIỆN (KINH ĐIỂN & TRUYỆN PHẬT + SÁCH KINH CHUYÊN NGHIỆP) */}
      {/* ===================================================================== */}
      {tab === 'library' && !openBook && (
        <View style={{ flex: 1 }}>
          <View style={styles.pageTopBar}>
            <View style={styles.pageTopLeft}>
              <TouchableOpacity style={styles.backArrowBtn} onPress={() => setTab('home')}>
                <Ionicons name="chevron-back" size={24} color="#eef7f2" />
              </TouchableOpacity>
              <Text style={[styles.pageTopTitle, { fontSize: fs(20) }]}>Thư viện Kinh &amp; Truyện</Text>
            </View>
            <TouchableOpacity
              style={[styles.elderlyTogglePill, elderlyMode && styles.elderlyTogglePillActive]}
              onPress={toggleElderlyMode}
            >
              <Text style={[styles.elderlyToggleText, elderlyMode && styles.elderlyToggleTextActive]}>
                {elderlyMode ? '👓 Chữ To: BẬT' : '👓 Chữ To'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inlineSearchWrap}>
            <Ionicons name="search" size={18} color="#8fa89b" />
            <TextInput
              style={[styles.inlineSearchInput, { fontSize: fs(14) }]}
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
                    style={[styles.filterPill, active && styles.filterPillGold]}
                    onPress={() => setBookFilter(f.key as any)}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        { fontSize: fs(13.5) },
                        active && styles.filterPillTextGold,
                      ]}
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
              <ActivityIndicator size="large" color="#f5d47a" />
              <Text style={styles.mutedText}>Đang tải thư viện Kinh Điển &amp; Truyện Phật...</Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
              {filteredBooks.map((b, idx) => {
                const savedChapIdx = bookmarkedBooks[b.id];
                return (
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
                      <Text style={[styles.bookCategoryTag, { fontSize: fs(11.5) }]}>
                        {b.category} · {b.chapter_count} chương
                        {savedChapIdx !== undefined ? ` · Đang đọc Ch.${savedChapIdx + 1}` : ''}
                      </Text>
                      <Text
                        style={[styles.trackTitleEmerald, { fontSize: fs(15), lineHeight: fs(21) }]}
                        numberOfLines={2}
                      >
                        {b.title}
                      </Text>
                      <Text style={[styles.trackDurEmerald, { fontSize: fs(13) }]} numberOfLines={1}>
                        {b.author}
                      </Text>
                    </View>
                    <View style={styles.bookReadActionPill}>
                      <Text style={styles.bookReadActionPillText}>Đọc kinh</Text>
                      <Ionicons name="chevron-forward" size={14} color="#152b20" />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}

      {/* BOOK READER VIEW (Optimized for Scripture Readers & Seniors: Paper Sepia, Auto-Scroll, Big Fonts) */}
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
              <Ionicons name="chevron-back" size={24} color="#f5d47a" />
              <Text style={[styles.pageTopTitle, { fontSize: fs(17) }]}>Thư viện</Text>
            </TouchableOpacity>

            {/* Reader Toolbar: Paper Theme + Auto-Scroll + A- / A+ */}
            <View style={styles.fontControls}>
              <TouchableOpacity
                style={[
                  styles.fontBtn,
                  readerTheme === 'sepia' && { backgroundColor: '#f5e8c7', borderColor: '#f5d47a' },
                ]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  const order: Array<'sepia' | 'emerald' | 'night'> = ['sepia', 'emerald', 'night'];
                  setReaderTheme(order[(order.indexOf(readerTheme) + 1) % order.length]);
                }}
              >
                <Text
                  style={[
                    styles.fontBtnText,
                    readerTheme === 'sepia' && { color: '#2b200e' },
                  ]}
                >
                  {readerTheme === 'sepia' ? '📜 Giấy Kinh' : readerTheme === 'emerald' ? '🌿 Ngọc' : '🌙 Đêm'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.fontBtn, autoScrollReader && styles.filterPillGold]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setAutoScrollReader(!autoScrollReader);
                }}
              >
                <Text
                  style={[
                    styles.fontBtnText,
                    autoScrollReader && { color: '#152b20' },
                  ]}
                >
                  {autoScrollReader ? '⏸ Dừng cuộn' : '⏬ Tự cuộn'}
                </Text>
              </TouchableOpacity>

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
              <Text style={styles.mutedText}>Đang mở trang kinh chữ to...</Text>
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
              <Text style={[styles.readerBookTitle, { fontSize: fs(22) }]}>{openBook.title}</Text>
              <Text style={[styles.readerBookAuthor, { fontSize: fs(13.5) }]}>
                {openBook.author} · Đã lưu dấu trang tự động
              </Text>

              {chapters.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
                  {chapters.map((ch, idx) => (
                    <TouchableOpacity
                      key={ch.id}
                      style={[styles.filterPill, activeChapterIdx === idx && styles.filterPillGold]}
                      onPress={() => selectChapterAndBookmark(openBook.id, idx)}
                    >
                      <Text
                        style={[
                          styles.filterPillText,
                          { fontSize: fs(13.5) },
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
                <View
                  style={[
                    styles.readerContentCard,
                    { backgroundColor: paperPalette.bg, borderColor: paperPalette.border },
                  ]}
                >
                  <Text
                    style={[
                      styles.chapterHeading,
                      { color: paperPalette.title, fontSize: fs(19) },
                    ]}
                  >
                    {chapters[activeChapterIdx].title}
                  </Text>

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
                        size={26}
                        color="#152b20"
                      />
                      <Text style={[styles.listenChapterBtnText, { fontSize: fs(14.5) }]}>
                        {activeAudioUrl === chapters[activeChapterIdx].audio_url && status.playing
                          ? 'Đang phát giọng đọc (Vừa nghe vừa dò chữ)'
                          : 'Bấm nghe giọng đọc chương kinh này'}
                      </Text>
                    </TouchableOpacity>
                  )}

                  <Text
                    style={[
                      styles.readerParagraph,
                      {
                        color: paperPalette.text,
                        fontSize: fs(readerFontSize),
                        lineHeight: fs(readerFontSize) * 1.72,
                      },
                    ]}
                  >
                    {chapters[activeChapterIdx].content}
                  </Text>

                  {/* End-of-chapter Merit Dedication Button */}
                  <TouchableOpacity
                    style={styles.dedicateMeritBanner}
                    onPress={() => {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                      setMeritModalVisible(true);
                    }}
                  >
                    <Text style={[styles.dedicateMeritBannerTitle, { fontSize: fs(14.5) }]}>
                      🙏 Hồi Hướng Công Đức Sau Khi Đọc Kinh
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.chapterNavRow}>
                    {activeChapterIdx > 0 && (
                      <TouchableOpacity
                        style={styles.chapterNavBtn}
                        onPress={() => selectChapterAndBookmark(openBook.id, activeChapterIdx - 1)}
                      >
                        <Text style={[styles.chapterNavText, { fontSize: fs(14) }]}>
                          ← Chương trước
                        </Text>
                      </TouchableOpacity>
                    )}
                    {activeChapterIdx < chapters.length - 1 && (
                      <TouchableOpacity
                        style={styles.chapterNavBtn}
                        onPress={() => selectChapterAndBookmark(openBook.id, activeChapterIdx + 1)}
                      >
                        <Text style={[styles.chapterNavText, { fontSize: fs(14) }]}>
                          Chương tiếp →
                        </Text>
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
      {/* SCREEN 4: TU TẬP (CHUÔNG ĐỒNG GIA TRÌ 3D & LỊCH ÂM + SỔ GHI CHÚ)      */}
      {/* ===================================================================== */}
      {tab === 'practice' && (
        <View style={{ flex: 1 }}>
          <View style={styles.pageTopBar}>
            <View style={styles.pageTopLeft}>
              <TouchableOpacity style={styles.backArrowBtn} onPress={() => setTab('home')}>
                <Ionicons name="chevron-back" size={24} color="#eef7f2" />
              </TouchableOpacity>
              <Text style={[styles.pageTopTitle, { fontSize: fs(19) }]}>
                {practiceSubTab === 'bowl' ? 'Chuông Đồng Tịnh Tâm' : 'Lịch Âm & Ghi Chú'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.openFullPlayerPill}
              onPress={() => setMeritModalVisible(true)}
            >
              <Text style={styles.openFullPlayerPillText}>🙏 Hồi hướng</Text>
            </TouchableOpacity>
          </View>

          {/* 2 Big Sub-Tab Buttons: 🥣 Chuông Đồng 3D (1 Chạm) vs 🌙 Lịch Âm & Ghi Chú */}
          <View style={styles.practiceSwitchRow}>
            <TouchableOpacity
              style={[
                styles.practiceSwitchBtn,
                practiceSubTab === 'bowl' && styles.practiceSwitchBtnActive,
              ]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setPracticeSubTab('bowl');
              }}
            >
              <Text
                style={[
                  styles.practiceSwitchText,
                  { fontSize: fs(13.5) },
                  practiceSubTab === 'bowl' && styles.practiceSwitchTextActive,
                ]}
              >
                🥣 Chuông Đồng 3D
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.practiceSwitchBtn,
                practiceSubTab === 'calendar' && styles.practiceSwitchBtnActive,
              ]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setPracticeSubTab('calendar');
              }}
            >
              <Text
                style={[
                  styles.practiceSwitchText,
                  { fontSize: fs(13.5) },
                  practiceSubTab === 'calendar' && styles.practiceSwitchTextActive,
                ]}
              >
                🌙 Lịch Âm &amp; Sổ Nhớ
              </Text>
            </TouchableOpacity>
          </View>

          {/* SUB-TAB 1: 3D TIBETAN BRONZE SINGING BOWL (1-TOUCH HANDS-FREE MEDITATION) */}
          {practiceSubTab === 'bowl' && (
            <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.chantCard}>
                <Text style={styles.chantEyebrow}>CHUÔNG XOAY ĐỒNG 432Hz · CHỈ CẦN CHẠM 1 LẦN</Text>
                <Text style={[styles.chantMantraTitle, { fontSize: fs(19) }]}>
                  Chạm 1 Lần Đặt Điện Thoại Xuống Để Hành Thiền
                </Text>
                <Text style={[styles.sectionSubMuted, { textAlign: 'center', fontSize: fs(12.5) }]}>
                  Không cần ngồi gõ liên tục. Bấm vào Bát Đồng hoặc bật Tự Động Thỉnh Chuông, máy sẽ ngân tiếng chuông đồng 432Hz trầm ấm định kỳ dẫn tâm bạn vào tĩnh lặng.
                </Text>

                {/* 3D Photorealistic Bronze Singing Bowl with Golden Soundwave Ripple Rings */}
                <View style={styles.bowl3DStage}>
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.bowlRippleRing,
                      {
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
                    style={styles.bowl3DTouchWrap}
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

                {/* Primary 1-Touch Hands-Free Session Button ("Chạm 1 lần đặt ĐT xuống") */}
                <TouchableOpacity
                  style={[
                    styles.oneTouchSessionBtn,
                    autoChant && styles.oneTouchSessionBtnActive,
                  ]}
                  onPress={toggleHandsFreeBowlSession}
                  activeOpacity={0.88}
                >
                  <Ionicons
                    name={autoChant ? 'pause-circle' : 'play-circle'}
                    size={26}
                    color={autoChant ? '#ffffff' : '#142b20'}
                  />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text
                      style={[
                        styles.oneTouchSessionTitle,
                        { fontSize: fs(15) },
                        autoChant && { color: '#ffffff' },
                      ]}
                    >
                      {autoChant
                        ? `Đang Thỉnh Chuông Tự Động (${formatDuration(bowlRemainingSec)})`
                        : `Bắt Đầu Thiền Chuông Tự Động (${bowlSessionMinutes} phút)`}
                    </Text>
                    <Text
                      style={[
                        styles.oneTouchSessionSub,
                        { fontSize: fs(12) },
                        autoChant && { color: '#d5ece0' },
                      ]}
                    >
                      {autoChant
                        ? `Tự động ngân chuông mỗi ${bowlBellIntervalSec} giây · Chạm để dừng`
                        : 'Chỉ cần bấm 1 lần rồi đặt điện thoại xuống bàn để tụng kinh / ngồi thiền'}
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Session Duration & Bell Interval Selectors */}
                <View style={{ width: '100%', marginTop: 12 }}>
                  <Text style={[styles.bookCategoryTag, { fontSize: fs(12), marginBottom: 6 }]}>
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
                            { flex: 1, paddingHorizontal: 4, alignItems: 'center' },
                            active && styles.filterPillGold,
                          ]}
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            setBowlSessionMinutes(mins);
                            if (autoChant) setBowlRemainingSec(mins * 60);
                          }}
                        >
                          <Text
                            style={[
                              styles.filterPillText,
                              { fontSize: fs(12.5) },
                              active && styles.filterPillTextGold,
                            ]}
                          >
                            {mins}p
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={[styles.bookCategoryTag, { fontSize: fs(12), marginBottom: 6 }]}>
                    🔔 Nhịp ngân chuông định kỳ:
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 7 }}>
                    {[
                      { sec: 15, label: 'Mỗi 15 giây' },
                      { sec: 20, label: 'Mỗi 20 giây' },
                      { sec: 30, label: 'Mỗi 30 giây' },
                      { sec: 60, label: 'Mỗi 1 phút' },
                    ].map((it) => {
                      const active = bowlBellIntervalSec === it.sec;
                      return (
                        <TouchableOpacity
                          key={it.sec}
                          style={[
                            styles.filterPill,
                            { flex: 1, paddingHorizontal: 4, alignItems: 'center' },
                            active && styles.filterPillGold,
                          ]}
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            setBowlBellIntervalSec(it.sec);
                          }}
                        >
                          <Text
                            style={[
                              styles.filterPillText,
                              { fontSize: fs(11.5) },
                              active && styles.filterPillTextGold,
                            ]}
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

          {/* SUB-TAB 2: LỊCH ÂM DƯƠNG VIỆT NAM & SỔ GHI CHÚ CHO NGƯỜI CAO TUỔI */}
          {practiceSubTab === 'calendar' && (() => {
            const now = new Date();
            const targetDate = new Date(now.getFullYear(), now.getMonth() + calMonthOffset, 1);
            const viewYear = targetDate.getFullYear();
            const viewMonth = targetDate.getMonth() + 1;
            const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
            const firstWeekday = (new Date(viewYear, viewMonth - 1, 1).getDay() + 6) % 7; // Monday = 0

            const dayCells: Array<LunarDayInfo | null> = [];
            for (let i = 0; i < firstWeekday; i++) dayCells.push(null);
            for (let d = 1; d <= daysInMonth; d++) {
              dayCells.push(convertSolarToLunar(d, viewMonth, viewYear));
            }

            const savedKeys = Object.keys(calendarNotes).sort().reverse();

            return (
              <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
                {/* Selected Day Highlight Banner (Big Solar & Lunar Numbers for Seniors) */}
                <View style={styles.lunarHeroCard}>
                  <View style={styles.lunarHeroColumns}>
                    <View style={styles.lunarHeroBox}>
                      <Text style={[styles.lunarHeroLabel, { fontSize: fs(12) }]}>DƯƠNG LỊCH</Text>
                      <Text style={[styles.lunarHeroBigNum, { fontSize: fs(32) }]}>
                        {selectedLunarDate.solarDay}/{selectedLunarDate.solarMonth}
                      </Text>
                      <Text style={[styles.lunarHeroSub, { fontSize: fs(12) }]}>
                        Năm {selectedLunarDate.solarYear}
                      </Text>
                    </View>

                    <View style={styles.lunarDividerVert} />

                    <View style={styles.lunarHeroBox}>
                      <Text style={[styles.lunarHeroLabel, { fontSize: fs(12), color: '#f5d47a' }]}>
                        ÂM LỊCH
                      </Text>
                      <Text style={[styles.lunarHeroBigNum, { fontSize: fs(32), color: '#f5d47a' }]}>
                        {selectedLunarDate.lunarDay === 1
                          ? `Mùng 1/${selectedLunarDate.lunarMonth}`
                          : selectedLunarDate.lunarDay === 15
                          ? `Rằm 15/${selectedLunarDate.lunarMonth}`
                          : `${selectedLunarDate.lunarDay}/${selectedLunarDate.lunarMonth}`}
                      </Text>
                      <Text style={[styles.lunarHeroSub, { fontSize: fs(12), color: '#f5e8c7' }]}>
                        Ngày {selectedLunarDate.canChiDay} · Năm {selectedLunarDate.canChiYear}
                      </Text>
                    </View>
                  </View>

                  {!!selectedLunarDate.buddhistHoliday && (
                    <View style={styles.lunarHolidayBadge}>
                      <Text style={[styles.lunarHolidayText, { fontSize: fs(13.5) }]}>
                        🪷 {selectedLunarDate.buddhistHoliday}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Monthly Calendar Grid (Solar on top, Lunar at bottom, Gold border on Fasting Days, Red dot on Notes) */}
                <View style={styles.calendarGridCard}>
                  <View style={styles.calMonthHeader}>
                    <TouchableOpacity
                      style={styles.calNavBtn}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setCalMonthOffset(calMonthOffset - 1);
                      }}
                    >
                      <Text style={styles.calNavBtnText}>◀ Tháng trước</Text>
                    </TouchableOpacity>

                    <Text style={[styles.calMonthTitle, { fontSize: fs(16) }]}>
                      Tháng {viewMonth} / {viewYear}
                    </Text>

                    <TouchableOpacity
                      style={styles.calNavBtn}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setCalMonthOffset(calMonthOffset + 1);
                      }}
                    >
                      <Text style={styles.calNavBtnText}>Tháng sau ▶</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.calWeekHeaderRow}>
                    {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => (
                      <Text key={w} style={[styles.calWeekDayText, { fontSize: fs(12) }]}>
                        {w}
                      </Text>
                    ))}
                  </View>

                  <View style={styles.calDaysWrap}>
                    {dayCells.map((info, idx) => {
                      if (!info) {
                        return <View key={`empty-${idx}`} style={styles.calDayCellEmpty} />;
                      }
                      const isSelected = info.dateKey === selectedLunarDate.dateKey;
                      const hasNote = !!calendarNotes[info.dateKey];
                      const isSpecialChay = info.isNhiTrai || info.isTuTrai;

                      return (
                        <TouchableOpacity
                          key={info.dateKey}
                          style={[
                            styles.calDayCell,
                            isSpecialChay && styles.calDayCellChay,
                            isSelected && styles.calDayCellSelected,
                          ]}
                          onPress={() => selectLunarDay(info)}
                          activeOpacity={0.8}
                        >
                          <Text
                            style={[
                              styles.calSolarText,
                              { fontSize: fs(14) },
                              isSelected && { color: '#142b20', fontWeight: '800' },
                            ]}
                          >
                            {info.solarDay}
                          </Text>
                          <Text
                            style={[
                              styles.calLunarText,
                              { fontSize: fs(10.5) },
                              isSpecialChay && { color: '#f5d47a', fontWeight: '800' },
                              isSelected && { color: '#2b4736', fontWeight: '800' },
                            ]}
                          >
                            {info.lunarDay === 1
                              ? `${info.lunarDay}/${info.lunarMonth}`
                              : info.lunarDay === 15
                              ? 'Rằm'
                              : info.lunarDay}
                          </Text>
                          {hasNote && <View style={styles.calNoteDot} />}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <Text style={[styles.calLegendText, { fontSize: fs(11.5) }]}>
                    💡 Ô viền vàng: Ngày Chay (Mùng 1, 14, Rằm 15, 30 Âm) · Chấm đỏ: Ngày có ghi chú của bạn
                  </Text>
                </View>

                {/* PERSONAL NOTEBOOK FOR THE SELECTED LUNAR DAY (Sổ Nhớ Cho Người Già) */}
                <View style={styles.lunarNoteCard}>
                  <Text style={[styles.sectionHeaderGold, { fontSize: fs(16), marginTop: 0 }]}>
                    📝 Sổ Ghi Chú Nhắc Nhở Ngày {selectedLunarDate.solarDay}/{selectedLunarDate.solarMonth} (Âm: {selectedLunarDate.lunarDay}/{selectedLunarDate.lunarMonth})
                  </Text>
                  <Text style={[styles.sectionSubMuted, { fontSize: fs(12.5), marginBottom: 8 }]}>
                    Chạm chọn gợi ý nhanh hoặc gõ lời nhắc (Ngày ăn chay, Ngày giỗ tổ tiên, Đi chùa lễ Phật, Uống thuốc):
                  </Text>

                  {/* 1-Tap Quick Note Templates for Seniors (No typing required!) */}
                  <View style={styles.quickNotesRow}>
                    {[
                      '🥗 Ngày ăn chay tịnh tâm',
                      '🕯️ Ngày giỗ / Cúng gia tiên',
                      '🏯 Đi chùa lễ Phật & Cầu an',
                      '📿 Tụng Kinh Địa Tạng / Phổ Môn',
                    ].map((preset) => (
                      <TouchableOpacity
                        key={preset}
                        style={styles.quickNoteChip}
                        onPress={() => saveLunarDayNote(preset)}
                      >
                        <Text style={[styles.quickNoteChipText, { fontSize: fs(12) }]}>
                          + {preset}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <TextInput
                    style={[styles.inAppInput, { fontSize: fs(14.5), minHeight: 70, marginTop: 8 }]}
                    placeholder="Viết ghi chú của bạn cho ngày này (Ví dụ: Rằm mua hoa cúc vàng cúng Phật, giỗ Ông Nội...)"
                    placeholderTextColor="#89a899"
                    multiline
                    value={noteInputText}
                    onChangeText={setNoteInputText}
                  />

                  {!!noteSavedBanner && (
                    <View style={[styles.orderSuccessBox, { marginTop: 8 }]}>
                      <Text style={[styles.orderSuccessText, { fontSize: fs(13) }]}>
                        {noteSavedBanner}
                      </Text>
                    </View>
                  )}

                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                    <TouchableOpacity
                      style={[styles.modalCloseBtn, { flex: 1 }]}
                      onPress={() => saveLunarDayNote()}
                    >
                      <Text style={[styles.modalCloseBtnText, { fontSize: fs(14.5) }]}>
                        💾 Lưu Ghi Chú Ngày Này
                      </Text>
                    </TouchableOpacity>
                    {!!calendarNotes[selectedLunarDate.dateKey] && (
                      <TouchableOpacity
                        style={[
                          styles.modalCloseBtn,
                          { backgroundColor: '#244736', paddingHorizontal: 14 },
                        ]}
                        onPress={() => saveLunarDayNote('')}
                      >
                        <Text style={{ color: '#f5d47a', fontWeight: '700', fontSize: fs(13.5) }}>
                          Xóa
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* List of All Saved Notes so Seniors never forget upcoming anniversaries */}
                  {savedKeys.length > 0 && (
                    <View style={{ marginTop: 16 }}>
                      <Text style={[styles.bookCategoryTag, { fontSize: fs(13), marginBottom: 8 }]}>
                        📌 Danh sách các ngày bạn đã ghi chú ({savedKeys.length}):
                      </Text>
                      {savedKeys.map((k) => {
                        const parts = k.split('-').map((x) => parseInt(x, 10));
                        const lInfo =
                          parts.length === 3
                            ? convertSolarToLunar(parts[2], parts[1], parts[0])
                            : null;
                        return (
                          <TouchableOpacity
                            key={k}
                            style={styles.savedNoteRow}
                            onPress={() => {
                              if (lInfo) selectLunarDay(lInfo);
                            }}
                          >
                            <View style={{ flex: 1 }}>
                              <Text style={{ color: '#f5d47a', fontWeight: '800', fontSize: fs(13) }}>
                                📅 Dương: {lInfo ? `${lInfo.solarDay}/${lInfo.solarMonth}/${lInfo.solarYear}` : k}
                                {lInfo ? `  ·  Âm lịch: ${lInfo.lunarDay}/${lInfo.lunarMonth}` : ''}
                              </Text>
                              <Text style={{ color: '#ffffff', fontSize: fs(14), marginTop: 3 }}>
                                {calendarNotes[k]}
                              </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color="#f5d47a" />
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              </ScrollView>
            );
          })()}
        </View>
      )}

      {/* ===================================================================== */}
      {/* SCREEN 5: CÁ NHÂN & PHÁP KHÍ TRỢ DUYÊN (NATIVE MONETIZATION — NO ADS) */}
      {/* ===================================================================== */}
      {tab === 'profile' && (
        <View style={{ flex: 1 }}>
          <View style={styles.pageTopBar}>
            <View style={styles.pageTopLeft}>
              <TouchableOpacity style={styles.backArrowBtn} onPress={() => setTab('home')}>
                <Ionicons name="chevron-back" size={24} color="#eef7f2" />
              </TouchableOpacity>
              <Text style={[styles.pageTopTitle, { fontSize: fs(20) }]}>Cá nhân &amp; Trợ duyên</Text>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.musicListScroll} showsVerticalScrollIndicator={false}>
            {/* User Merit & Daily Quota Status Card */}
            <View style={styles.profileHeaderCard}>
              <View style={styles.avatarRing}>
                <Image source={IMG_LOTUS_AVATAR} style={styles.avatarImg} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={[styles.profileName, { fontSize: fs(18) }]}>
                  {isVipUnlocked
                    ? `Hội Viên An Nhiên${vipPassName ? ` · ${vipPassName}` : ''}`
                    : 'Phật Tử An Lạc (Gói 30 Phút/Ngày)'}
                </Text>
                <Text style={[styles.profileSub, { fontSize: fs(13) }]}>
                  {isVipUnlocked
                    ? `✨ Đã mở khóa nghe Không Giới Hạn & Tải Offline`
                    : `⏳ Hôm nay còn ${Math.max(0, Math.ceil((FREE_DAILY_QUOTA_SECONDS - dailyUsedSec) / 60))} / 30 phút nghe miễn phí`}
                </Text>
              </View>
              {!isVipUnlocked && (
                <TouchableOpacity
                  style={styles.giftCtaPill}
                  onPress={() => setQuotaPaywallVisible(true)}
                >
                  <Text style={styles.giftCtaPillText}>Nâng cấp</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Elderly Mode Setting Card */}
            <TouchableOpacity style={styles.trackCardEmerald} onPress={toggleElderlyMode}>
              <View style={styles.utilityIconBox}>
                <Ionicons name="glasses-outline" size={22} color="#f5d47a" />
              </View>
              <View style={[styles.trackInfoEmerald, { marginLeft: 12 }]}>
                <Text style={[styles.trackTitleEmerald, { fontSize: fs(15) }]}>
                  Chế độ Chữ To cho Người Cao Tuổi
                </Text>
                <Text style={[styles.trackDurEmerald, { fontSize: fs(13) }]}>
                  {elderlyMode
                    ? 'Đang BẬT: Phóng to toàn bộ chữ & nút bấm dễ nhìn'
                    : 'Chạm để phóng to chữ và nút điều khiển thêm 25%'}
                </Text>
              </View>
              <Ionicons
                name={elderlyMode ? 'checkmark-circle' : 'ellipse-outline'}
                size={24}
                color="#f5d47a"
              />
            </TouchableOpacity>

            <TouchableOpacity style={styles.trackCardEmerald} onPress={cycleSleepTimer}>
              <View style={styles.utilityIconBox}>
                <Ionicons name="moon" size={22} color="#f5d47a" />
              </View>
              <View style={[styles.trackInfoEmerald, { marginLeft: 12 }]}>
                <Text style={[styles.trackTitleEmerald, { fontSize: fs(15) }]}>
                  Hẹn giờ ngủ tự động
                </Text>
                <Text style={[styles.trackDurEmerald, { fontSize: fs(13) }]}>
                  {sleepRemainingSec > 0
                    ? `Đang bật: Tự tắt nhạc sau ${formatDuration(sleepRemainingSec)}`
                    : 'Chạm để đặt 15p · 30p · 45p · 60p · 90p'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#9ab6a7" />
            </TouchableOpacity>

            {/* TASTEFUL DIGITAL DHARMA MONETIZATION SECTION (100% Digital Products — Zero Inventory) */}
            <Text style={[styles.sectionHeaderGold, { fontSize: fs(17) }]}>
              🪷 Gói Nội Dung Số &amp; Tải Kinh Offline (Không Cần Mạng)
            </Text>
            <Text style={[styles.sectionSubMuted, { fontSize: fs(13) }]}>
              Nghe Phật cam kết 100% không chèn quảng cáo banner làm phiền giờ nghe kinh. Bạn có thể nâng cấp gói Tải Offline không cần mạng, tải Bộ 200 File MP3 gốc chép USB, hoặc Ebook PDF chữ siêu to:
            </Text>

            {DHARMA_GIFTS.map((g) => (
              <TouchableOpacity
                key={g.id}
                style={styles.dharmaGiftCard}
                onPress={() => openInAppOrderForm(g)}
                activeOpacity={0.85}
              >
                <Image source={g.thumb} style={styles.trackThumbEmerald} />
                <View style={styles.trackInfoEmerald}>
                  <Text style={[styles.bookCategoryTag, { fontSize: fs(11.5) }]}>
                    {g.tag} · {g.price}
                  </Text>
                  <Text style={[styles.trackTitleEmerald, { fontSize: fs(14.5) }]}>
                    {g.title}
                  </Text>
                  <Text style={[styles.trackDurEmerald, { fontSize: fs(12.5) }]} numberOfLines={2}>
                    {g.subtitle}
                  </Text>
                </View>
                <View style={styles.giftCtaPill}>
                  <Text style={styles.giftCtaPillText}>{g.cta}</Text>
                </View>
              </TouchableOpacity>
            ))}

            {/* Merit Sponsorship & Offline Hộ Pháp Card */}
            <TouchableOpacity
              style={styles.meritSponsorCard}
              onPress={openInAppMeritForm}
              activeOpacity={0.88}
            >
              <Text style={[styles.meritSponsorTitle, { fontSize: fs(16) }]}>
                🙏 Sổ Vàng Công Đức &amp; Ấn Tống Kinh Sách Chữ To
              </Text>
              <Text style={[styles.meritSponsorDesc, { fontSize: fs(13) }]}>
                Ghi danh hồi hướng công đức cầu an cho gia đình ngay trong App — giúp hàng chục ngàn Phật tử cao tuổi nghe kinh miễn phí không quảng cáo.
              </Text>
              <View style={styles.meritSponsorBtn}>
                <Text style={styles.meritSponsorBtnText}>Ghi Danh Công Đức &amp; Hộ Trì Ngay Tại Đây</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.trackCardEmerald}
              onPress={() => Linking.openURL('https://www.youtube.com/@nghephat.official')}
            >
              <View style={styles.utilityIconBox}>
                <Ionicons name="logo-youtube" size={22} color="#ff6b6b" />
              </View>
              <View style={[styles.trackInfoEmerald, { marginLeft: 12 }]}>
                <Text style={[styles.trackTitleEmerald, { fontSize: fs(15) }]}>
                  Kênh YouTube Nghe Phật Chính Thức
                </Text>
                <Text style={[styles.trackDurEmerald, { fontSize: fs(13) }]}>
                  @nghephat.official · Nghe video 1 Giờ 4K
                </Text>
              </View>
              <Ionicons name="open-outline" size={20} color="#9ab6a7" />
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      {/* ===================================================================== */}
      {/* FLOATING MINI PLAYER BAR (Tap center to open Full-Screen Pro Player)  */}
      {/* ===================================================================== */}
      {tab !== 'home' && (
        <View style={styles.floatingMiniPlayer}>
          <TouchableOpacity
            style={styles.miniTapArea}
            activeOpacity={0.85}
            onPress={() => setFullPlayerVisible(true)}
          >
            <Image source={activeThumb} style={styles.miniThumb} />
            <View style={styles.miniCenterInfo}>
              <Text style={[styles.miniTrackTitle, { fontSize: fs(13) }]} numberOfLines={1}>
                {activeAudioTitle}
              </Text>
              <Text style={[styles.miniTrackTime, { fontSize: fs(11.5) }]}>
                {formatDuration(currentSec)} / {formatDuration(totalSec)} · Chạm mở lời kinh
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
          </TouchableOpacity>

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
              <Text
                style={[
                  styles.navLabel,
                  { fontSize: fs(11.5) },
                  active && styles.navLabelActive,
                ]}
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
        <View style={[styles.fullPlayerContainer, { paddingTop: topPad }]}>
          <View style={styles.pageTopBar}>
            <TouchableOpacity
              style={styles.pageTopLeft}
              onPress={() => setFullPlayerVisible(false)}
            >
              <Ionicons name="chevron-down" size={28} color="#f5d47a" />
              <Text style={[styles.pageTopTitle, { fontSize: fs(18) }]}>Thu gọn trình phát</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.elderlyTogglePill, elderlyMode && styles.elderlyTogglePillActive]}
              onPress={toggleElderlyMode}
            >
              <Text style={[styles.elderlyToggleText, elderlyMode && styles.elderlyToggleTextActive]}>
                {elderlyMode ? '👓 Chữ To: BẬT' : '👓 Chữ To'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.fullPlayerScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.fullPlayerArtRow}>
              <Image source={activeThumb} style={styles.fullPlayerArt} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.fullPlayerTitle, { fontSize: fs(19) }]}>
                  {activeAudioTitle}
                </Text>
                <Text style={[styles.fullPlayerSub, { fontSize: fs(13) }]}>
                  {activeAudioSub}
                </Text>
              </View>
            </View>

            {/* Progress Bar + Time */}
            <View style={styles.fullProgressSection}>
              <View style={styles.heroSliderTrack}>
                <View
                  style={[
                    styles.heroSliderFill,
                    { width: `${Math.round(progressRatio * 100)}%` },
                  ]}
                />
              </View>
              <View style={styles.fullTimeRow}>
                <Text style={[styles.heroTimeText, { fontSize: fs(13) }]}>
                  {formatDuration(currentSec)}
                </Text>
                <Text style={[styles.heroTimeText, { fontSize: fs(13) }]}>
                  {formatDuration(totalSec)}
                </Text>
              </View>
            </View>

            {/* Big Senior-Friendly Transport Controls: Bài trước | Lùi 15s | ĐANG PHÁT / TẠM DỪNG | Tua 15s | Bài tiếp */}
            <View style={styles.fullTransportRow}>
              <TouchableOpacity style={styles.transportSeekBtn} onPress={playPrevTrack}>
                <View style={styles.transportSideBtn}>
                  <Ionicons name="play-skip-back" size={22} color="#e7f3ec" />
                </View>
                <Text style={styles.transportSeekLabel}>Bài trước</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.transportSeekBtn}
                onPress={() => seekRelative(-15)}
              >
                <View style={styles.transportSideBtn}>
                  <MaterialCommunityIcons name="rewind-15" size={26} color="#f5d47a" />
                </View>
                <Text style={styles.transportSeekLabel}>Lùi 15s</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.transportSeekBtn}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  if (status.playing) player.pause();
                  else player.play();
                }}
              >
                <View style={styles.transportMainPlayBtn}>
                  <Ionicons
                    name={status.playing ? 'pause' : 'play'}
                    size={34}
                    color="#132a1f"
                  />
                </View>
                <Text style={[styles.transportSeekLabel, { color: '#f5d47a', fontWeight: '800' }]}>
                  {status.playing ? 'Tạm dừng' : 'Phát ngay'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.transportSeekBtn}
                onPress={() => seekRelative(15)}
              >
                <View style={styles.transportSideBtn}>
                  <MaterialCommunityIcons name="fast-forward-15" size={26} color="#f5d47a" />
                </View>
                <Text style={styles.transportSeekLabel}>Tua 15s</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.transportSeekBtn} onPress={playNextTrack}>
                <View style={styles.transportSideBtn}>
                  <Ionicons name="play-skip-forward" size={22} color="#e7f3ec" />
                </View>
                <Text style={styles.transportSeekLabel}>Bài tiếp</Text>
              </TouchableOpacity>
            </View>

            {/* Secondary Pro Controls: Speed | Repeat 1/All | Sleep Timer | Favorite */}
            <View style={styles.proStripRow}>
              <TouchableOpacity style={styles.proChip} onPress={cyclePlaybackSpeed}>
                <Ionicons name="speedometer-outline" size={16} color="#f5d47a" />
                <Text style={[styles.proChipText, { fontSize: fs(12.5) }]}>
                  Tốc độ: {playbackSpeed}x
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.proChip}
                onPress={() => setRepeatMode(repeatMode === 'all' ? 'one' : 'all')}
              >
                <Ionicons name="repeat" size={16} color="#f5d47a" />
                <Text style={[styles.proChipText, { fontSize: fs(12.5) }]}>
                  {repeatMode === 'one' ? 'Lặp 1 bài suốt đêm' : 'Chuyển bài tự động'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.proChip} onPress={cycleSleepTimer}>
                <Ionicons name="moon" size={16} color="#f5d47a" />
                <Text style={[styles.proChipText, { fontSize: fs(12.5) }]}>
                  {sleepRemainingSec > 0
                    ? `Tắt: ${formatDuration(sleepRemainingSec)}`
                    : 'Hẹn giờ tắt'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Synchronized Large-Font Mantra & Chanting Text Box (Sepia Paper) */}
            <View style={styles.lyricsSepiaCard}>
              <View style={styles.lyricsHeaderRow}>
                <Text style={[styles.lyricsHeading, { fontSize: fs(16) }]}>
                  📜 Lời Trì Tụng &amp; Ý Nghĩa Kinh Văn
                </Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity
                    style={styles.lyricsFontBtn}
                    onPress={() => changeFontSize(-2)}
                  >
                    <Text style={styles.lyricsFontBtnText}>A−</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.lyricsFontBtn}
                    onPress={() => changeFontSize(2)}
                  >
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
              <Text style={[styles.modalTitle, { fontSize: fs(18) }]}>
                🌙 Lịch Trai Giới &amp; Ngày Chay
              </Text>
              <TouchableOpacity onPress={() => setFastingModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color="#f5d47a" />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalBodyText, { fontSize: fs(14.5), lineHeight: fs(22) }]}>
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

      {/* ===================================================================== */}
      {/* MODAL: HỒI HƯỚNG CÔNG ĐỨC SAU KHI NGHE KINH / ĐỌC KINH               */}
      {/* ===================================================================== */}
      <Modal
        visible={meritModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMeritModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { fontSize: fs(19) }]}>
                🙏 Văn Hồi Hướng Công Đức
              </Text>
              <TouchableOpacity onPress={() => setMeritModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color="#f5d47a" />
              </TouchableOpacity>
            </View>
            <Text
              style={[
                styles.modalBodyText,
                {
                  fontSize: fs(18),
                  lineHeight: fs(28),
                  textAlign: 'center',
                  fontFamily: SERIF_FONT,
                },
              ]}
            >
              {HOI_HUONG_VERSES}
            </Text>
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setMeritModalVisible(false)}
            >
              <Text style={styles.modalCloseBtnText}>Hoan Hỷ Khép Kinh 🙏</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      {/* ===================================================================== */}
      {/* MODAL: ĐẶT THỈNH PHÁP KHÍ COD & GHI DANH HỘ TRÌ NGAY TRONG APP       */}
      {/* (100% NATIVE IN-APP — KHÔNG BẬT RA TRÌNH DUYỆT WEB)                   */}
      {/* ===================================================================== */}
      <Modal
        visible={sponsorModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSponsorModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { fontSize: fs(18), flex: 1 }]}>
                {selectedGiftOrder
                  ? '🪷 Mở Khóa Gói Nội Dung Số & Offline'
                  : '🙏 Sổ Vàng Công Đức & Hộ Trì Máy Chủ'}
              </Text>
              <TouchableOpacity onPress={() => setSponsorModalVisible(false)}>
                <Ionicons name="close-circle" size={28} color="#f5d47a" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Mode Switch Tabs inside Modal: Gói Nội Dung Số vs Ghi Danh Công Đức */}
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                <TouchableOpacity
                  style={[
                    styles.filterPill,
                    { flex: 1, alignItems: 'center' },
                    orderKind === 'order' && styles.filterPillGold,
                  ]}
                  onPress={() => {
                    setOrderKind('order');
                    if (!selectedGiftOrder) setSelectedGiftOrder(DHARMA_GIFTS[0]);
                    setOrderSuccessMsg('');
                  }}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      orderKind === 'order' && styles.filterPillTextGold,
                    ]}
                  >
                    📲 Gói Nội Dung Số
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.filterPill,
                    { flex: 1, alignItems: 'center' },
                    orderKind === 'merit' && styles.filterPillGold,
                  ]}
                  onPress={() => {
                    setOrderKind('merit');
                    setSelectedGiftOrder(null);
                    setOrderSuccessMsg('');
                  }}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      orderKind === 'merit' && styles.filterPillTextGold,
                    ]}
                  >
                    🙏 Hộ Trì Máy Chủ
                  </Text>
                </TouchableOpacity>
              </View>

              {orderKind === 'order' && (
                <>
                  {/* Horizontal selector to switch between the 4 digital products right inside the modal */}
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                    {DHARMA_GIFTS.map((g) => {
                      const isSel = selectedGiftOrder?.id === g.id;
                      return (
                        <TouchableOpacity
                          key={g.id}
                          style={[
                            styles.filterPill,
                            { marginRight: 8 },
                            isSel && styles.filterPillGold,
                          ]}
                          onPress={() => {
                            setSelectedGiftOrder(g);
                            setOrderSuccessMsg('');
                          }}
                        >
                          <Text style={[styles.filterPillText, isSel && styles.filterPillTextGold]}>
                            {g.title.slice(0, 22)}... ({g.price})
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  {selectedGiftOrder && (
                    <View style={styles.dharmaGiftCard}>
                      <Image source={selectedGiftOrder.thumb} style={styles.trackThumbEmerald} />
                      <View style={styles.trackInfoEmerald}>
                        <Text style={styles.bookCategoryTag}>
                          {selectedGiftOrder.tag} · Phí nâng cấp: {selectedGiftOrder.price}
                        </Text>
                        <Text style={[styles.trackTitleEmerald, { fontSize: fs(14.5) }]}>
                          {selectedGiftOrder.title}
                        </Text>
                        <Text style={[styles.trackDurEmerald, { fontSize: fs(12) }]}>
                          Sản phẩm số kích hoạt ngay · Không cần vận chuyển
                        </Text>
                      </View>
                    </View>
                  )}
                </>
              )}

              {orderKind === 'merit' && (
                <View style={styles.dharmaGiftCard}>
                  <Image source={IMG_THUMB_LOTUS} style={styles.trackThumbEmerald} />
                  <View style={styles.trackInfoEmerald}>
                    <Text style={styles.bookCategoryTag}>Hộ Trì Máy Chủ &amp; Cầu An Gia Đạo</Text>
                    <Text style={[styles.trackTitleEmerald, { fontSize: fs(14.5) }]}>
                      Ghi Danh Sổ Vàng Công Đức &amp; Duy Trì Máy Chủ Nghe Phật
                    </Text>
                    <Text style={[styles.trackDurEmerald, { fontSize: fs(12) }]}>
                      Để lại Pháp danh và lời cầu nguyện, hệ thống sẽ kích hoạt quyền lợi Hộ Pháp &amp; gửi xác nhận trực tiếp qua Zalo/Email của bạn.
                    </Text>
                  </View>
                </View>
              )}

              {/* IN-APP DIGITAL ACTIVATION INPUTS */}
              <View style={{ gap: 10, marginTop: 4 }}>
                <TextInput
                  style={[styles.inAppInput, { fontSize: fs(14) }]}
                  placeholder="Họ tên hoặc Pháp danh của bạn (*)"
                  placeholderTextColor="#89a899"
                  value={orderName}
                  onChangeText={setOrderName}
                />
                <TextInput
                  style={[styles.inAppInput, { fontSize: fs(14) }]}
                  placeholder="Số điện thoại Zalo nhận Link Tải / Mã Kích Hoạt (*)"
                  placeholderTextColor="#89a899"
                  keyboardType="phone-pad"
                  value={orderPhone}
                  onChangeText={setOrderPhone}
                />
                <TextInput
                  style={[styles.inAppInput, { fontSize: fs(14) }]}
                  placeholder={
                    orderKind === 'order'
                      ? 'Email nhận Bộ File MP3 432Hz & Ebook PDF Chữ To (nếu có)'
                      : 'Tên gia chủ / người thân muốn ghi danh hồi hướng cầu an'
                  }
                  placeholderTextColor="#89a899"
                  value={orderAddress}
                  onChangeText={setOrderAddress}
                />
                <TextInput
                  style={[styles.inAppInput, { fontSize: fs(14), minHeight: 62 }]}
                  placeholder={
                    orderKind === 'order'
                      ? 'Ghi chú thêm (Ví dụ: Cần bộ file chép USB cho mẹ nghe kinh Địa Tạng...)'
                      : 'Lời phát nguyện ấn tống số / hộ trì máy chủ...'
                  }
                  placeholderTextColor="#89a899"
                  multiline
                  value={orderNote}
                  onChangeText={setOrderNote}
                />

                {!!orderSuccessMsg && (
                  <View style={styles.orderSuccessBox}>
                    <Text style={[styles.orderSuccessText, { fontSize: fs(13.5) }]}>
                      {orderSuccessMsg}
                    </Text>
                  </View>
                )}

                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={submitInAppOrderOrMerit}
                  disabled={orderSubmitting}
                >
                  <Text style={[styles.modalCloseBtnText, { fontSize: fs(15) }]}>
                    {orderSubmitting
                      ? 'Đang kích hoạt...'
                      : orderKind === 'order'
                      ? `✅ Nhận Gói Số & Link Tải Ngay (${selectedGiftOrder?.price || '199.000đ'})`
                      : '🙏 Gửi Ghi Danh Sổ Vàng Công Đức'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
      {/* ===================================================================== */}
      {/* MODAL: HẾT 30 PHÚT NGHE MIỄN PHÍ TRONG NGÀY ("AN NHIÊN THỰC TẠI")    */}
      {/* ===================================================================== */}
      <Modal
        visible={quotaPaywallVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setQuotaPaywallVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: '92%' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { fontSize: fs(18.5), flex: 1 }]}>
                🪷 Khép Lại 30 Phút Tịnh Tâm Hôm Nay
              </Text>
              <TouchableOpacity onPress={() => setQuotaPaywallVisible(false)}>
                <Ionicons name="close-circle" size={28} color="#f5d47a" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalBodyText, { fontSize: fs(14), lineHeight: fs(21), marginBottom: 12 }]}>
                Bạn đã hoàn mãn <Text style={{ color: '#f5d47a', fontWeight: '800' }}>30 phút nghe kinh &amp; nhạc thiền miễn phí</Text> trong ngày hôm nay.{'\n\n'}
                Nếu bạn đã đủ an tịnh, xin hãy đặt điện thoại xuống, mỉm cười hít thở sâu và sống trọn vẹn với <Text style={{ color: '#f5d47a', fontWeight: '700' }}>An Nhiên Thực Tại</Text>.{'\n\n'}
                Nếu bạn muốn <Text style={{ color: '#f5d47a', fontWeight: '800' }}>nghe suốt đêm không giới hạn (bài 1 Giờ, 8 Giờ, Tải Offline không cần mạng)</Text> và chung tay cùng chúng tôi duy trì hệ thống máy chủ 100% không quảng cáo, mời bạn chọn Gói Hội Viên An Nhiên:
              </Text>

              {DHARMA_GIFTS.slice(0, 3).map((g) => (
                <TouchableOpacity
                  key={g.id}
                  style={styles.dharmaGiftCard}
                  onPress={() => {
                    setQuotaPaywallVisible(false);
                    openInAppOrderForm(g);
                  }}
                  activeOpacity={0.85}
                >
                  <Image source={g.thumb} style={styles.trackThumbEmerald} />
                  <View style={styles.trackInfoEmerald}>
                    <Text style={[styles.bookCategoryTag, { fontSize: fs(11.5) }]}>
                      {g.tag} · {g.price}
                    </Text>
                    <Text style={[styles.trackTitleEmerald, { fontSize: fs(14) }]}>
                      {g.title}
                    </Text>
                    <Text style={[styles.trackDurEmerald, { fontSize: fs(12) }]} numberOfLines={2}>
                      {g.subtitle}
                    </Text>
                  </View>
                  <View style={styles.giftCtaPill}>
                    <Text style={styles.giftCtaPillText}>{g.cta}</Text>
                  </View>
                </TouchableOpacity>
              ))}

              {/* Mindful "Close & Rest in Present Moment" or "Read Scriptures / Strike Bowl Free" Button */}
              <TouchableOpacity
                style={[
                  styles.modalCloseBtn,
                  { backgroundColor: '#214a37', borderWidth: 1, borderColor: '#f5d47a', marginTop: 8 },
                ]}
                onPress={() => {
                  setQuotaPaywallVisible(false);
                  setTab('library');
                }}
              >
                <Text style={{ color: '#f5d47a', fontWeight: '800', fontSize: fs(14) }}>
                  📖 Chuyển Sang Đọc Kinh Chữ To &amp; Lịch Âm (Miễn Phí Không Giới Hạn)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{ alignItems: 'center', paddingVertical: 12 }}
                onPress={() => setQuotaPaywallVisible(false)}
              >
                <Text style={{ color: '#b7cfc2', fontSize: fs(13), textDecorationLine: 'underline' }}>
                  Tạm nghỉ an trú thực tại · Ngày mai nhận lại 30 phút miễn phí
                </Text>
              </TouchableOpacity>
            </ScrollView>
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
    fontSize: 24,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    letterSpacing: 0.3,
  },
  homeBrandSub: {
    color: '#c8ddd1',
    fontSize: 12,
    marginTop: 1,
  },
  homeHeaderBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  elderlyTogglePill: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#193d2d',
    borderWidth: 1,
    borderColor: '#487861',
  },
  elderlyTogglePillActive: {
    backgroundColor: '#f5d47a',
    borderColor: '#f5d47a',
  },
  elderlyToggleText: {
    color: '#f5d47a',
    fontSize: 12.5,
    fontWeight: '800',
  },
  elderlyToggleTextActive: {
    color: '#142b20',
  },
  circleIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
    minHeight: 188,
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
    backgroundColor: 'rgba(26, 66, 48, 0.88)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#487a61',
  },
  nowPlayingPillText: {
    color: '#d8ece0',
    fontSize: 11.5,
    fontWeight: '600',
  },
  openFullPlayerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(18, 45, 33, 0.9)',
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
    fontSize: 21,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    lineHeight: 27,
    maxWidth: '72%',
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
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255,255,255,0.28)',
    position: 'relative',
    justifyContent: 'center',
  },
  heroSliderFill: {
    height: 4.5,
    borderRadius: 2.5,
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
    minHeight: 94,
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
    gap: 8,
  },
  backArrowBtn: {
    padding: 4,
  },
  pageTopTitle: {
    color: '#ffffff',
    fontSize: 21,
    fontWeight: '700',
  },
  pageTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    marginBottom: 8,
  },
  pillsScrollContent: {
    paddingHorizontal: 14,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 15,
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
    backgroundColor: '#153426',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2f5845',
  },
  proChipText: {
    color: '#d5e7dd',
    fontSize: 12,
    fontWeight: '600',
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
    width: 42,
    height: 42,
    borderRadius: 21,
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
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#d8ccb0',
    position: 'relative',
    justifyContent: 'center',
  },
  creamProgressFill: {
    height: 4.5,
    borderRadius: 2.5,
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
    width: 42,
    height: 42,
    borderRadius: 21,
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

  // Floating Mini Audio Player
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
  miniTapArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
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
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#173829',
    borderWidth: 1,
    borderColor: '#345e4a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniGoldPlayBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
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
    alignItems: 'center',
    gap: 6,
  },
  fontBtn: {
    backgroundColor: '#1b4030',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#3a6350',
  },
  fontBtnText: {
    color: '#f5d47a',
    fontWeight: '800',
    fontSize: 12.5,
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
    padding: 18,
    borderWidth: 1,
    borderColor: '#2e5744',
  },
  chapterHeading: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    marginBottom: 14,
  },
  listenChapterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f5d782',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    marginBottom: 18,
  },
  listenChapterBtnText: {
    color: '#152b20',
    fontWeight: '800',
    fontSize: 14,
  },
  readerParagraph: {
    color: '#eef6f1',
  },
  dedicateMeritBanner: {
    marginTop: 22,
    backgroundColor: '#173a2b',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#f5d47a',
    alignItems: 'center',
  },
  dedicateMeritBannerTitle: {
    color: '#f5d47a',
    fontWeight: '800',
    fontSize: 14.5,
  },
  chapterNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  chapterNavBtn: {
    backgroundColor: '#214a37',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3b6652',
  },
  chapterNavText: {
    color: '#f5d47a',
    fontWeight: '700',
    fontSize: 13.5,
  },

  // --- FULL-SCREEN PRO PLAYER & MANTRA LYRICS MODAL ---
  fullPlayerContainer: {
    flex: 1,
    backgroundColor: '#0e261b',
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
    backgroundColor: '#163828',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#315c48',
  },
  fullPlayerArt: {
    width: 82,
    height: 82,
    borderRadius: 16,
  },
  fullPlayerTitle: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    lineHeight: 25,
  },
  fullPlayerSub: {
    color: '#f5d47a',
    fontSize: 13,
    marginTop: 4,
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
    backgroundColor: '#153526',
    paddingVertical: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2d5442',
  },
  transportSideBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#1c4432',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transportSeekBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  transportSeekLabel: {
    color: '#d2e6db',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  transportMainPlayBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#f5d47a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lyricsSepiaCard: {
    backgroundColor: '#f6ecd3',
    borderRadius: 18,
    padding: 18,
    marginTop: 6,
    borderWidth: 1.5,
    borderColor: '#e2cb96',
  },
  lyricsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  lyricsHeading: {
    color: '#5c3a08',
    fontSize: 16,
    fontWeight: '800',
    fontFamily: SERIF_FONT,
  },
  lyricsFontBtn: {
    backgroundColor: '#e6d4a7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  lyricsFontBtnText: {
    color: '#2b1e08',
    fontWeight: '800',
    fontSize: 13.5,
  },
  lyricsBodyText: {
    color: '#22190b',
    fontFamily: SERIF_FONT,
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
    width: 220,
    height: 220,
    borderRadius: 110,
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

  // --- PROFILE, DHARMA MONETIZATION & MODAL STYLES ---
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
  sectionHeaderGold: {
    color: '#f5d47a',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    marginTop: 12,
    marginBottom: 4,
  },
  sectionSubMuted: {
    color: '#b7cfc2',
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 12,
  },
  dharmaGiftCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#193f2e',
    borderRadius: 18,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#487a61',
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
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    color: '#162c21',
    fontSize: 15,
    fontWeight: '800',
  },
  headerActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#193d2d',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#487861',
  },
  headerActionPillText: {
    color: '#f5d47a',
    fontSize: 12.5,
    fontWeight: '800',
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
    backgroundColor: '#193f2e',
    borderRadius: 18,
    padding: 13,
    marginTop: 12,
    borderWidth: 1.5,
    borderColor: '#d9be6b',
    gap: 10,
  },
  homeSponsorIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(245, 212, 122, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeSponsorTitle: {
    color: '#f5d47a',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  homeSponsorSub: {
    color: '#d4e8dc',
    fontSize: 12,
  },
  homeSponsorCtaPill: {
    backgroundColor: '#f5d47a',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 14,
  },
  homeSponsorCtaText: {
    color: '#142b20',
    fontSize: 12,
    fontWeight: '800',
  },
  trackActionPillCream: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e2cf9f',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#bda369',
    marginLeft: 6,
  },
  trackActionPillCreamText: {
    color: '#173325',
    fontSize: 12,
    fontWeight: '800',
  },
  trackFavPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1f4937',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#487861',
    marginLeft: 6,
  },
  trackFavPillActive: {
    backgroundColor: '#f5d47a',
    borderColor: '#f5d47a',
  },
  trackFavPillText: {
    color: '#f5d47a',
    fontSize: 12,
    fontWeight: '700',
  },
  trackFavPillTextActive: {
    color: '#152b20',
    fontWeight: '800',
  },
  bookReadActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#f5d47a',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 14,
    marginLeft: 8,
  },
  bookReadActionPillText: {
    color: '#152b20',
    fontSize: 12,
    fontWeight: '800',
  },
  giftCtaPill: {
    backgroundColor: '#f5d47a',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 14,
    marginLeft: 8,
  },
  giftCtaPillText: {
    color: '#142b20',
    fontSize: 12,
    fontWeight: '800',
  },
  meritSponsorCard: {
    backgroundColor: '#1a3f2e',
    borderRadius: 18,
    padding: 16,
    marginTop: 6,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: '#f5d47a',
  },
  meritSponsorTitle: {
    color: '#f5d47a',
    fontSize: 16,
    fontWeight: '800',
    fontFamily: SERIF_FONT,
    marginBottom: 6,
  },
  meritSponsorDesc: {
    color: '#e5f2ea',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  meritSponsorBtn: {
    backgroundColor: '#f5d47a',
    paddingVertical: 11,
    borderRadius: 14,
    alignItems: 'center',
  },
  meritSponsorBtnText: {
    color: '#142b20',
    fontSize: 13.5,
    fontWeight: '800',
  },
  inAppInput: {
    backgroundColor: '#122f22',
    color: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#36614d',
  },
  orderSuccessBox: {
    backgroundColor: '#1f4d38',
    padding: 12,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#f5d47a',
  },
  orderSuccessText: {
    color: '#f5e8c7',
    fontWeight: '700',
    lineHeight: 20,
  },
  practiceSwitchRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  practiceSwitchBtn: {
    flex: 1,
    backgroundColor: '#173a2b',
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#355f4b',
    alignItems: 'center',
  },
  practiceSwitchBtnActive: {
    backgroundColor: '#f5d47a',
    borderColor: '#f5d47a',
  },
  practiceSwitchText: {
    color: '#d4e8dc',
    fontWeight: '700',
  },
  practiceSwitchTextActive: {
    color: '#142b20',
    fontWeight: '800',
  },
  bowl3DStage: {
    width: 260,
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
    position: 'relative',
  },
  bowlRippleRing: {
    position: 'absolute',
    width: 244,
    height: 244,
    borderRadius: 122,
    borderWidth: 3.5,
    borderColor: '#f5d47a',
    backgroundColor: 'rgba(245, 212, 122, 0.08)',
  },
  bowl3DTouchWrap: {
    width: 232,
    height: 232,
    borderRadius: 116,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: '#f5d47a',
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
    backgroundColor: 'rgba(15, 38, 28, 0.88)',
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
    backgroundColor: '#f5d47a',
    paddingVertical: 13,
    paddingHorizontal: 15,
    borderRadius: 18,
    marginTop: 4,
  },
  oneTouchSessionBtnActive: {
    backgroundColor: '#266147',
    borderWidth: 1.5,
    borderColor: '#f5d47a',
  },
  oneTouchSessionTitle: {
    color: '#142b20',
    fontWeight: '800',
  },
  oneTouchSessionSub: {
    color: '#2a4738',
    marginTop: 2,
  },
  lunarHeroCard: {
    backgroundColor: '#173a2b',
    borderRadius: 18,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: '#d9be6b',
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
    backgroundColor: '#365f4c',
  },
  lunarHeroLabel: {
    color: '#b8d1c4',
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  lunarHeroBigNum: {
    color: '#ffffff',
    fontWeight: '800',
    fontFamily: SERIF_FONT,
    marginVertical: 2,
  },
  lunarHeroSub: {
    color: '#c8ddd1',
  },
  lunarHolidayBadge: {
    marginTop: 12,
    backgroundColor: 'rgba(245, 212, 122, 0.16)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f5d47a',
    alignItems: 'center',
  },
  lunarHolidayText: {
    color: '#f5d47a',
    fontWeight: '800',
    textAlign: 'center',
  },
  calendarGridCard: {
    backgroundColor: '#163628',
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2e5744',
  },
  calMonthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  calNavBtn: {
    backgroundColor: '#1e4634',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3b6953',
  },
  calNavBtnText: {
    color: '#f5d47a',
    fontSize: 12,
    fontWeight: '700',
  },
  calMonthTitle: {
    color: '#ffffff',
    fontWeight: '800',
    fontFamily: SERIF_FONT,
  },
  calWeekHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 6,
  },
  calWeekDayText: {
    width: '13.5%',
    textAlign: 'center',
    color: '#f5d47a',
    fontWeight: '700',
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
  calDayCellChay: {
    backgroundColor: 'rgba(245, 212, 122, 0.1)',
    borderColor: 'rgba(245, 212, 122, 0.45)',
  },
  calDayCellSelected: {
    backgroundColor: '#f5d47a',
    borderColor: '#ffffff',
  },
  calSolarText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  calLunarText: {
    color: '#a3beb0',
  },
  calNoteDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#ff6b6b',
  },
  calLegendText: {
    color: '#b8d1c4',
    marginTop: 8,
    textAlign: 'center',
  },
  lunarNoteCard: {
    backgroundColor: '#173a2b',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: '#355f4b',
  },
  quickNotesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  quickNoteChip: {
    backgroundColor: '#1f4937',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#487a61',
  },
  quickNoteChipText: {
    color: '#f5e8c7',
    fontWeight: '600',
  },
  savedNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#132f23',
    padding: 12,
    borderRadius: 13,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#315a47',
  },
});
