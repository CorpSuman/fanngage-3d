// Single source for all copy and for the page's information architecture (the chapters, in scroll order).
// Items, counts, names and contacts follow fanngage.com and docs/PROJECT_BRIEF.md section 3; descriptions are short
// summaries of the site text. See docs/NEW_SITE_CONCEPT.md for the story ("One Season").
// TODO(copy): proofread descriptions and the HQ address against fanngage.com before launch.

// The chapters of the single scroll flow, in order: a fan's season with the club, from kick-off to full time.
// id = the section's anchor; label = the chapter name shown in the progress indicator.
export const CHAPTERS = [
  { id: 'hero', label: 'Kick-off' },
  { id: 'fan-engagement', label: 'The challenge' },
  { id: 'solutions', label: 'The answer' },
  { id: 'platform', label: 'The platform' },
  { id: 'key-features', label: 'The app' },
  { id: 'revenue', label: 'Matchday' },
  { id: 'feature-services', label: 'Why FanNgage' },
  { id: 'about-us', label: 'One community' },
  { id: 'contact-us', label: 'Full time' },
];

// Nav labels follow the storyboard; "Why Us ?" links to the "Why FanNgage Stands Out" section.
export const NAV = [
  { label: 'Home', href: '#hero' },
  { label: 'Challenges', href: '#fan-engagement' },
  { label: 'Solutions', href: '#solutions' },
  { label: 'Platform', href: '#platform' },
  { label: 'Features', href: '#key-features' },
  { label: 'Revenue', href: '#revenue' },
  { label: 'Why Us ?', href: '#feature-services' },
  { label: 'About Us', href: '#about-us' },
];

export const CTA = { demo: 'Book a Demo', call: 'Schedule a Call', href: '#contact-us' };

export const HERO = {
  line1: 'Ngage with Fans',
  line2: 'Boost your Fanbase',
  subline: 'Seamless engagement, loyalty programs, and unified experiences!',
};

// the stop in the middle of the hero -> Challenges move, where the stadium turns into the ice hockey arena (depth.js)
export const SPORTS_STOP = { title: ['Scalable to', 'Sports'] };

export const CHALLENGES = {
  heading: ['The biggest', 'challenges'],
  intro:
    'Passionate fans power every club, team and league, but turning that passion into loyalty and revenue is not always easy. Common hurdles include:',
  // scene: the caption shown on the stadium's pitch while the challenge is hovered (src/ui/chalScenes.js)
  items: [
    { title: 'Low Engagement Platforms', text: 'Fans want tailored content, but many clubs post generic updates.', scene: "Same post for every fan" },
    { title: 'One-Sided Communication', text: 'Fans want to be part of the club story, but two-way interaction is often missing.', scene: "The club talks. Fans can't answer" },
    { title: 'Fragile Loyalty', text: 'With so many entertainment options, supporters can switch allegiance if they are not consistently engaged.', scene: "Fans drift to other entertainment" },
    { title: 'Matchday Gaps', text: 'Engagement peaks on matchdays and drops in between, leaving fans disconnected in the off-season.', scene: "Busy on matchday, silent all week" },
    { title: 'Limited Monetization', text: 'Low engagement hurts sponsorships, merchandise and premium offers such as season passes.', scene: "Weak engagement, weak revenue" },
    { title: 'Global Fan Disconnect', text: 'International supporters feel excluded from club content and experiences.', scene: "Overseas fans left outside" },
    { title: 'Scattered Digital Channels', text: 'Without one app for ticketing, social and fan forums, clubs miss engagement and revenue.', scene: "Four apps, no single place" },
    { title: 'Low Data Visibility', text: 'Without insight into fan behaviour, marketing, merchandise and ticketing decisions suffer.', scene: "You can't see your fans" },
  ],
};

