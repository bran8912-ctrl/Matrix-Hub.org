export const prerender = true;

interface Drop {
  category: string;
  title: string;
  description: string;
  url: string;
  code?: string;
}

export async function GET() {
  const timestamp = new Date().toISOString();

  // Featured Affiliate Deals
  const featuredAffiliate: Drop[] = [
    { category: 'CRYPTO', title: 'Ledger Hardware Wallet', url: 'https://shop.ledger.com/?r=5b26c17b2e98', description: 'Hardware wallet for offline key storage; check Ledger terms and compatibility' },
    { category: 'INVESTING', title: 'Acorns Investing', url: 'https://acorns.com/share/?shareable_code=CQ1T7GA&first_name=Brandon&friend_reward=5', description: 'Invest spare change automatically; a $5 referral bonus may apply under Acorns terms' },
    { category: 'AI TOOLS', title: 'VEED - AI Video Editor', url: 'https://veed.sjv.io/7aj7Pr', description: 'Professional video editing powered by AI' },
    { category: 'STREAMING', title: 'Amazon Prime', url: 'https://amzn.to/48AEXgW', description: 'Shipping and streaming benefits; trial and price terms are on Amazon' },
  ];

  // Discount Codes
  const featuredDiscounts: Drop[] = [
    { category: 'SHOPPING', title: 'TEMU - Coupon Offers', url: 'https://temu.to/k/plk7nt89x6c', description: 'Coupon offers may be available; amounts and eligibility are set by Temu' },
    { category: 'SHOPPING', title: 'TEMU - Shopping Offers', url: 'https://temu.to/k/pssqr37haqj', description: 'Shopping offers may be available; terms are set by Temu' },
    { category: 'SHOPPING', title: 'TEMU - Best Sellers', url: 'https://temu.to/k/pjbw6mpytbx', description: 'Browse items Temu presents as best sellers; prices and ratings change' },
  ];

  // Digital Products
  const featuredDigital: Drop[] = [
    { category: 'AUDIO', title: 'Audible Premium Plus', url: 'https://amzn.to/44p4Mhw', description: 'Audiobooks and originals; catalogue and trial terms are on Audible' },
    { category: 'READING', title: 'Kindle Unlimited', url: 'https://amzn.to/3XhTl7x', description: 'E-book reading library; catalogue and trial terms are on Amazon' },
    { category: 'MUSIC', title: 'Amazon Music Unlimited', url: 'https://amzn.to/4rtHuBg', description: 'Music streaming; catalogue and trial terms are on Amazon' },
  ];

  // Crypto & Hosting
  const featuredCrypto: Drop[] = [
    { category: 'CRYPTO', title: 'Binance US - Trade Crypto', url: 'https://www.binance.us/universal_JHHGDSKDJ/auth/registration?ref=614205735', description: 'Crypto trading; fees and any signup offer are on Binance US' },
    { category: 'CRYPTO', title: 'BTCC Exchange', url: 'https://btcc.com/invite/Ufihz4l', description: 'Crypto trading platform; any bonus terms are on BTCC' },
    { category: 'INVESTING', title: 'Robinhood', url: 'https://join.robinhood.com/brandol-06d7e3', description: 'Stock, ETF, and options trading; a free stock may apply under Robinhood referral terms' },
  ];

  const data = {
    timestamp,
    disclosure: 'Affiliate links: Matrix Hub may earn a commission if you sign up or buy through a link, at no extra cost to you. Offers are not independently verified; partner terms control eligibility, amounts, and expiry.', 
    featuredAffiliate,
    featuredDiscounts,
    featuredDigital,
    featuredCrypto,
  };

  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}
