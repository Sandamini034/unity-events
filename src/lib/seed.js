// Sample data for demo mode. Only one account can sign in (DEMO_LOGIN below);
// everyone else is sample data that fills the events, teams and chats.
// Names are fictional. No ethnicity or religion is stored for anyone.

const DAY = 86400000

function at(days, hour = 9, minute = 0) {
  const d = new Date(Date.now() + days * DAY)
  d.setHours(hour, minute, 0, 0)
  return d.getTime()
}
// next date (from today) with this month/day
function next(month, day, hour = 9) {
  const now = new Date()
  let d = new Date(now.getFullYear(), month - 1, day, hour, 0, 0)
  if (d.getTime() < now.getTime()) d = new Date(now.getFullYear() + 1, month - 1, day, hour, 0, 0)
  return d.getTime()
}
const T = (en, si, ta) => ({ en, si, ta })
const monthKey = () => {
  const d = new Date()
  return `m${d.getFullYear()}_${String(d.getMonth() + 1).padStart(2, '0')}`
}

// The only login in demo mode. It is a platform admin who also runs Lighthouse
// Maha Vidyalaya as a coordinator, so every feature can be reached from one account.
export const DEMO_LOGIN = { email: 'lahiru.senadheera2002@gmail.com', password: 'dem123' }

