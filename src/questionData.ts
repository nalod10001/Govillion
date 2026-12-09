export type APCategory =
  | 'STEM'
  | 'History & Social Sciences'
  | 'English & Languages'
  | 'Arts';

export type EraTag = 'Pre-1750' | '1750–1900' | '1900–Present' | 'Founding 1955 APs';

export interface RankTier {
  tier: 1 | 2 | 3 | 4 | 5;
  min: number;
  max: number;
  title: string;
}

export interface ValidAnswer {
  canonical: string;
  aliases: string[];
  rarity: number; // 1 (obvious) to 100 (deep cut)
  fact: string;
}

export interface QuestionPrompt {
  id: string;
  subject: string;
  category: APCategory;
  era: EraTag;
  prompt: string;
  hint: string;
  answers: ValidAnswer[];
}

export const AP_SUBJECT_CATEGORIES: Record<string, APCategory> = {
  'AP African American Studies': 'History & Social Sciences',
  'AP Art History': 'Arts',
  'AP Biology': 'STEM',
  'AP Calculus AB': 'STEM',
  'AP Calculus BC': 'STEM',
  'AP Chemistry': 'STEM',
  'AP Chinese Language and Culture': 'English & Languages',
  'AP Comparative Government and Politics': 'History & Social Sciences',
  'AP Computer Science A': 'STEM',
  'AP Computer Science Principles': 'STEM',
  'AP English Language and Composition': 'English & Languages',
  'AP English Literature and Composition': 'English & Languages',
  'AP Environmental Science': 'STEM',
  'AP European History': 'History & Social Sciences',
  'AP French Language and Culture': 'English & Languages',
  'AP German Language and Culture': 'English & Languages',
  'AP Human Geography': 'History & Social Sciences',
  'AP Italian Language and Culture': 'English & Languages',
  'AP Japanese Language and Culture': 'English & Languages',
  'AP Latin': 'English & Languages',
  'AP Macroeconomics': 'History & Social Sciences',
  'AP Microeconomics': 'History & Social Sciences',
  'AP Music Theory': 'Arts',
  'AP Physics 1': 'STEM',
  'AP Physics 2': 'STEM',
  'AP Physics C: Electricity and Magnetism': 'STEM',
  'AP Physics C: Mechanics': 'STEM',
  'AP Precalculus': 'STEM',
  'AP Psychology': 'History & Social Sciences',
  'AP Research': 'English & Languages',
  'AP Seminar': 'English & Languages',
  'AP Spanish Language and Culture': 'English & Languages',
  'AP Spanish Literature and Culture': 'English & Languages',
  'AP Statistics': 'STEM',
  'AP Studio Art: 2-D Design': 'Arts',
  'AP Studio Art: 3-D Design': 'Arts',
  'AP Studio Art: Drawing': 'Arts',
  'AP United States Government and Politics': 'History & Social Sciences',
  'AP United States History': 'History & Social Sciences',
  'AP World History: Modern': 'History & Social Sciences',
};

