export const EXPERIENCE_CARDS = [
  {
    id: 'panasonic', company: 'Panasonic Avionics', role: 'Machine Learning Engineer II',
    subrole: 'Promoted from MLE I', dates: 'Jun 2026 – Present', active: true, age: 0,
    badgeCode: 'PA-MLE2-01', accentColor: '#3b82f6',
    highlights: [
      'Led domain-specific LLM fine-tuning across CPT, SFT, SimPO, teacher–student RL distillation, and QLoRA with selected adapter ranks using Unsloth and custom Python training scripts.',
      'Built an internal SWE-bench-style framework that turns Git commit history across company repositories into evaluation tasks to benchmark open-source models.',
      'Optimized custom MiniMax-M3 inference on the RTX PRO 6000 for 160 tok/s at batch size 1.',
      'Implemented an Ideogram forward pass in vLLM-Omni that cut image generation from about 2 minutes to 24 seconds.',
      'Built an end-to-end LLM router for Claude Code, Kilo Code and Cursor that improved cost utilization 4×.',
      'Unified inference for open and closed models across compatible SDKs, raising productivity by 60%.',
      'Built a platform that cut production agent creation time from days to under 10 minutes.',
      'Designed a Kubernetes controller for lifecycle management, budgets and observability that cut incident debugging and resolution time by 90%.',
    ],
    tags: ['Kubernetes', 'vLLM', 'Fine-tuning', 'LLM Routing', 'Agentic AI', 'Observability'],
  },
  {
    id: 'calsoft', company: 'Calsoft, Inc.', role: 'Data Scientist',
    subrole: 'Consultant for Panasonic Avionics', dates: 'Jan – Jul 2025', active: false, age: 0.35,
    badgeCode: 'CS-DS-02', accentColor: '#10b981',
    highlights: [
      'Built input and output guardrails with open and closed-source tools, contributing to an 88% safer AI system.',
      'Built a WAF-protected vLLM pipeline that served dense models at 80 tok/s for coding and application workflows.',
    ],
    tags: ['vLLM', 'AI Guardrails', 'Ray', 'WAF'],
  },
  {
    id: 'softsensor', company: 'Softsensor.AI', role: 'Associate Data Scientist',
    subrole: 'Document AI & Security RAG', dates: 'Sep 2023 – Jan 2025', active: false, age: 0.68,
    badgeCode: 'SS-ADS-03', accentColor: '#f59e0b',
    highlights: [
      'Built cybersecurity workflows for Text2SQL and search across unstructured MITRE documents.',
      'Built translation software that preserved document layouts, tables and diagrams across file types.',
      'Led claims-document extraction that linked related data and cut extraction costs by up to 85%.',
    ],
    tags: ['RAG', 'Text2SQL', 'OCR', 'Document AI'],
  },
  {
    id: 'blackcoffer', company: 'Blackcoffer Consulting', role: 'Associate Data Scientist',
    subrole: 'Remote', dates: 'Mar 2022 – Feb 2023', active: false, age: 1.0,
    badgeCode: 'BC-ADS-04', accentColor: '#a855f7',
    highlights: [
      'Detected vehicles in satellite images, summarized documents and built visualizations for market intelligence and e-commerce reporting.',
    ],
    tags: ['Computer Vision', 'NLP', 'Flask', 'Analytics'],
  },
];

function article(id, title, date, category, summary, spineColor, externalUrl) {
  return {
    id, title, date, category, summary, spineColor,
    url: externalUrl || `../blogs/${id}/`, external: Boolean(externalUrl),
  };
}

