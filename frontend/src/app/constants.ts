import { CardData, CenterText, Navigation } from "./types";

export const NAVIGATION_DATA: Navigation[] = [
    { name: 'Home', link: '/', active: true },
    { name: 'Arcade', link: '/arcade', active: true }];

export const CENTER_TEXT: CenterText[] = [
    { text: 'FULLSTACK DEVELOPER', img: 'fullstack-developer' },
    { text: 'QA ENGINEER', img: 'qa-engineer' },
    { text: 'AGENTIC AI ENGINEER', img: 'ai-engineer' },
];

export const GITHUB_LINK: string = "https://github.com/jeffbuyunhe";

export const LINKEDIN_LINK: string = "https://www.linkedin.com/in/jeff-he-722754282/";

export const REPO_LINK: string = "https://github.com/jeffbuyunhe/personal-website";

export const CONTACT_EMAIL: string = "jeffbuyunhe@hotmail.com";

export const ABOUT_TEXT: string =
    "I'm a full-stack and automation developer with a passion for software quality. " +
    "There's nothing quite like bringing a test framework to life and watching it deliver value at scale. " +
    "Lately, I've been focused on integrating autonomous AI agents into CI/CD workflows, and it's fascinating to see them work independently. " +
    "Outside of tech, I enjoy building watches, Olympic lifting, chess, and collecting vinyl records.";

export const SKILL_DATA: CardData[] = [
    { text: 'Node.js', img: '/skills/nodejs-icon.svg' },
    { text: 'React', img: '/skills/react-icon.svg' },
    { text: 'Next.js', img: '/skills/nextjs-icon.svg' },
    { text: 'Angular', img: '/skills/angular-icon.svg' },
    { text: 'Tailwind', img: '/skills/tailwindcss-icon.svg' },
    { text: 'Express', img: '/skills/express-icon.svg' },
    { text: 'MySQL', img: '/skills/mysql-icon.svg' },
    { text: 'Java', img: '/skills/java-icon.svg' },
    { text: 'Python', img: '/skills/python-icon.svg' },
    { text: 'Git', img: '/skills/git-icon.svg' },
    { text: 'Docker', img: '/skills/docker-icon.svg' },
    { text: 'Azure', img: '/skills/azure-icon.svg' },
    { text: 'Jira', img: '/skills/jira-icon.svg' },
    { text: 'OpenAI', img: '/skills/openai-icon.svg' },
    { text: 'Photoshop', img: '/skills/photoshop-icon.svg' },
    { text: 'Figma', img: '/skills/figma-icon.svg' },
    { text: 'TestRail', img: '/skills/testrail-icon.svg' },
    { text: 'Pytest', img: '/skills/pytest-icon.svg' },
    { text: 'Puppeteer', img: '/skills/puppeteer-icon.svg' },
];