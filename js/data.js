/* FoydaShop — boshlang'ich (demo) ma'lumotlar.
   Admin panel orqali o'zgartirilgan ma'lumotlar brauzer xotirasida (localStorage) saqlanadi. */

const DEFAULT_PRODUCTS = [
  { id: 'ip16pm', name: 'iPhone 16 Pro Max 256GB', brand: 'Apple', cat: 'phone', price: 1250, oldPrice: 1320, stock: true, emoji: '📱', hit: true,
    desc: 'Eng kuchli iPhone: A18 Pro chip, 5x optik zoom, titan korpus.',
    specs: { 'Ekran': '6.9" OLED 120Hz', 'Xotira': '256 GB', 'RAM': '8 GB', 'Kamera': '48+48+12 MP', 'Batareya': '4685 mAh' } },
  { id: 'ip16p', name: 'iPhone 16 Pro 128GB', brand: 'Apple', cat: 'phone', price: 1050, stock: true, emoji: '📱',
    desc: 'Ixcham Pro: A18 Pro, Camera Control tugmasi, titan korpus.',
    specs: { 'Ekran': '6.3" OLED 120Hz', 'Xotira': '128 GB', 'RAM': '8 GB', 'Kamera': '48+48+12 MP', 'Batareya': '3582 mAh' } },
  { id: 'ip15', name: 'iPhone 15 128GB', brand: 'Apple', cat: 'phone', price: 720, oldPrice: 790, stock: true, emoji: '📱',
    desc: 'Dynamic Island, 48 MP kamera, USB-C.',
    specs: { 'Ekran': '6.1" OLED 60Hz', 'Xotira': '128 GB', 'RAM': '6 GB', 'Kamera': '48+12 MP', 'Batareya': '3349 mAh' } },
  { id: 's24u', name: 'Samsung Galaxy S24 Ultra 256GB', brand: 'Samsung', cat: 'phone', price: 980, oldPrice: 1090, stock: true, emoji: '📱', hit: true,
    desc: 'S Pen, 200 MP kamera, Galaxy AI imkoniyatlari.',
    specs: { 'Ekran': '6.8" AMOLED 120Hz', 'Xotira': '256 GB', 'RAM': '12 GB', 'Kamera': '200+50+12+10 MP', 'Batareya': '5000 mAh' } },
  { id: 'a55', name: 'Samsung Galaxy A55 256GB', brand: 'Samsung', cat: 'phone', price: 390, stock: true, emoji: '📱',
    desc: 'Narx va sifat muvozanati, IP67 himoya.',
    specs: { 'Ekran': '6.6" AMOLED 120Hz', 'Xotira': '256 GB', 'RAM': '8 GB', 'Kamera': '50+12+5 MP', 'Batareya': '5000 mAh' } },
  { id: 'rn13p', name: 'Xiaomi Redmi Note 13 Pro 256GB', brand: 'Xiaomi', cat: 'phone', price: 290, stock: false, emoji: '📱',
    desc: '200 MP kamera, 67W tez quvvatlash.',
    specs: { 'Ekran': '6.67" AMOLED 120Hz', 'Xotira': '256 GB', 'RAM': '8 GB', 'Kamera': '200+8+2 MP', 'Batareya': '5100 mAh' } },
  { id: 'app2', name: 'AirPods Pro 2 (USB-C)', brand: 'Apple', cat: 'audio', price: 230, oldPrice: 260, stock: true, emoji: '🎧', hit: true,
    desc: 'Faol shovqin bostirish, moslashuvchan audio.',
    specs: { 'Shovqin bostirish': 'Ha (ANC)', 'Ishlash vaqti': '6 soat (+30 g\'ilof bilan)', 'Himoya': 'IP54', 'Zaryad': 'USB-C / MagSafe' } },
  { id: 'ap4', name: 'AirPods 4', brand: 'Apple', cat: 'audio', price: 150, stock: true, emoji: '🎧',
    desc: 'Yangi dizayn, qulay o\'tirish, USB-C.',
    specs: { 'Shovqin bostirish': 'Yo\'q', 'Ishlash vaqti': '5 soat (+30 g\'ilof bilan)', 'Himoya': 'IP54', 'Zaryad': 'USB-C' } },
  { id: 'gb3p', name: 'Samsung Galaxy Buds 3 Pro', brand: 'Samsung', cat: 'audio', price: 210, stock: true, emoji: '🎧',
    desc: 'Hi-Fi ovoz, aqlli shovqin bostirish.',
    specs: { 'Shovqin bostirish': 'Ha (ANC)', 'Ishlash vaqti': '6 soat (+26 g\'ilof bilan)', 'Himoya': 'IP57', 'Zaryad': 'USB-C / simsiz' } },
  { id: 'mba13', name: 'MacBook Air 13" M3 8/256', brand: 'Apple', cat: 'laptop', price: 1100, oldPrice: 1199, stock: true, emoji: '💻',
    desc: 'Yupqa, yengil va jim — o\'qish va ish uchun ideal.',
    specs: { 'Ekran': '13.6" Liquid Retina', 'Protsessor': 'Apple M3', 'RAM': '8 GB', 'Xotira': '256 GB SSD', 'Batareya': '18 soatgacha' } },
  { id: 'mbp14', name: 'MacBook Pro 14" M4 16/512', brand: 'Apple', cat: 'laptop', price: 1650, stock: true, emoji: '💻',
    desc: 'Professional ish uchun: montaj, dizayn, dasturlash.',
    specs: { 'Ekran': '14.2" Liquid Retina XDR', 'Protsessor': 'Apple M4', 'RAM': '16 GB', 'Xotira': '512 GB SSD', 'Batareya': '24 soatgacha' } },
  { id: 'ideapad5', name: 'Lenovo IdeaPad Slim 5 16/512', brand: 'Lenovo', cat: 'laptop', price: 650, stock: true, emoji: '💻',
    desc: 'Talabalar uchun eng yaxshi tanlov.',
    specs: { 'Ekran': '14" OLED', 'Protsessor': 'Ryzen 7 8845HS', 'RAM': '16 GB', 'Xotira': '512 GB SSD', 'Batareya': '14 soatgacha' } },
  { id: 'aw10', name: 'Apple Watch Series 10 42mm', brand: 'Apple', cat: 'watch', price: 420, stock: true, emoji: '⌚',
    desc: 'Eng yupqa Apple Watch, katta ekran.',
    specs: { 'Ekran': '42 mm OLED', 'Himoya': 'WR50', 'Ishlash vaqti': '18 soat' } },
  { id: 'case', name: 'Silikon g\'ilof (iPhone uchun)', brand: 'FoydaShop', cat: 'acc', price: 15, stock: true, emoji: '🛡️',
    desc: 'MagSafe mos, yumshoq silikon.', specs: {} },
  { id: 'glass', name: 'Himoya oynasi 9H', brand: 'FoydaShop', cat: 'acc', price: 8, stock: true, emoji: '🔲',
    desc: 'Ekranni chizilish va sinishdan himoya qiladi.', specs: {} },
  { id: 'charger', name: '20W USB-C quvvatlagich', brand: 'Apple', cat: 'acc', price: 20, stock: true, emoji: '🔌',
    desc: 'Tez quvvatlash: 30 daqiqada 50%.', specs: {} },
  { id: 'pbank', name: 'Powerbank 10 000 mAh MagSafe', brand: 'FoydaShop', cat: 'acc', price: 35, stock: true, emoji: '🔋',
    desc: 'Magnitli, simsiz quvvatlash.', specs: {} },
];