export const BLOG_ARTICLES = [
  article('decision-model-market', 'Fine-tuning a decision model for markets: better forecasts, no trading edge',
    'Oct 28, 2026', 'Decision models · Vulkan training',
    'Across 454 AAPL sessions, a model trained on Vulkan improved forecasts. Trading costs erased the advantage.', '#9e4638'),
  article('timestral-561-trades', 'Timestral after 561 trades: confidence meets trading costs',
    'Oct 23, 2026', 'Time series · Model evaluation',
    'Nine simulated accounts and 561 trades show how costs changed the results of Timestral-209M forecasts.', '#25665c'),
  article('pushing-legacy-hardware', 'Pushing the limits of legacy hardware',
    'Oct 15, 2026', 'Vulkan · Legacy GPU inference',
    'How an RX 560X reached 316.60 aggregate tok/s after tracking down memory surprises and correctness bugs.', '#a76c2c'),
  article('paged-attention', 'PagedAttention in vLLM: scattered memory, exact attention',
    'Oct 3, 2026', 'LLM inference · Memory systems',
    'How vLLM uses scattered KV blocks to reduce fragmentation, share prefixes and compute exact attention.', '#395881'),
  article('inference-god-mode', 'Inference tuning starts with a workload',
    'Oct 2, 2026', 'Inference engineering · Agent skill',
    'How to size a deployment, verify its API and benchmark the requests it will actually serve.', '#713647'),
  article('anybench', 'Benchmarking real repositories with AnyBench',
    'Sep 25, 2026', 'Coding benchmarks · Open source',
    'Turning Humanize and Boltons commits into verified coding tasks and testing a small model against them.', '#446449'),
  article('llm-finetuning-skill', 'Fine-tuning starts before training',
    'Sep 19, 2026', 'Agent skills · Local LLMs',
    'Field notes on LoRA, Unsloth, quantization and serving became an agent skill for planning and evaluating training runs.', '#804326'),
  article('flysim', 'Building a small fruit-fly brain in the browser',
    'Sep 19, 2026', 'Neuro-inspired systems',
    'Inside a 200 Hz brain loop that connects flower scents, sparse memory, learned avoidance and compass drift.', '#267476'),
  article('llm-hallucinations', 'Decoding LLM Hallucinations: A Deep Dive into Language Model Errors',
    'Jun 22, 2024', 'Zilliz · LLM reliability',
    'Why language models hallucinate and how reference checks, uncertainty and self-evaluation can reveal errors.', '#654172',
    'https://zilliz.com/blog/decoding-llm-hallucinations-deep-dive-into-llm-errors'),
  article('spring-ai-milvus', 'Spring AI and Milvus: Using Milvus as a Spring AI Vector Store',
    'Apr 22, 2024', 'Zilliz · Vector databases',
    'A practical guide to connecting Spring AI to Milvus for vector storage and similarity search.', '#254f6a',
    'https://zilliz.com/blog/spring-ai-and-milvus-using-milvus-as-spring-ai-vector-store'),
];

export const ABOUT_DATA = {
  name: 'Abhiram Sharma',
  title: 'Machine Learning Engineer II',
  focus: 'LLM Inference, GPU/CPU Serving, Agent Systems & ML Infra',
  location: 'Pune, India',
  portraitUrl: '../assets/img/profile.jpg?v=3',
  availability: 'Open to full-time roles in inference engineering, agentic AI, and ML engineering. Available for select freelance work.',
  bio: 'Moved from computer vision and document AI into high-throughput LLM inference, GPU/CPU serving, custom kernels, and production agent infrastructure.',
  education: 'B.Tech, Computer Science — Amity University (2024)',
  mentorship: 'Mentored an intern in AWS and AI engineering, helping her learn and troubleshoot independently.',
  hobbies: ['Strength Training', 'Mixed Martial Arts', 'Chess (2050 Rapid · 99.9th Percentile)'],
  chess: { rating: 2050, percentile: '99.9th', url: 'https://www.chess.com/member/monkey_with_drip' },
  links: {
    email: 'mailto:sharmaabhiram1809@gmail.com', emailText: 'sharmaabhiram1809@gmail.com',
    github: 'https://github.com/abhiram1809', linkedin: 'https://www.linkedin.com/in/abhiram-sharma-06681b196/',
    youtube: 'https://www.youtube.com/@abhiramsharma7464',
    cv: '../assets/Abhiram-Sharma-CV.pdf?v=0df7ad3ceb1d',
  },
};

function contribution(repo, number, status, name, metric, description) {
  return { label: `PR #${number} · ${name}`, status, metric, description, url: `https://github.com/${repo}/pull/${number}` };
}

const vllm = 'vllm-project/vllm';
const vulkan = 'ericcurtin/vllm-vulkan';
const llamaIndex = 'run-llama/llama_index';
const github = ABOUT_DATA.links.github;

