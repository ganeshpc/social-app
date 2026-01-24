require('dotenv').config();

const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const zlib = require('zlib');

// Initialize database
const { dbAsync, initializeDatabase } = require('../src/config/database');

// Sample users data
const sampleUsers = [
  {
    username: 'johndoe',
    email: 'john@example.com',
    password: 'Password123',
    displayName: 'John Doe',
    bio: 'Photography enthusiast and coffee lover ☕',
    isPrivate: true  // Private account
  },
  {
    username: 'janesmith',
    email: 'jane@example.com',
    password: 'Password123',
    displayName: 'Jane Smith',
    bio: 'Travel blogger | Adventure seeker 🌍',
    isPrivate: false  // Public account - anyone can see posts
  },
  {
    username: 'mikeross',
    email: 'mike@example.com',
    password: 'Password123',
    displayName: 'Mike Ross',
    bio: 'Tech geek and gamer 🎮',
    isPrivate: true  // Private account
  },
  {
    username: 'emilyjones',
    email: 'emily@example.com',
    password: 'Password123',
    displayName: 'Emily Jones',
    bio: 'Artist and nature lover 🎨',
    isPrivate: false  // Public account - anyone can see posts
  },
  {
    username: 'davidwilson',
    email: 'david@example.com',
    password: 'Password123',
    displayName: 'David Wilson',
    bio: 'Food blogger | Cooking is my passion 🍕',
    isPrivate: true  // Private account
  }
];

// Sample posts with captions for each user
const samplePostsData = [
  [
    { caption: 'Beautiful morning view! ☀️', theme: 'sunrise' },
    { caption: 'Coffee time is the best time ☕', theme: 'coffee' },
    { caption: 'Weekend vibes 🎉', theme: 'party' }
  ],
  [
    { caption: 'Exploring new places! 🗺️', theme: 'travel' },
    { caption: 'The best sunset I have ever seen 🌅', theme: 'sunset' },
    { caption: 'Adventure awaits! 🏔️', theme: 'mountain' }
  ],
  [
    { caption: 'New gaming setup complete! 🎮', theme: 'gaming' },
    { caption: 'Late night coding session 💻', theme: 'coding' }
  ],
  [
    { caption: 'My latest artwork 🎨', theme: 'art' },
    { caption: 'Nature at its finest 🌿', theme: 'nature' },
    { caption: 'Color explosion! 🌈', theme: 'rainbow' },
    { caption: 'Peaceful moments in the garden 🌺', theme: 'garden' }
  ],
  [
    { caption: 'Homemade pizza night! 🍕', theme: 'pizza' },
    { caption: 'Secret recipe revealed 👨‍🍳', theme: 'cooking' },
    { caption: 'Food is love ❤️', theme: 'food' }
  ]
];

// Follow relationships to create (follower -> following)
const followRelationships = [
  // John follows Jane and Mike (accepted)
  { follower: 'johndoe', following: 'janesmith', status: 'accepted' },
  { follower: 'johndoe', following: 'mikeross', status: 'accepted' },
  // Jane follows John and Emily (accepted)
  { follower: 'janesmith', following: 'johndoe', status: 'accepted' },
  { follower: 'janesmith', following: 'emilyjones', status: 'accepted' },
  // Mike follows John (accepted), has pending request to Jane
  { follower: 'mikeross', following: 'johndoe', status: 'accepted' },
  { follower: 'mikeross', following: 'janesmith', status: 'pending' },
  // Emily follows Jane (accepted), has pending request to John
  { follower: 'emilyjones', following: 'janesmith', status: 'accepted' },
  { follower: 'emilyjones', following: 'johndoe', status: 'pending' },
  // David has pending requests to everyone
  { follower: 'davidwilson', following: 'johndoe', status: 'pending' },
  { follower: 'davidwilson', following: 'janesmith', status: 'pending' },
];

// Theme colors for images
const themeColors = {
  sunrise: { primary: [255, 183, 77], secondary: [255, 138, 101] },
  coffee: { primary: [141, 110, 99], secondary: [93, 64, 55] },
  party: { primary: [233, 30, 99], secondary: [156, 39, 176] },
  travel: { primary: [33, 150, 243], secondary: [3, 169, 244] },
  sunset: { primary: [255, 112, 67], secondary: [255, 82, 82] },
  mountain: { primary: [96, 125, 139], secondary: [69, 90, 100] },
  gaming: { primary: [103, 58, 183], secondary: [63, 81, 181] },
  coding: { primary: [48, 63, 159], secondary: [26, 35, 126] },
  art: { primary: [255, 193, 7], secondary: [255, 152, 0] },
  nature: { primary: [76, 175, 80], secondary: [56, 142, 60] },
  rainbow: { primary: [255, 87, 34], secondary: [121, 85, 72] },
  garden: { primary: [139, 195, 74], secondary: [104, 159, 56] },
  pizza: { primary: [244, 67, 54], secondary: [211, 47, 47] },
  cooking: { primary: [255, 160, 0], secondary: [245, 124, 0] },
  food: { primary: [229, 115, 115], secondary: [239, 83, 80] }
};

