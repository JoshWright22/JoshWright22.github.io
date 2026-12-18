// Data for tools/build-agent-pages.mjs. Only the generated HTML goes to the browser.
const content = {
    // Neutral brand copy, no first-person lines Josh did not write (COPY-AUDIT.md). Facts from the live site's text.
    tagline: "AI, Robots, Games and Art.",
    about: "His work covers AI, robots, games and art. At UNOMi he works on motion capture that turns camera footage into 3D animation, and outside work he trains AI agents by self-play and works on humanoid motion tracking. He still makes games with a team on jam deadlines, keyframes 3D animation by hand and studies computer science at Arizona State University, graduating in May 2027.",
    links: [
        { text: 'YouTube', url: 'https://www.youtube.com/@JoshWright_Dev' },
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
