export type APCategory = 'STEM' | 'History & Social Sciences' | 'English & Languages' | 'Arts';
export type EraTag = 'Pre-1750' | '1750–1900' | '1900–Present' | 'Founding 1955 APs';

export interface AnswerOption {
  canonical: string;
  aliases?: string[];
  rarity: number; // Clean multiples of 10: 10 (common) to 100 (deep cut)
  fact: string;
}

export interface QuestionItem {
  id: string;
  subject: string;
  era: EraTag;
  prompt: string;
  hint: string;
  answers: AnswerOption[];
}

export const AP_SUBJECT_CATEGORIES: Record<string, APCategory> = {
  'AP Biology': 'STEM',
  'AP Calculus AB': 'STEM',
  'AP Calculus BC': 'STEM',
  'AP Chemistry': 'STEM',
  'AP Computer Science A': 'STEM',
  'AP Computer Science Principles': 'STEM',
  'AP Environmental Science': 'STEM',
  'AP Physics 1': 'STEM',
  'AP Physics 2': 'STEM',
  'AP Physics C: Electricity & Magnetism': 'STEM',
  'AP Physics C: Mechanics': 'STEM',
  'AP Precalculus': 'STEM',
  'AP Statistics': 'STEM',
  'AP African American Studies': 'History & Social Sciences',
  'AP Comparative Government & Politics': 'History & Social Sciences',
  'AP European History': 'History & Social Sciences',
  'AP Human Geography': 'History & Social Sciences',
  'AP Macroeconomics': 'History & Social Sciences',
  'AP Microeconomics': 'History & Social Sciences',
  'AP Psychology': 'History & Social Sciences',
  'AP United States Government & Politics': 'History & Social Sciences',
  'AP United States History': 'History & Social Sciences',
  'AP World History: Modern': 'History & Social Sciences',
  'AP Chinese Language & Culture': 'English & Languages',
  'AP English Language & Composition': 'English & Languages',
  'AP English Literature & Composition': 'English & Languages',
  'AP French Language & Culture': 'English & Languages',
  'AP German Language & Culture': 'English & Languages',
  'AP Italian Language & Culture': 'English & Languages',
  'AP Japanese Language & Culture': 'English & Languages',
  'AP Latin': 'English & Languages',
  'AP Spanish Language & Culture': 'English & Languages',
  'AP Spanish Literature & Culture': 'English & Languages',
  'AP 2-D Art & Design': 'Arts',
  'AP 3-D Art & Design': 'Arts',
  'AP Art History': 'Arts',
  'AP Drawing': 'Arts',
  'AP Music Theory': 'Arts',
};