export function buildSeed() {
  const now = Date.now()
  const s = {
    _accounts: {},
    users: {},
    institutions: {},
    subscriptions: {},
    events: {},
    registrations: {},
    teams: {},
    messages: {},
    announcements: {},
    invitations: {},
    feedback: {},
    notifications: {},
    reports: {},
    notices: {},
    adminLogs: {},
    volunteers: {},
    photos: {},
    planRequests: {},
  }

  // ---------- Institutions (F1) ----------
  const inst = (id, data) => {
    s.institutions[id] = { createdAt: now - 120 * DAY, status: 'approved', ...data }
  }
  inst('inst_galle', {
    name: 'Lighthouse Maha Vidyalaya',
    type: 'school',
    district: 'Galle',
    logo: '🗼',
    color: 'from-sky-500 to-indigo-500',
    description: 'A mixed school by the southern coast with a proud tradition in athletics, drama and community service.',
    contactName: 'Dilani Jayawardena',
    contactEmail: 'dilani@lighthouse.lk',
    inviteCode: 'GALLE1',
    coordinatorIds: ['u_dilani', 'u_lahiru'],
  })
  inst('inst_jaffna', {
    name: 'Palmyrah Grove College',
    type: 'school',
    district: 'Jaffna',
    logo: '🌴',
    color: 'from-emerald-400 to-teal-600',
    description: 'A northern college known for its science olympiad teams, Carnatic music society and annual sports meet.',
    contactName: 'Kumaran Selvarajah',
    contactEmail: 'kumaran@palmyrah.lk',
    inviteCode: 'JAFNA1',
    coordinatorIds: ['u_kumaran'],
  })
  inst('inst_kandy', {
    name: 'Hill Country Faculty of Engineering',
    type: 'university',
    district: 'Kandy',
    logo: '⚙️',
    color: 'from-violet-500 to-fuchsia-500',
    description: 'An engineering faculty that runs outreach workshops, hackathons and inter-university events for students across the island.',
    contactName: 'Dr. Hasini Gunasekara',
    contactEmail: 'hasini@hillcountry.ac.lk',
    inviteCode: 'KANDY1',
    coordinatorIds: ['u_hasini'],
  })
  inst('inst_batti', {
    name: 'Sunrise Youth Club',
    type: 'community',
    district: 'Batticaloa',
    logo: '🌅',
    color: 'from-orange-400 to-pink-500',
    description: 'A village youth club that organises beach clean-ups, cultural evenings and friendly cricket matches.',
    contactName: 'Ayesha Marikar',
    contactEmail: 'ayesha@sunrise.lk',
    inviteCode: 'BATTI1',
    coordinatorIds: ['u_ayesha'],
  })
  inst('inst_colombo', {
    name: 'Riverside Arts Society',
    type: 'club',
    district: 'Colombo',
    logo: '🎨',
    color: 'from-rose-400 to-red-500',
    description: 'A new arts society that wants to run trilingual drama and art workshops.',
    contactName: 'Shehan Mendis',
    contactEmail: 'shehan@riverside.lk',
    inviteCode: 'COLMB1',
    coordinatorIds: ['u_shehan'],
    status: 'pending',
    createdAt: now - 2 * DAY,
  })

  // ---------- Users (F2) ----------
  const user = (uid, email, data) => {
    s.users[uid] = {
      email,
      approved: true,
      under18: false,
      suspended: false,
      mutedUserIds: [],
      createdAt: now - 90 * DAY,
      ...data,
    }
  }
  user('u_lahiru', DEMO_LOGIN.email, { name: 'Lahiru Senadheera', role: 'admin', institutionId: 'inst_galle', preferredLanguage: 'en' })
  s._accounts.u_lahiru = { email: DEMO_LOGIN.email, plain: DEMO_LOGIN.password }
  user('u_admin', 'admin@unityevents.lk', { name: 'Nadeesha Gunawardena', role: 'admin', institutionId: null, preferredLanguage: 'en' })
  user('u_dilani', 'dilani@lighthouse.lk', { name: 'Dilani Jayawardena', role: 'coordinator', institutionId: 'inst_galle', preferredLanguage: 'si' })
  user('u_ruwan', 'ruwan@lighthouse.lk', { name: 'Ruwan Perera', role: 'organiser', institutionId: 'inst_galle', preferredLanguage: 'si' })
  user('u_kumaran', 'kumaran@palmyrah.lk', { name: 'Kumaran Selvarajah', role: 'coordinator', institutionId: 'inst_jaffna', preferredLanguage: 'ta' })
  user('u_priya', 'priya@palmyrah.lk', { name: 'Priya Nadarajah', role: 'organiser', institutionId: 'inst_jaffna', preferredLanguage: 'ta' })
  user('u_hasini', 'hasini@hillcountry.ac.lk', { name: 'Dr. Hasini Gunasekara', role: 'coordinator', institutionId: 'inst_kandy', preferredLanguage: 'en' })
  user('u_imran', 'imran@hillcountry.ac.lk', { name: 'Imran Farook', role: 'organiser', institutionId: 'inst_kandy', preferredLanguage: 'en' })
  user('u_ayesha', 'ayesha@sunrise.lk', { name: 'Ayesha Marikar', role: 'coordinator', institutionId: 'inst_batti', preferredLanguage: 'ta' })
  user('u_shehan', 'shehan@riverside.lk', { name: 'Shehan Mendis', role: 'coordinator', institutionId: 'inst_colombo', preferredLanguage: 'en' })

  const student = (uid, email, name, instId, lang, grade, extra = {}) =>
    user(uid, email, { name, role: 'participant', institutionId: instId, preferredLanguage: lang, grade, under18: true, ...extra })
  student('u_nimal', 'nimal@lighthouse.lk', 'Nimal Fernando', 'inst_galle', 'si', 'Grade 10')
  student('u_sanduni', 'sanduni@lighthouse.lk', 'Sanduni Wickramasinghe', 'inst_galle', 'si', 'Grade 10')
  student('u_isuru', 'isuru@lighthouse.lk', 'Isuru Bandara', 'inst_galle', 'si', 'Grade 11')
  student('u_ashley', 'ashley@lighthouse.lk', 'Ashley de Silva', 'inst_galle', 'en', 'Grade 10')
  student('u_kasun', 'kasun@lighthouse.lk', 'Kasun Silva', 'inst_galle', 'si', 'Grade 9', { approved: false, createdAt: now - DAY })
  student('u_tharshan', 'tharshan@palmyrah.lk', 'Tharshan Ravindran', 'inst_jaffna', 'ta', 'Grade 10')
  student('u_kavya', 'kavya@palmyrah.lk', 'Kavya Sivakumar', 'inst_jaffna', 'ta', 'Grade 10')
  student('u_fathima', 'fathima@palmyrah.lk', 'Fathima Nusra', 'inst_jaffna', 'ta', 'Grade 11')
  student('u_arun', 'arun@palmyrah.lk', 'Arun Mahendran', 'inst_jaffna', 'ta', 'Grade 10')
  student('u_nilani', 'nilani@palmyrah.lk', 'Nilani Yogarajah', 'inst_jaffna', 'ta', 'Grade 9', { approved: false, createdAt: now - 2 * DAY })
  const adult = (uid, email, name, instId, lang, grade) =>
    user(uid, email, { name, role: 'participant', institutionId: instId, preferredLanguage: lang, grade })
  adult('u_dinuka', 'dinuka@hillcountry.ac.lk', 'Dinuka Rathnayake', 'inst_kandy', 'si', 'Year 2')
  adult('u_janani', 'janani@hillcountry.ac.lk', 'Janani Thevarajah', 'inst_kandy', 'ta', 'Year 3')
  adult('u_zaid', 'zaid@hillcountry.ac.lk', 'Zaid Hameed', 'inst_kandy', 'en', 'Year 2')
  adult('u_mithra', 'mithra@sunrise.lk', 'Mithra Kanagaratnam', 'inst_batti', 'ta', '')
  adult('u_chamath', 'chamath@sunrise.lk', 'Chamath Herath', 'inst_batti', 'si', '')

  // ---------- Subscriptions (F17) ----------
  const mk = monthKey()
  const sub = (instId, plan, used) => {
    s.subscriptions[instId] = {
      institutionId: instId,
      plan,
      status: 'active',
      renewalDate: at(200),
      usage: { [mk]: { translated: used } },
      receipts: plan === 'pro' ? [{ id: 'RC-2026-014', plan: 'pro', amount: 60000, method: 'bank', paidAt: now - 100 * DAY }] : [],
    }
  }
  sub('inst_galle', 'free', 38)
  sub('inst_jaffna', 'free', 164)
  sub('inst_kandy', 'pro', 410)
  sub('inst_batti', 'free', 12)
  sub('inst_colombo', 'free', 0)

  // ---------- Events (F3, F4) ----------
  const ev = (id, data) => {
    s.events[id] = {
      status: 'published',
      audience: 'public',
      registrationMode: 'individual',
      autoApprove: false,
      customQuestions: [],
      schedule: [],
      tasks: [],
      challenges: [],
      results: [],
      coOrganiserIds: [],
      createdAt: now - 20 * DAY,
      ...data,
    }
    const e = s.events[id]
    e.institutionIds = [e.hostInstitutionId, ...e.coOrganiserIds]
    e.visibleTo = Array.from(new Set([...(e.visibleTo || []), ...e.institutionIds]))
  }

  ev('e_sports', {
    title: 'Inter-School Friendship Sports Meet',
    type: 'sports',
    description:
      'Palmyrah Grove College and Lighthouse Maha Vidyalaya come together for a day of athletics and team games. Students compete in mixed teams with members from both schools, so every race is won together.',
    startAt: at(16, 8, 0),
    endAt: at(16, 17, 0),
    venue: 'Duraiappah Stadium, Jaffna',
    mapUrl: 'https://maps.google.com/?q=Duraiappah+Stadium+Jaffna',
    banner: 'sunset',
    bannerEmoji: '🏃',
    limit: 120,
    deadline: at(9, 23, 59),
    audience: 'invited',
    hostInstitutionId: 'inst_jaffna',
    coOrganiserIds: ['inst_galle'],
    createdBy: 'u_priya',
    customQuestions: [
      { id: 'q1', label: 'T-shirt size', type: 'select', options: ['S', 'M', 'L', 'XL'], required: true },
      { id: 'q2', label: 'Which events would you like to enter?', type: 'text', required: false },
    ],
    schedule: [
      { time: '08:00', title: 'Welcome and march past' },
      { time: '08:45', title: '100m and 200m heats' },
      { time: '10:30', title: 'Mixed-team relay' },
      { time: '12:30', title: 'Lunch together' },
      { time: '13:30', title: 'Tug of war and team games' },
      { time: '15:30', title: 'Trilingual quiz round' },
      { time: '16:30', title: 'Prize giving' },
    ],
    accessibility: 'Wheelchair-accessible stands and toilets near Gate 2. A shaded rest area is available for spectators.',
    tasks: [
      { id: 't1', title: 'Book the stadium', institutionId: 'inst_jaffna', done: true },
      { id: 't2', title: 'Arrange four judges', institutionId: 'inst_galle', done: true },
      { id: 't3', title: 'Bus transport for the Galle team', institutionId: 'inst_galle', done: true },
      { id: 't4', title: 'First-aid team', institutionId: 'inst_galle', done: false },
      { id: 't5', title: 'Lunch for 120 (vegetarian and non-vegetarian)', institutionId: 'inst_jaffna', done: false },
      { id: 't6', title: 'Sports equipment and medals', institutionId: 'inst_jaffna', done: false },
    ],
    challenges: [
      { id: 'c1', title: 'Mixed-team relay', type: 'sports', maxPoints: 50, description: 'Every team member runs one leg.' },
      { id: 'c2', title: 'Trilingual quiz', type: 'quiz', maxPoints: 30, description: 'One round each in Sinhala, Tamil and English. Every member answers at least one round.' },
      { id: 'c3', title: 'Team cheer', type: 'cultural', maxPoints: 20, description: 'Create a cheer that uses all three languages.' },
    ],
    teamsPublished: true,
  })

  ev('e_pongal', {
    title: 'Thai Pongal Together',
    type: 'cultural',
    description:
      'Celebrate the harvest festival with us! Watch the pongal pot boil over, learn to draw a kolam and enjoy sweet pongal. Everyone from every community is welcome.',
    startAt: next(1, 15, 9),
    endAt: next(1, 15, 13),
    venue: 'Palmyrah Grove College main hall, Jaffna',
    mapUrl: 'https://maps.google.com/?q=Jaffna',
    banner: 'sunrise',
    bannerEmoji: '🍚',
    limit: 200,
    deadline: next(1, 12, 23),
    hostInstitutionId: 'inst_jaffna',
    createdBy: 'u_kumaran',
    autoApprove: true,
    volunteersNeeded: true,
    volunteerRoles: ['Cooking pongal', 'Kolam drawing', 'Welcome desk'],
    festivalId: 'pongal-2027',
    guide: {
      about: 'Thai Pongal is a harvest festival that thanks the sun and nature. Fresh rice is boiled with milk until it overflows, a sign of plenty for the year ahead.',
      wear: 'Traditional or bright clothes that are comfortable for sitting outdoors.',
      customs: 'When the pot boils over, everyone cheers "Pongalo Pongal!". Please remove shoes near the pongal area.',
      food: 'Sweet pongal with jaggery and cashew. All food is vegetarian.',
    },
    accessibility: 'Ground-floor hall with ramp access. Chairs available for elders.',
    schedule: [
      { time: '09:00', title: 'Welcome and kolam drawing' },
      { time: '10:00', title: 'Pongal cooking' },
      { time: '11:30', title: 'Music and dance' },
      { time: '12:30', title: 'Sharing sweet pongal' },
    ],
  })

  ev('e_avurudu', {
    title: 'Avurudu Games Festival',
    type: 'celebration',
    description:
      'A joint Sinhala and Tamil New Year festival with traditional games: kotta pora, tug of war, bun eating, lime and spoon, and an Avurudu kumari and kumaraya pageant. Teams are mixed across both organising groups.',
    startAt: next(4, 18, 9),
    endAt: next(4, 18, 16),
    venue: 'Lighthouse Maha Vidyalaya grounds, Galle',
    mapUrl: 'https://maps.google.com/?q=Galle',
    banner: 'festival',
    bannerEmoji: '🪔',
    limit: 300,
    deadline: next(4, 10, 23),
    hostInstitutionId: 'inst_galle',
    coOrganiserIds: ['inst_batti'],
    createdBy: 'u_dilani',
    festivalId: 'avurudu-2027',
    guide: {
      about: 'The Sinhala and Tamil New Year is a shared celebration that marks the end of the harvest season.',
      wear: 'Bright, comfortable clothes. You may get muddy in the games!',
      customs: 'Elders are greeted first. Games are played in a friendly spirit; everyone gets a sweet at the end.',
      food: 'Kiribath, kavum, kokis and aluwa. Vegetarian and halal options are labelled.',
    },
    accessibility: 'Flat grounds. Seating in the shade for spectators.',
    tasks: [
      { id: 't1', title: 'Game equipment (pillows, rope, pots)', institutionId: 'inst_galle', done: false },
      { id: 't2', title: 'Traditional sweets stall', institutionId: 'inst_batti', done: false },
      { id: 't3', title: 'Judges for the pageant', institutionId: 'inst_batti', done: false },
    ],
  })

  ev('e_quiz', {
    title: 'Trilingual Quiz Challenge',
    type: 'academic',
    description:
      'Mixed teams from three institutions answer rounds in Sinhala, Tamil and English. No team can win unless every member helps.',
    startAt: at(-35, 9, 0),
    endAt: at(-35, 13, 0),
    venue: 'Hill Country Faculty of Engineering auditorium, Kandy',
    mapUrl: 'https://maps.google.com/?q=Kandy',
    banner: 'ocean',
    bannerEmoji: '🧠',
    limit: 60,
    deadline: at(-40),
    audience: 'invited',
    hostInstitutionId: 'inst_kandy',
    coOrganiserIds: ['inst_galle', 'inst_jaffna'],
    createdBy: 'u_imran',
    status: 'completed',
    createdAt: now - 60 * DAY,
    teamsPublished: true,
    challenges: [
      { id: 'c1', title: 'Sinhala round', type: 'quiz', maxPoints: 30 },
      { id: 'c2', title: 'Tamil round', type: 'quiz', maxPoints: 30 },
      { id: 'c3', title: 'English round', type: 'quiz', maxPoints: 30 },
    ],
    results: [
      { position: 1, name: 'Team Elephants', note: '76 points' },
      { position: 2, name: 'Team Peacocks', note: '69 points' },
      { position: 3, name: 'Team Leopards', note: '61 points' },
    ],
  })

  ev('e_galle_meet', {
    title: 'Lighthouse Annual Sports Meet',
    type: 'sports',
    description: 'Our annual inter-house sports meet for all grades.',
    startAt: at(-60, 8, 0),
    endAt: at(-60, 16, 0),
    venue: 'Lighthouse Maha Vidyalaya grounds, Galle',
    banner: 'forest',
    bannerEmoji: '🏅',
    limit: 400,
    deadline: at(-66),
    audience: 'institution',
    hostInstitutionId: 'inst_galle',
    createdBy: 'u_ruwan',
    status: 'completed',
    createdAt: now - 80 * DAY,
    results: [
      { position: 1, name: 'Blue House', note: '312 points' },
      { position: 2, name: 'Gold House', note: '287 points' },
      { position: 3, name: 'Green House', note: '254 points' },
    ],
  })

  ev('e_robotics', {
    title: 'Robotics Workshop for Schools',
    type: 'workshop',
    description:
      'A hands-on workshop where school students build and program a small line-following robot in mixed groups. Instructions are given in all three languages.',
    startAt: at(30, 9, 0),
    endAt: at(30, 15, 0),
    venue: 'Hill Country Faculty of Engineering, Kandy',
    mapUrl: 'https://maps.google.com/?q=Kandy',
    banner: 'grape',
    bannerEmoji: '🤖',
    limit: 40,
    deadline: at(24, 23, 59),
    hostInstitutionId: 'inst_kandy',
    createdBy: 'u_imran',
    autoApprove: true,
    accessibility: 'Lift access to the lab on the first floor.',
    schedule: [
      { time: '09:00', title: 'Introduction to robots' },
      { time: '10:00', title: 'Build session' },
      { time: '12:30', title: 'Lunch' },
      { time: '13:30', title: 'Programming and race' },
    ],
  })

  ev('e_beach', {
    title: 'Beach Clean-up and Community Day',
    type: 'community',
    description: 'Help us clean Kallady beach, then enjoy a friendly cricket match and an evening meal together.',
    startAt: at(9, 7, 0),
    endAt: at(9, 12, 0),
    venue: 'Kallady Beach, Batticaloa',
    mapUrl: 'https://maps.google.com/?q=Kallady+Beach',
    banner: 'mint',
    bannerEmoji: '🌊',
    limit: 6,
    deadline: at(7, 23, 59),
    hostInstitutionId: 'inst_batti',
    createdBy: 'u_ayesha',
    autoApprove: true,
    volunteersNeeded: true,
    volunteerRoles: ['Collecting litter', 'Water and snacks', 'Recycling sorting'],
  })

  // ---------- Invitations (F4) ----------
  const inv = (id, eventId, from, to, status, days = -10) => {
    s.invitations[id] = { eventId, fromInstitutionId: from, toInstitutionId: to, status, createdAt: now + days * DAY }
  }
  inv('inv1', 'e_sports', 'inst_jaffna', 'inst_galle', 'accepted', -18)
  inv('inv2', 'e_quiz', 'inst_kandy', 'inst_galle', 'accepted', -55)
  inv('inv3', 'e_quiz', 'inst_kandy', 'inst_jaffna', 'accepted', -55)
  inv('inv4', 'e_avurudu', 'inst_galle', 'inst_batti', 'accepted', -8)
  inv('inv5', 'e_robotics', 'inst_kandy', 'inst_galle', 'pending', -1)

  // ---------- Registrations (F5, F12) ----------
  const instOf = (uid) => s.users[uid].institutionId
  let rc = 0
  const reg = (eventId, uid, data = {}) => {
    const id = `r${++rc}`
    s.registrations[id] = {
      eventId,
      userId: uid,
      userName: s.users[uid].name,
      institutionId: instOf(uid),
      type: 'individual',
      status: 'approved',
      answers: {},
      qr: `UE-${id}`,
      createdAt: now - 10 * DAY,
      ...data,
    }
    return id
  }
  const sportsKids = ['u_nimal', 'u_sanduni', 'u_isuru', 'u_ashley', 'u_tharshan', 'u_kavya', 'u_fathima', 'u_arun']
  sportsKids.forEach((u, i) => reg('e_sports', u, { answers: { q1: ['M', 'S', 'L', 'M', 'L', 'S', 'M', 'L'][i], q2: '100m, relay' } }))

  const quizPeople = ['u_dinuka', 'u_janani', 'u_zaid', 'u_nimal', 'u_sanduni', 'u_ashley', 'u_isuru', 'u_tharshan', 'u_kavya', 'u_fathima', 'u_arun']
  quizPeople.forEach((u) =>
    reg('e_quiz', u, {
      createdAt: now - 45 * DAY,
      checkInTime: u === 'u_isuru' ? null : at(-35, 8, 40),
      feedbackGiven: u !== 'u_isuru',
    }),
  )
  ;['u_nimal', 'u_sanduni', 'u_isuru', 'u_ashley'].forEach((u) =>
    reg('e_galle_meet', u, { createdAt: now - 70 * DAY, checkInTime: u === 'u_ashley' ? null : at(-60, 7, 50) }),
  )
  ;['u_dinuka', 'u_sanduni', 'u_mithra', 'u_tharshan'].forEach((u) => reg('e_pongal', u, { createdAt: now - 3 * DAY }))
  ;['u_mithra', 'u_chamath'].forEach((u) => reg('e_avurudu', u, { createdAt: now - 2 * DAY }))
  reg('e_avurudu', 'u_ashley', { status: 'pending', createdAt: now - DAY })
  ;['u_tharshan', 'u_sanduni', 'u_janani'].forEach((u) => reg('e_robotics', u, { createdAt: now - 4 * DAY }))
  ;['u_mithra', 'u_chamath', 'u_ashley', 'u_kavya', 'u_janani', 'u_dinuka'].forEach((u) => reg('e_beach', u, { createdAt: now - 5 * DAY }))
  reg('e_beach', 'u_zaid', { status: 'waitlist', createdAt: now - DAY })
  // Lahiru's own tickets: one upcoming (QR ticket) and one attended (certificate)
  reg('e_pongal', 'u_lahiru', { createdAt: now - 2 * DAY })
  reg('e_quiz', 'u_lahiru', { createdAt: now - 45 * DAY, checkInTime: at(-35, 8, 45), feedbackGiven: true })

  // ---------- Teams (F10, F11) ----------
  s.teams.t_s1 = { eventId: 'e_sports', name: 'Peacocks', nameIndex: 0, memberIds: ['u_nimal', 'u_tharshan', 'u_kavya', 'u_ashley'], scores: {}, createdAt: now - 6 * DAY }
  s.teams.t_s2 = { eventId: 'e_sports', name: 'Leopards', nameIndex: 2, memberIds: ['u_sanduni', 'u_fathima', 'u_isuru', 'u_arun'], scores: {}, createdAt: now - 6 * DAY }
  s.teams.t_q1 = { eventId: 'e_quiz', name: 'Peacocks', nameIndex: 0, memberIds: ['u_dinuka', 'u_nimal', 'u_kavya', 'u_fathima'], scores: { c1: 24, c2: 21, c3: 24 }, createdAt: now - 40 * DAY }
  s.teams.t_q2 = { eventId: 'e_quiz', name: 'Elephants', nameIndex: 1, memberIds: ['u_janani', 'u_sanduni', 'u_tharshan', 'u_isuru'], scores: { c1: 26, c2: 25, c3: 25 }, createdAt: now - 40 * DAY }
  s.teams.t_q3 = { eventId: 'e_quiz', name: 'Leopards', nameIndex: 2, memberIds: ['u_zaid', 'u_ashley', 'u_arun'], scores: { c1: 19, c2: 20, c3: 22 }, createdAt: now - 40 * DAY }

  // ---------- Translated messages (F8) ----------
  let mc = 0
  const msg = (chatId, eventId, uid, lang, tr, minsAgo, extra = {}) => {
    const id = `m${++mc}`
    s.messages[id] = {
      chatId,
      eventId,
      senderId: uid,
      senderName: s.users[uid].name,
      senderInstitutionId: s.users[uid].institutionId,
      originalLanguage: lang,
      text: tr[lang],
      translations: tr,
      createdAt: now - minsAgo * 60000,
      ...extra,
    }
    return id
  }
  msg('team_t_s1', 'e_sports', 'u_nimal', 'si', T(
    "Hello! I'm Nimal, from Galle. Looking forward to meeting you all!",
    'ආයුබෝවන්! මම නිමල්, ගාල්ලේ ඉඳන්. ඔයාලා හැමෝවම හමුවෙන්න ආසයි!',
    'வணக்கம்! நான் நிமல், காலியில் இருந்து. உங்கள் அனைவரையும் சந்திக்க ஆவலாக இருக்கிறேன்!',
  ), 2880)
  msg('team_t_s1', 'e_sports', 'u_tharshan', 'ta', T(
    "Hi Nimal! I'm Tharshan. Shall we practise for the relay race?",
    'ආයුබෝවන් නිමල්! මම තර්ෂන්. අපි සහාය දිවීමට පුහුණු වෙමුද?',
    'வணக்கம் நிமல்! நான் தர்ஷன். நாங்கள் அஞ்சல் ஓட்டத்துக்குப் பயிற்சி செய்யலாமா?',
  ), 2860)
  msg('team_t_s1', 'e_sports', 'u_kavya', 'ta', T(
    "I'll run the last leg. I'm fast!",
    'මම අන්තිම වටය දුවන්නම්. මම වේගයෙන් දුවනවා!',
    'நான் கடைசிச் சுற்றில் ஓடுகிறேன். நான் வேகமாக ஓடுவேன்!',
  ), 2850)
  msg('team_t_s1', 'e_sports', 'u_nimal', 'si', T(
    "Great! Let's meet at the ground at 8 on the morning of the meet.",
    'නියමයි! තරඟ දවසේ උදේ 8ට පිටියේදී හමුවෙමු.',
    'அருமை! போட்டி நாளன்று காலை 8 மணிக்கு மைதானத்தில் சந்திப்போம்.',
  ), 2830)
  msg('team_t_s1', 'e_sports', 'u_ashley', 'en', T(
    "Count me in! I'll bring water bottles for everyone.",
    'මාවත් එකතු කරගන්න! මම හැමෝටම වතුර බෝතල් ගේන්නම්.',
    'என்னையும் சேர்த்துக் கொள்ளுங்கள்! எல்லோருக்கும் தண்ணீர்ப் போத்தல்கள் கொண்டு வருகிறேன்.',
  ), 2800)

  msg('team_t_s2', 'e_sports', 'u_fathima', 'ta', T(
    'Hello team! What should our team cheer be?',
    'ආයුබෝවන් කණ්ඩායම! අපේ කණ්ඩායම් සටන් පාඨය මොකක්ද වෙන්න ඕනේ?',
    'வணக்கம் அணியினரே! நம் அணியின் உற்சாக முழக்கம் என்னவாக இருக்க வேண்டும்?',
  ), 1500)
  msg('team_t_s2', 'e_sports', 'u_sanduni', 'si', T(
    "Let's use one word from each language!",
    'අපි හැම භාෂාවකින්ම එක වචනය බැගින් ගමු!',
    'ஒவ்வொரு மொழியிலிருந்தும் ஒரு சொல்லைப் பயன்படுத்துவோம்!',
  ), 1490)

  msg('org_e_sports', 'e_sports', 'u_priya', 'ta', T(
    'Hello! The stadium has been booked for the meet.',
    'ආයුබෝවන්! තරඟය සඳහා ක්‍රීඩාංගණය වෙන් කර ඇත.',
    'வணக்கம்! போட்டிக்காக மைதானம் பதிவு செய்யப்பட்டுள்ளது.',
  ), 8000)
  msg('org_e_sports', 'e_sports', 'u_ruwan', 'si', T(
    'Thank you! We will bring four judges and a first-aid team.',
    'ස්තූතියි! අපි විනිසුරුවන් හතර දෙනෙක් සහ ප්‍රථමාධාර කණ්ඩායමක් රැගෙන එන්නම්.',
    'நன்றி! நாங்கள் நான்கு நடுவர்களையும் ஒரு முதலுதவிக் குழுவையும் அழைத்து வருவோம்.',
  ), 7900)
  msg('org_e_sports', 'e_sports', 'u_kumaran', 'ta', T(
    'Excellent. We will arrange lunch. There will be vegetarian food too.',
    'විශිෂ්ටයි. දිවා ආහාරය අපි සංවිධානය කරන්නම්. නිර්මාංශ ආහාරද තිබෙනවා.',
    'சிறப்பு. மதிய உணவை நாங்கள் ஏற்பாடு செய்கிறோம். சைவ உணவும் இருக்கும்.',
  ), 7800)
  msg('org_e_sports', 'e_sports', 'u_dilani', 'si', T(
    'Our team will arrive in Jaffna the day before the meet.',
    'අපේ කණ්ඩායම තරඟයට පෙර දින යාපනයට පැමිණෙනවා.',
    'எங்கள் அணி போட்டிக்கு முந்தைய நாள் யாழ்ப்பாணத்துக்கு வந்து சேரும்.',
  ), 7700)

  msg('event_e_sports', 'e_sports', 'u_priya', 'ta', T(
    'Welcome everyone! Ask your questions about the sports meet here.',
    'සැමට සාදරයෙන් පිළිගනිමු! ක්‍රීඩා උත්සවය ගැන ඔබේ ප්‍රශ්න මෙහි අසන්න.',
    'அனைவரையும் வரவேற்கிறோம்! விளையாட்டுப் போட்டி பற்றிய உங்கள் கேள்விகளை இங்கே கேளுங்கள்.',
  ), 6000)
  msg('event_e_sports', 'e_sports', 'u_sanduni', 'si', T(
    'Can we bring our own spikes for the races?',
    'තරඟ සඳහා අපේම ස්පයික්ස් සපත්තු ගේන්න පුළුවන්ද?',
    'ஓட்டப் போட்டிகளுக்கு எங்கள் சொந்த ஸ்பைக் காலணிகளைக் கொண்டு வரலாமா?',
  ), 3000)
  const badMsg = msg('event_e_sports', 'e_sports', 'u_arun', 'ta', T(
    'Your team is useless, you will lose for sure.',
    'ඔයාලගේ කණ්ඩායම වැඩක් නැහැ, ඔයාලා අනිවාර්යයෙන්ම පරදිනවා.',
    'உங்கள் அணி பயனற்றது, நீங்கள் நிச்சயமாகத் தோற்பீர்கள்.',
  ), 900, { reportedBy: ['u_kavya'] })

  msg('team_t_q2', 'e_quiz', 'u_janani', 'ta', T(
    'Well done team! We won!',
    'හොඳයි කණ්ඩායම! අපි දිනුවා!',
    'நன்றாகச் செய்தீர்கள் அணியினரே! நாங்கள் வென்றோம்!',
  ), 35 * 1440 - 300)
  msg('team_t_q2', 'e_quiz', 'u_sanduni', 'si', T(
    'Thank you everyone. Let us join the next event together too!',
    'හැමෝටම ස්තූතියි. ඊළඟ උත්සවයටත් අපි එකට එකතු වෙමු!',
    'அனைவருக்கும் நன்றி. அடுத்த நிகழ்வுக்கும் நாம் ஒன்றாகச் சேர்வோம்!',
  ), 35 * 1440 - 310)

  // ---------- Reports (F16) ----------
  s.reports.rep1 = {
    type: 'message',
    messageId: badMsg,
    chatId: 'event_e_sports',
    eventId: 'e_sports',
    targetUserId: 'u_arun',
    reporterId: 'u_kavya',
    reason: 'Unkind or bullying message',
    status: 'open',
    createdAt: now - 850 * 60000,
  }

  // ---------- Announcements (F6) ----------
  const ann = (id, eventId, uid, tr, daysAgo, pinned = false) => {
    s.announcements[id] = {
      eventId,
      createdBy: uid,
      authorName: s.users[uid].name,
      originalLanguage: 'en',
      text: tr.en,
      translations: tr,
      pinned,
      createdAt: now - daysAgo * DAY,
    }
  }
  ann('a1', 'e_sports', 'u_priya', T(
    'Registration closes soon. Each student can enter up to three events.',
    'ලියාපදිංචිය ඉක්මනින් අවසන් වේ. සෑම සිසුවෙකුටම ඉසව් තුනක් දක්වා ඇතුළත් විය හැක.',
    'பதிவு விரைவில் முடிவடைகிறது. ஒவ்வொரு மாணவரும் மூன்று போட்டிகள் வரை பங்கேற்கலாம்.',
  ), 7, true)
  ann('a2', 'e_sports', 'u_ruwan', T(
    'Mixed teams have been published! Check your team and say hello in your team chat.',
    'මිශ්‍ර කණ්ඩායම් ප්‍රකාශයට පත් කර ඇත! ඔබේ කණ්ඩායම බලා කණ්ඩායම් චැට් එකේ ආයුබෝවන් කියන්න.',
    'கலப்பு அணிகள் வெளியிடப்பட்டுள்ளன! உங்கள் அணியைப் பார்த்து அணி அரட்டையில் வணக்கம் சொல்லுங்கள்.',
  ), 6)
  ann('a3', 'e_quiz', 'u_imran', T(
    'Results are published. Congratulations to Team Elephants, and thank you to every team!',
    'ප්‍රතිඵල ප්‍රකාශයට පත් කර ඇත. අලි කණ්ඩායමට සුබ පැතුම්, සහ සියලු කණ්ඩායම්වලට ස්තූතියි!',
    'முடிவுகள் வெளியிடப்பட்டுள்ளன. யானைகள் அணிக்கு வாழ்த்துக்கள், அனைத்து அணிகளுக்கும் நன்றி!',
  ), 34, true)
  ann('a4', 'e_pongal', 'u_kumaran', T(
    'We need volunteers for kolam drawing and the welcome desk. Sign up on the event page!',
    'කෝලම් ඇඳීමට සහ පිළිගැනීමේ මේසයට ස්වේච්ඡා සේවකයින් අවශ්‍යයි. උත්සව පිටුවෙන් ලියාපදිංචි වන්න!',
    'கோலம் போடவும் வரவேற்பு மேசைக்கும் தொண்டர்கள் தேவை. நிகழ்வுப் பக்கத்தில் பதிவு செய்யுங்கள்!',
  ), 2, true)

  // ---------- Feedback (F14) — anonymous, no user ids ----------
  const fb = [
    [true, 5, true], [true, 4, true], [true, 5, true], [true, 4, true], [false, 3, true],
    [true, 4, true], [true, 5, true], [true, 4, false], [true, 3, true], [false, 4, true],
  ]
  fb.forEach(([met, ease, again], i) => {
    s.feedback[`f${i}`] = { eventId: 'e_quiz', answers: { met, ease, again }, createdAt: now - 34 * DAY }
  })
  s.feedback.f10 = { eventId: 'e_galle_meet', answers: { met: false, ease: 5, again: true }, createdAt: now - 59 * DAY }

  // ---------- Volunteers (F7) ----------
  s.volunteers.v1 = { eventId: 'e_pongal', userId: 'u_janani', userName: 'Janani Thevarajah', institutionId: 'inst_kandy', role: 'Kolam drawing', createdAt: now - DAY }
  s.volunteers.v2 = { eventId: 'e_pongal', userId: 'u_sanduni', userName: 'Sanduni Wickramasinghe', institutionId: 'inst_galle', role: 'Cooking pongal', createdAt: now - DAY }
  s.volunteers.v3 = { eventId: 'e_beach', userId: 'u_chamath', userName: 'Chamath Herath', institutionId: 'inst_batti', role: 'Recycling sorting', createdAt: now - DAY }

  // ---------- Notifications (F6) ----------
  let nc = 0
  const note = (userId, kind, title, body, link, hoursAgo, read = false) => {
    s.notifications[`n${++nc}`] = { userId, kind, title, body, link, read, createdAt: now - hoursAgo * 3600000 }
  }
  note('u_nimal', 'team', T('You are in Team Peacocks', 'ඔබ මොණර කණ්ඩායමේ', 'நீங்கள் மயில்கள் அணியில் உள்ளீர்கள்'), T('Inter-School Friendship Sports Meet', 'අන්තර් පාසල් මිත්‍රත්ව ක්‍රීඩා උත්සවය', 'பாடசாலைகளுக்கிடையிலான நட்பு விளையாட்டுப் போட்டி'), '/events/e_sports?tab=teams', 140)
  note('u_nimal', 'announcement', T('New announcement', 'නව නිවේදනයක්', 'புதிய அறிவிப்பு'), T('Mixed teams have been published!', 'මිශ්‍ර කණ්ඩායම් ප්‍රකාශයට පත් කර ඇත!', 'கலப்பு அணிகள் வெளியிடப்பட்டுள்ளன!'), '/events/e_sports?tab=announcements', 143)
  note('u_lahiru', 'invitation', T('New joint-event invitation', 'නව ඒකාබද්ධ උත්සව ආරාධනාවක්', 'புதிய கூட்டு நிகழ்வு அழைப்பு'), T('Hill Country Faculty of Engineering invited you to co-organise "Robotics Workshop for Schools"', 'Hill Country Faculty of Engineering ඔබට "Robotics Workshop for Schools" සම-සංවිධානය කිරීමට ආරාධනා කළේය', 'Hill Country Faculty of Engineering "Robotics Workshop for Schools" நிகழ்வை இணைந்து ஏற்பாடு செய்ய உங்களை அழைத்துள்ளது'), '/manage?tab=invitations', 20)
  note('u_lahiru', 'approval', T('Student waiting for approval', 'අනුමැතිය බලාපොරොත්තුවෙන් සිසුවෙක්', 'அனுமதிக்காகக் காத்திருக்கும் மாணவர்'), T('Kasun Silva joined with your invite code', 'Kasun Silva ඔබේ ආරාධනා කේතයෙන් එක්විය', 'Kasun Silva உங்கள் அழைப்புக் குறியீட்டுடன் இணைந்தார்'), '/manage?tab=members', 24)
  note('u_tharshan', 'team', T('You are in Team Peacocks', 'ඔබ මොණර කණ්ඩායමේ', 'நீங்கள் மயில்கள் அணியில் உள்ளீர்கள்'), T('Inter-School Friendship Sports Meet', 'අන්තර් පාසල් මිත්‍රත්ව ක්‍රීඩා උත්සවය', 'பாடசாலைகளுக்கிடையிலான நட்பு விளையாட்டுப் போட்டி'), '/events/e_sports?tab=teams', 140)

  // ---------- Platform notices, admin log, plan requests (F16, F17) ----------
  s.notices.p1 = {
    text: 'Welcome to the UnityEvents pilot! Please report any problems to the university ICT centre.',
    translations: T(
      'Welcome to the UnityEvents pilot! Please report any problems to the university ICT centre.',
      'UnityEvents නියමු ව්‍යාපෘතියට සාදරයෙන් පිළිගනිමු! කිසියම් ගැටලුවක් ඇත්නම් විශ්වවිද්‍යාල ICT මධ්‍යස්ථානයට දන්වන්න.',
      'UnityEvents முன்னோட்டத் திட்டத்துக்கு வரவேற்கிறோம்! ஏதேனும் சிக்கல் இருந்தால் பல்கலைக்கழக ICT நிலையத்துக்குத் தெரிவியுங்கள்.',
    ),
    active: true,
    createdAt: now - 5 * DAY,
  }
  const log = (id, action, details, daysAgo) => {
    s.adminLogs[id] = { action, details, adminId: 'u_admin', adminName: 'Nadeesha Gunawardena', createdAt: now - daysAgo * DAY }
  }
  log('l1', 'institution.approve', 'Approved Palmyrah Grove College', 110)
  log('l2', 'institution.approve', 'Approved Lighthouse Maha Vidyalaya', 110)
  log('l3', 'institution.approve', 'Approved Hill Country Faculty of Engineering', 105)
  log('l4', 'plan.change', 'Hill Country Faculty of Engineering moved to Pro (receipt RC-2026-014)', 100)
  log('l5', 'institution.approve', 'Approved Sunrise Youth Club', 60)
  log('l6', 'notice.post', 'Posted platform notice: Welcome to the UnityEvents pilot', 5)

  s.planRequests.pr1 = {
    institutionId: 'inst_jaffna',
    fromPlan: 'free',
    toPlan: 'starter',
    method: 'bank',
    reference: 'BOC-TRX-88213',
    requestedBy: 'u_kumaran',
    status: 'pending',
    createdAt: now - 1 * DAY,
  }

  return s
}
