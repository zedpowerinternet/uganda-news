const crypto = require('crypto');
const { connect } = require('@tursodatabase/serverless');

const url = process.env.TURSO_DATABASE_URL;
if (!url) throw new Error('TURSO_DATABASE_URL is not set');

const db = connect({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN
});

async function initDb() {
  await db.batch([
    `CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      category TEXT,
      excerpt TEXT,
      body TEXT,
      image_url TEXT,
      author TEXT DEFAULT 'Editorial',
      is_breaking INTEGER DEFAULT 0,
      views INTEGER DEFAULT 0,
      created_at TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      article_id INTEGER,
      name TEXT,
      comment TEXT,
      created_at TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      password_hash TEXT
    )`
  ]);

  const adminEmail = 'zedpowerinternet@gmail.com';
  const existing = await (await db.prepare('SELECT id FROM admins WHERE email = ?')).get([adminEmail]);
  if (!existing) {
    const hash = crypto.scryptSync('admin123', 'salt', 64).toString('hex');
    await (await db.prepare('INSERT INTO admins (email, password_hash) VALUES (?, ?)')).run([adminEmail, hash]);
    console.log('[seed] admin created (admin123)');
  }

  const countRow = await (await db.prepare('SELECT COUNT(*) as c FROM articles')).get();
  if (countRow.c === 0) {
    const seed = [
      [
        'Kampala Unveils New Solar Street Lighting Project',
        'News',
        'City authorities launch phase one of solar-powered street lighting across major roads to cut power costs and improve night safety.',
        'Kampala Capital City Authority (KCCA) has launched a new solar street lighting project covering key roads in the central business district. Officials say the initiative will reduce electricity bills and improve security at night.\n\nPhase one will install over 500 solar poles along major avenues, with local contractors handling maintenance and community monitoring.',
        'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=800',
        'Staff Reporter',
        1
      ],
      [
        'Mobile Money Agents Expand Rural Financial Access',
        'Business',
        'New data shows mobile money agents now serve more than 70% of rural districts, helping small traders save and send money safely.',
        'Mobile money services continue to grow rapidly across Uganda, with agents reaching remote trading centres and villages. Small business owners report faster payments and better record-keeping.\n\nFinancial analysts note that expanding digital payments helps reduce cash risks and boosts trade in local markets.',
        'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800',
        'Business Desk',
        0
      ],
      [
        'National Team Prepares for Regional Tournament',
        'Sports',
        'Coaches name a 23-player provisional squad as preparations begin for next month’s regional championship.',
        'The national football squad has begun residential training ahead of the regional tournament. Coaches say focus is on fitness, set pieces, and quick transitions.\n\nFriendly matches are scheduled next week to test combinations before the final squad is named.',
        'https://images.unsplash.com/photo-1517927033932-b3d18e61fb3a?w=800',
        'Sports Desk',
        0
      ],
      [
        'Local Artisans Showcase Crafts at Community Expo',
        'Entertainment',
        'Weavers, potters, and woodworkers displayed handmade products and connected with buyers at the weekend expo.',
        'Hundreds of visitors attended the community craft expo over the weekend. Artisans showcased baskets, pottery, beadwork, and carved furniture made from local materials.\n\nOrganisers say the expo helps small creators reach new markets and build direct links with retailers and tourists.',
        'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800',
        'Culture Desk',
        0
      ]
    ];

    const ins = await db.prepare(`
      INSERT INTO articles (title, category, excerpt, body, image_url, author, is_breaking, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of seed) {
      await ins.run([...a, new Date().toISOString()]);
    }
    console.log('[seed] articles inserted:', seed.length);
  }
}

module.exports = { db, initDb };