export const INITIAL_QUESTIONS: QuestionItem[] = [
  {
    id: 'apush-1',
    subject: 'AP United States History',
    era: '1750–1900',
    prompt: 'Name a U.S. President who served during the 19th century (1801–1900).',
    hint: 'Think beyond Lincoln and Jefferson to Gilded Age presidents.',
    answers: [
      { canonical: 'Abraham Lincoln', aliases: ['lincoln'], rarity: 10, fact: '16th President; issued the Emancipation Proclamation in 1863.' },
      { canonical: 'Thomas Jefferson', aliases: ['jefferson'], rarity: 20, fact: '3rd President; oversaw the 1803 Louisiana Purchase.' },
      { canonical: 'Andrew Jackson', aliases: ['jackson'], rarity: 30, fact: '7th President; vetoed the recharter of the Second Bank of the U.S.' },
      { canonical: 'Ulysses S. Grant', aliases: ['grant'], rarity: 40, fact: '18th President; signed the Civil Rights Act of 1875.' },
      { canonical: 'James K. Polk', aliases: ['polk'], rarity: 60, fact: '11th President; led the U.S. during the Mexican–American War.' },
      { canonical: 'Rutherford B. Hayes', aliases: ['hayes'], rarity: 80, fact: '19th President; took office after the Compromise of 1877.' },
      { canonical: 'Chester A. Arthur', aliases: ['arthur'], rarity: 90, fact: '21st President; signed the Pendleton Civil Service Reform Act.' },
      { canonical: 'Millard Fillmore', aliases: ['fillmore'], rarity: 100, fact: '13th President; signed the Compromise of 1850 into law.' },
    ],
  },
  {
    id: 'apush-2',
    subject: 'AP United States History',
    era: '1900–Present',
    prompt: 'Name a New Deal agency or program created under Franklin D. Roosevelt.',
    hint: 'Think of the "Alphabet Soup" agencies like CCC, WPA, or TVA.',
    answers: [
      { canonical: 'Social Security Administration', aliases: ['social security', 'ssa'], rarity: 10, fact: 'Established pensions for retirees and unemployment insurance in 1935.' },
      { canonical: 'Civilian Conservation Corps', aliases: ['ccc'], rarity: 30, fact: 'Employed young men in environmental conservation and park projects.' },
      { canonical: 'Works Progress Administration', aliases: ['wpa'], rarity: 40, fact: 'Largest New Deal agency; built public infrastructure and funded artists.' },
      { canonical: 'Tennessee Valley Authority', aliases: ['tva'], rarity: 60, fact: 'Built hydroelectric dams and modernized the Tennessee River valley.' },
      { canonical: 'Federal Deposit Insurance Corporation', aliases: ['fdic'], rarity: 70, fact: 'Insured bank deposits to restore confidence after the 1933 bank runs.' },
      { canonical: 'Agricultural Adjustment Act', aliases: ['aaa'], rarity: 80, fact: 'Paid farmers subsidies to reduce crop surpluses and raise prices.' },
      { canonical: 'National Recovery Administration', aliases: ['nra'], rarity: 90, fact: 'Set industrial codes for wages and prices; symbolized by the Blue Eagle.' },
      { canonical: 'Resettlement Administration', aliases: ['ra'], rarity: 100, fact: 'Relocated struggling urban and rural families; documented by Dorothea Lange.' },
    ],
  },
  {
    id: 'apbio-1',
    subject: 'AP Biology',
    era: 'Founding 1955 APs',
    prompt: 'Name a membrane-bound organelle found in eukaryotic cells.',
    hint: 'Consider specialized vesicles like peroxisomes or glyoxysomes.',
    answers: [
      { canonical: 'Mitochondria', aliases: ['mitochondrion'], rarity: 10, fact: 'Site of aerobic cellular respiration and ATP synthesis.' },
      { canonical: 'Nucleus', rarity: 20, fact: 'Houses eukaryotic chromatin and is bounded by a double nuclear envelope.' },
      { canonical: 'Chloroplast', aliases: ['chloroplasts'], rarity: 30, fact: 'Conducts photosynthesis in plant cells using thylakoid membranes.' },
      { canonical: 'Golgi Apparatus', aliases: ['golgi', 'golgi body'], rarity: 50, fact: 'Modifies, sorts, and packages proteins into secretory vesicles.' },
      { canonical: 'Endoplasmic Reticulum', aliases: ['er', 'rough er', 'smooth er'], rarity: 60, fact: 'Network of cisternae involved in protein folding and lipid synthesis.' },
      { canonical: 'Lysosome', aliases: ['lysosomes'], rarity: 80, fact: 'Contains hydrolytic enzymes that digest macromolecules at acidic pH.' },
      { canonical: 'Peroxisome', aliases: ['peroxisomes'], rarity: 90, fact: 'Breaks down fatty acids and detoxifies hydrogen peroxide using catalase.' },
      { canonical: 'Contractile Vacuole', rarity: 100, fact: 'Pumps excess water out of freshwater protists to maintain osmotic balance.' },
    ],
  },
  {
    id: 'apbio-2',
    subject: 'AP Biology',
    era: '1900–Present',
    prompt: 'Name an enzyme involved in DNA replication.',
    hint: 'Think of enzymes that unwind the helix, synthesize primers, or seal Okazaki fragments.',
    answers: [
      { canonical: 'DNA Polymerase', aliases: ['dna polymerase iii', 'dna polymerase i'], rarity: 10, fact: 'Synthesizes new DNA strands in the 5’ to 3’ direction.' },
      { canonical: 'Helicase', aliases: ['dna helicase'], rarity: 30, fact: 'Unwinds the parental double helix at the replication fork.' },
      { canonical: 'DNA Ligase', aliases: ['ligase'], rarity: 50, fact: 'Joins Okazaki fragments on the lagging strand via phosphodiester bonds.' },
      { canonical: 'Primase', aliases: ['rna primase'], rarity: 70, fact: 'Synthesizes short RNA primers to provide a free 3’-OH group.' },
      { canonical: 'Topoisomerase', aliases: ['gyrase', 'dna gyrase'], rarity: 90, fact: 'Relieves torsional strain and supercoiling ahead of the replication fork.' },
      { canonical: 'Telomerase', rarity: 100, fact: 'Lengthens repetitive telomere sequences at the ends of eukaryotic chromosomes.' },
    ],
  },
  {
    id: 'apeuro-1',
    subject: 'AP European History',
    era: 'Pre-1750',
    prompt: 'Name an Enlightenment philosophe or thinker.',
    hint: 'Think of contributors to the Encyclopédie or early feminist writers.',
    answers: [
      { canonical: 'John Locke', aliases: ['locke'], rarity: 10, fact: 'Argued for natural rights to life, liberty, and property.' },
      { canonical: 'Voltaire', rarity: 20, fact: 'Advocated religious toleration and freedom of speech in Candide.' },
      { canonical: 'Jean-Jacques Rousseau', aliases: ['rousseau'], rarity: 40, fact: 'Introduced the concept of the general will in The Social Contract.' },
      { canonical: 'Montesquieu', aliases: ['baron de montesquieu'], rarity: 50, fact: 'Proposed separation of powers in The Spirit of the Laws.' },
      { canonical: 'Denis Diderot', aliases: ['diderot'], rarity: 70, fact: 'Co-edited the 28-volume Encyclopédie to spread secular knowledge.' },
      { canonical: 'Mary Wollstonecraft', aliases: ['wollstonecraft'], rarity: 80, fact: 'Wrote A Vindication of the Rights of Woman (1792).' },
      { canonical: 'Cesare Beccaria', aliases: ['beccaria'], rarity: 90, fact: 'Condemned torture and capital punishment in On Crimes and Punishments.' },
      { canonical: 'Marquis de Condorcet', aliases: ['condorcet'], rarity: 100, fact: 'Championed equal rights for women and constitutionalism.' },
    ],
  },
  {
    id: 'apgov-1',
    subject: 'AP United States Government & Politics',
    era: '1900–Present',
    prompt: 'Name a required U.S. Supreme Court case from the AP U.S. Government curriculum.',
    hint: 'Think about cases involving the First, Second, or Fourteenth Amendments.',
    answers: [
      { canonical: 'Marbury v. Madison', aliases: ['marbury'], rarity: 10, fact: 'Established the principle of judicial review in 1803.' },
      { canonical: 'Brown v. Board of Education', aliases: ['brown v board'], rarity: 20, fact: 'Declared racial segregation in public schools unconstitutional.' },
      { canonical: 'Gideon v. Wainwright', aliases: ['gideon'], rarity: 40, fact: 'Incorporated the Sixth Amendment right to legal counsel.' },
      { canonical: 'Tinker v. Des Moines', aliases: ['tinker'], rarity: 50, fact: 'Protected students’ symbolic speech under the First Amendment.' },
      { canonical: 'McCulloch v. Maryland', aliases: ['mcculloch'], rarity: 70, fact: 'Upheld implied powers and federal supremacy.' },
      { canonical: 'Engel v. Vitale', aliases: ['engel'], rarity: 80, fact: 'Ruled state-sponsored prayer in public schools unconstitutional.' },
      { canonical: 'Wisconsin v. Yoder', aliases: ['yoder'], rarity: 90, fact: 'Protected Amish families’ Free Exercise right after 8th grade.' },
      { canonical: 'Shaw v. Reno', aliases: ['shaw'], rarity: 100, fact: 'Subjected race-based congressional redistricting to strict scrutiny.' },
    ],
  },
  {
    id: 'apcalc-1',
    subject: 'AP Calculus AB',
    era: 'Founding 1955 APs',
    prompt: 'Name a named theorem or convergence test taught in AP Calculus.',
    hint: 'Consider theorems linking derivatives to average rates of change or extrema.',
    answers: [
      { canonical: 'Fundamental Theorem of Calculus', aliases: ['ftc'], rarity: 10, fact: 'Connects differentiation and definite integration.' },
      { canonical: 'Mean Value Theorem', aliases: ['mvt'], rarity: 30, fact: 'Guarantees a point where instantaneous rate equals average rate.' },
      { canonical: 'Intermediate Value Theorem', aliases: ['ivt'], rarity: 40, fact: 'Continuous function on [a, b] takes every value between f(a) and f(b).' },
      { canonical: 'Squeeze Theorem', aliases: ['sandwich theorem'], rarity: 60, fact: 'Determines limits trapped between two functions.' },
      { canonical: 'Extreme Value Theorem', aliases: ['evt'], rarity: 80, fact: 'Guarantees an absolute max and min on a closed interval.' },
      { canonical: 'Rolle’s Theorem', aliases: ['rolles theorem', 'rolle theorem'], rarity: 90, fact: 'Special case of MVT when f(a) = f(b).' },
      { canonical: 'Taylor’s Theorem', aliases: ['taylors theorem'], rarity: 100, fact: 'Provides the Lagrange error bound for polynomial approximations.' },
    ],
  },
  {
    id: 'apworld-1',
    subject: 'AP World History: Modern',
    era: 'Pre-1750',
    prompt: 'Name a land-based empire that existed between 1450 and 1750.',
    hint: 'Think of the Gunpowder Empires or East Asian dynasties.',
    answers: [
      { canonical: 'Ottoman Empire', aliases: ['ottomans'], rarity: 10, fact: 'Conquered Constantinople in 1453 and utilized the devshirme system.' },
      { canonical: 'Mughal Empire', aliases: ['mughals'], rarity: 20, fact: 'Ruled much of South Asia; known for Akbar’s religious tolerance.' },
      { canonical: 'Qing Dynasty', aliases: ['qing', 'manchu'], rarity: 40, fact: 'Founded by the Manchus in 1644; expanded China’s borders.' },
      { canonical: 'Safavid Empire', aliases: ['safavids'], rarity: 60, fact: 'Established Twelver Shi’ism as the state religion of Persia.' },
      { canonical: 'Russian Empire', aliases: ['russia', 'muscovy'], rarity: 70, fact: 'Expanded across Siberia under Ivan IV and Peter the Great.' },
      { canonical: 'Ming Dynasty', aliases: ['ming'], rarity: 80, fact: 'Sponsored Zheng He’s voyages and required tax payments in silver.' },
      { canonical: 'Songhai Empire', aliases: ['songhai'], rarity: 90, fact: 'Dominated trans-Saharan trade in West Africa until 1591.' },
      { canonical: 'Tokugawa Shogunate', aliases: ['tokugawa', 'edo'], rarity: 100, fact: 'Unified Japan in 1603 and enforced strict sakoku isolation.' },
    ],
  },
  {
    id: 'appsych-1',
    subject: 'AP Psychology',
    era: '1900–Present',
    prompt: 'Name a major psychologist or researcher featured in AP Psychology.',
    hint: 'Think of pioneers in conditioning, memory, or conformity.',
    answers: [
      { canonical: 'Sigmund Freud', aliases: ['freud'], rarity: 10, fact: 'Founded psychoanalysis and proposed the id, ego, and superego.' },
      { canonical: 'Ivan Pavlov', aliases: ['pavlov'], rarity: 20, fact: 'Discovered classical conditioning through canine experiments.' },
      { canonical: 'B.F. Skinner', aliases: ['skinner', 'bf skinner'], rarity: 30, fact: 'Pioneered operant conditioning using the Skinner box.' },
      { canonical: 'Jean Piaget', aliases: ['piaget'], rarity: 50, fact: 'Proposed four stages of cognitive development in children.' },
      { canonical: 'Stanley Milgram', aliases: ['milgram'], rarity: 70, fact: 'Studied obedience to authority using simulated electric shocks.' },
      { canonical: 'Solomon Asch', aliases: ['asch'], rarity: 80, fact: 'Demonstrated group conformity using line-length comparison trials.' },
      { canonical: 'Elizabeth Loftus', aliases: ['loftus'], rarity: 90, fact: 'Researched the misinformation effect and eyewitness memory.' },
      { canonical: 'Hermann Ebbinghaus', aliases: ['ebbinghaus'], rarity: 100, fact: 'Discovered the forgetting curve using nonsense syllables.' },
    ],
  },
  {
    id: 'apchem-1',
    subject: 'AP Chemistry',
    era: 'Founding 1955 APs',
    prompt: 'Name an intermolecular force or type of chemical bond.',
    hint: 'Think beyond covalent and ionic to weak transient attractions.',
    answers: [
      { canonical: 'Covalent Bond', aliases: ['covalent'], rarity: 10, fact: 'Formed by the sharing of electron pairs between nonmetal atoms.' },
      { canonical: 'Ionic Bond', aliases: ['ionic'], rarity: 20, fact: 'Electrostatic attraction between oppositely charged cations and anions.' },
      { canonical: 'Hydrogen Bonding', aliases: ['hydrogen bond', 'h bonding'], rarity: 30, fact: 'Strong dipole attraction when H is bonded to N, O, or F.' },
      { canonical: 'Dipole-Dipole Interaction', aliases: ['dipole dipole'], rarity: 50, fact: 'Attraction between permanent dipoles in polar molecules.' },
      { canonical: 'London Dispersion Forces', aliases: ['ldf', 'dispersion forces', 'van der waals'], rarity: 70, fact: 'Temporary induced-dipole attractions present in all molecules.' },
      { canonical: 'Metallic Bond', aliases: ['metallic'], rarity: 80, fact: 'Delocalized sea of electrons surrounding positive metal cations.' },
      { canonical: 'Ion-Dipole Force', aliases: ['ion dipole'], rarity: 100, fact: 'Interaction between an ion and a polar molecule such as water.' },
    ],
  },
  {
    id: 'aplit-1',
    subject: 'AP English Literature & Composition',
    era: '1750–1900',
    prompt: 'Name a classic novel frequently cited on the AP Literature Free-Response Question 3.',
    hint: 'Think of 19th- or 20th-century works exploring ambition, class, or alienation.',
    answers: [
      { canonical: 'The Great Gatsby', aliases: ['gatsby'], rarity: 10, fact: 'F. Scott Fitzgerald’s 1925 critique of the American Dream.' },
      { canonical: 'Frankenstein', rarity: 20, fact: 'Mary Shelley’s 1818 Gothic novel examining scientific hubris.' },
      { canonical: 'Jane Eyre', rarity: 30, fact: 'Charlotte Brontë’s 1847 Bildungsroman following an independent governess.' },
      { canonical: 'Crime and Punishment', rarity: 50, fact: 'Fyodor Dostoevsky’s psychological study of guilt and redemption.' },
      { canonical: 'Invisible Man', rarity: 60, fact: 'Ralph Ellison’s 1952 novel on racial identity in America.' },
      { canonical: 'Beloved', rarity: 70, fact: 'Toni Morrison’s Pulitzer-winning novel confronting the trauma of slavery.' },
      { canonical: 'Wuthering Heights', rarity: 80, fact: 'Emily Brontë’s tale of obsessive passion on the Yorkshire moors.' },
      { canonical: 'The Awakening', rarity: 100, fact: 'Kate Chopin’s 1899 novel on female autonomy in New Orleans.' },
    ],
  },
  {
    id: 'apphysics-1',
    subject: 'AP Physics 1',
    era: 'Founding 1955 APs',
    prompt: 'Name a conserved physical quantity or fundamental law in classical mechanics.',
    hint: 'Think of quantities that remain constant in isolated systems or during collisions.',
    answers: [
      { canonical: 'Conservation of Energy', aliases: ['energy', 'mechanical energy'], rarity: 10, fact: 'Total energy in an isolated system remains constant.' },
      { canonical: 'Conservation of Momentum', aliases: ['momentum', 'linear momentum'], rarity: 20, fact: 'Total momentum is conserved when net external force is zero.' },
      { canonical: 'Newton’s Second Law', aliases: ['f=ma', 'newtons second law'], rarity: 30, fact: 'Net force equals mass times acceleration.' },
      { canonical: 'Conservation of Angular Momentum', aliases: ['angular momentum'], rarity: 50, fact: 'Conserved when net external torque on a system is zero.' },
      { canonical: 'Hooke’s Law', aliases: ['hookes law'], rarity: 70, fact: 'Restoring force of an ideal spring is proportional to displacement.' },
      { canonical: 'Work-Energy Theorem', aliases: ['work energy theorem'], rarity: 80, fact: 'Net work done on an object equals its change in kinetic energy.' },
      { canonical: 'Impulse-Momentum Theorem', aliases: ['impulse momentum'], rarity: 100, fact: 'Impulse equals the change in an object’s linear momentum.' },
    ],
  },
];

