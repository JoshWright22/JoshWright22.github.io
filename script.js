// Data for tools/build-agent-pages.mjs. Only the generated HTML goes to the browser.
const content = {
    lead: "I'm Josh Wright. I study computer science at Arizona State University and graduate in May 2027.",
    looking: "I'm looking for AI engineering roles in model evaluation, red teaming and robotics.",
    evaluation: "I review code written by language models for DataAnnotation. I look for bugs and cases where the answer sounds right but the code doesn't work.",
    robotics: "I'm working on humanoid motion tracking and testing robot controllers.",
    safety: "I want to work on AI safety. I'm interested in red teaming and figuring out when an agent does something it shouldn't.",
    links: [
        { text: 'YouTube', url: 'https://www.youtube.com/@JoshWright_Dev' },
        { text: 'Twitter', url: 'https://x.com/joshwright_dev' },
        { text: 'Instagram', url: 'https://www.instagram.com/joshwrightisoninsta/' },
        { text: 'GitHub', url: 'https://github.com/JoshWright22' },
        { text: 'LinkedIn', url: 'https://www.linkedin.com/in/joshua-wright-a94143338/' }
    ],
    stack: [
        { title: 'Machine learning', tools: ['PyTorch', 'Computer vision', 'LLM evaluation', 'Reinforcement learning', 'Forecasting'] },
        { title: 'Systems', tools: ['Python', 'CUDA', 'C++', 'Go', 'MCP', 'Docker', 'Azure', 'Google Cloud'] },
        { title: 'Games and animation', tools: ['Unity', 'Godot', 'C#', 'Maya', 'Blender', 'Unreal Engine'] }
    ],
    projects: [
        {
            motif: '/assets/motion.svg', title: 'UNOMi', result: '2.8x faster motion capture at the same accuracy',
            category: 'Computer vision',
            date: 'Since August 2026',
            desc: "For my ASU capstone I work on UNOMi at Pixel Pirate Studio. I tested how well the motion capture software could turn real footage into 3D animation and picked the version our team uses. I made it 2.8x faster at the same accuracy. That cut the estimated GPU cost per minute of video by 64%.",
            summary: "I tested motion capture on real footage and made it 2.8x faster at the same accuracy.",
            expertise: ['Computer Vision', 'Motion Capture', 'Model Fine-Tuning', 'Benchmarking', 'GPU Optimization', 'Microsoft Azure', 'Python', 'CI', 'Animation Tools'],
            img: './assets/unomi-tracking.webm',
            link: 'https://getunomi.com/3d-lip-sync/'
        },
        {
            motif: '/assets/signal.svg', title: 'nanoTSFM Forecasting', result: 'Two leaderboard records on nanoTSFM',
            category: 'Model evaluation',
            date: 'November 2026',
            desc: "A teammate and I set records 4 and 6 on the nanoTSFM leaderboard. The first scored 0.5811 CRPS on 97 unseen GIFT-Eval tasks. For record 6 I trained a single transformer with 13 million parameters in PyTorch. It scored 0.5325. A lower score means a better forecast.",
            summary: "A teammate and I set two forecasting records on the nanoTSFM leaderboard.",
            expertise: ['PyTorch', 'Python', 'Time-Series Forecasting', 'Model Training', 'Evaluation'],
            link: 'https://abel-ai-lab.github.io/nanoTSFM/',
            // GIFT-Eval electricity/H, series MT_214: the last 5 days of context, then the 48 held-out
            // hours. q10..q90 are the trained ensemble's quantile forecasts for those hours.
            forecast: {
                label: 'GIFT-Eval electricity, hourly',
                history: [623, 580, 571, 577, 665, 681, 649, 644, 570, 608, 603, 598, 568, 572, 602, 623, 619, 628, 646, 650, 644, 652, 619, 667, 832, 829, 798, 643, 705, 883, 1005, 1097, 1345, 1606, 1661, 1642, 1638, 1610, 1574, 1566, 1653, 1751, 1841, 1760, 1701, 1648, 1572, 1487, 909, 747, 724, 589, 638, 811, 986, 1036, 1358, 1695, 1736, 1678, 1638, 1624, 1617, 1629, 1672, 1773, 1787, 1757, 1698, 1661, 1539, 1078, 717, 697, 624, 631, 697, 899, 1046, 1134, 1400, 1683, 1721, 1731, 1617, 1591, 1632, 1654, 1672, 1755, 1735, 1680, 1686, 1624, 1264, 828, 664, 624, 579, 606, 683, 863, 965, 1064, 1326, 1607, 1604, 1622, 1582, 1565, 1546, 1631, 1656, 1717, 1782, 1752, 1717, 1615, 1462, 1132],
                actual: [770, 753, 713, 586, 633, 817, 1003, 1059, 1334, 1661, 1628, 1645, 1604, 1663, 1662, 1640, 1618, 1714, 1791, 1720, 1724, 1634, 1505, 1034, 701, 656, 653, 656, 737, 913, 1024, 1127, 1314, 1587, 1670, 1677, 1684, 1637, 1632, 1629, 1644, 1605, 1488, 937, 659, 636, 626, 637],
                q10: [706, 585, 582, 556, 634, 794, 896, 1038, 1248, 1432, 1532, 1557, 1551, 1523, 1516, 1563, 1604, 1660, 1677, 1673, 1622, 1521, 1355, 1091, 754, 574, 570, 555, 601, 747, 865, 971, 1215, 1405, 1494, 1524, 1502, 1454, 1453, 1478, 1516, 1543, 1533, 1485, 1422, 1351, 1184, 942],
                q30: [761, 621, 606, 598, 658, 825, 940, 1068, 1312, 1542, 1632, 1617, 1593, 1568, 1563, 1598, 1654, 1719, 1749, 1712, 1673, 1633, 1454, 1150, 783, 608, 596, 582, 637, 811, 927, 1037, 1337, 1548, 1621, 1619, 1599, 1572, 1550, 1592, 1626, 1657, 1656, 1602, 1538, 1480, 1319, 1028],
                q50: [789, 647, 628, 611, 681, 855, 978, 1090, 1347, 1585, 1662, 1640, 1621, 1594, 1593, 1629, 1677, 1747, 1775, 1731, 1695, 1651, 1501, 1174, 811, 639, 621, 601, 653, 838, 972, 1077, 1391, 1649, 1697, 1684, 1666, 1621, 1604, 1633, 1688, 1726, 1729, 1650, 1595, 1549, 1389, 1095],
                q70: [809, 660, 652, 625, 693, 887, 1016, 1118, 1370, 1630, 1701, 1676, 1640, 1626, 1630, 1672, 1702, 1774, 1811, 1755, 1723, 1701, 1537, 1200, 844, 666, 635, 623, 672, 889, 1022, 1125, 1460, 1714, 1767, 1745, 1728, 1684, 1673, 1683, 1742, 1805, 1779, 1698, 1636, 1619, 1444, 1136],
                q90: [852, 705, 682, 662, 731, 950, 1081, 1196, 1435, 1692, 1774, 1741, 1697, 1698, 1701, 1727, 1765, 1841, 1867, 1794, 1745, 1727, 1583, 1269, 909, 712, 686, 670, 739, 960, 1106, 1201, 1597, 1845, 1922, 1841, 1826, 1806, 1811, 1831, 1898, 1936, 1925, 1831, 1760, 1728, 1551, 1253]
            }
        },
        {
            motif: '/assets/scheduler.svg', title: 'FIREFIGHTER', result: 'Sharing a computer with AI agents',
            category: 'Agent tools',
            date: 'November 2026',
            desc: "I built FIREFIGHTER so I could use my computer while several AI agents run jobs on it. It looks at how much GPU, CPU and RAM the same command used before and starts each job when it fits. If I start a game or join a call it pauses jobs or saves their progress. They pick up where they left off when I'm done.",
            summary: "I built a scheduler that pauses AI jobs when I need my computer back.",
            expertise: ['Go', 'MCP', 'Job Scheduling', 'GPU Resource Management'],
            link: 'https://github.com/JoshWright22/FIREFIGHTER',
            linkText: 'View repository'
        },
        {
            motif: '/assets/bot.svg', title: 'Cambridge Battlecode 2026', result: 'Training a game bot through self-play',
            category: 'Reinforcement learning',
            date: 'October 2026',
            desc: "I wrote the game rules in CUDA so I could run matches in parallel on one GPU. I trained a recurrent PPO agent by having it play against itself. I also trained decision trees on 6 million turns from 110,000 ranked matches. My bot is blue in the clip.",
            summary: "I wrote a CUDA simulator and trained a bot by having it play against itself.",
            expertise: ['CUDA', 'C++', 'Python', 'Reinforcement Learning', 'PPO', 'Self-Play', 'GPU Simulation', 'Data Pipelines', 'Decision Trees'],
            link: 'https://2026a.battlecode.co.uk/', linkText: 'View competition',
            img: './assets/battlecode.webm'
        },
        {
            title: 'Trust No One', result: '9th out of 2,253 games',
            category: 'Game development',
            date: 'August 2026',
            desc: "I put together a team of six for the Brackeys Game Jam. We made Trust No One in Unity in a week. I designed the combat and programmed the party members and upgrades in C#.",
            expertise: ['Team Leadership', 'Project Planning', 'C#', 'Unity', 'Gameplay Programming', 'Systems Design'],
            img: './assets/trust-no-one.webm',
            link: 'https://hozer347.itch.io/trust-no-one'
        },
        {
            title: 'There\'s No Place Like 127.0.0.1', result: '2nd place at the AZ Game Cup',
            category: 'Game development',
            date: 'September 2026',
            desc: "I led the team that represented ASU at the AZ Game Cup. I programmed the procedural level generation so the upgrade floors change every run. The judges gave our pitch the highest score.",
            expertise: ['Team Leadership', 'Project Planning', 'Pitching & Presenting', 'C#', 'Unity', 'Procedural Generation'],
            img: './assets/codee.webm',
            fit: 'contain',
            link: 'https://joshwright.itch.io/theres-no-place-like-127001'
        },
        {
            title: 'AtOMoC SHeLiS', result: '12th out of 150 games',
            category: 'Game development',
            date: 'August 2026',
            desc: "I made this game by myself for the Club Club Jam Jam. Each round you buy elements and connect them to make a molecule that fights for you.",
            expertise: ['Godot', 'GDScript', 'Systems Design', 'Procedural Generation', 'Roadmapping', 'Playtesting & Iteration'],
            img: './assets/atomoc-shelis.webm',
            link: 'https://joshwright.itch.io/atomoc-shelis'
        },
        {
            title: 'Gob Spin', result: '140th out of 3,498 games',
            category: 'Game development',
            date: 'June 2026',
            desc: "You play as a goblin who spins. I led a small team and helped program the game in Unity for The Very Serious Juniper Dev Game Jam.",
            expertise: ['Team Leadership', 'C#', 'Unity', 'Physics Systems', 'Gameplay Programming', 'Game Design'],
            img: './assets/gobspin.webm',
            link: 'https://hozer347.itch.io/gobspin'
        },
        {
            title: 'Slush Rush', result: '69th out of 434 games',
            category: 'Game development',
            date: 'June 2026',
            desc: "I led a small team for the summer Comfy Jam. I designed and programmed the main mechanics in Godot. We had a week to finish the game.",
            expertise: ['Team Leadership', 'Project Planning', 'Python', 'Godot', 'Gameplay Programming', 'Systems Design'],
            img: './assets/slush-rush.webm',
            link: 'https://joshwright.itch.io/slush-rush'
        },
        {
            title: 'Game Dev Club Club', result: 'A network of 104 university clubs',
            category: 'Web development',
            date: '2026',
            desc: "I helped start Game Dev Club Club and plan events with the other organizers. I built the contact page in React. Each planet links to a different platform and the sun opens a message form.",
            expertise: ['React', 'JavaScript', 'HTML/CSS', 'Cross-Functional Collaboration', 'Team Leadership', 'UI/UX Design'],
            img: './assets/gdcc-map.webm',
            link: 'https://gamedevclubclub.com/'
        },
        {
            title: '3D Animation Reel', result: 'Animation by hand',
            category: '3D animation',
            date: 'September 2025',
            desc: "I keyframed each shot by hand on existing rigs. I made the reel to practice posing, timing and weight.",
            expertise: ['3D Animation', 'Keyframe Animation', 'Character Animation', 'Maya', 'Acting', '12 Principles of Animation'],
            img: './assets/animation.webm',
            link: 'https://vimeo.com/1035906176'
        }
    ]
};

module.exports = content;