export const subjectRanks: Record<string, RankTier[]> = {
  'AP African American Studies': [
    { tier: 1, min: 1, max: 20, title: 'Harlem Renaissance' },
    { tier: 2, min: 21, max: 45, title: 'Freedom Rides' },
    { tier: 3, min: 46, max: 70, title: 'maroon Community' },
    { tier: 4, min: 71, max: 90, title: 'Sankofa Archive' },
    { tier: 5, min: 91, max: 100, title: 'One in a Griot Manuscript!' },
  ],
  'AP Art History': [
    { tier: 1, min: 1, max: 20, title: 'Louvre Postcard' },
    { tier: 2, min: 21, max: 45, title: 'Contrapposto' },
    { tier: 3, min: 46, max: 70, title: 'Chiaroscuro' },
    { tier: 4, min: 71, max: 90, title: 'Iconographic Program' },
    { tier: 5, min: 91, max: 100, title: 'One in a Provenance Ledger!' },
  ],
  'AP Biology': [
    { tier: 1, min: 1, max: 20, title: 'Mitochondria' },
    { tier: 2, min: 21, max: 45, title: 'Ribosome' },
    { tier: 3, min: 46, max: 70, title: 'Endoplasmic Reticulum' },
    { tier: 4, min: 71, max: 90, title: 'Golgi Apparatus' },
    { tier: 5, min: 91, max: 100, title: 'One in a Glyoxysome!' },
  ],
  'AP Calculus AB': [
    { tier: 1, min: 1, max: 20, title: 'Power Rule' },
    { tier: 2, min: 21, max: 45, title: 'Chain Rule' },
    { tier: 3, min: 46, max: 70, title: 'U-Substitution' },
    { tier: 4, min: 71, max: 90, title: 'Mean Value Theorem' },
    { tier: 5, min: 91, max: 100, title: 'One in an Epsilon-Delta!' },
  ],
  'AP Calculus BC': [
    { tier: 1, min: 1, max: 20, title: 'Integration by Parts' },
    { tier: 2, min: 21, max: 45, title: 'Polar Coordinates' },
    { tier: 3, min: 46, max: 70, title: 'Maclaurin Series' },
    { tier: 4, min: 71, max: 90, title: 'Lagrange Error Bound' },
    { tier: 5, min: 91, max: 100, title: 'One in a Radius of Convergence!' },
  ],
  'AP Chemistry': [
    { tier: 1, min: 1, max: 20, title: 'Avogadro Mole' },
    { tier: 2, min: 21, max: 45, title: 'Covalent Bond' },
    { tier: 3, min: 46, max: 70, title: 'Le Chatelier Shift' },
    { tier: 4, min: 71, max: 90, title: 'Buffer Titration' },
    { tier: 5, min: 91, max: 100, title: 'One in a Photoelectron Spectrum!' },
  ],
  'AP Chinese Language and Culture': [
    { tier: 1, min: 1, max: 20, title: 'Pinyin Basics' },
    { tier: 2, min: 21, max: 45, title: 'Four Tones' },
    { tier: 3, min: 46, max: 70, title: 'Chengyu Idiom' },
    { tier: 4, min: 71, max: 90, title: 'Classical Couplet' },
    { tier: 5, min: 91, max: 100, title: 'One in an Oracle Bone Script!' },
  ],
  'AP Comparative Government and Politics': [
    { tier: 1, min: 1, max: 20, title: 'Prime Minister' },
    { tier: 2, min: 21, max: 45, title: 'Coalition Cabinet' },
    { tier: 3, min: 46, max: 70, title: 'Rentier State' },
    { tier: 4, min: 71, max: 90, title: 'Asymmetric Federalism' },
    { tier: 5, min: 91, max: 100, title: 'One in a Velvet Revolution!' },
  ],
  'AP Computer Science A': [
    { tier: 1, min: 1, max: 20, title: 'Hello World' },
    { tier: 2, min: 21, max: 45, title: 'ArrayList Loop' },
    { tier: 3, min: 46, max: 70, title: 'Polymorphism' },
    { tier: 4, min: 71, max: 90, title: 'Merge Sort Recursion' },
    { tier: 5, min: 91, max: 100, title: 'One in a NullPointerException!' },
  ],
  'AP Computer Science Principles': [
    { tier: 1, min: 1, max: 20, title: 'Binary Bit' },
    { tier: 2, min: 21, max: 45, title: 'IP Packet' },
    { tier: 3, min: 46, max: 70, title: 'Lossless Compression' },
    { tier: 4, min: 71, max: 90, title: 'Public Key Encryption' },
    { tier: 5, min: 91, max: 100, title: 'One in a Heuristic Undecidable!' },
  ],
  'AP English Language and Composition': [
    { tier: 1, min: 1, max: 20, title: 'Thesis Statement' },
    { tier: 2, min: 21, max: 45, title: 'Ethos Pathos Logos' },
    { tier: 3, min: 46, max: 70, title: 'Anaphora' },
    { tier: 4, min: 71, max: 90, title: 'Synecdoche' },
    { tier: 5, min: 91, max: 100, title: 'One in a Chiasmus!' },
  ],
  'AP English Literature and Composition': [
    { tier: 1, min: 1, max: 20, title: 'Metaphor' },
    { tier: 2, min: 21, max: 45, title: 'Dramatic Irony' },
    { tier: 3, min: 46, max: 70, title: 'Byronic Hero' },
    { tier: 4, min: 71, max: 90, title: 'Objective Correlative' },
    { tier: 5, min: 91, max: 100, title: 'One in a Bildungsroman!' },
  ],
  'AP Environmental Science': [
    { tier: 1, min: 1, max: 20, title: 'Food Web' },
    { tier: 2, min: 21, max: 45, title: 'Carbon Cycle' },
    { tier: 3, min: 46, max: 70, title: 'Eutrophication' },
    { tier: 4, min: 71, max: 90, title: 'Thermal Inversion' },
    { tier: 5, min: 91, max: 100, title: 'One in a Benthic Zone!' },
  ],
  'AP European History': [
    { tier: 1, min: 1, max: 20, title: 'Renaissance' },
    { tier: 2, min: 21, max: 45, title: 'Ninety-Five Theses' },
    { tier: 3, min: 46, max: 70, title: 'Concert of Europe' },
    { tier: 4, min: 71, max: 90, title: 'Enlightened Despotism' },
    { tier: 5, min: 91, max: 100, title: 'One in a Pragmatic Sanction!' },
  ],
  'AP French Language and Culture': [
    { tier: 1, min: 1, max: 20, title: 'Passe Compose' },
    { tier: 2, min: 21, max: 45, title: 'Subjonctif' },
    { tier: 3, min: 46, max: 70, title: 'Francophonie' },
    { tier: 4, min: 71, max: 90, title: 'Liaison Interdite' },
    { tier: 5, min: 91, max: 100, title: 'One in a Passe Simple!' },
  ],
  'AP German Language and Culture': [
    { tier: 1, min: 1, max: 20, title: 'Der Die Das' },
    { tier: 2, min: 21, max: 45, title: 'Dative Case' },
    { tier: 3, min: 46, max: 70, title: 'Konjunktiv II' },
    { tier: 4, min: 71, max: 90, title: 'Sturm und Drang' },
    { tier: 5, min: 91, max: 100, title: 'One in a Weltschmerz!' },
  ],
  'AP Human Geography': [
    { tier: 1, min: 1, max: 20, title: 'Population Pyramid' },
    { tier: 2, min: 21, max: 45, title: 'Demographic Transition' },
    { tier: 3, min: 46, max: 70, title: 'Central Place Theory' },
    { tier: 4, min: 71, max: 90, title: 'Shatterbelt Region' },
    { tier: 5, min: 91, max: 100, title: 'One in a Von Thunen Ring!' },
  ],
  'AP Italian Language and Culture': [
    { tier: 1, min: 1, max: 20, title: 'Ciao Bella' },
    { tier: 2, min: 21, max: 45, title: 'Passato Prossimo' },
    { tier: 3, min: 46, max: 70, title: 'Congiuntivo' },
    { tier: 4, min: 71, max: 90, title: 'Commedia dell Arte' },
    { tier: 5, min: 91, max: 100, title: 'One in a Passato Remoto!' },
  ],
  'AP Japanese Language and Culture': [
    { tier: 1, min: 1, max: 20, title: 'Hiragana' },
    { tier: 2, min: 21, max: 45, title: 'Katakana' },
    { tier: 3, min: 46, max: 70, title: 'Te-Form Conjugation' },
    { tier: 4, min: 71, max: 90, title: 'Keigo Honorifics' },
    { tier: 5, min: 91, max: 100, title: 'One in a Yojijukugo!' },
  ],
  'AP Latin': [
    { tier: 1, min: 1, max: 20, title: 'Veni Vidi Vici' },
    { tier: 2, min: 21, max: 45, title: 'Ablative Absolute' },
    { tier: 3, min: 46, max: 70, title: 'Dactylic Hexameter' },
    { tier: 4, min: 71, max: 90, title: 'Gerundive of Purpose' },
    { tier: 5, min: 91, max: 100, title: 'One in a Synchesis!' },
  ],
  'AP Macroeconomics': [
    { tier: 1, min: 1, max: 20, title: 'GDP Formula' },
    { tier: 2, min: 21, max: 45, title: 'Aggregate Demand' },
    { tier: 3, min: 46, max: 70, title: 'Phillips Curve' },
    { tier: 4, min: 71, max: 90, title: 'Crowding Out Effect' },
    { tier: 5, min: 91, max: 100, title: 'One in a Liquidity Trap!' },
  ],
  'AP Microeconomics': [
{ tier: 1, min: 1, max: 20, title: 'Supply and Demand' },
{ tier: 2, min: 21, max: 45, title: 'Opportunity Cost' },
{ tier: 3, min: 46, max: 70, title: 'Deadweight Loss' },
{ tier: 4, min: 71, max: 90, title: 'Nash Equilibrium' },
{ tier: 5, min: 91, max: 100, title: 'One in a Monopsony!' },
],
'AP Music Theory': [
{ tier: 1, min: 1, max: 20, title: 'Treble Clef' },
{ tier: 2, min: 21, max: 45, title: 'Circle of Fifths' },
{ tier: 3, min: 46, max: 70, title: 'Authentic Cadence' },
{ tier: 4, min: 71, max: 90, title: 'Neapolitan Sixth' },
{ tier: 5, min: 91, max: 100, title: 'One in an Augmented Sixth!' },
],
'AP Physics 1': [
{ tier: 1, min: 1, max: 20, title: 'Free Body Diagram' },
{ tier: 2, min: 21, max: 45, title: 'Projectile Motion' },
{ tier: 3, min: 46, max: 70, title: 'Conservation of Momentum' },
{ tier: 4, min: 71, max: 90, title: 'Rotational Inertia' },
{ tier: 5, min: 91, max: 100, title: 'One in a Simple Harmonic Oscillator!' },
],
'AP Physics 2': [
{ tier: 1, min: 1, max: 20, title: 'Buoyant Force' },
{ tier: 2, min: 21, max: 45, title: 'Bernoulli Principle' },
{ tier: 3, min: 46, max: 70, title: 'Snells Law' },
{ tier: 4, min: 71, max: 90, title: 'Carnot Efficiency' },
{ tier: 5, min: 91, max: 100, title: 'One in a Photoelectric Threshold!' },
],
'AP Physics C: Electricity and Magnetism': [
{ tier: 1, min: 1, max: 20, title: 'Ohms Law' },
{ tier: 2, min: 21, max: 45, title: 'Coulombs Law' },
{ tier: 3, min: 46, max: 70, title: 'Gauss Law' },
{ tier: 4, min: 71, max: 90, title: 'Faradays Induction' },
{ tier: 5, min: 91, max: 100, title: 'One in a Biot-Savart Integral!' },
],
'AP Physics C: Mechanics': [
{ tier: 1, min: 1, max: 20, title: 'Newtons Second Law' },
{ tier: 2, min: 21, max: 45, title: 'Work-Energy Theorem' },
{ tier: 3, min: 46, max: 70, title: 'Center of Mass' },
{ tier: 4, min: 71, max: 90, title: 'Parallel Axis Theorem' },
{ tier: 5, min: 91, max: 100, title: 'One in a Differential Drag Equation!' },
],
'AP Precalculus': [
{ tier: 1, min: 1, max: 20, title: 'Unit Circle' },
{ tier: 2, min: 21, max: 45, title: 'Logarithm Laws' },
{ tier: 3, min: 46, max: 70, title: 'Rational Asymptote' },
{ tier: 4, min: 71, max: 90, title: 'Sinusoidal Phase Shift' },
{ tier: 5, min: 91, max: 100, title: 'One in a Polar Rose Curve!' },
],
'AP Psychology': [
{ tier: 1, min: 1, max: 20, title: 'Pavlovs Dog' },
{ tier: 2, min: 21, max: 45, title: 'Operant Conditioning' },
{ tier: 3, min: 46, max: 70, title: 'Cognitive Dissonance' },
{ tier: 4, min: 71, max: 90, title: 'Hippocampus Consolidation' },
{ tier: 5, min: 91, max: 100, title: 'One in a Brocas Aphasia!' },
],
'AP Research': [
{ tier: 1, min: 1, max: 20, title: 'Literature Review' },
{ tier: 2, min: 21, max: 45, title: 'Research Gap' },
{ tier: 3, min: 46, max: 70, title: 'IRB Approval' },
{ tier: 4, min: 71, max: 90, title: 'Triangulation Method' },
{ tier: 5, min: 91, max: 100, title: 'One in an Oral Defense!' },
],
'AP Seminar': [
{ tier: 1, min: 1, max: 20, title: 'Stimulus Packet' },
{ tier: 2, min: 21, max: 45, title: 'Multiple Lenses' },
{ tier: 3, min: 46, max: 70, title: 'Line of Reasoning' },
{ tier: 4, min: 71, max: 90, title: 'Counterargument Rebuttal' },
{ tier: 5, min: 91, max: 100, title: 'One in a TMP Synthesis!' },
],
'AP Spanish Language and Culture': [
{ tier: 1, min: 1, max: 20, title: 'Ser vs Estar' },
{ tier: 2, min: 21, max: 45, title: 'Preterite vs Imperfect' },
{ tier: 3, min: 46, max: 70, title: 'Present Subjunctive' },
{ tier: 4, min: 71, max: 90, title: 'Si Clauses' },
{ tier: 5, min: 91, max: 100, title: 'One in an Imperfect Subjunctive!' },
],
'AP Spanish Literature and Culture': [
{ tier: 1, min: 1, max: 20, title: 'Don Quixote' },
{ tier: 2, min: 21, max: 45, title: 'Magical Realism' },
{ tier: 3, min: 46, max: 70, title: 'Siglo de Oro' },
{ tier: 4, min: 71, max: 90, title: 'Soneto Endecasilabo' },
{ tier: 5, min: 91, max: 100, title: 'One in a Gongorismo!' },
],
'AP Statistics': [
{ tier: 1, min: 1, max: 20, title: 'Mean Median Mode' },
{ tier: 2, min: 21, max: 45, title: 'Normal Bell Curve' },
{ tier: 3, min: 46, max: 70, title: 'P-Value Significance' },
{ tier: 4, min: 71, max: 90, title: 'Chi-Square Goodness of Fit' },
{ tier: 5, min: 91, max: 100, title: 'One in a Type II Beta Error!' },
],
'AP Studio Art: 2-D Design': [
{ tier: 1, min: 1, max: 20, title: 'Rule of Thirds' },
{ tier: 2, min: 21, max: 45, title: 'Color Contrast' },
{ tier: 3, min: 46, max: 70, title: 'Figure-Ground Reversal' },
{ tier: 4, min: 71, max: 90, title: 'Sustained Investigation' },
{ tier: 5, min: 91, max: 100, title: 'One in a Selected Works!' },
],
'AP Studio Art: 3-D Design': [
{ tier: 1, min: 1, max: 20, title: 'Sculpture Relief' },
{ tier: 2, min: 21, max: 45, title: 'Positive Negative Space' },
{ tier: 3, min: 46, max: 70, title: 'Armature Structure' },
{ tier: 4, min: 71, max: 90, title: 'Kinetic Balance' },
{ tier: 5, min: 91, max: 100, title: 'One in an Assemblage Maquette!' },
],
'AP Studio Art: Drawing': [
{ tier: 1, min: 1, max: 20, title: 'Contour Line' },
{ tier: 2, min: 21, max: 45, title: 'Cross-Hatching' },
{ tier: 3, min: 46, max: 70, title: 'Atmospheric Perspective' },
{ tier: 4, min: 71, max: 90, title: 'Mark-Making Rhythm' },
{ tier: 5, min: 91, max: 100, title: 'One in a Pentimento!' },
],
'AP United States Government and Politics': [
{ tier: 1, min: 1, max: 20, title: 'Local Town Hall' },
{ tier: 2, min: 21, max: 45, title: 'House Floor' },
{ tier: 3, min: 46, max: 70, title: 'Senate Filibuster' },
{ tier: 4, min: 71, max: 90, title: 'Supreme Court' },
{ tier: 5, min: 91, max: 100, title: 'One in a Veto Overridden!' },
],
'AP United States History': [
{ tier: 1, min: 1, max: 20, title: 'Textbook Bold Term' },
{ tier: 2, min: 21, max: 45, title: 'DBQ Document' },
{ tier: 3, min: 46, max: 70, title: 'Primary Source' },
{ tier: 4, min: 71, max: 90, title: 'Historiography' },
{ tier: 5, min: 91, max: 100, title: 'One in a Footnote!' },
],
'AP World History: Modern': [
{ tier: 1, min: 1, max: 20, title: 'Silk Road' },
{ tier: 2, min: 21, max: 45, title: 'Columbian Exchange' },
{ tier: 3, min: 46, max: 70, title: 'Gunpowder Empire' },
{ tier: 4, min: 71, max: 90, title: 'Syncretic Tradition' },
{ tier: 5, min: 91, max: 100, title: 'One in a Tributary Stele!' },
],
};
