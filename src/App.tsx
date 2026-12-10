export type APCategory =
  | 'Unit 1: Foundations of Democracy'
  | 'Unit 2: Branches of Government'
  | 'Unit 3: Civil Liberties & Rights'
  | 'Unit 4: Political Ideologies'
  | 'Unit 5: Political Participation';

export type EraTag = 'Pre-1750' | '1750–1900' | '1900–Present' | 'Founding 1955 APs';

export interface AnswerOption {
  canonical: string;
  aliases?: string[];
  rarity: number;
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
  'Unit 1: Constitutional Foundations': 'Unit 1: Foundations of Democracy',
  'Unit 1: Federalism & Separation of Powers': 'Unit 1: Foundations of Democracy',
  'Unit 2: Congress & Legislative Process': 'Unit 2: Branches of Government',
  'Unit 2: The Presidency & Bureaucracy': 'Unit 2: Branches of Government',
  'Unit 2: The Federal Judiciary': 'Unit 2: Branches of Government',
  'Unit 3: Bill of Rights & Civil Liberties': 'Unit 3: Civil Liberties & Rights',
  'Unit 3: Civil Rights & Equal Protection': 'Unit 3: Civil Liberties & Rights',
  'Unit 4: American Political Ideologies': 'Unit 4: Political Ideologies',
  'Unit 5: Voting, Elections & Campaigns': 'Unit 5: Political Participation',
  'Unit 5: Political Parties, Interest Groups & Media': 'Unit 5: Political Participation',
};

export const REGION_AP_CATALOGS: Record<string, { label: string; courses: string[] }> = {
  'all-units': {
    label: 'Full AP Gov Curriculum (All 5 Units)',
    courses: Object.keys(AP_SUBJECT_CATEGORIES),
  },
  'foundations-branches': {
    label: 'Units 1–2 Focus (Constitution & Three Branches)',
    courses: [
      'Unit 1: Constitutional Foundations',
      'Unit 1: Federalism & Separation of Powers',
      'Unit 2: Congress & Legislative Process',
      'Unit 2: The Presidency & Bureaucracy',
      'Unit 2: The Federal Judiciary',
    ],
  },
  'rights-participation': {
    label: 'Units 3–5 Focus (Rights, Ideologies & Elections)',
    courses: [
      'Unit 3: Bill of Rights & Civil Liberties',
      'Unit 3: Civil Rights & Equal Protection',
      'Unit 4: American Political Ideologies',
      'Unit 5: Voting, Elections & Campaigns',
      'Unit 5: Political Parties, Interest Groups & Media',
    ],
  },
};

