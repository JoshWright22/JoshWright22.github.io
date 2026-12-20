// Data for tools/build-agent-pages.mjs. Only the generated HTML goes to the browser.
const content = {
    tagline: "AI, Robots, Games and Art",
    about: "My work covers AI, robots, games and art. At UNOMi, I work on motion capture that turns camera footage into 3D animation. Outside work, I train AI agents through self-play and work on motion tracking for humanoid robots. I make games with a team at game jams and animate in 3D by hand, one keyframe at a time. I study computer science at Arizona State University and graduate in May 2027.",
    links: [
        { text: 'YouTube', url: 'https://www.youtube.com/@JoshWrightDev' },
        { text: 'X', url: 'https://x.com/joshwright_dev' },
        { text: 'Instagram', url: 'https://www.instagram.com/joshwrightisoninsta/' },
        { text: 'GitHub', url: 'https://github.com/JoshWright22' },
        { text: 'LinkedIn', url: 'https://www.linkedin.com/in/joshua-wright-a94143338/' }
    ],
    stack: [
        { title: 'Machine learning', tools: ['PyTorch', 'Computer vision', 'LLM evaluation', 'Reinforcement learning', 'Forecasting'] },
        { title: 'Systems', tools: ['Python', 'CUDA', 'C++', 'Go', 'MCP', 'Docker', 'Azure', 'Google Cloud'] },
        { title: 'Games and animation', tools: ['Unity', 'Godot', 'C#', 'Maya', 'Blender', 'Unreal Engine'] }
    ],
    projects: require('./data/projects.json')
        .sort((a,b) => a.order - b.order)
        .map(p => p.forecast ? { ...p, forecast: require('./data/forecast.json') } : p)
};

module.exports = content;
