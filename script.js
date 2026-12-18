// Data for tools/build-agent-pages.mjs. Only the generated HTML goes to the browser.
const content = {
    lead: "I'm Josh Wright. I study computer science at Arizona State University and graduate in May 2027.",
    looking: "I'm looking for AI engineering roles in model evaluation, red teaming and robotics.",
    evaluation: "At DataAnnotation I check code written by language models for bugs and logic errors.",
    robotics: "I'm working on humanoid motion tracking and testing robot controllers.",
    safety: "I want to work on AI safety, especially model evaluation and red teaming.",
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
    projects: require('./data/projects.json')
        .sort((a,b) => a.order - b.order)
        .map(p => p.forecast ? { ...p, forecast: require('./data/forecast.json') } : p)
};

module.exports = content;