export const SOLUTIONS = {
  heading: ['Smarter', 'solutions'],
  eyebrow: 'Solutions',
  stepsLabel: 'The six solutions',
  impactLabel: 'Impact',
  intro: 'One club app that connects every fan touchpoint, and gives the club the data to act on it.',
  items: [
    { title: 'Unified Commerce Platform', impact: 'Every purchase in one place: one login, one checkout, one view of each fan.', icon: 'phone', text: 'Ticketing, memberships, merchandise and accessories in one club app.' },
    { title: 'Sponsorship Activations', impact: 'Partners reach fans through activities they choose to join, and see what it returns.', icon: 'handshake', text: 'Interactive sponsor challenges, giveaways and co-branded content that raise partner ROI.' },
    { title: 'Global Community Spaces', impact: 'Supporters anywhere join the same conversation as the home crowd.', icon: 'people', text: 'Forums and chats for fans worldwide, with rewards and no geographic barriers.' },
    { title: 'Real-Time Insights', impact: 'See which fans engage, where and when, while it is happening.', icon: 'chart', text: 'Dashboards on fan behaviour to guide your engagement strategy.' },
    { title: 'Loyalty & Rewards', impact: 'Every action earns points, and every tier gives fans a reason to come back.', icon: 'bolt', text: 'Points, badges and exclusive perks for repeat engagement.' },
    { title: 'Exclusive Content Hub', impact: 'Fans stay engaged between matchdays, not only on them.', icon: 'search', text: 'Year-round highlights, behind-the-scenes video and news.' },
  ],
};