export const MAIN_ROOM_EXHIBITS = {
  vllm_train: {
    title: 'Model Train Tuning Table', subtitle: 'vLLM · Inference optimization',
    description: 'The model train represents the vLLM engine. Each adjustment tackles a different limit on decoding speed, memory use or hardware support.',
    items: [
      contribution(vllm, 74361, 'Open', '64-segment Split-KV decode', '137 → 75 µs',
        'Split low-batch CUDA SM89 decode into 64 segments at 32K context on an L40S.'),
      contribution(vllm, 74362, 'Open', 'TRITON_FA2 composite attention', 'FA2 prefill + Triton decode',
        'FlashAttention 2 and Triton share a paged KV cache on SM8x GPUs.'),
      contribution(vllm, 74363, 'Open', 'Flint with attention sinks', 'Up to 1,196 tok/s',
        'Used TRITON_ATTN to run Flint beyond SM100 GPUs, testing 16 concurrent streams on an L40S.'),
      contribution(vllm, 73081, 'Open', 'Qwen4-35B-A3B PLE offload', '75 → 608 tok/s · 8.1×',
        'Used CUDA VMM to split PLE rows between GPU and pinned host memory at concurrency 16 under a 22 GiB host cap.'),
      contribution(vllm, 74360, 'Closed', 'Online per-channel FP8 weight-only quantization', 'Humming / ROCm W8A16',
        'Recorded transposed weight dimensions to prevent a crash when loading quantized weights.'),
      contribution(vllm, 71580, 'Closed', 'Fused FP32 final-logit softcapping', '2.2–2.9× faster kernel',
        'Fused three operations into one Triton pass with bitwise-identical results. End-to-end decode throughput stayed unchanged.'),
      contribution(vllm, 47001, 'Closed', 'MiniMax-M3 NVFP4', 'SM 12.0a · RTX PRO 6000',
        'Added Blackwell backend support and fixed garbled output and streaming reasoning parsing on a custom branch.'),
    ],
  },
  vulkan_parts: {
    title: 'Mechanical Parts Drafting & Assembly Bench', subtitle: 'vllm-vulkan · Native inference',
    description: 'These parts represent the forward pass, weight loading and runtime changes that bring inference to more GPUs.',
    items: [
      contribution(vulkan, 102, 'Merged', 'Native LFM2 Vulkan forward pass', 'Quantized weights',
        'Implemented the LFM2 forward pass in Vulkan and added support for quantized weights.'),
      contribution(vulkan, 101, 'Merged', 'Legacy GPU inference on an RX 560X', '316.60 aggregate tok/s',
        'Ran Qwen3.5-2B across 128 short-context sequences and sped up the CPU embedding decoder by 2.55×.'),
    ],
    links: [{ label: 'Read the RX 560X article', url: '../blogs/pushing-legacy-hardware/' }],
  },
  lighteval_journal: {
    title: 'Study Desk & Open Leather Journal', subtitle: 'Hugging Face · Lighteval',
    description: 'A documentation fix for evaluating models served with vLLM through LiteLLM.',
    items: [
      contribution('huggingface/lighteval', 1060, 'Merged', 'Update LiteLLM configuration for hosted_vllm provider',
        'Documentation', 'Updated the Lighteval configuration example for the hosted_vllm provider.'),
    ],
  },
  llamaindex_graph: {
    title: 'Knowledge Graph & Spreadsheet Loom', subtitle: 'LlamaIndex · Data integrations',
    description: 'Two ways to bring structured data into a retrieval pipeline, from individual graph relationships to entire spreadsheets.',
    items: [
      contribution(llamaIndex, 10629, 'Merged', 'Custom knowledge-graph triplets', 'Optional embeddings',
        'Added the option to generate embeddings when inserting custom knowledge-graph triplets.'),
      contribution(llamaIndex, 11640, 'Merged', 'Google Sheets Reader', 'Sheets → Pandas',
        'Integrated a reader that loads Google Sheets directly into Pandas DataFrames.'),
    ],
  },
  inference_rack: {
    title: 'Inference Telemetry Console & Server Rack', subtitle: 'Inference & agent engineering',
    description: 'Tools for planning training, deploying models, checking performance and connecting agents to local endpoints.',
    items: [
      { label: 'Inference God Mode', metric: 'GPU → Kubernetes', description: 'Size, serve, verify and tune self-hosted inference against a real workload.',
        url: `${github}/inference-god-mode`, blog: '../blogs/inference-god-mode/' },
      { label: 'LLM Fine-Tuning Advisor', metric: 'LoRA · SFT · vLLM', description: 'Plan training, catch local failures and evaluate the artifact that will serve requests.',
        url: `${github}/unsloth-finetuning-vllm-skill`, blog: '../blogs/llm-finetuning-skill/' },
      { label: 'Quant_AgentTools', metric: 'CPU only', description: 'Run tool calls on quantized models with multithreaded CPU inference.',
        url: `${github}/Quant_AgentTools` },
      { label: 'Anthropic Adapter', metric: 'SDK compatibility', description: 'Use the Anthropic SDK with OpenAI-compatible endpoints.',
        url: `${github}/anthropic_adapter` },
    ],
  },
  anybench_docker: {
    title: 'Docker Benchmark & Verification Stand', subtitle: 'AnyBench · Coding benchmarks',
    description: 'AnyBench turns repository history into coding tasks and checks candidate solutions against the original fixes.',
    items: [
      { label: 'AnyBench', metric: '5 verified tasks', description: 'Verified five historical tasks across Humanize and Boltons in Docker.',
        url: `${github}/any-bench`, blog: '../blogs/anybench/' },
    ],
  },
};

