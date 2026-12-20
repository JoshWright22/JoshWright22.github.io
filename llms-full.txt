# Josh Wright

> Josh Wright. AI, Robots, Games and Art. Computer science at Arizona State University, graduating May 2027.

AI, Robots, Games and Art

[Email Josh](mailto:joshwright0322@gmail.com) / [About](https://joshwright22.github.io/#about)

## About

My work covers AI, robots, games and art. At UNOMi, I work on motion capture that turns camera footage into 3D animation. Outside work, I train AI agents through self-play and work on motion tracking for humanoid robots. I make games with a team at game jams and animate in 3D by hand, one keyframe at a time. I study computer science at Arizona State University and graduate in May 2027.

## Projects

### UNOMi

Computer vision / Since August 2026

I'm an AI engineer at Pixel Pirate Studio, a two-time Emmy-nominated animation studio in Los Angeles. The studio makes UNOMi, which uses machine learning to generate 3D character animation. I own the markerless motion capture coming in UNOMi 3D, which turns camera footage of a performer into animation, and I run sprints for the 5-person team. I benchmarked markerless motion capture pipelines on real clips and picked the one the team now uses by default. Then I made it 2.8x faster at the same accuracy, which cut its estimated cloud GPU cost per video minute by 64%. I fine-tune the vision-to-motion models, which I run in production on Microsoft Azure GPUs. When Azure had no A100s, I went to other GPU providers myself and built a router that sends each video to the cheapest available GPU across Azure and Google Cloud. I also merged the 4 UNOMi plugins for Maya, Blender, Unreal Engine and Cinema 4D into one repo with CI.

Computer Vision, Motion Capture, Model Fine-Tuning, Benchmarking, GPU Optimization, Microsoft Azure, Python, CI, Animation Tools

[Project page](https://joshwright22.github.io/projects/unomi/) / [External link](https://getunomi.com/3d-lip-sync/)

### Trust No One

Game development / August 2026

I recruited a team of six for the Brackeys Game Jam 2026.2 and we shipped this Unity game in one week. I led design and decided what made the cut. I also designed the core combat, programmed the party members and their upgrade systems in C#, drew some of the items and built the game's promo website. It placed #9 out of 2,253 entries and was the 14th most popular, and Brackeys mentioned it in their jam video.

Team Leadership, Project Planning, C#, Unity, Gameplay Programming, Systems Design

[Project page](https://joshwright22.github.io/projects/trust-no-one/) / [External link](https://hozer347.itch.io/trust-no-one)

### nanoTSFM Forecasting

Model evaluation / November 2026

I worked on a team to train two models for the open nanoTSFM leaderboard. The first set record 4 at 0.5811 CRPS on GIFT-Eval's 97 unseen tasks, and the second set record 6 at 0.5325, the current world record and 16% lower error than the 0.632 record we started from. The plot is a forecast from my earlier five-model version. It shows the next 48 hours of a GIFT-Eval electricity series, with its quantile bands, against what actually happened.

PyTorch, Python, Time-Series Forecasting, Model Training, Evaluation

[Project page](https://joshwright22.github.io/projects/nanotsfm-forecasting/) / [External link](https://abel-ai-lab.github.io/nanoTSFM/)

### Cambridge Battlecode 2026

Reinforcement learning / October 2026

I wrote a CUDA game simulator for Cambridge Battlecode 2026 and trained a recurrent PPO reinforcement learning agent on it by self-play. I also built a data pipeline over the 110,000 matches on the public ladder that pulls out the 20,000 strongest replays in 15 minutes, and trained GPU decision-tree models on 6 million game turns to drive the bot's choices. The clip is my submitted bot (blue) winning a local match 1,044 gems to 216, in the official visualiser.

CUDA, C++, Python, Reinforcement Learning, PPO, Self-Play, GPU Simulation, Data Pipelines, Decision Trees

[Project page](https://joshwright22.github.io/projects/cambridge-battlecode-2026/) / [External link](https://2026a.battlecode.co.uk/)

### AtOMoC SHeLiS

Game development / August 2026

I designed and built this chemistry themed roguelike auto battler solo, where you buy elements each round and connect them into a growing molecule that fights for you. I made it for the Club Club Jam Jam, which I also helped organize and run, and it placed #12 out of 150 entries. Since the jam I have been turning playtest feedback into a roadmap and expanding it into a Steam release covering all 118 elements.

Godot, GDScript, Systems Design, Procedural Generation, Roadmapping, Playtesting & Iteration

[Project page](https://joshwright22.github.io/projects/atomoc-shelis/) / [External link](https://joshwright.itch.io/atomoc-shelis)

### There's No Place Like 127.0.0.1

Game development / September 2026

I created and led the six person team that represented ASU at the AZ Game Cup 2026, directed the project, and gave the pitch that judges scored highest. We took 2nd place and $150 per team member, and this is an expanded version of what we built. I scoped the work so six people could actually finish in 48 hours, and I programmed the procedural generation that lays out a new set of upgrade floors every run.

Team Leadership, Project Planning, Pitching & Presenting, C#, Unity, Procedural Generation

[Project page](https://joshwright22.github.io/projects/theres-no-place-like-127-0-0-1/) / [External link](https://joshwright.itch.io/theres-no-place-like-127001)

### FIREFIGHTER

Agent tools / November 2026

I built FIREFIGHTER so several AI agents can share the GPU, CPU and RAM of one computer without crashing each other, and the person using the PC always comes first. Agents hand it their heavy jobs, which wait in one line and start when they fit, judged by what the agent asked for and what the same command used before. Part of the machine is always kept free for you, and when you start typing, open a game or join a call, that share grows and the jobs pause or save their progress, then continue when you are done. Claude Code, Codex, Gemini CLI, Cursor and other agents queue jobs through its MCP server on Windows, macOS and Linux.

Go, MCP, Job Scheduling, GPU Resource Management

[Project page](https://joshwright22.github.io/projects/firefighter/) / [External link](https://github.com/JoshWright22/FIREFIGHTER)

### Gob Spin

Game development / June 2026

I led a small team through this one week build, a physics based action game where you play as a goblin who spins. I directed the design, split the work across the team, and implemented core systems alongside them. We placed #140 out of 3,498 entries in The Very Serious Juniper Dev Game Jam.

Team Leadership, C#, Unity, Physics Systems, Gameplay Programming, Game Design

[Project page](https://joshwright22.github.io/projects/gob-spin/) / [External link](https://hozer347.itch.io/gobspin)

### Slush Rush

Game development / June 2026

I designed and implemented the core mechanics while directing a small team through a one week build. I set the scope, decided early what to leave out, and shipped polished systems under a tight deadline. We placed #69 out of 434 entries in Comfy Jam: Summer.

Team Leadership, Project Planning, Python, Godot, Gameplay Programming, Systems Design

[Project page](https://joshwright22.github.io/projects/slush-rush/) / [External link](https://joshwright.itch.io/slush-rush)

### Game Dev Club Club

Web development / 2026

I helped create Game Dev Club Club, a network of student developers from 104 university clubs, and I help run its events by planning what each one covers and coordinating organizers across schools. On the website I worked between the design and engineering teams and built the Contact Us page in React, an interactive solar system where the sun opens a message form and each orbiting planet links to a platform.

React, JavaScript, HTML/CSS, Cross-Functional Collaboration, Team Leadership, UI/UX Design

[Project page](https://joshwright22.github.io/projects/game-dev-club-club/) / [External link](https://gamedevclubclub.com/)

### 3D Animation Reel

3D animation / September 2025

Every shot in this reel is hand keyframed on existing rigs. I made them to practice the 12 principles of animation, mostly posing, timing and weight. Doing this by hand is why I care how animation tools feel to use.

3D Animation, Keyframe Animation, Character Animation, Maya, Acting, 12 Principles of Animation

[Project page](https://joshwright22.github.io/projects/3d-animation-reel/) / [External link](https://vimeo.com/1035906176)

## Skills

- **Machine learning** / PyTorch, Computer vision, LLM evaluation, Reinforcement learning, Forecasting
- **Systems** / Python, CUDA, C++, Go, MCP, Docker, Azure, Google Cloud
- **Games and animation** / Unity, Godot, C#, Maya, Blender, Unreal Engine

## Elsewhere

- [YouTube](https://www.youtube.com/@JoshWrightDev)
- [X](https://x.com/joshwright_dev)
- [Instagram](https://www.instagram.com/joshwrightisoninsta/)
- [GitHub](https://github.com/JoshWright22)
- [LinkedIn](https://www.linkedin.com/in/joshua-wright-a94143338/)