export const PLATFORM = {
  heading: ['A powerful', 'platform'],
  title: 'Your Club App, Ready in Moments',
  text: 'Configure campaigns, manage fan journeys and monitor performance from one admin dashboard.',
  eyebrow: 'Admin panel',
  screensLabel: 'Admin panel screens',
  // the Back Office screens shown in the platform chapter, in order (images: public/screens/admin/admin-<id>.jpg)
  // the one stylised Back Office screen (src/ui/dashboard.js): sample numbers, styled on the Back Office Figma components
  dash: {
    alt: 'FanNgage admin panel: a dashboard with fan activity, engagement, news articles and revenue',
    hello: 'Welcome back!',
    sub: 'Your club at a glance',
    // on hover the screen loops through these views (the first is the overview); their side-menu item lights up
    views: [{ title: 'Welcome back!', sub: 'Your club at a glance', menu: 'Overview' },
      { title: 'News Articles', sub: '4 published this week', menu: 'News Articles' },
      { title: 'Standings', sub: 'League table, live', menu: 'Standings' }],
    news: [['Derby day: the squad is named', 'Published', '24 Jan'], ['Academy graduate signs first deal', 'Published', '23 Jan'], ['Season tickets: renewals open', 'Published', '22 Jan'], ['Matchday guide: getting to the stadium', 'Draft', '21 Jan'], ['Player of the month: vote now', 'Published', '20 Jan'], ['Behind the scenes at training', 'Scheduled', '19 Jan']],
    table: { head: ['#', 'Club', 'P', 'W', 'Pts'], rows: [['1', 'Your Club', '20', '15', '48'], ['2', 'North City', '20', '13', '43'], ['3', 'Harbour FC', '20', '12', '40'], ['4', 'Riverside', '20', '11', '37'], ['5', 'Old Town', '20', '9', '32'], ['6', 'Westvale', '20', '8', '28']] },
    ghosts: ['news', 'standings'],   // blurred admin screens behind, left and right (public/screens/admin/admin-<id>.jpg)
    search: 'Search fans, articles, fixtures...',
    rail: [['App', 'grid'], ['Users', 'user'], ['Media', 'image']],
    side: [['General', ['Overview', 'Configurations']], ['Content', ['News Articles']], ['Season control', ['Fixtures', 'Standings']], ['Engagement', ['Loyalty Program', 'Target Audience']]],
    activity: { title: 'Fan activity', range: 'This season', bars: [38, 52, 44, 66, 58, 74, 62, 88, 70, 92], months: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'] },
    trend: { title: 'Matchday reach', tag: 'Matchday', points: [12, 18, 15, 26, 22, 40, 34, 52, 46, 61] },
    articles: { title: 'News articles', action: 'Add Article', rows: ['Derby day: the squad is named', 'Academy graduate signs first deal', 'Season tickets: renewals open', 'Matchday guide: getting to the stadium'], status: 'Published' },
    engagement: { title: 'Fan engagement', value: '72%', legend: [['App', '58%'], ['Web', '14%']] },
    loyalty: { title: 'Loyalty tiers', rows: [['Gold', '2,430'], ['Silver', '8,120'], ['Bronze', '21,600']] },
    revenue: { title: 'Revenue growth', value: '+35.1%', note: 'vs last season' },
  },
  screens: [
    { id: 'news', label: 'News articles', icon: 'news' },
    { id: 'squads', label: 'Squads', icon: 'squad' },
    { id: 'standings', label: 'Standings', icon: 'table' },
    { id: 'ticketing', label: 'Ticketing tiers', icon: 'ticket' },
    { id: 'clubs', label: 'Clubs', icon: 'shield' },
  ],
};

export const FEATURES = {
  heading: ['What your Fans get'],   // one line, "Fans" in blue
  intro: 'Everything, in one club app.',
  // screen: the Fan App screen for the feature (public/screens/app/app-<screen>.jpg, Figma "Fan Engagement 2.0")
  items: [
    { title: 'News', text: 'Club stories, roster moves and updates in the app.', screen: 'news' },
    { title: 'Squads & Rosters', text: 'Player profiles and roles.', screen: 'squad' },
    { title: 'Schedule', text: 'Upcoming matches with dates, times and venues.', screen: 'schedule' },
    { title: 'Standings', text: 'Live standings and rankings.', screen: 'standings' },
    { title: 'Statistics', text: 'Match and player stats with insights.', screen: 'stats' },
    { title: 'Gamification', text: 'Challenges, polls, quizzes and surveys that earn loyalty points.', screen: 'fantasy-pitch' },
    { title: 'Merchandise Store', text: 'Club kits and merchandise, shopped in the app.', screen: 'store' },
    { title: 'Ticketing', text: 'Match tickets booked in the app: pick a stand, pay and get in.', screen: 'ticket-booking' },
  ],
};

export const REVENUE = {
  heading: ['Drive more', 'revenue'],
  subline: 'Turn fans into long-term value.',
  rootLabel: 'Eight revenue streams', // the accessible name of the root map
  streamLabel: 'Revenue stream',      // the kicker of each stream's own scene
  items: [
    { title: 'Ticket Booking System', text: 'Ticket sales, seat upgrades and matchday conversions.',
      // the stadium under it (public/revenue/hockey-arena-final.glb): a two-tier bowl all round the rink; each section's id is
      // its mesh name in the model; hovering a section shows its name and price. Sample prices. Each price band has its own colour
      // (VIP (the whole lower north) amber, lower south cyan, lower east/west blue, upper north/south violet, upper east/west teal)
      tiers: {
        label: 'Seat sections and prices', from: 'from', hint: 'Hover the seats to see prices',
        items: [
          { id: 'seat_vip_boxes', name: 'VIP Executive Boxes', price: '€250', color: '#ffb020' },   // the whole lower north tier
          { id: 'seat_lower_south', name: 'Lower Tier South', price: '€95', color: '#19c8ff' },
          { id: 'seat_lower_east', name: 'Lower Tier East', price: '€70', color: '#2f7bff' },
          { id: 'seat_lower_west', name: 'Lower Tier West', price: '€70', color: '#2f7bff' },
          { id: 'seat_upper_north', name: 'Upper Tier North', price: '€55', color: '#8b6bff' },
          { id: 'seat_upper_south', name: 'Upper Tier South', price: '€55', color: '#8b6bff' },
          { id: 'seat_upper_east', name: 'Upper Tier East', price: '€40', color: '#24d6b4' },
          { id: 'seat_upper_west', name: 'Upper Tier West', price: '€40', color: '#24d6b4' },
        ],
      } },
    { title: 'Personalised Club Feed', text: 'Live matches and interactive content.',
      feed: {
        // the landscape phone plays only the clip the hero's "Book a Demo" hover plays (public/hero/hero-video.mp4); the old feed-1..3.mp4
        // clips are kept in the folder, unused
        videos: ['/hero/hero-video.mp4'],
        end: 6,   // only its first 6 s are used, like the hero's hover (src/ui/heroVideo.js): it jumps back to the start there
        // the portrait phone in front of it: a 576 x 1024 web copy of the supplied clip (no sound, made with Blender's encoder), shown whole (not cropped), as a
        // 3D phone in the admin panel's style (tilted, parallax, a blue glow behind); two notifications pop down its screen in turn. Sample numbers
        portrait: {
          src: '/revenue/feed/portrait.mp4',
          alt: 'A phone in portrait playing a club clip, with live viewers and engagement cards',
          live: { label: 'Live now', value: '12.4K watching' },
          stat: { label: 'Engagement', value: '+24%', bars: [38, 52, 44, 66, 58, 82] },
          notes: [
            { title: 'Live now', text: '12.4K fans are watching the match', time: 'now' },
            { title: 'Matchday engagement', text: 'Up 24% on matchdays this month', time: '2m ago' },
          ],
        },
      } },
    { title: 'Sponsorships', text: 'Measurable sponsor value through branded content and engagement metrics.',
      // the pitchside boards (sample sponsors, cropped from the client's banner sheet), looping along the boards
      sponsors: {
        label: 'Sponsor boards',
        hint: 'Hover the boards, click to cheer', hintTouch: 'Tap the boards',
        boards: [
          { name: 'NordFlex Technologies', src: '/revenue/sponsorship/board-1-nordflex.jpg' },
          { name: 'AlpineWell Outdoor Gear', src: '/revenue/sponsorship/board-2-alpinewell.jpg' },
          { name: 'Voltara Energy', src: '/revenue/sponsorship/board-3-voltara.jpg' },
          { name: 'PlayOn Sports Streaming', src: '/revenue/sponsorship/board-4-playon.jpg' },
          { name: 'Nexora Cloud Solutions', src: '/revenue/sponsorship/board-5-nexora.jpg' },
          { name: 'FlowRide E-Bikes', src: '/revenue/sponsorship/board-6-flowride.jpg' },
          { name: 'Purewell Nutrition', src: '/revenue/sponsorship/board-7-purewell.jpg' },
          { name: 'CoreBuild Construction', src: '/revenue/sponsorship/board-8-corebuild.jpg' },
          { name: 'Frostberg Cold Storage', src: '/revenue/sponsorship/board-9-frostberg.jpg' },
        ],
      } },
    { title: 'Merchandising', text: 'In-app merchandise commerce.',
      // the scene's heading (the name above stays "Merchandising" in the list of streams), with the blue word
      heading: 'Own your Dedicated Merchandise Store', blue: 'Merchandise',
      store: {
        model: '/revenue/merch/sports-display.glb',
        // the athlete beside the display (the hockey player, hockey-player.glb, is kept in the folder, unused), tilting a little toward the pointer
        figures: [{ model: '/revenue/merch/urban-runner.glb', h: 1.2, jersey: true }],   // jersey: the FanNgage mark and wordmark on his vest
        hint: 'Hover an item', hintTouch: 'Touch an item',
        // the items on the display: box = [x0, y0, x1, y1] on its front face (0..1 across, 0..1 up); sample prices and details
        items: [
          { name: 'Home jersey', kind: 'No. 10', price: '€89', detail: 'Ngage Blue knit, breathable. Sizes S to XXL', box: [0.073, 0.457, 0.267, 0.796] },
          { name: 'Away jersey', kind: 'No. 9', price: '€89', detail: 'Red away kit, quick-dry fabric. Sizes S to XXL', box: [0.204, 0.457, 0.351, 0.799] },
          { name: 'Third jersey', kind: 'No. 7', price: '€85', detail: 'White striped kit, lightweight. Sizes S to XXL', box: [0.313, 0.463, 0.459, 0.819] },
          { name: 'Hockey jersey', kind: 'No. 23', price: '€129', detail: 'Heritage cut, stitched crest, laced collar. Sizes S to XXL', box: [0.478, 0.421, 0.663, 0.809] },
          { name: 'Hockey helmet', kind: 'Protective', price: '€149', detail: 'Hard shell, adjustable fit. One size', box: [0.662, 0.663, 0.767, 0.898] },
          { name: 'Club caps', kind: 'Headwear', price: '€29', detail: 'Cotton twill, blue or black. One size', box: [0.78, 0.741, 0.94, 0.879] },
          { name: 'Football boots', kind: 'Footwear', price: '€119', detail: 'Firm-ground studs, knit upper. Sizes 6 to 12', box: [0.114, 0.32, 0.279, 0.437] },
          { name: 'Court trainers', kind: 'Footwear', price: '€99', detail: 'White, cushioned sole. Sizes 6 to 12', box: [0.281, 0.318, 0.445, 0.436] },
          { name: 'Rugby ball', kind: 'Equipment', price: '€39', detail: 'Match ball, size 5, grippy panels', box: [0.092, 0.122, 0.229, 0.253] },
          { name: 'Football', kind: 'Equipment', price: '€34', detail: 'Training ball, size 5, machine stitched', box: [0.248, 0.133, 0.356, 0.251] },
          { name: 'Basketball', kind: 'Equipment', price: '€36', detail: 'Indoor and outdoor, size 7, deep channels', box: [0.354, 0.132, 0.452, 0.265] },
          { name: 'Water bottles', kind: 'Accessories', price: '€16', detail: 'Insulated steel, 500 ml, club print', box: [0.792, 0.571, 0.938, 0.735] },
          { name: 'Training pants', kind: 'Apparel', price: '€55', detail: 'Tapered fit, stretch fabric, zip pockets. Sizes S to XXL', box: [0.663, 0.13, 0.847, 0.469] },
          { name: 'Club hoodie', kind: 'Apparel', price: '€79', detail: 'Ngage Blue fleece, crest on the chest. Sizes S to XXL', box: [0.852, 0.162, 0.998, 0.458] },
        ],
      } },
    { title: 'Digital Channels', text: 'Fantasy leagues, quizzes and interactive content.',
      // the fantasy pitch in 3D (src/gl/fantasyPitch.js): the eleven, keeper first, then defence, midfield, attack (made-up names)
      fantasy: {
        hint: 'Hover a player', hintTouch: 'Touch a player',
        players: ['A. Kovac', 'L. Duarte', 'S. Haddad', 'T. Lindqvist', 'R. Mendes', 'K. Asante', 'J. Moreau', 'N. Varga', 'A. Takeda', 'E. Rossi', 'D. Mauricio'],
        // the card a hovered player shows (sample numbers): position, then [label, value] pairs
        statLabels: ['Points', 'Price', 'Form', 'Selected'],
        stats: [
          ['Goalkeeper', '86', '5.5m', '6.2', '18%'], ['Defender', '74', '5.0m', '5.1', '9%'], ['Defender', '92', '6.0m', '7.0', '31%'],
          ['Defender', '81', '5.5m', '6.4', '14%'], ['Defender', '69', '4.5m', '4.8', '6%'], ['Midfielder', '118', '8.5m', '8.3', '42%'],
          ['Midfielder', '104', '7.5m', '7.6', '27%'], ['Midfielder', '97', '7.0m', '6.9', '22%'], ['Forward', '126', '9.5m', '8.8', '48%'],
          ['Forward', '141', '11.0m', '9.4', '57%'], ['Forward', '112', '9.0m', '7.9', '35%'],
        ],
      } },
    { title: 'Loyalty Recognition', text: 'Structured loyalty mechanics for repeat behaviour.',
      loyalty: { hint: 'Hover the fans', hintTouch: 'Touch the fans' } },
    { title: 'Global Reach', text: 'International fans and revenue beyond the stadium.',
      // the globe from space (src/ui/reachGlobe.js): a plain globe, drag to rotate it
      reach: { cursor: 'Drag to rotate' } },
    { title: 'Data Insights', text: 'Fan behaviour turned into growth and monetisation decisions.',
      // the fan galaxy (src/ui/fanGalaxy.js): a dot per fan in clusters, one per segment; hovering one turns it blue and opens a glass card
      // with the segment's share of revenue and fans and the next step. Sample numbers
      insights: {
        cursor: 'Hover a cluster', hint: 'Hover a cluster of fans', label: 'Fan segments', revenueLabel: 'of revenue', fansLabel: 'of fans',
        segments: [
          { name: 'Superfans', fans: 12, revenue: 38, action: 'Offer renewals early and VIP upgrades', trend: [62, 66, 64, 70, 74, 79, 83, 88] },
          { name: 'Regulars', fans: 31, revenue: 34, action: 'Bundle match tickets with club merchandise', trend: [48, 52, 50, 55, 54, 58, 60, 63] },
          { name: 'Casual fans', fans: 34, revenue: 14, action: 'Invite them to a second match with a personal offer', trend: [30, 34, 29, 36, 32, 35, 31, 37] },
          { name: 'Lapsed fans', fans: 14, revenue: 6, action: 'Win them back with a reward in the fan app', trend: [40, 36, 30, 24, 18, 14, 11, 9] },
          { name: 'New fans', fans: 9, revenue: 8, action: 'Welcome them with a 30-day journey', trend: [5, 12, 22, 31, 44, 52, 60, 71] },
        ],
      } },
  ],
};

export const WHY = {
  heading: ['Why', 'FanNgage?'],
  subline: 'Because fans are the heart of the game.',
  intro: 'Designed for the Game, Built for the Fans',
  journey: 'Start the Journey', // the button under the logo at the end of the road
  items: [
    { title: 'Flexible Plans', text: 'Subscription or one-time purchase options.' },
    { title: 'Ongoing Support', text: 'Regular updates and technical help.' },
    { title: 'Custom Branding', text: 'An app that reflects your club identity: colours, themes and designs.' },
    { title: 'Sports Expertise', text: 'Experience building fantasy sports platforms.' },
    { title: 'Revenue Driven', text: 'Monetisation through sponsors, memberships, tickets and merchandise.' },
    { title: 'Data Insights', text: 'Real-time dashboards on fan behaviour.' },
    { title: 'Multi-Sport Ready', text: 'Multiple sports, with future integrations such as fantasy modules.' },
  ],
};

export const ABOUT = {
  heading: ['A global', 'fan community'],
  subline: 'Engage fans worldwide with a scalable platform.',
  intro: 'FanNgage is a next-generation fan engagement platform helping sports organisations build long-term fan relationships through data and personalisation.',
  mission: 'Revolutionise the multi-sport fan experience with immersive, interactive, personalised engagement, helping clubs grow interaction, loyalty and new revenue.',
  vision: "Become the world's leading fan engagement platform, so fans feel closer and more valued, and clubs strengthen their bonds globally.",
};

export const CONTACT = {
  heading: ["Let's", 'connect'],
  subline: "Get in touch. Let's build stronger fan relationships.",
  title: 'How can we Help?',
  fields: ['Your Name', 'Work Email', 'Company', 'Message'],
  send: 'Send message',
  // TODO(copy): the middle of the HQ address was not captured; copy it from fanngage.com.
  hq: {
    region: 'India HQ',
    address: 'Infinity Benchmark, 18th floor, Room No. 107, Infinity Business Centre, Block EP & GP, Bidhan Nagar, North 24 Parganas, West Bengal, Kolkata - 700091',
  },
  regions: [
    { region: 'UK', name: 'David Holdcroft', phone: '+44 (7) 7717 33441', email: 'geotechuk@geotechinfo.net' },
    { region: 'DACH', name: 'Norbert Watermann', phone: '+49 211 54223990', email: 'dach@geotechinfo.net' },
    { region: 'Nordics', name: 'Jesper Wieder', phone: '+45 31 42 10 80', email: 'nordics@geotechinfo.net' },
    { region: 'Benelux', name: 'Martijn Hekkenberg', phone: '+31 6 55836029', email: 'benelux@geotechinfo.net' },
  ],
};

export const FOOTER = {
  tagline: 'We help clubs convert fan passion into measurable growth through digital engagement.',
  nav: [
    { label: 'Challenges', href: '#fan-engagement' },
    { label: 'Solutions', href: '#solutions' },
    { label: 'Features', href: '#key-features' },
    { label: 'Revenue', href: '#revenue' },
    { label: 'Why FanNgage', href: '#feature-services' },
    { label: 'About FanNgage', href: '#about-us' },
  ],
  legal: [
    { label: 'Terms & Conditions', href: '/terms-and-conditions' },
    { label: 'Privacy Policy', href: '/privacy-policy' },
    { label: 'Shipping Policy', href: '/shipping-policy' },
    { label: 'Intellectual Property Policy', href: '/intellectual-property-policy' },
    { label: 'EULA', href: '/eula' },
    { label: 'Disclaimer', href: '/disclaimer' },
    { label: 'Data Deletion Policy', href: '/data-deletion-policy' },
    { label: 'Refund Policy', href: '/refund-policy' },
  ],
  socials: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/fanngage/' },
    { label: 'Facebook', href: 'https://www.facebook.com/FanNgageApp/' },
    { label: 'Instagram', href: 'https://www.instagram.com/fanngageapp/' },
    { label: 'X', href: 'https://x.com/FanNgageApp' },
  ],
  copyright: '© 2026 FanNgage. All rights reserved.',
  credit: 'Powered By GEOTECH INFOSERVICES PRIVATE LIMITED',
};

// Headings in the fanngage.com style: the first part is set in Ngage Blue, the rest in near-black.
export const HEADINGS = {
  challenges: ['Why Fan Engagement', 'Still Remains a Challenge'],
  solutions: ['FanNgage is Redefining', 'Clubs & Fans Connections'],
  platform: ['Your Club App,', 'Ready in Moments'],
  features: ['Key', 'Features'],
  revenue: ['Driving Revenue', 'via Digital Fan Engagement'],
  why: ['Why FanNgage', 'Stands Out'],
  about: ['About', 'Us'],
  contact: ['How can', 'we Help?'],
};
