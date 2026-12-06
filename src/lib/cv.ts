export const profiles = {
  github: 'https://github.com/AstroNewz',
  linkedin: 'https://linkedin.com/in/ishan-narayan-shukla',
};

export const projects = [
  {
    id: 'braket',
    name: 'Braket',
    field: 'Quantum computing',
    title: 'Quantum circuit compiler & simulator',
    summary: 'A Python toolchain that turns quantum circuits into hardware-ready instructions and simulates their output.',
    details: [
      'Built the lexer, parser, optimizer, hardware-aware router, native-gate decomposer, and tensor-based state-vector simulator.',
      'Implemented gate cancellation, adjacent rotation merging, and SWAP insertion for linear nearest-neighbor hardware. Verified decomposition into RZ, X90, and CNOT with 197 automated tests, including Qiskit cross-checks.',
    ],
  },
  {
    id: 'prabal',
    name: 'Prabal',
    field: 'Planetary science',
    title: 'Modeling atmospheric escape on Mars',
    summary: 'A data assimilation framework for quantifying uncertainty in atmospheric escape and volatile loss on Mars.',
    details: [
      'Developed the framework to quantify and constrain uncertainty in models of Martian atmospheric escape.',
      'Presented at the National Space Science Symposium (NSSS) 2026 at NESAC–ISRO, Shillong.',
    ],
  },
  {
    id: 'orqis',
    name: 'Orqis',
    field: 'Quantum machine learning',
    title: 'Hybrid QML for oral image analysis',
    summary: 'A research prototype that combines classical image preprocessing with variational quantum models for early oral cancer detection.',
    details: [
      'Developed an analysis pipeline using the University of Peradeniya Oral Cancer Dataset, with approximately 3,000 images from 714 patients and polygonal annotations.',
      'Explored variational quantum models for feature representation and classification using an interpretable classical preprocessing pipeline.',
    ],
  },
] as const;

export const research = [
  {
    title: 'Conserving Policy Entropy via Suffix Gradient Masking for Stable Process-Supervised Reinforcement Learning',
    status: 'Working paper · 2026',
    summary: 'A two-phase post-training framework for distilling long-form reasoning into compact student models.',
  },
  {
    title: 'A Systematic Study of Local PSD Estimation and Glitch Rejection in Interferometric Sensor Data',
    status: 'Submitted for publication',
    summary: 'Studies power spectral density estimation and transient noise in interferometric sensors.',
  },
  {
    title: 'Evaluating Dense Optical Flow for High-Frequency Transverse Oscillations in SDO/AIA Active Region Proxies',
    status: 'Under review',
    summary: 'Evaluates dense optical flow for measuring transverse motion in solar active region proxies.',
  },
  {
    title: 'Prabal: Data Assimilation Framework for Quantifying Martian Atmospheric Escape Uncertainty',
    status: 'Presented at NSSS · 2026',
    summary: 'Presented at NESAC–ISRO in Shillong, Meghalaya.',
  },
];

export const otherProjects = [
  ['CADR VQC', 'Variational quantum circuit with chirp-based adaptive data reuploading.'],
  ['Braket 1.5', 'Quantum beacon positioning prototype for indoor navigation.'],
  ['Synapse', 'Cloud communication prototype using quantum cryptographic protocols.'],
  ['Telegram File Sharing Bot', 'Bot for fetching and distributing files in Telegram groups.'],
  ['Electrogen Shoes', 'Wearable prototype that harvests kinetic energy through piezoelectric transducers.'],
];

export const awards = [
  ['Quantum Excellence (Advanced) Badge', 'IBM Qiskit Global Summer School · 2026'],
  ['All India Rank 251', 'National Def-Space Summer Internship Examination · 2026'],
  ['All India Rank 303, Manipur Rank 1', 'National NCAT-26 Examination · 2026'],
  ['Winner, ROP NSSS Manipur', '2026'],
  ['Runner-up, Code Ronin 24-hour Hackathon', '2026'],
  ['Gold medalist, National Children’s Science Congress', '2023'],
  ['INSPIRE Awards MANAK recipient', 'Government of India · 2019'],
];

export const skills = [
  ['Programming', 'Python', 'C', 'C++'],
  ['Quantum computing', 'Qiskit', 'Circuit compilation', 'State-vector simulation', 'Variational circuits', 'Quantum ML'],
  ['Research', 'Data assimilation', 'Signal processing', 'Data analysis', 'Scientific writing'],
  ['Tools', 'Git', 'GitHub', 'Linux'],
];
