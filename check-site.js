const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  // Get page content
  const content = await page.content();

  // Check for "loot mode"
  const hasLootMode = content.toLowerCase().includes('loot mode');
  console.log('Contains "loot mode":', hasLootMode);

  // Check for English text - look for common English words
  const englishIndicators = [
    'Check', 'Sure', 'Buy', 'Products', 'Categories', 'Featured', 'Draft',
    'Settings', 'Login', 'Logout', 'Dashboard', 'Total', 'System', 'Version',
    'Framework', 'Database', 'Styling', 'Deployment', 'Quick Actions',
    'Add Product', 'Manage Categories', 'View Draft', 'Featured Products',
    'System Information', 'Application', 'Published', 'Images', 'Marketplace Links'
  ];

  let foundEnglish = [];
  for (const word of englishIndicators) {
    if (content.includes(word)) {
      foundEnglish.push(word);
    }
  }
  console.log('English words found:', foundEnglish);

  // Check for Indonesian text
  const indonesianIndicators = [
    'Cek', 'Yakin', 'Beli', 'Produk', 'Kategori', 'Pilihan', 'Draf',
    'Pengaturan', 'Masuk', 'Keluar', 'Dasbor', 'Total', 'Sistem', 'Versi',
    'Kerangka', 'Basis Data', 'Penataan', 'Penerapan', 'Aksi Cepat',
    'Tambah Produk', 'Kelola Kategori', 'Lihat Draf', 'Produk Pilihan',
    'Informasi Sistem', 'Aplikasi', 'Dipublikasikan', 'Gambar', 'Tautan Marketplace'
  ];

  let foundIndonesian = [];
  for (const word of indonesianIndicators) {
    if (content.includes(word)) {
      foundIndonesian.push(word);
    }
  }
  console.log('Indonesian words found:', foundIndonesian);

  // Check page title
  const title = await page.title();
  console.log('Page title:', title);

  // Check h1
  const h1 = await page.locator('h1').first().textContent();
  console.log('H1:', h1);

  // Check brand name in page
  const bodyText = await page.locator('body').textContent();
  if (bodyText.includes('CYB Produk')) console.log('Found: CYB Produk');
  if (bodyText.includes('TemuPilihan')) console.log('Found: TemuPilihan');
  if (bodyText.includes('loot mode')) console.log('Found: loot mode');

  // Check currency formatting - look for price-like patterns
  const pricePatterns = [
    /Rp\s*\d+/,
    /\$\d+/,
    /USD/,
    /IDR/,
  ];
  for (const pattern of pricePatterns) {
    if (pattern.test(bodyText)) {
      console.log('Price pattern found:', pattern);
    }
  }

  await browser.close();
})();