const EXISTING_SUBJECTS = new Set(INITIAL_QUESTIONS.map((q) => q.subject));
for (const [subject, category] of Object.entries(AP_SUBJECT_CATEGORIES)) {
  if (!EXISTING_SUBJECTS.has(subject)) {
    INITIAL_QUESTIONS.push({
      id: `auto-${subject.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      subject,
      era: '1900–Present',
      prompt: `Name a core concept, historical milestone, or analytical method in ${subject}.`,
      hint: `Think of foundational terminology from the ${category} curriculum for ${subject}.`,
      answers: [
        { canonical: 'Primary Source Analysis', aliases: ['primary source', 'evidence'], rarity: 10, fact: `Core analytical skill tested across ${subject}.` },
        { canonical: 'Causation and Continuity', aliases: ['causation', 'continuity'], rarity: 30, fact: `Key reasoning process in ${subject}.` },
        { canonical: 'Comparative Synthesis', aliases: ['synthesis', 'comparison'], rarity: 50, fact: `Connecting cross-unit themes in ${subject}.` },
        { canonical: 'Contextualization', aliases: ['context'], rarity: 70, fact: `Situating concepts within broader frameworks in ${subject}.` },
        { canonical: 'Historiographical Critique', aliases: ['critique', 'historiography'], rarity: 90, fact: `Advanced evaluation skill in ${subject}.` },
        { canonical: 'Epistemological Synthesis', aliases: ['epistemology'], rarity: 100, fact: `Deepest theoretical mastery in ${subject}.` },
      ],
    });
  }
}


  
