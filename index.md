# Josh Wright

> Josh Wright is a game developer finishing a B.S. in Computer Science at Arizona State University in May 2027. His jam games have placed #9 of 2,253 in the Brackeys Game Jam and 2nd at the AZ Game Cup, and he is expanding his roguelike AtOMoC SHeLiS into a Steam release. At Pixel Pirate Studio he builds animation tools for Maya, Blender, Unreal Engine and Cinema 4D and made the markerless motion capture pipeline 2.8x faster at the same accuracy.

Looking for: New grad game developer roles starting May 2027 at game and animation studios, in gameplay programming, technical animation, animation tools and AI for games.

Email: joshwright0322@gmail.com
Location: Tempe, Arizona
YouTube: https://www.youtube.com/@JoshWright_Dev
Twitter: https://x.com/joshwright_dev
Instagram: https://www.instagram.com/joshwrightisoninsta/
GitHub: https://github.com/JoshWright22
LinkedIn: https://www.linkedin.com/in/joshua-wright-a94143338/

## About

Hey, I'm Josh. I'm a game developer graduating from Arizona State University in May 2027 with a B.S. in Computer Science. I make games, mostly with a team on a jam deadline. Trust No One placed #9 out of 2,253 entries in the Brackeys Game Jam, and my team took 2nd at the AZ Game Cup with the highest scored pitch. Right now I'm turning my solo roguelike AtOMoC SHeLiS into a Steam release. At my internship at UNOMi I build animation tools for Maya, Blender and Unreal, and I made our markerless motion capture 2.8x faster at the same accuracy. I also keyframe animation by hand and train AI agents to play games, like the PPO bot I trained by self-play on my own CUDA Battlecode simulator. If you're hiring or want to make a game together, reach out!

## Skills

- AI / ML Engineering: PyTorch, CUDA, Python, Reinforcement Learning (PPO, Self-Play), Model Fine-Tuning, Computer Vision, Time-Series Forecasting, LLM Evaluation, AI Agents (MCP), Azure GPU Hosting, C++
- Animation Tools: Python, Plugin Development, Maya, Blender, Cinema 4D, Unreal Engine, Keyframe Animation
- Gameplay Systems: C#, Unity, Godot, Unreal Engine, Procedural Generation, Multiplayer Networking
- Software Engineering: C++, TypeScript, React, Docker, Microsoft Azure, AWS, Git, CI, Team Leadership, Agile Sprints

## Work

### UNOMi

2.8x faster motion capture, same accuracy. Software Engineering Internship, August 2026 - Present.

I'm a software engineering intern at Pixel Pirate Studio, a two-time Emmy-nominated animation studio in Los Angeles. The studio makes UNOMi, which uses machine learning to generate 3D character animation. I work on the markerless motion capture coming in UNOMi 3D, which turns camera footage of a performer into animation. I benchmarked 6 markerless motion capture pipelines on real clips and picked the best one. Then I made it 2.8x faster at the same accuracy, which cut its estimated cloud GPU cost per video minute by 64%. I fine-tune the vision-to-motion models, which I host on Microsoft Azure. I also merged the 4 UNOMi plugins for Maya, Blender, Unreal Engine and Cinema 4D into one repo with CI. The internship runs through May 2027.

Skills: Computer Vision, Motion Capture, Model Fine-Tuning, Benchmarking, GPU Optimization, Microsoft Azure, Python, CI, Animation Tools
Page: https://joshwright22.github.io/projects/unomi/
Link: https://getunomi.com/3d-lip-sync/

### Trust No One

Placed #9 of 2,253 games. Game Development, August 2026.

I recruited a team of six for the Brackeys Game Jam 2026.2 and we shipped this Unity game in one week. I led design and decided what made the cut. I also designed the core combat, programmed the party members and their upgrade systems in C#, drew some of the items and built the game's promo website. It placed #9 out of 2,253 entries and was the 14th most popular, and Brackeys mentioned it in their jam video.

Skills: Team Leadership, Project Planning, C#, Unity, Gameplay Programming, Systems Design
Page: https://joshwright22.github.io/projects/trust-no-one/
Link: https://hozer347.itch.io/trust-no-one

### There's No Place Like 127.0.0.1

Highest scored pitch at the AZ Game Cup. Game Development, September 2026.

I created and led the six person team that represented ASU at the AZ Game Cup 2026, directed the project, and gave the pitch that judges scored highest. We took 2nd place and $150 per team member, and this is an expanded version of what we built. I scoped the work so six people could actually finish in 48 hours, and I programmed the procedural generation that lays out a new set of upgrade floors every run.

Skills: Team Leadership, Project Planning, Pitching & Presenting, C#, Unity, Procedural Generation
Page: https://joshwright22.github.io/projects/theres-no-place-like-127-0-0-1/
Link: https://joshwright.itch.io/theres-no-place-like-127001

### nanoTSFM Forecasting

Holds the nanoTSFM world record. Time-Series Forecasting, November 2026.

I worked on a team to train two models for the open nanoTSFM leaderboard. The first set record 4 at 0.5811 CRPS on GIFT-Eval's 97 unseen tasks, and the second set record 6 at 0.5325, the current world record and 16% lower error than the 0.632 record we started from. The plot is a forecast from my earlier five-model version. It shows the next 48 hours of a GIFT-Eval electricity series, with its quantile bands, against what actually happened.

