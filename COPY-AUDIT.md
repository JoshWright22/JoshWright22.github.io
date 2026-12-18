# Copy audit, 2026-12-18

Josh: "what I never said that I said it needs to be reworded". Rule used here: a first-person line stays only if the live
site (branch main) already says it. Everything else is a neutral statement or a fact taken from the site's own data.
"Live" below means `git show main:script.js` and `git show main:index.html`, the content the live site renders.

## About paragraph

> His work covers AI, robots, games and art. At UNOMi he works on motion capture that turns camera footage into 3D
> animation, and outside work he trains AI agents by self-play and works on humanoid motion tracking. He still makes games
> with a team on jam deadlines, keyframes 3D animation by hand and studies computer science at Arizona State University,
> graduating in May 2027.

64 words, three sentences, neutral third person. It opens with "His" so his name is not repeated under the hero.

| Claim | Source |
|---|---|
| His work covers AI, robots, games and art. | the brand line Josh set 12/18, "AI, Robots, Games and Art." |
| At UNOMi he works on motion capture that turns camera footage into 3D animation | live About: "At UNOMi I own the markerless motion capture that turns camera footage into 3D animation". "Owns" was softened to "works on" (dispatcher 12/18) |
| outside work he trains AI agents by self-play | live About: "Outside work I train AI agents, like the PPO bot I trained by self-play on my own CUDA Battlecode simulator" |
| works on humanoid motion tracking | the robotics line cleared for public use in the site brief |
| He still makes games with a team on jam deadlines | live About: "I still make games with a team on a jam deadline" |
| keyframes 3D animation by hand | live 3D Animation Reel text: "Every shot in this reel is hand keyframed on existing rigs" |
| studies computer science at Arizona State University, graduating in May 2027 | live About: "graduating from Arizona State University in May 2027 with a B.S. in Computer Science" |

Left out on purpose: 2.8x and #9 of 2,253, which the project sections already show, and the PPO and CUDA details.

## Project summaries

One sentence per project, about what it is, with no numbers or results. Each is drawn from that project's live text.

| Project | Summary | Live source |
|---|---|---|
| UNOMi | Markerless motion capture that turns camera footage of a performer into 3D animation. | "the markerless motion capture ... which turns camera footage of a performer into animation" |
| Trust No One | A Unity game made by a team of six in one week for the Brackeys Game Jam. | "a team of six for the Brackeys Game Jam 2026.2 and we shipped this Unity game in one week" |
| nanoTSFM | Forecasting models trained for the open nanoTSFM leaderboard. | "train two models for the open nanoTSFM leaderboard" |
| Battlecode | A CUDA game simulator and a PPO agent trained on it by self-play. | "a CUDA game simulator ... trained a recurrent PPO reinforcement learning agent on it by self-play" |
| AtOMoC SHeLiS | A roguelike auto battler where the elements you buy join into a molecule that fights. | "roguelike auto battler, where you buy elements each round and connect them into a growing molecule that fights for you" |
| 127.0.0.1 | The ASU team's AZ Game Cup entry, with new upgrade floors generated every run. | "represented ASU at the AZ Game Cup 2026 ... procedural generation that lays out a new set of upgrade floors every run" |
| FIREFIGHTER | Lets several AI agents share one PC's GPU, CPU and RAM, with the person at the PC first. | "several AI agents can share the GPU, CPU and RAM of one computer ... the person using the PC always comes first" |
| Gob Spin | A physics based action game where you play as a goblin who spins. | the same words |
| Slush Rush | A one week jam game about blending fruit into slushies. | "a one week build" in Comfy Jam: Summer; blending fruit is what the game's own clip shows |
| Game Dev Club Club | A network of university game dev clubs, and its React website. | "a network of student developers from 104 university clubs ... built the Contact Us page in React" |
| 3D Animation Reel | Hand keyframed 3D animation on existing rigs, made in Maya. | "hand keyframed on existing rigs"; Maya is in its expertise list |

## Removed

| Line | Where it was | Why |
|---|---|---|
| I work on AI evaluation, motion capture and robotics. | hero | Josh never said it |
| I build AI, games and robots. | hero, About | Josh never said it |
| AI Engineer | hero subtitle, tab titles, og:title | Josh asked to drop it from the tab title |
| "<Project> · Josh Wright" tab titles | project pages | Josh: "never change the browser name just keep it as josh wright" |
| Every `result` subhead, such as "2.8x faster motion capture at the same accuracy" | modules, cards, llms.txt | repeated the stats (Josh: "so you arent duplicating information") |
| The About fact list and its labels | home page | Josh: "have this be an actual easy to read about" |
| A line about a former job checking code written by language models. | About, profile, llms files | Josh asked to drop it |
| I want to work on AI safety, especially model evaluation and red teaming. | About, llms files | job-seeking line, not on the live site |
| I'm looking for AI engineering roles in model evaluation, red teaming and robotics. | About, llms files, meta | job-seeking line |
| Tell me what you're building. | contact | Josh never said it |
| Games, Tools, Animation and the Web. | grid heading | Josh: "maybe just keep it as more projects" |
| The Million Commission Project page and its links | /commissions/, footer, sitemap | Josh: "please remove this we dont do this anymore" |

## Kept or new

| Line | Where | Source |
|---|---|---|
| Josh Wright | hero, nav, every tab title, footer copyright line | his name; once in the footer |
| AI, Robots, Games and Art | hero tagline; the meta description and llms.txt use it as a sentence with its period | Josh 12/18: "AI robots game and art" |
| Every project description | project pages, llms-full.txt | word for word from the live site's project text, which Josh approved |
| Every stat number and label | modules, cards | numbers from each project's live text, reviewed in RANKING.md |
| The nanoTSFM chart caption | nanoTSFM project page | live caption, made neutral |
| About, Projects, More Projects, Skills, Say Hello | section headlines | labels, no trailing period (Josh 12/18) |
| See the Projects, About, Learn More, Visit Site, Play on itch.io, View Leaderboard, View Competition, View Repository, Watch on YouTube, Copy Address | links and buttons | labels, Title Case |
| Site, Elsewhere, For Agents | footer headings | labels |
| © 2026 Josh Wright | footer | the only place his name is in the footer |
| Résumé | footer only | label; the PDF is unchanged and still lists the former job, flagged to Josh separately |