export const FUN_ROOM_EXHIBITS = {
  lantern_comic: {
    title: 'Lantern Game', subtitle: 'Comic Artist Desk & Floating Emerald Power Battery',
    description: 'A 3D Green Lantern story game that runs in the browser.',
    links: [{ label: 'Play', url: '../lantern/' }, { label: 'GitHub', url: `${github}/Lantern-Game` }],
  },
  flysim_terrarium: {
    title: 'FlySim', subtitle: 'Botanical Terrarium & Holographic Neural Circuit',
    description: 'A fruit-fly olfactory circuit learns from landings on four flower species. Its 200 Hz brain loop connects 16 PN → 800 KC → 32 CX.',
    links: [
      { label: 'Run Simulation', url: '../flysim_project/' },
      { label: 'Blog', url: '../blogs/flysim/' },
      { label: 'GitHub', url: `${github}/flysim` },
    ],
  },
  genesis_theater: {
    title: 'Genesis: Text-to-Visual Game Experiences', subtitle: 'Miniature Story Theater Stage',
    description: 'Hackathon Winner · Genesis uses open-source generative models to turn plain-text stories into interactive visual games.',
    artwork: '../assets/img/VISUAL NOVEL GAME GENERATOR HACKATHON PROJECT.png?v=2',
    links: [
      { label: 'Peerlist', url: 'https://peerlist.io/abhiram/project/genesis' },
      { label: 'GitHub', url: `${github}/VN_Game_Generator` },
    ],
  },
  market_arcade: {
    title: 'D-Trade & Timestral-209M', subtitle: 'Holographic Candlestick Market Desk',
    description: 'Two experiments tested whether better forecasts translated into profitable simulated trades after costs.',
    links: [
      { label: 'D-Trade repo', url: `${github}/D-Trade` },
      { label: 'D-Trade blog', url: '../blogs/decision-model-market/' },
      { label: 'Timestral repo', url: `${github}/Mistral-Timestral-Experiment` },
      { label: 'Timestral blog', url: '../blogs/timestral-561-trades/' },
    ],
  },
  chess_hobbies: {
    title: 'Chess, MMA & Strength Training', subtitle: 'Grandmaster Chess Table & MMA Corner',
    description: 'Away from the screen, Abhiram trains in mixed martial arts and strength training. His 2050 Rapid chess rating puts him in the 99.9th percentile.',
    links: [{ label: 'Chess.com', url: ABOUT_DATA.chess.url }],
  },
};

export const RESUME_DATA = {
  name: 'Abhiram Sharma',
  headline: 'LLM Infrastructure · Agentic AI Platforms · Machine Learning Engineering',
  contact: {
    email: 'sharmaabhiram1809@gmail.com',
    location: 'Pune, India',
    pdfUrl: '../assets/Abhiram-Sharma-CV.pdf?v=0df7ad3ceb1d',
    github: 'https://github.com/abhiram1809',
    linkedin: 'https://www.linkedin.com/in/abhiram-sharma-06681b196/',
    youtube: 'https://www.youtube.com/@abhiramsharma7464',
  },
  skills: [
    { group: 'Languages', items: ['Python', 'SQL', 'Rust', 'JavaScript', 'C++', 'Java', 'Bash'] },
    { group: 'Inference & Serving', items: ['vLLM', 'SGLang', 'Triton Inference Server', 'llama.cpp', 'Ray', 'CUDA', 'Vulkan', 'GPU/CPU Inference'] },
    { group: 'AI & ML', items: ['LLMs', 'Agentic AI', 'RAG', 'LoRA / QLoRA / PEFT', 'Quantization', 'Model Evaluation', 'Knowledge Graphs', 'NeMo Guardrails'] },
    { group: 'Infra & MLOps', items: ['Kubernetes (Operators, CRDs)', 'ArgoCD', 'Docker', 'CI/CD', 'Prometheus', 'Grafana', 'LLM Observability', 'Linux'] },
    { group: 'Cloud & Frameworks', items: ['AWS', 'Azure', 'PyTorch', 'Transformers', 'LlamaIndex', 'LangGraph', 'CrewAI', 'LiteLLM', 'Unsloth', 'FastAPI', 'gRPC'] },
  ],
  education: {
    degree: 'B.Tech, Computer Science',
    school: 'Amity University',
    year: '2024',
  },
};