Skills: PyTorch, Python, Time-Series Forecasting, Model Training, Evaluation
Page: https://joshwright22.github.io/projects/nanotsfm-forecasting/
Link: https://abel-ai-lab.github.io/nanoTSFM/

### Cambridge Battlecode 2026

Mined 110,000 ladder matches, trained on 6M turns. Reinforcement Learning, October 2026.

I wrote a CUDA game simulator for Cambridge Battlecode 2026 and trained a recurrent PPO reinforcement learning agent on it by self-play. I also built a data pipeline over the 110,000 matches on the public ladder that pulls out the 20,000 strongest replays in 15 minutes, and trained GPU decision-tree models on 6 million game turns to drive the bot's choices. The clip is my submitted bot (blue) winning a local match 1,044 gems to 216, in the official visualiser.

Skills: CUDA, C++, Python, Reinforcement Learning, PPO, Self-Play, GPU Simulation, Data Pipelines, Decision Trees
Page: https://joshwright22.github.io/projects/cambridge-battlecode-2026/
Link: https://2026a.battlecode.co.uk/

### FIREFIGHTER

Lets AI agents share one PC without crashing it. AI Developer Tools, November 2026.

I built FIREFIGHTER so several AI agents can share the GPU, CPU and RAM of one computer without crashing each other, and the person using the PC always comes first. Agents hand it their heavy jobs, which wait in one line and start when they fit, judged by what the agent asked for and what the same command used before. Part of the machine is always kept free for you, and when you start typing, open a game or join a call, that share grows and the jobs pause or save their progress, then continue when you are done. Claude Code, Codex, Gemini CLI, Cursor and other agents queue jobs through its MCP server on Windows, macOS and Linux.

Skills: Go, MCP, Job Scheduling, GPU Resource Management
Page: https://joshwright22.github.io/projects/firefighter/
Link: https://github.com/JoshWright22/FIREFIGHTER

### AtOMoC SHeLiS

Placed #12 of 150 games. Game Development, August 2026.

I designed and built this chemistry themed roguelike auto battler solo, where you buy elements each round and connect them into a growing molecule that fights for you. I made it for the Club Club Jam Jam, which I also helped organize and run, and it placed #12 out of 150 entries. Since the jam I have been turning playtest feedback into a roadmap and expanding it into a Steam release covering all 118 elements.

Skills: Godot, GDScript, Systems Design, Procedural Generation, Roadmapping, Playtesting & Iteration
Page: https://joshwright22.github.io/projects/atomoc-shelis/
Link: https://joshwright.itch.io/atomoc-shelis

### Gob Spin

Placed #140 of 3,498 games. Game Development, June 2026.

I led a small team through this one week build, a physics based action game where you play as a goblin who spins. I directed the design, split the work across the team, and implemented core systems alongside them. We placed #140 out of 3,498 entries in The Very Serious Juniper Dev Game Jam.

Skills: Team Leadership, C#, Unity, Physics Systems, Gameplay Programming, Game Design
Page: https://joshwright22.github.io/projects/gob-spin/
Link: https://hozer347.itch.io/gobspin

### Automated Math Research

Optimizing compute for scientific breakthroughs. Theoretical Computer Science, November 2026.

I built a research loop that uses AI to work on open problems in theoretical computer science and learning theory. Every result is cross-referenced by multiple AI agents, and every proof is checked in Lean 4. The first result is about finding a plurality ball, or showing there is none, by asking whether two balls are the same color. For 2 to 7 balls in three colors, the exact worst-case number of comparisons is ⌊5n/3⌋ − 2, which closes the gap Aigner, De Marco and Montangero left open for those sizes. The repo includes the Lean files and the code to rerun the checks.

Skills: Lean 4, Formal Verification, Comparison Algorithms, AI Research
Page: https://joshwright22.github.io/projects/tcs-conjectures/
Link: https://github.com/JoshWright22/tcs-conjectures

### Game Dev Club Club

Created a club across 104 universities. Web Development, 2026.

I helped create Game Dev Club Club, a network of student developers from 104 university clubs, and I help run its events by planning what each one covers and coordinating organizers across schools. On the website I worked between the design and engineering teams and built the Contact Us page in React, an interactive solar system where the sun opens a message form and each orbiting planet links to a platform.

Skills: React, JavaScript, HTML/CSS, Cross-Functional Collaboration, Team Leadership, UI/UX Design
Page: https://joshwright22.github.io/projects/game-dev-club-club/
Link: https://gamedevclubclub.com/

### 3D Animation Reel

TV quality animation. 3D Animation, September 2025.

Every shot in this reel is hand keyframed on existing rigs. I made them to practice the 12 principles of animation, mostly posing, timing and weight. Doing this by hand is why I care how animation tools feel to use.

Skills: 3D Animation, Keyframe Animation, Character Animation, Maya, Acting, 12 Principles of Animation
Page: https://joshwright22.github.io/projects/3d-animation-reel/
Link: https://vimeo.com/1035906176