// Create a proper PNG image
function createPNGImage(theme, width = 400, height = 300) {
  const colors = themeColors[theme] || themeColors.sunrise;
  
  // Create raw pixel data (RGBA)
  const rawData = Buffer.alloc(width * height * 4);
  
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      
      // Create a nice gradient with some pattern
      const gradientFactor = y / height;
      const waveFactor = Math.sin((x / width) * Math.PI * 2) * 0.1;
      const factor = gradientFactor + waveFactor;
      
      // Interpolate between primary and secondary colors
      const r = Math.floor(colors.primary[0] * (1 - factor) + colors.secondary[0] * factor);
      const g = Math.floor(colors.primary[1] * (1 - factor) + colors.secondary[1] * factor);
      const b = Math.floor(colors.primary[2] * (1 - factor) + colors.secondary[2] * factor);
      
      // Add some noise for texture
      const noise = (Math.random() - 0.5) * 10;
      
      rawData[idx] = Math.max(0, Math.min(255, r + noise));     // R
      rawData[idx + 1] = Math.max(0, Math.min(255, g + noise)); // G
      rawData[idx + 2] = Math.max(0, Math.min(255, b + noise)); // B
      rawData[idx + 3] = 255; // A
    }
  }
  
  // Convert to PNG format
  return createPNG(rawData, width, height);
}

// Create PNG file from raw RGBA data
function createPNG(rawData, width, height) {
  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  
  // IHDR chunk
  const ihdr = createIHDRChunk(width, height);
  
  // IDAT chunk (compressed image data)
  const idat = createIDATChunk(rawData, width, height);
  
  // IEND chunk
  const iend = createIENDChunk();
  
  return Buffer.concat([signature, ihdr, idat, iend]);
}

function createIHDRChunk(width, height) {
  const data = Buffer.alloc(13);
  data.writeUInt32BE(width, 0);
  data.writeUInt32BE(height, 4);
  data[8] = 8;  // bit depth
  data[9] = 6;  // color type (RGBA)
  data[10] = 0; // compression
  data[11] = 0; // filter
  data[12] = 0; // interlace
  
  return createChunk('IHDR', data);
}

function createIDATChunk(rawData, width, height) {
  // Add filter byte (0 = None) at start of each row
  const filteredData = Buffer.alloc(height * (1 + width * 4));
  
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    filteredData[rowStart] = 0; // Filter type: None
    
    for (let x = 0; x < width * 4; x++) {
      filteredData[rowStart + 1 + x] = rawData[y * width * 4 + x];
    }
  }
  
  // Compress with zlib
  const compressed = zlib.deflateSync(filteredData, { level: 6 });
  
  return createChunk('IDAT', compressed);
}

function createIENDChunk() {
  return createChunk('IEND', Buffer.alloc(0));
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  
  const typeBuffer = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeBuffer, data]);
  const crc = crc32(crcData);
  
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc, 0);
  
  return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

// CRC32 implementation for PNG
function crc32(buf) {
  let crc = 0xffffffff;
  
  for (let i = 0; i < buf.length; i++) {
    crc = crc32Table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  
  return (crc ^ 0xffffffff) >>> 0;
}

// CRC32 lookup table
const crc32Table = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crc32Table[i] = c;
}