export const INITIAL_QUESTIONS: QuestionItem[] = [
  {
    id: 'gov-u1-1',
    subject: 'Unit 1: Constitutional Foundations',
    era: '1750–1900',
    prompt: 'Name one of the 9 Required Foundational Documents in AP U.S. Government.',
    hint: 'Think of the Federalist Papers, Brutus No. 1, or founding charters.',
    answers: [
      { canonical: 'U.S. Constitution', aliases: ['constitution', 'the constitution'], rarity: 10, fact: 'Ratified in 1788; established the framework of the federal government.' },
      { canonical: 'Declaration of Independence', aliases: ['declaration'], rarity: 20, fact: 'Drafted by Thomas Jefferson in 1776; articulated natural rights and popular sovereignty.' },
      { canonical: 'Articles of Confederation', aliases: ['articles'], rarity: 30, fact: 'First U.S. constitution (1781–1789); created a weak central government.' },
      { canonical: 'Federalist No. 10', aliases: ['federalist 10', 'fed 10'], rarity: 40, fact: 'James Madison argued a large republic controls the mischiefs of faction.' },
      { canonical: 'Federalist No. 51', aliases: ['federalist 51', 'fed 51'], rarity: 50, fact: 'Madison explained separation of powers and checks and balances ("Ambition must be made to counteract ambition").' },
      { canonical: 'Letter from a Birmingham Jail', aliases: ['letter from birmingham jail', 'birmingham jail'], rarity: 70, fact: 'Martin Luther King Jr. defended nonviolent civil disobedience against unjust laws.' },
      { canonical: 'Federalist No. 70', aliases: ['federalist 70', 'fed 70'], rarity: 80, fact: 'Alexander Hamilton argued for a single, energetic executive.' },
      { canonical: 'Federalist No. 78', aliases: ['federalist 78', 'fed 78'], rarity: 90, fact: 'Hamilton argued for an independent judiciary with life tenure and judicial review.' },
      { canonical: 'Brutus No. 1', aliases: ['brutus 1'], rarity: 100, fact: 'Anti-Federalist essay warning that a strong national government and the Necessary and Proper Clause would destroy state sovereignty.' },
    ],
  },
  {
    id: 'gov-u1-2',
    subject: 'Unit 1: Federalism & Separation of Powers',
    era: '1750–1900',
    prompt: 'Name a clause of the U.S. Constitution frequently tested in federalism or separation-of-powers disputes.',
    hint: 'Think of Article I, Article IV, or Article VI clauses.',
    answers: [
      { canonical: 'Necessary and Proper Clause', aliases: ['elastic clause', 'necessary and proper'], rarity: 10, fact: 'Article I, Section 8; grants Congress implied powers to carry out enumerated powers.' },
      { canonical: 'Supremacy Clause', aliases: ['supremacy'], rarity: 20, fact: 'Article VI; establishes federal law and the Constitution as the supreme law of the land.' },
      { canonical: 'Commerce Clause', aliases: ['interstate commerce clause', 'commerce'], rarity: 30, fact: 'Article I, Section 8; empowers Congress to regulate interstate and foreign trade.' },
      { canonical: 'Full Faith and Credit Clause', aliases: ['full faith and credit'], rarity: 50, fact: 'Article IV; requires states to respect public acts, records, and judicial proceedings of other states.' },
      { canonical: 'Privileges and Immunities Clause', aliases: ['privileges and immunities'], rarity: 70, fact: 'Article IV; prevents states from discriminating against citizens of other states.' },
      { canonical: 'Take Care Clause', aliases: ['take care'], rarity: 85, fact: 'Article II, Section 3; requires the President to faithfully execute the laws.' },
      { canonical: 'Extradition Clause', aliases: ['extradition'], rarity: 100, fact: 'Article IV, Section 2; requires states to return fugitives charged with crimes to the state from which they fled.' },
    ],
  },
  {
    id: 'gov-u2-1',
    subject: 'Unit 2: Congress & Legislative Process',
    era: '1900–Present',
    prompt: 'Name a formal legislative procedure, committee type, or parliamentary tactic in Congress.',
    hint: 'Think of ways bills are stalled, debated, or reconciled between chambers.',
    answers: [
      { canonical: 'Filibuster', rarity: 10, fact: 'Senate tactic of prolonged speech to delay or block a vote on a bill.' },
      { canonical: 'Cloture', aliases: ['cloture motion', 'rule 22'], rarity: 30, fact: 'Senate vote (requiring 60 senators) to end a filibuster and limit debate.' },
      { canonical: 'Conference Committee', rarity: 45, fact: 'Temporary joint committee formed to resolve differences between House and Senate versions of a bill.' },
      { canonical: 'House Rules Committee', aliases: ['rules committee'], rarity: 60, fact: 'Powerful House committee that sets the terms, time limits, and amendment rules for floor debate.' },
      { canonical: 'Discharge Petition', rarity: 75, fact: 'Petition signed by 218 House members to force a bill out of committee onto the floor.' },
      { canonical: 'Hold', aliases: ['senate hold'], rarity: 90, fact: 'Informal Senate practice where a senator notifies leadership of intent to object to a bill or nomination.' },
      { canonical: 'Unanimous Consent Agreement', aliases: ['unanimous consent'], rarity: 100, fact: 'Agreement by all senators to set rules and time limits for debating a bill.' },
    ],
  },
  {
    id: 'gov-u2-2',
    subject: 'Unit 2: The Presidency & Bureaucracy',
    era: '1900–Present',
    prompt: 'Name a formal or informal power of the President of the United States.',
    hint: 'Consider Article II constitutional powers as well as unilateral tools like executive orders.',
    answers: [
      { canonical: 'Veto', aliases: ['presidential veto'], rarity: 10, fact: 'Constitutional power to reject a bill passed by Congress, subject to a two-thirds override.' },
      { canonical: 'Executive Order', aliases: ['executive orders'], rarity: 20, fact: 'Directive issued by the President that manages operations of the federal government without needing congressional approval.' },
      { canonical: 'Pardon', aliases: ['presidential pardon', 'reprieve'], rarity: 35, fact: 'Article II power to grant reprieves and pardons for federal offenses, except in cases of impeachment.' },
      { canonical: 'Commander in Chief', rarity: 50, fact: 'Constitutional role giving the President supreme command over the U.S. armed forces.' },
      { canonical: 'Pocket Veto', rarity: 65, fact: 'Occurs when the President takes no action on a bill for 10 days and Congress adjourns during that period.' },
      { canonical: 'Executive Agreement', aliases: ['executive agreements'], rarity: 80, fact: 'International agreement made by the President with a foreign leader that does not require Senate ratification.' },
      { canonical: 'Signing Statement', aliases: ['signing statements'], rarity: 95, fact: 'Written pronouncement issued by the President upon signing a bill into law, often explaining how it will be enforced.' },
      { canonical: 'Bully Pulpit', rarity: 100, fact: 'Term coined by Theodore Roosevelt describing the President’s platform to rally public support for an agenda.' },
    ],
  },
  {
    id: 'gov-u2-3',
    subject: 'Unit 2: The Federal Judiciary',
    era: '1900–Present',
    prompt: 'Name a required U.S. Supreme Court case from the AP U.S. Government curriculum.',
    hint: 'Think of landmark decisions on federalism, speech, religion, due process, or redistricting.',
    answers: [
      { canonical: 'Marbury v. Madison', aliases: ['marbury'], rarity: 10, fact: 'Established judicial review in 1803.' },
{ canonical: 'Brown v. Board of Education', aliases: ['brown v board'], rarity: 20, fact: 'Ruled racial segregation in public schools unconstitutional under the Equal Protection Clause.' },
{ canonical: 'Gideon v. Wainwright', aliases: ['gideon'], rarity: 35, fact: 'Incorporated the Sixth Amendment right to legal counsel for felony defendants.' },
{ canonical: 'Tinker v. Des Moines', aliases: ['tinker'], rarity: 45, fact: 'Protected students’ symbolic speech (black armbands) under the First Amendment.' },
{ canonical: 'McCulloch v. Maryland', aliases: ['mcculloch'], rarity: 55, fact: 'Upheld implied powers under the Necessary and Proper Clause and federal supremacy.' },
{ canonical: 'United States v. Lopez', aliases: ['us v lopez', 'lopez'], rarity: 65, fact: 'Limited Congress’s Commerce Clause power by striking down the Gun-Free School Zones Act.' },
{ canonical: 'Citizens United v. FEC', aliases: ['citizens united'], rarity: 75, fact: 'Ruled political spending by corporations and unions is protected First Amendment speech.' },
{ canonical: 'Engel v. Vitale', aliases: ['engel'], rarity: 80, fact: 'Ruled state-sponsored prayer in public schools violates the Establishment Clause.' },
{ canonical: 'McDonald v. Chicago', aliases: ['mcdonald'], rarity: 85, fact: 'Incorporated the Second Amendment right to keep and bear arms to the states.' },
{ canonical: 'Schenck v. United States', aliases: ['schenck'], rarity: 90, fact: 'Established the "clear and present danger" test limiting speech during wartime.' },
{ canonical: 'New York Times Co. v. United States', aliases: ['nyt v us', 'pentagon papers'], rarity: 95, fact: 'Established a heavy presumption against prior restraint on the press.' },
{ canonical: 'Shaw v. Reno', aliases: ['shaw'], rarity: 100, fact: 'Held that racial gerrymandering in redistricting must pass strict scrutiny.' },
],
},
{
id: 'gov-u3-1',
subject: 'Unit 3: Bill of Rights & Civil Liberties',
era: '1750–1900',
prompt: 'Name a specific right or protection guaranteed in the Bill of Rights (Amendments 1–10).',
hint: 'Think beyond free speech to criminal due process, search and seizure, and reserved powers.',
answers: [
{ canonical: 'Freedom of Speech', aliases: ['free speech'], rarity: 10, fact: 'Protected by the First Amendment against government censorship.' },
{ canonical: 'Right to Bear Arms', aliases: ['second amendment', 'bear arms'], rarity: 20, fact: 'Protected by the Second Amendment.' },
{ canonical: 'Protection Against Unreasonable Searches and Seizures', aliases: ['fourth amendment', 'search and seizure'], rarity: 35, fact: 'Protected by the Fourth Amendment; requires probable cause and warrants.' },
{ canonical: 'Freedom of Religion', aliases: ['establishment clause', 'free exercise clause'], rarity: 45, fact: 'Protected by the First Amendment’s Establishment and Free Exercise Clauses.' },
{ canonical: 'Protection Against Self-Incrimination', aliases: ['plead the fifth', 'fifth amendment', 'double jeopardy'], rarity: 60, fact: 'Guaranteed by the Fifth Amendment.' },
{ canonical: 'Right to Legal Counsel', aliases: ['right to an attorney', 'sixth amendment', 'speedy trial'], rarity: 75, fact: 'Guaranteed in criminal prosecutions by the Sixth Amendment.' },
{ canonical: 'Protection Against Cruel and Unusual Punishment', aliases: ['eighth amendment', 'cruel and unusual punishment'], rarity: 85, fact: 'Guaranteed by the Eighth Amendment.' },
{ canonical: 'Reserved Powers of the States', aliases: ['tenth amendment', 'reserved powers'], rarity: 100, fact: 'Tenth Amendment reserves powers not delegated to the federal government to the states or the people.' },
],
},
{
id: 'gov-u3-2',
subject: 'Unit 3: Civil Rights & Equal Protection',
era: '1900–Present',
prompt: 'Name a landmark civil rights law or Constitutional amendment expanding equality or voting rights.',
hint: 'Think of Reconstruction amendments, 19th/24th/26th Amendments, or 1960s civil rights laws.',
answers: [
{ canonical: 'Fourteenth Amendment', aliases: ['14th amendment', 'equal protection clause'], rarity: 10, fact: 'Ratified in 1868; guarantees birthright citizenship, due process, and equal protection of the laws.' },
{ canonical: 'Civil Rights Act of 1964', aliases: ['civil rights act'], rarity: 20, fact: 'Outlawed discrimination based on race, color, religion, sex, or national origin in public accommodations and employment.' },
{ canonical: 'Nineteenth Amendment', aliases: ['19th amendment'], rarity: 30, fact: 'Ratified in 1920; prohibited denying the right to vote on the basis of sex.' },
{ canonical: 'Voting Rights Act of 1965', aliases: ['voting rights act'], rarity: 45, fact: 'Banned literacy tests and authorized federal oversight of voter registration.' },
{ canonical: 'Fifteenth Amendment', aliases: ['15th amendment'], rarity: 60, fact: 'Ratified in 1870; prohibited denying voting rights based on race, color, or previous condition of servitude.' },
{ canonical: 'Title IX', aliases: ['title 9', 'education amendments of 1972'], rarity: 75, fact: 'Prohibits sex-based discrimination in any school or education program receiving federal funding.' },
{ canonical: 'Twenty-Fourth Amendment', aliases: ['24th amendment'], rarity: 90, fact: 'Ratified in 1964; abolished poll taxes in federal elections.' },
{ canonical: 'Americans with Disabilities Act', aliases: ['ada', 'americans with disabilities act of 1990'], rarity: 100, fact: 'Prohibits discrimination against individuals with disabilities and requires reasonable accommodations.' },
],
},
{
id: 'gov-u4-1',
subject: 'Unit 4: American Political Ideologies',
era: '1900–Present',
prompt: 'Name a core American political value or agent of political socialization.',
hint: 'Think of core values like individualism and rule of law, or influences like family and media.',
answers: [
{ canonical: 'Family', aliases: ['parents'], rarity: 10, fact: 'The primary and most influential agent of political socialization for young people.' },
{ canonical: 'Individualism', rarity: 25, fact: 'Core American value emphasizing personal responsibility, self-reliance, and individual liberty.' },
{ canonical: 'Rule of Law', rarity: 40, fact: 'Principle that all individuals and government officials are equally accountable under the law.' },
{ canonical: 'Equality of Opportunity', rarity: 55, fact: 'Belief that all people should have an equal chance to succeed without artificial barriers.' },
{ canonical: 'Limited Government', rarity: 70, fact: 'Principle that government power is restricted by a constitution to protect individual liberties.' },
{ canonical: 'Free Enterprise', aliases: ['capitalism', 'free market'], rarity: 85, fact: 'Economic system based on private property, competition, and minimal government intervention.' },
{ canonical: 'Generational Effect', aliases: ['generational effects', 'life cycle effect'], rarity: 100, fact: 'Shared political attitudes shaped by historical events experienced during a cohort’s youth.' },
],
},
{
id: 'gov-u5-1',
subject: 'Unit 5: Voting, Elections & Campaigns',
era: '1900–Present',
prompt: 'Name a model of voting behavior or a key feature of U.S. presidential elections.',
hint: 'Think of the four voter behavior models (rational choice, prospective, etc.) or Electoral College concepts.',
answers: [
{ canonical: 'Electoral College', rarity: 10, fact: 'System of 538 electors that formally elects the President and Vice President.' },
{ canonical: 'Rational Choice Voting', aliases: ['rational choice'], rarity: 30, fact: 'Voting based on what is perceived to be in the citizen’s individual self-interest.' },
{ canonical: 'Retrospective Voting', aliases: ['retrospective'], rarity: 45, fact: 'Voting to decide whether the party or candidate in power should be reelected based on their recent track record.' },
{ canonical: 'Prospective Voting', aliases: ['prospective'], rarity: 60, fact: 'Voting based on predictions of how a candidate will perform in the future.' },
{ canonical: 'Party-Line Voting', aliases: ['party line', 'straight ticket voting'], rarity: 70, fact: 'Supporting a party by voting for candidates from one political party for all public offices.' },
{ canonical: 'Open Primary', rarity: 85, fact: 'Primary election in which any registered voter can participate regardless of party affiliation.' },
{ canonical: 'Political Efficacy', rarity: 95, fact: 'A citizen’s belief that their vote and political participation can influence government.' },
{ canonical: 'Critical Election', aliases: ['party realignment', 'realignment'], rarity: 100, fact: 'Election that signals a sharp, lasting shift in party coalitions among the electorate.' },
],
},
{
id: 'gov-u5-2',
subject: 'Unit 5: Political Parties, Interest Groups & Media',
era: '1900–Present',
prompt: 'Name a linkage institution, campaign finance entity, or interest group strategy.',
hint: 'Think of PACs, Super PACs, lobbying, amicus briefs, or the iron triangle.',
answers: [
{ canonical: 'Lobbying', aliases: ['lobbyists'], rarity: 10, fact: 'Direct interaction with public officials to influence legislative or regulatory decisions.' },
{ canonical: 'Political Action Committee', aliases: ['pac', 'pacs'], rarity: 25, fact: 'Organization that raises and contributes regulated funds directly to political candidates.' },
{ canonical: 'Super PAC', aliases: ['independent expenditure only committee', 'super pacs'], rarity: 40, fact: 'Raises unlimited funds from corporations, unions, and individuals for independent political ads.' },
{ canonical: 'Iron Triangle', aliases: ['iron triangles'], rarity: 55, fact: 'Mutually beneficial policy relationship among a congressional committee, a bureaucratic agency, and an interest group.' },
{ canonical: 'Amicus Curiae Brief', aliases: ['amicus brief', 'friend of the court'], rarity: 70, fact: 'Legal brief filed by an interest group not party to a case to influence Supreme Court decisions.' },
{ canonical: 'Free Rider Problem', aliases: ['free rider'], rarity: 85, fact: 'Challenge interest groups face when people benefit from collective goods without joining or paying dues.' },
{ canonical: 'Horse-Race Journalism', aliases: ['horse race journalism'], rarity: 95, fact: 'Media coverage that focuses on polling numbers, winners, and losers rather than policy substance.' },
{ canonical: 'Issue Network', aliases: ['issue networks'], rarity: 100, fact: 'Fluid coalition of interest groups, experts, and officials formed around a specific policy issue.' },
],
},
];

### Quick Final Edits in `src/App.tsx`
In your `App.tsx`, update lines 134–141 so the default classes match your new AP Gov units:
```ts
  const [selectedRegion, setSelectedRegion] = useState<string>('all-units');
  const [apCount, setApCount] = useState<number>(5);
  const [myAPClasses, setMyAPClasses] = useState<string[]>([
    'Unit 1: Constitutional Foundations',
    'Unit 2: Congress & Legislative Process',
    'Unit 2: The Federal Judiciary',
    'Unit 3: Bill of Rights & Civil Liberties',
    'Unit 5: Voting, Elections & Campaigns',
  ]);
