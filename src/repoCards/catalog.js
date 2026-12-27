/**
 * One entry per public repository. `shelf` picks the palette, `name` is set line by line,
 * and `about` has to fit in three short lines. Every `repo` needs a scene of the same name in scenes.js.
 */
export const SHELVES = [
  { id: 'apps', title: 'Apps', note: 'Full-stack products.' },
  { id: 'native', title: 'Desktop and terminal', note: 'Things that live on a Mac or in a spare pane.' },
  { id: 'tools', title: 'Tools and backends', note: 'For developers, agents and one university CPU.' },
  { id: 'learning', title: 'Learning', note: 'Coursework, first tries and practice.' },
];

export const REPO_CARDS = [
  { repo: 'movie-explorer', shelf: 'apps', name: ['Movie', 'Explorer'], about: 'Find films, then talk about them in live chat.', stack: 'Spring Boot / React' },
  { repo: 'financial-management', shelf: 'apps', name: ['Financial', 'Management'], about: 'Scan a receipt, see what is safe to spend.', stack: 'React / Supabase / Gemini' },
  { repo: 'Dashboard-N8N-tasks', shelf: 'apps', name: ['AI Office'], about: 'A 3D office where AI staff work, chat and queue for approval.', stack: 'TypeScript / three.js' },
  { repo: 'shopdesk', shelf: 'apps', name: ['ShopDesk'], about: 'One inbox for every shop. Claude replies, the owner approves anything risky.', stack: 'TypeScript / Electron' },
  { repo: 'animeLog', shelf: 'apps', name: ['AnimeLog'], about: 'A journal for what an anime or a book left you with.', stack: 'Django / React' },
  { repo: 'movie-explorer-showcase', shelf: 'apps', name: ['Movie Explorer', 'Showcase'], about: 'The scroll-through landing page for Movie Explorer.', stack: 'React / Vite' },

  { repo: 'macos-video-wallpaper', shelf: 'native', name: ['Video', 'Wallpaper'], about: 'Your own looping videos on the Mac desktop and lock screen.', stack: 'Swift 6 / AppKit / Metal' },
  { repo: 'iStats', shelf: 'native', name: ['iStats'], about: 'CPU, memory, network and heat, in plain English from the menu bar.', stack: 'Swift 6 / SwiftUI / IOKit' },
  { repo: 'anime-stage', shelf: 'native', name: ['anime-stage'], about: 'Pixel characters that keep you company in a spare terminal pane.', stack: 'Python' },
  { repo: 'MacMenu', shelf: 'native', name: ['MacMenu'], about: 'Tucks away other apps\' menu bar icons. An early prototype.', stack: 'Swift / AppKit' },
  { repo: '3D-anime-wallpaper', shelf: 'native', name: ['3D Anime', 'Wallpaper'], about: 'Cel-shaded characters, rendered to stills and 60 fps loops.', stack: 'Blender / Python' },

  { repo: 'customReadmeSVG', shelf: 'tools', name: ['customReadmeSVG'], about: 'Turns a year on GitHub into animated SVG cards.', stack: 'Node.js / GraphQL / SVG' },
  { repo: 'AI_Code_reviewer', shelf: 'tools', name: ['AI Code', 'Reviewer'], about: 'A GitHub App that reviews every push and pull request.', stack: 'Java 21 / Spring Boot' },
  { repo: 'skills-hub', shelf: 'tools', name: ['skills-hub'], about: 'One npx command to add agent skills to a project.', stack: 'Node.js / CLI' },
  { repo: 'llm-bench-reports', shelf: 'tools', name: ['LLM Bench', 'Reports'], about: 'Which model for which kind of work, with error bars.', stack: 'Python / JavaScript' },
  { repo: 'AI-agent', shelf: 'tools', name: ['AI Agent'], about: 'A ReAct chat agent for the model of your choice.', stack: 'Java 21 / Spring Boot' },
  { repo: 'springboot-template', shelf: 'tools', name: ['Spring Boot', 'Template'], about: 'JWT, Postgres, Redis, metrics and Docker, ready to clone.', stack: 'Java 21 / Spring Boot 3' },
  { repo: 'wramp_simulator', shelf: 'tools', name: ['WRAMP', 'Simulator'], about: 'Waikato\'s teaching CPU, in a browser or native on a Mac.', stack: 'HTML / C#' },

  { repo: 'LearningSpringBoot-JVA-', shelf: 'learning', name: ['Learning', 'Spring Boot'], about: 'A course API to practise caching, rate limits and WebSockets.', stack: 'Java / Spring Boot' },
  { repo: 'backend-roadmap', shelf: 'learning', name: ['Backend', 'Roadmap'], about: 'A checklist for learning Java and Spring Boot, phase by phase.', stack: 'React / Tailwind' },
  { repo: 'EcommercialWeb_clone_simple', shelf: 'learning', name: ['MyShop'], about: 'My first React project: a small Shopee-style store.', stack: 'React / SCSS' },
  { repo: 'Nexvora', shelf: 'learning', name: ['Nexvora'], about: 'A crypto dashboard concept with orders and a memecoin feed.', stack: 'React / Vite' },
  { repo: 'n8n_publicChatUI', shelf: 'learning', name: ['n8n Chat UI'], about: 'A small chat page wired to an n8n workflow.', stack: 'React / n8n' },
  { repo: 'Early-Detection-of-Bone-Metastasis-in-Breast-Cancer', shelf: 'learning', name: ['Early Detection'], about: 'The website for a research project on bone metastasis in breast cancer.', stack: 'TypeScript / React' },
  { repo: 'csharp-practice', shelf: 'learning', name: ['C# Practice'], about: 'Four days of notes, from classes to LINQ and WinForms.', stack: 'C# / .NET' },
  { repo: 'FinalTest-Hard', shelf: 'learning', name: ['FinalTest', 'Hard'], about: 'Reads enrolments from a CSV and finds each median grade.', stack: 'C# / WinForms' },
  { repo: 'OSMetrics_monitor', shelf: 'learning', name: ['OS Metrics', 'Monitor'], about: 'A Windows process list with live CPU and memory.', stack: 'C# / WinForms' },
  { repo: 'WinForms-Testing', shelf: 'learning', name: ['WinForms', 'Testing'], about: 'A first go at a task manager, kill button included.', stack: 'C# / WinForms' },
];