// Seed the database
const seed = async () => {
  try {
    console.log('Initializing database...');
    await initializeDatabase();
    
    // Clear existing data
    console.log('Clearing existing data...');
    await dbAsync.run('DELETE FROM comments');
    await dbAsync.run('DELETE FROM likes');
    await dbAsync.run('DELETE FROM follows');
    await dbAsync.run('DELETE FROM posts');
    await dbAsync.run('DELETE FROM users');
    
    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    // Clean uploads directory
    const existingFiles = fs.readdirSync(uploadsDir);
    for (const file of existingFiles) {
      if (file !== '.gitkeep') {
        fs.unlinkSync(path.join(uploadsDir, file));
      }
    }
    
    console.log('Creating users...');
    const createdUsers = {};
    
    for (const userData of sampleUsers) {
      const hashedPassword = await bcrypt.hash(userData.password, 12);
      const result = await dbAsync.run(
        `INSERT INTO users (username, email, password, display_name, bio, is_private) VALUES (?, ?, ?, ?, ?, ?)`,
        [userData.username, userData.email, hashedPassword, userData.displayName, userData.bio, userData.isPrivate ? 1 : 0]
      );
      createdUsers[userData.username] = { id: result.lastID, ...userData };
      const privacyLabel = userData.isPrivate ? '🔒 Private' : '🌐 Public';
      console.log(`  Created user: ${userData.username} (ID: ${result.lastID}) - ${privacyLabel}`);
    }
    
    console.log('\nCreating follow relationships...');
    for (const rel of followRelationships) {
      const followerId = createdUsers[rel.follower].id;
      const followingId = createdUsers[rel.following].id;
      
      await dbAsync.run(
        `INSERT INTO follows (follower_id, following_id, status) VALUES (?, ?, ?)`,
        [followerId, followingId, rel.status]
      );
      console.log(`  ${rel.follower} -> ${rel.following} (${rel.status})`);
    }
    
    console.log('\nCreating posts with images...');
    const usernames = Object.keys(createdUsers);
    
    for (let userIndex = 0; userIndex < usernames.length; userIndex++) {
      const username = usernames[userIndex];
      const user = createdUsers[username];
      const postsForUser = samplePostsData[userIndex] || [];
      
      for (let postIndex = 0; postIndex < postsForUser.length; postIndex++) {
        const postData = postsForUser[postIndex];
        
        // Generate actual PNG image
        const imageBuffer = createPNGImage(postData.theme, 400, 300);
        const filename = `${uuidv4()}.png`;
        const imagePath = path.join(uploadsDir, filename);
        
        fs.writeFileSync(imagePath, imageBuffer);
        
        // Create post in database
        const result = await dbAsync.run(
          `INSERT INTO posts (user_id, image_url, caption) VALUES (?, ?, ?)`,
          [user.id, `/uploads/${filename}`, postData.caption]
        );
        
        console.log(`  Created post ${result.lastID} for ${username}: "${postData.caption.substring(0, 30)}..."`);
      }
    }
    
    // Add sample likes and comments
    console.log('\nCreating likes and comments...');
    
    // Get all posts
    const allPosts = await dbAsync.all('SELECT id, user_id FROM posts ORDER BY id');
    const userIds = Object.values(createdUsers).map(u => u.id);
    
    // Add some likes
    for (const post of allPosts) {
      // Each post gets 1-4 random likes (not from the post owner)
      const numLikes = Math.floor(Math.random() * 4) + 1;
      const possibleLikers = userIds.filter(id => id !== post.user_id);
      const shuffled = possibleLikers.sort(() => 0.5 - Math.random());
      const likers = shuffled.slice(0, numLikes);
      
      for (const likerId of likers) {
        await dbAsync.run(
          'INSERT INTO likes (user_id, post_id) VALUES (?, ?)',
          [likerId, post.id]
        );
      }
    }
    console.log('  Added random likes to posts');
    
    // Add some sample comments
    const sampleComments = [
      'Amazing shot! 📸',
      'Love this! ❤️',
      'So beautiful!',
      'Great content!',
      'This is awesome! 🔥',
      'Wow, stunning!',
      'Nice one! 👏',
      'Keep it up!',
      'This made my day!',
      'Absolutely gorgeous!'
    ];
    
    for (const post of allPosts) {
      // Each post gets 0-3 random comments
      const numComments = Math.floor(Math.random() * 4);
      const possibleCommenters = userIds.filter(id => id !== post.user_id);
      
      for (let i = 0; i < numComments; i++) {
        const commenterId = possibleCommenters[Math.floor(Math.random() * possibleCommenters.length)];
        const commentText = sampleComments[Math.floor(Math.random() * sampleComments.length)];
        
        await dbAsync.run(
          'INSERT INTO comments (user_id, post_id, content) VALUES (?, ?, ?)',
          [commenterId, post.id, commentText]
        );
      }
    }
    console.log('  Added random comments to posts');
    
    console.log('\n✅ Seed completed successfully!');
    
    console.log('\n📝 Test Credentials:');
    console.log('─'.repeat(50));
    for (const user of sampleUsers) {
      console.log(`   Email: ${user.email}`);
      console.log(`   Password: ${user.password}`);
      console.log('─'.repeat(50));
    }
    
    console.log('\n🔐 Account Privacy Settings:');
    console.log('─'.repeat(50));
    console.log('   🔒 johndoe    - Private (followers only)');
    console.log('   🌐 janesmith  - Public (anyone can see posts)');
    console.log('   🔒 mikeross   - Private (followers only)');
    console.log('   🌐 emilyjones - Public (anyone can see posts)');
    console.log('   🔒 davidwilson - Private (followers only)');
    console.log('─'.repeat(50));
    
    console.log('\n👥 Follow Relationships:');
    console.log('─'.repeat(50));
    console.log('   johndoe follows: janesmith, mikeross');
    console.log('   janesmith follows: johndoe, emilyjones');
    console.log('   mikeross follows: johndoe (pending to janesmith)');
    console.log('   emilyjones follows: janesmith (pending to johndoe)');
    console.log('   davidwilson: pending requests to johndoe, janesmith');
    console.log('─'.repeat(50));
    
    console.log('\n💡 How it works:');
    console.log('   • Public accounts: Anyone can see their posts');
    console.log('   • Private accounts: Only approved followers can see posts');
    
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seed();