const DEFAULT_SETTINGS = {
  rate: 12850,            // 1 USD = ? so'm (zaxira kurs)
  autoRate: true,         // Markaziy bank kursini avtomatik olish
  roundTo: 1000,          // so'mdagi narxni yaxlitlash
  nasiya: [               // muddat (oy) va ustama (%)
    { months: 3, markup: 0 },
    { months: 6, markup: 12 },
    { months: 12, markup: 25 },
    { months: 24, markup: 45 },
  ],
  bundleDiscount: 15,     // telefon + 2 ta aksessuar = aksessuarlarga chegirma (%)
  phone: '+998 90 000 00 00',
  instagram: 'foydashop.uz',
  telegram: 'foydashop',
  address: 'Toshkent sh., Chilonzor tumani',
  tgToken: '',
  tgChatId: '',
  adminPin: '1234',
};

/* Namuna sharhlar (demo). Haqiqiy saytda faqat mijozlar yozgan sharhlar ko'rinadi. */
const DEFAULT_REVIEWS = [
  { id: 'r1', pid: 'ip16pm', name: 'Aziz', rating: 5, text: 'Telefon original, qutisi muhrlangan holda keldi. Kamera ajoyib, batareya bemalol bir kunga yetadi.', date: Date.now() - 2 * 86400000, verified: true, demo: true },
  { id: 'r2', pid: 'ip16pm', name: 'Malika', rating: 5, text: 'Nasiyaga oldim, rasmiylashtirish 15 daqiqa davom etdi. Xizmat yoqdi.', date: Date.now() - 6 * 86400000, verified: true, demo: true },
  { id: 'r3', pid: 'app2', name: 'Jasur', rating: 5, text: 'Shovqin bostirish zo\'r, metroda ham hech narsa eshitilmaydi.', date: Date.now() - 3 * 86400000, verified: true, demo: true },
  { id: 'r4', pid: 's24u', name: 'Dilnoza', rating: 4, text: 'Ekran juda yorqin, S Pen qulay. Biroz og\'irroq, lekin bunga arziydi.', date: Date.now() - 9 * 86400000, verified: true, demo: true },
  { id: 'r5', pid: 'mba13', name: 'Bekzod', rating: 5, text: 'O\'qish uchun oldim — yengil, jim va tez. Yetkazib berish ham bir kunda bo\'ldi.', date: Date.now() - 4 * 86400000, verified: true, demo: true },
  { id: 'r6', pid: 'ap4', name: 'Nodira', rating: 5, text: 'Quloqqa juda qulay o\'tiradi, ovozi toza.', date: Date.now() - 12 * 86400000, verified: false, demo: true },
];

/* Demo statistika — do'kon egasiga "jonli" ko'rinish berish uchun */
const DEMO_VISITS = { bio: 520, reels_iphone16: 340, post_airpods: 180, stories_aksiya: 95, reels_macbook: 140 };
