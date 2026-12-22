/*
 * Written questions, all original (not copied from any book or past paper).
 * Reading passages were written for this project. Each question: 5 options, one answer
 * (0-based index), and an explanation of why.
 */
(function (root) {
  "use strict";

  const PASSAGES = {
    heat: {
      title: "Cooler cities",
      text: `On a summer afternoon, the centre of a large city can be several degrees warmer than the countryside around it. This "urban heat island" happens because asphalt, concrete and brick absorb sunlight during the day and release the stored heat slowly at night. Cars, air conditioners and factories add heat of their own, and tall buildings block the wind that would otherwise carry warm air away.

The effect is more than uncomfortable. Hot nights prevent the body from recovering after a hot day, and hospital admissions tend to rise during heatwaves, especially among older people. Higher temperatures also increase demand for air conditioning, which in turn releases more heat into the streets: a loop that is hard to break.

Some solutions are surprisingly simple. Trees cool the air by shading surfaces and by releasing water vapour through their leaves. Light-coloured roofs reflect more sunlight than dark ones. Several cities now require new buildings to include green roofs or reflective materials. These measures are not free, and their benefits vary with climate: a reflective roof helps most where summers are long and winters are mild. Still, urban planners increasingly treat temperature as something a city can design, rather than something it simply has to accept.`,
    },
    sleep: {
      title: "What sleep does for memory",
      text: `For a long time, sleep was seen mainly as rest: a pause in which the brain switched off. Research over the past few decades has changed that picture. During sleep, and particularly during deep sleep, the brain appears to replay patterns of activity from the day, strengthening some connections between neurons and weakening others.

In typical experiments, volunteers learn a list of word pairs or a sequence of finger movements in the evening. Half of them sleep normally; the other half are kept awake. When both groups are tested the next day, those who slept usually remember more, even when the tired group is given time to recover before the test. Sleep, it seems, does not just protect new memories from being disturbed; it actively reorganises them.

This does not mean that sleeping more always makes people cleverer. The benefit depends on what was learned and on the quality of sleep, not only its length. Nor are the results equally strong in every study, and researchers still disagree about exactly which stages of sleep matter most for which kinds of memory. What most of them accept is the practical conclusion: staying up all night before an exam is a poor way to remember what you studied.`,
    },
    bike: {
      title: "The bicycle that changed the road",
      text: `The first bicycles of the early nineteenth century had no pedals at all. Riders sat on a wooden frame and pushed themselves along with their feet. Pedals were later attached directly to the front wheel, which created a problem: one turn of the pedals meant one turn of the wheel, so the only way to go faster was a bigger wheel. The result was the "high-wheeler", with a front wheel taller than many of its riders. It was fast, but a sudden stop could throw the rider over the handlebars.

The design that replaced it, known at the time as the "safety bicycle", had two wheels of similar size and a chain that connected the pedals to the rear wheel. Because the gear at the pedals was larger than the gear at the wheel, the wheel turned more than once for each turn of the pedals. Speed no longer depended on wheel size, and riders could put their feet on the ground.

Air-filled tyres, introduced soon afterwards, made the ride far more comfortable. Within a few years cycling had become popular well beyond young sporting men. Some historians argue that the bicycle gave many women a new kind of independence, and that the campaigns of cyclists for smoother roads prepared the ground, quite literally, for the motor car.`,
    },
  };

  const Q = [];
  const add = (section, topic, text, options, answer, explanation, passage) =>
    Q.push({ id: `bank:${Q.length + 1}`, section, topic, text, options, answer, explanation, passage, source: "written" });

  // ===== Reading and comprehension =====
  add("reading", "Main idea", "What is the main point of the passage?",
    ["Cities are hotter than the countryside, and planners can reduce this with design choices.",
      "Air conditioning is the main cause of high temperatures in cities.",
      "Green roofs should be required in every city in the world.",
      "Hospital admissions rise in summer for reasons that are not understood.",
      "Asphalt is the only material that stores heat during the day."],
    0, "The passage explains the urban heat island and ends by saying planners now treat temperature as something a city can design. The other options are details, exaggerations or claims the text doesn't make.", "heat");
  add("reading", "Detail", "According to the passage, how do trees cool the air?",
    ["By absorbing heat at night and releasing it during the day.",
      "By shading surfaces and releasing water vapour through their leaves.",
      "By reflecting sunlight like light-coloured roofs.",
      "By blocking the wind in narrow streets.",
      "By reducing the number of cars in city centres."],
    1, "The third paragraph says trees cool the air \"by shading surfaces and by releasing water vapour through their leaves\".", "heat");
  add("reading", "Inference", "Why does the author describe air conditioning as part of \"a loop that is hard to break\"?",
    ["Because air conditioners stop working during heatwaves.",
      "Because heat makes people use more air conditioning, which releases more heat outside.",
      "Because older people cannot afford air conditioning.",
      "Because air conditioning is banned in some cities.",
      "Because air conditioners block the wind between buildings."],
    1, "Higher temperatures raise demand for air conditioning, and air conditioning adds heat to the streets, which raises temperatures further: a feedback loop.", "heat");
  add("reading", "Vocabulary in context", "In the last paragraph, \"these measures are not free\" most nearly means that they:",
    ["are illegal without permission.",
      "have costs.",
      "are not available to everyone.",
      "are not effective.",
      "are required by law."],
    1, "\"Not free\" here means the measures cost money (or have other costs). The next sentence about benefits varying supports a cost-benefit reading.", "heat");
  add("reading", "Detail", "According to the passage, where does a reflective roof help most?",
    ["Where winters are long and cold.",
      "In cities with many tall buildings.",
      "Where summers are long and winters are mild.",
      "In the countryside around large cities.",
      "In places with many trees."],
    2, "The text says a reflective roof \"helps most where summers are long and winters are mild\".", "heat");

  add("reading", "Main idea", "Which statement best summarises the passage?",
    ["Sleep is a period in which the brain switches off completely.",
      "Sleep appears to actively strengthen and reorganise memories, though details are still debated.",
      "Sleeping more always makes people more intelligent.",
      "Deep sleep is the only stage of sleep that matters for memory.",
      "Experiments on sleep are unreliable and should be ignored."],
    1, "The passage presents evidence that sleep reorganises memories, then adds caveats (benefits vary, researchers disagree on stages).", "sleep");
  add("reading", "Detail", "In the experiments described, what happens to the group kept awake?",
    ["They remember more because they had more time to study.",
      "They usually remember less, even after time to recover.",
      "They remember the same amount as the group that slept.",
      "They forget everything they learned.",
      "They are not tested the next day."],
    1, "\"Those who slept usually remember more, even when the tired group is given time to recover before the test.\"", "sleep");
  add("reading", "Inference", "Why does the passage mention that the tired group is \"given time to recover before the test\"?",
    ["To show that recovery time makes memory worse.",
      "To rule out that the difference is just because the awake group is tired during the test.",
      "To prove that sleep is not important for memory.",
      "To explain why the experiments are done in the evening.",
      "To show that the awake group slept during the recovery time."],
    1, "Letting the awake group recover removes tiredness at test time as an explanation, so the remaining difference points to sleep itself affecting memory.", "sleep");
  add("reading", "Author's attitude", "The author's attitude to the research can best be described as:",
    ["completely dismissive.",
      "enthusiastic and uncritical.",
      "generally accepting, while noting its limits.",
      "angry about how the research was done.",
      "uninterested."],
    2, "The author reports the findings as having \"changed that picture\" but adds that results vary and researchers disagree: accepting with caveats.", "sleep");
  add("reading", "Vocabulary in context", "In the second paragraph, \"actively reorganises them\" refers to:",
    ["word pairs.", "new memories.", "the volunteers.", "the experiments.", "finger movements only."],
    1, "\"Them\" refers back to \"new memories\" in the same sentence.", "sleep");

  add("reading", "Detail", "Why did early pedal bicycles have very large front wheels?",
    ["Because large wheels were safer.",
      "Because one turn of the pedals turned the wheel once, so a bigger wheel meant more speed.",
      "Because chains had not been invented, so riders pushed with their feet.",
      "Because air-filled tyres only fitted large wheels.",
      "Because riders wanted to see over other traffic."],
    1, "Pedals were attached directly to the front wheel, so \"the only way to go faster was a bigger wheel\".", "bike");
  add("reading", "Detail", "What made the \"safety bicycle\" faster without a big wheel?",
    ["Air-filled tyres.",
      "A lighter wooden frame.",
      "A chain and gears that turned the rear wheel more than once per pedal turn.",
      "Pedals attached to the front wheel.",
      "Smoother roads."],
    2, "The larger gear at the pedals and smaller gear at the wheel meant \"the wheel turned more than once for each turn of the pedals\".", "bike");
  add("reading", "Inference", "Why was the safety bicycle described as \"safe\"?",
    ["It had brakes on both wheels.",
      "It was slower than the high-wheeler.",
      "Riders were lower down, could reach the ground, and were less likely to be thrown forward.",
      "It could only be ridden on smooth roads.",
      "It had no pedals."],
    2, "The passage contrasts the high-wheeler, which could throw riders over the handlebars, with the new design where \"riders could put their feet on the ground\".", "bike");
  add("reading", "Vocabulary in context", "\"Prepared the ground, quite literally, for the motor car\" means that cyclists:",
    ["built the first cars.",
      "campaigned for smoother roads that later helped cars.",
      "opposed the introduction of cars.",
      "planted gardens beside roads.",
      "invented air-filled tyres for cars."],
    1, "\"Literally\" plays on the idiom: cyclists' campaigns produced better road surfaces (the ground itself), which cars later used.", "bike");
  add("reading", "Author's claim", "Which statement is presented as an opinion of some historians rather than a fact?",
    ["The first bicycles had no pedals.",
      "High-wheelers could throw riders over the handlebars.",
      "Air-filled tyres made riding more comfortable.",
      "The bicycle gave many women a new kind of independence.",
      "The safety bicycle had two wheels of similar size."],
    3, "The text says \"some historians argue\" that the bicycle gave women independence: an interpretation, not stated as fact.", "bike");

  // ===== Reasoning on texts and data (logic) =====
  add("reasoning", "Logical reasoning", "\"If it rains, the match is cancelled.\" The match was not cancelled. What can you conclude?",
    ["It rained.", "It did not rain.", "The match will be played tomorrow.", "Nothing can be concluded.", "It will rain later."],
    1, "From \"if P then Q\" and \"not Q\" you can conclude \"not P\" (the contrapositive). If it had rained, the match would have been cancelled.");
  add("reasoning", "Logical reasoning", "What is the negation of \"All students passed the exam\"?",
    ["No student passed the exam.", "All students failed the exam.", "At least one student did not pass the exam.", "Some students passed the exam.", "Most students failed the exam."],
    2, "\"All passed\" is false as soon as one student didn't pass. \"No student passed\" is much stronger than the negation.");
  add("reasoning", "Logical reasoning", "\"You can enter only if you have a ticket.\" Which statement must be true?",
    ["If you have a ticket, you can enter.", "If you entered, you have a ticket.", "Everyone with a ticket entered.", "If you don't enter, you have no ticket.", "Tickets are free."],
    1, "\"P only if Q\" means Q is necessary for P: whoever entered must have a ticket. Having a ticket isn't stated to be enough.");
  add("reasoning", "Sets", "In a class of 30 students, 18 play football, 12 play tennis and 5 play both. How many play neither?",
    ["0", "5", "7", "10", "13"],
    1, "Students who play at least one = 18 + 12 − 5 = 25 (subtract those counted twice). Neither = 30 − 25 = 5.");
  add("reasoning", "Logical reasoning", "All engineers in a company use computers. Anna uses a computer. Which conclusion is valid?",
    ["Anna is an engineer.", "Anna is not an engineer.", "Anna may or may not be an engineer.", "All computer users are engineers.", "No engineer is named Anna."],
    2, "\"All engineers use computers\" doesn't say only engineers do. Concluding Anna is an engineer is the error called affirming the consequent.");
  add("reasoning", "Logical reasoning", "Exactly one of these is true: (1) The key is in the drawer. (2) The key is not in the drawer and not in the bag. (3) The key is in the bag. Where is the key, if it's in exactly one of those two places?",
    ["In the drawer", "In the bag", "In neither", "In both", "It can't be determined"],
    4, "If the key is in the drawer, only (1) is true. If it's in the bag, only (3) is true. Both satisfy \"exactly one is true\", so the location can't be determined.");

  // ===== Biology =====
  add("biology", "Cells", "In which organelle does most aerobic respiration (ATP production) take place in a eukaryotic cell?",
    ["Ribosome", "Golgi apparatus", "Mitochondrion", "Nucleus", "Lysosome"],
    2, "The Krebs cycle and oxidative phosphorylation happen in the mitochondria, which produce most of the cell's ATP.");
  add("biology", "Cells", "Where are proteins made in the cell?",
    ["Ribosomes", "Mitochondria", "Lysosomes", "Vacuoles", "Cell membrane"],
    0, "Ribosomes translate messenger RNA into proteins.");
  add("biology", "Cells", "Which feature do prokaryotic cells lack?",
    ["Ribosomes", "DNA", "A cell membrane", "A membrane-bound nucleus", "Cytoplasm"],
    3, "Prokaryotes (bacteria and archaea) have DNA, ribosomes and a membrane, but no nucleus enclosed by a membrane.");
  add("biology", "Molecular biology", "In a double-stranded DNA molecule, 30% of the bases are adenine. What percentage are guanine?",
    ["20%", "30%", "40%", "60%", "70%"],
    0, "A pairs with T, so T = 30% and A + T = 60%. The remaining 40% is G + C, with G = C, so G = 20%.");
  add("biology", "Molecular biology", "How many different codons are possible in the genetic code?",
    ["20", "4", "16", "64", "61"],
    3, "Each codon is 3 bases, each with 4 possibilities: 4³ = 64. (61 of them code for amino acids; 3 are stop codons.)");
  add("biology", "Cell division", "What does mitosis produce from one diploid cell?",
    ["Four haploid cells", "Two genetically identical diploid cells", "Two haploid cells", "Four diploid cells", "One haploid and one diploid cell"],
    1, "Mitosis is one division that gives two cells genetically identical to the parent.");
  add("biology", "Cell division", "What is the result of meiosis in humans?",
    ["Two identical diploid cells", "Four genetically different haploid cells", "Four identical diploid cells", "Two haploid cells", "One egg and one sperm"],
    1, "Meiosis has two divisions and crossing over, giving four haploid cells that differ genetically.");
  add("biology", "Genetics", "Two plants that are both heterozygous (Aa) for a trait are crossed. A is dominant. What is the expected phenotype ratio of the offspring (dominant : recessive)?",
    ["1 : 1", "1 : 2 : 1", "3 : 1", "9 : 3 : 3 : 1", "All dominant"],
    2, "Offspring genotypes are AA, Aa, Aa, aa. Three show the dominant phenotype and one the recessive: 3 : 1. (1 : 2 : 1 is the genotype ratio.)");
  add("biology", "Genetics", "A woman who carries an X-linked recessive disorder has children with an unaffected man. What is the probability that a son is affected?",
    ["0", "1/4", "1/2", "3/4", "1"],
    2, "A son gets his X from his mother, who has one normal and one affected X. So each son has a 1/2 chance of being affected.");
  add("biology", "Biochemistry", "How do enzymes speed up chemical reactions?",
    ["By raising the temperature of the cell", "By lowering the activation energy", "By being used up in the reaction", "By changing the products of the reaction", "By increasing the energy released"],
    1, "Enzymes are catalysts: they provide a pathway with lower activation energy and are not consumed.");
  add("biology", "Plants", "Which are the products of photosynthesis?",
    ["Carbon dioxide and water", "Glucose and oxygen", "Glucose and carbon dioxide", "Oxygen and water", "ATP and carbon dioxide"],
    1, "6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂, using light energy captured in chloroplasts.");
  add("biology", "Transport", "In osmosis, water moves across a partially permeable membrane:",
    ["from a more concentrated solution to a less concentrated one",
      "from a region of lower solute concentration to higher solute concentration",
      "only with the help of ATP",
      "only from cells into blood",
      "in the same direction as the solute"],
    1, "Water moves towards the side with more dissolved solute (lower water potential). It is passive: no ATP is used.");
  add("biology", "Human physiology", "Which hormone lowers blood glucose concentration?",
    ["Glucagon", "Adrenaline", "Insulin", "Thyroxine", "Cortisol"],
    2, "Insulin, from the beta cells of the pancreas, makes cells take up glucose and the liver store it as glycogen. Glucagon does the opposite.");
  add("biology", "Human physiology", "Which component of blood carries most of the oxygen?",
    ["Plasma", "White blood cells", "Platelets", "Haemoglobin in red blood cells", "Antibodies"],
    3, "Oxygen binds to haemoglobin inside red blood cells; only a little dissolves in plasma.");
  add("biology", "Human physiology", "In the ABO system, which blood group can receive red cells from all ABO groups?",
    ["O", "A", "B", "AB", "None of them"],
    3, "Group AB has no anti-A or anti-B antibodies, so it can receive A, B, AB or O red cells (ignoring Rh and other factors).");

  // ===== Chemistry =====
  add("chemistry", "Bonding", "How is the bond in sodium chloride (NaCl) formed?",
    ["Electrons are shared equally", "An electron is transferred from sodium to chlorine", "An electron is transferred from chlorine to sodium", "Protons are shared", "Through hydrogen bonds"],
    1, "Sodium loses its one outer electron to chlorine, forming Na⁺ and Cl⁻ ions held by ionic bonding.");
  add("chemistry", "Periodic table", "How many electrons are in the outer shell of a group 1 element such as potassium?",
    ["1", "2", "7", "8", "It depends on the period"],
    0, "Group 1 (alkali metals) have one valence electron, which is why they form +1 ions.");
  add("chemistry", "Atomic structure", "Isotopes of the same element differ in their number of:",
    ["protons", "electrons", "neutrons", "protons and neutrons", "electron shells"],
    2, "Isotopes have the same atomic number (protons) but different mass numbers, so different numbers of neutrons.");
  add("chemistry", "Reactions", "Balance: CH₄ + __O₂ → CO₂ + 2H₂O. What number goes in the blank?",
    ["1", "2", "3", "4", "1/2"],
    1, "Right side has 2 O (in CO₂) + 2 O (in 2H₂O) = 4 O atoms, so 2 O₂ molecules are needed.");
  add("chemistry", "Reactions", "In a redox reaction, oxidation is:",
    ["gain of electrons", "loss of electrons", "gain of protons", "loss of neutrons", "gain of oxygen only, never anything else"],
    1, "OIL RIG: Oxidation Is Loss, Reduction Is Gain (of electrons). Gaining oxygen is one case of oxidation, not the definition.");
  add("chemistry", "Reactions", "What does a catalyst do?",
    ["Increases the yield at equilibrium", "Is used up and must be replaced", "Speeds up the reaction by lowering activation energy, and is not consumed", "Raises the activation energy", "Changes which products form"],
    2, "A catalyst provides a lower-energy pathway. It speeds up forward and reverse reactions equally, so it doesn't change the equilibrium yield.");

  // ===== Physics =====
  add("physics", "Units", "Which of these is equivalent to one newton?",
    ["kg·m/s", "kg·m/s²", "kg·m²/s²", "J/s", "kg/m²"],
    1, "F = ma, so 1 N = 1 kg × 1 m/s² = 1 kg·m/s². (kg·m²/s² is a joule; J/s is a watt.)");
  add("physics", "Mechanics", "Ignoring air resistance, a 1 kg ball and a 5 kg ball are dropped from the same height at the same time. Which lands first?",
    ["The 1 kg ball", "The 5 kg ball", "They land at the same time", "It depends on the height", "It depends on their volume"],
    2, "Without air resistance every object falls with the same acceleration g, whatever its mass.");
  add("physics", "Waves", "When light passes from air into glass, which property stays the same?",
    ["Speed", "Wavelength", "Frequency", "Direction (always)", "Amplitude (always)"],
    2, "The frequency is set by the source. Speed and wavelength both decrease in glass (v = fλ).");
  add("physics", "Energy", "A machine does 600 J of work in 4 s. What is its power?",
    ["150 W", "2400 W", "600 W", "0.0067 W", "604 W"],
    0, "Power = work / time = 600 J / 4 s = 150 W.");

  const api = { PASSAGES, QUESTIONS: Q };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Bank = api;
})(typeof self !== "undefined" ? self : this);
