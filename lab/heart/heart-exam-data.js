// Heart page (lab/heart/), part 4: exam practice.
// Original AQA-style questions for GCSE Biology 8461, Foundation tier, sections 4.2.2.2–4.2.2.4.
// Approved by Alaa at Stage 2 (docs/exam-practice/heart/questions-and-mark-scheme.md). Not past-paper material;
// not endorsed by AQA.
//
// Text may use **bold** (the only markup). Part types:
//   tick     Tick (✓) one or more boxes. Auto-marked: each correct tick scores, each extra tick removes a mark.
//   lines    Draw one line from each box on the left. Auto-marked: a left box with two or more lines scores 0.
//   calc     Working space plus an answer line. Auto-marked on the final answer; method marks self-ticked.
//   text     Answer lines. Self-marked by ticking the marking points.
//   extended 6-mark level-of-response answer. Self-marked by choosing a mark from the levels.
// Figures: { svg: 'heart' | 'trace' | 'vein' } drawn by heart-exam.js, or { img: 'path' } for a photograph.

export const PAPER = {
  title: 'Exam practice: the heart and blood vessels',
  tier: 'Foundation tier',
  time: 40,
  label: 'Original AQA-style practice questions, aligned to AQA GCSE Biology 8461.',
  instructions: [
    'Answer all questions.',
    'The marks for each part are shown in brackets.',
    'In all calculations, show clearly how you work out your answer.',
    'Answer a part, then check it or show the mark scheme. Marked answers are locked.'
  ]
};

export const QUESTIONS = [
  {
    n: '01',
    stem: ['A student is revising the structure of the heart.', '**Figure 1** shows a section through a human heart, viewed from the front.'],
    figure: {
      label: 'Figure 1', svg: 'heart',
      alt: 'Section through the heart viewed from the front. Four chambers are labelled A (top left), B (top right), C (bottom left) and D (bottom right). Chamber D has the thickest wall.'
    },
    parts: [
      {
        n: '01.1', type: 'tick', marks: 1, inline: true,
        lead: ['Blood in one chamber has just come back from the lungs.'],
        ask: 'Which chamber in **Figure 1** contains this blood?',
        rubric: 'Tick (✓) **one** box.',
        options: ['A', 'B', 'C', 'D'], correct: [1],
        feedback: {
          right: 'B is the left atrium. Blood from the lungs comes back in the pulmonary vein to the left atrium.',
          wrong: 'The answer is B, the left atrium. The heart is viewed from the front, so its left side is on the right of the diagram. A is the right atrium, which gets blood from the body.'
        },
        scheme: [{ answer: 'B', extra: '', marks: 1, ao: 'AO2', spec: '4.2.2.2' }]
      },
      {
        n: '01.2', type: 'tick', marks: 2,
        ask: 'Which **two** blood vessels carry deoxygenated blood?',
        rubric: 'Tick (✓) **two** boxes.',
        options: ['Aorta', 'Coronary artery', 'Pulmonary artery', 'Pulmonary vein', 'Vena cava'], correct: [2, 4],
        feedback: {
          right: 'The vena cava brings deoxygenated blood from the body, and the pulmonary artery takes it to the lungs.',
          wrong: 'The answers are the pulmonary artery and the vena cava. The pulmonary artery is an artery but carries deoxygenated blood: arteries carry blood away from the heart, whatever its oxygen. The aorta, coronary arteries and pulmonary vein carry oxygenated blood.'
        },
        scheme: [
          { answer: 'pulmonary artery', extra: 'if more than two boxes are ticked, deduct one mark for each extra tick', marks: 1, ao: 'AO1', spec: '4.2.2.2' },
          { answer: 'vena cava', extra: '', marks: 1, ao: 'AO1', spec: '4.2.2.2' }
        ]
      },
      {
        n: '01.3', type: 'lines', marks: 2,
        ask: 'Draw **one** line from each structure to its job.',
        leftHead: 'Structure', rightHead: 'Job',
        left: ['Coronary arteries', 'Valves'],
        right: ['Carry blood from the heart to the lungs', 'Carry oxygenated blood to the heart muscle', 'Control the natural resting heart rate', 'Stop blood flowing backwards'],
        correct: [1, 3],
        feedback: {
          right: 'Coronary arteries carry oxygenated blood to the heart muscle itself, and valves stop blood flowing backwards.',
          wrong: 'Coronary arteries carry oxygenated blood to the heart muscle. Valves stop blood flowing backwards. The pulmonary artery carries blood to the lungs, and cells in the right atrium control the resting heart rate.'
        },
        scheme: [
          { answer: 'coronary arteries → carry oxygenated blood to the heart muscle', extra: 'a structure with two or more lines from it scores no mark', marks: 1, ao: 'AO1', spec: '4.2.2.2' },
          { answer: 'valves → stop blood flowing backwards', extra: '', marks: 1, ao: 'AO1', spec: '4.2.2.2' }
        ]
      }
    ]
  },
  {
    n: '02',
    stem: ['A patient had a blood test.', '**Table 1** shows some of the results.'],
    table: {
      label: 'Table 1',
      head: ['Blood component', 'Patient’s result in cells per mm³', 'Normal range in cells per mm³'],
      rows: [
        ['Red blood cells', '4 800 000', '4 500 000 to 5 500 000'],
        ['White blood cells', '16 000', '4 000 to 11 000'],
        ['Platelets', '60 000', '150 000 to 400 000']
      ]
    },
    parts: [
      {
        n: '02.1', type: 'tick', marks: 2,
        lead: ['Red blood cells are adapted to carry oxygen.'],
        ask: 'Which **two** features help red blood cells to carry oxygen?',
        rubric: 'Tick (✓) **two** boxes.',
        options: ['They contain haemoglobin.', 'They have no nucleus.', 'They produce antibodies.', 'They release antitoxins.', 'They surround pathogens.'], correct: [0, 1],
        feedback: {
          right: 'Haemoglobin carries the oxygen, and having no nucleus leaves more room for haemoglobin.',
          wrong: 'The answers are “They contain haemoglobin” and “They have no nucleus”. Producing antibodies, releasing antitoxins and surrounding pathogens are jobs of white blood cells.'
        },
        scheme: [
          { answer: 'they contain haemoglobin', extra: 'if more than two boxes are ticked, deduct one mark for each extra tick', marks: 1, ao: 'AO1', spec: '4.2.2.3' },
          { answer: 'they have no nucleus', extra: '', marks: 1, ao: 'AO1', spec: '4.2.2.3' }
        ]
      },
      {
        n: '02.2', type: 'tick', marks: 1,
        lead: ['The patient’s platelet count is lower than the normal range.'],
        ask: 'What is most likely to happen to this patient?',
        rubric: 'Tick (✓) **one** box.',
        options: ['A cut takes longer to stop bleeding.', 'Less oxygen is carried in the blood.', 'More pathogens get into the blood.', 'The heart rate becomes irregular.'], correct: [0],
        feedback: {
          right: 'Platelets help the blood to clot, so with fewer platelets bleeding takes longer to stop.',
          wrong: 'The answer is “A cut takes longer to stop bleeding”: platelets help the blood to clot. Carrying oxygen is the job of red blood cells, which are normal here.'
        },
        scheme: [{ answer: 'a cut takes longer to stop bleeding', extra: '', marks: 1, ao: 'AO2', spec: '4.2.2.3' }]
      },
      {
        n: '02.3', type: 'tick', marks: 1,
        ask: 'What does the white blood cell result in **Table 1** suggest about the patient?',
        rubric: 'Tick (✓) **one** box.',
        options: ['The patient has a blocked coronary artery.', 'The patient has an infection.', 'The patient has a leaking heart valve.', 'The patient has a low heart rate.'], correct: [1],
        feedback: {
          right: 'White blood cells defend the body against pathogens, so a high count suggests the body is fighting an infection.',
          wrong: 'The answer is “The patient has an infection”. The white blood cell count is above the normal range, and white blood cells defend the body against pathogens.'
        },
        scheme: [{ answer: 'the patient has an infection', extra: '', marks: 1, ao: 'AO3', spec: '4.2.2.3' }]
      }
    ]
  },
  {
    n: '03',
    stem: ['A person’s heart has been beating irregularly.', 'Doctors fitted the person with an artificial pacemaker.', '**Figure 2** shows an artificial pacemaker.'],
    figure: {
      label: 'Figure 2', img: './media/exam/pacemaker.webp', width: 800, height: 600,
      alt: 'Photograph of an artificial pacemaker: a small, rounded metal case with two thin wires (leads) attached.'
    },
    parts: [
      {
        n: '03.1', type: 'tick', marks: 1,
        lead: ['In a healthy heart, a group of cells controls the natural resting heart rate.'],
        ask: 'Where is this group of cells?',
        rubric: 'Tick (✓) **one** box.',
        options: ['In the left atrium', 'In the left ventricle', 'In the right atrium', 'In the right ventricle'], correct: [2],
        feedback: {
          right: 'The natural pacemaker cells are in the right atrium.',
          wrong: 'The answer is the right atrium: a group of cells there acts as the heart’s natural pacemaker.'
        },
        scheme: [{ answer: 'in the right atrium', extra: '', marks: 1, ao: 'AO1', spec: '4.2.2.2' }]
      },
      {
        n: '03.2', type: 'calc', marks: 2,
        lead: ['**Figure 3** shows two traces from a heart monitor. Each peak on a trace is one heartbeat. Each trace lasts 6 seconds.'],
        figure: {
          label: 'Figure 3', svg: 'trace',
          alt: 'Two heart monitor traces, each lasting 6 seconds. Before the pacemaker was fitted there are 6 peaks with uneven gaps between them. After the pacemaker was fitted there are 7 peaks with equal gaps between them.'
        },
        ask: 'Calculate the person’s heart rate **after** the pacemaker was fitted.',
        use: 'Use **Figure 3**.',
        answerLabel: 'Heart rate =', unit: 'beats per minute', answer: 70,
        scheme: [
          { answer: '7 × 10 or (7 ÷ 6) × 60', extra: 'allow 7 beats in 6 seconds', marks: 1, ao: 'AO2', spec: '4.2.2.2', method: true },
          { answer: '= 70 (beats per minute)', extra: 'allow 70 with no working for 2 marks; allow ecf from an incorrect count, for example 6 peaks → 60 for 1 mark', marks: 1, ao: 'AO2', spec: '4.2.2.2' }
        ]
      },
      {
        n: '03.3', type: 'text', marks: 1, lines: 2,
        ask: 'Give **one** difference between the trace before the pacemaker was fitted and the trace after the pacemaker was fitted.',
        scheme: [{
          answer: 'any one from: the peaks / beats are evenly spaced after (or unevenly spaced before); the heartbeat is regular after (or irregular before); there are more beats after (7) than before (6)',
          extra: 'allow the gaps between peaks are equal after; allow the heart rate is faster after; ignore “the trace is different”; ignore answers about the height of the peaks',
          marks: 1, ao: 'AO3', spec: '4.2.2.2'
        }]
      }
    ]
  },
  {
    n: '04',
    stem: ['Veins carry blood back to the heart.', 'Some people have weak valves in the veins in their legs. These people are told not to stand still for long periods of time.', '**Figure 4** shows a section through a vein in the leg.'],
    figure: {
      label: 'Figure 4', svg: 'vein',
      alt: 'Two drawings of a vein cut open. In X, blood flows up towards the heart and pushes the two flaps of the valve open. In Y, blood starts to flow back down and the two flaps close together.'
    },
    parts: [
      {
        n: '04.1', type: 'text', marks: 1, lines: 2,
        lead: ['In the leg, blood flows from arteries into capillaries and then into veins.'],
        ask: 'Give **one** function of the capillaries.',
        scheme: [{
          answer: 'exchange of substances between the blood and the (body) cells / tissues',
          extra: 'allow a named substance moving between the blood and the cells, for example oxygen or glucose into the cells, carbon dioxide out of the cells; allow diffusion (of named substances) into or out of the blood; ignore “carry blood” / “connect arteries to veins” unqualified',
          marks: 1, ao: 'AO1', spec: '4.2.2.2'
        }]
      },
      {
        n: '04.2', type: 'text', marks: 2, lines: 4,
        ask: 'Explain how the valves in **Figure 4** keep blood flowing towards the heart.',
        scheme: [
          { answer: 'valves open when blood flows towards the heart', extra: 'allow blood pushes the flaps open (Figure 4 X)', marks: 1, ao: 'AO1', spec: '4.2.2.2' },
          { answer: 'valves close if blood (starts to) flow backwards / away from the heart, so they prevent backflow', extra: 'allow flaps meet / shut (Figure 4 Y); allow “stop blood flowing the wrong way”', marks: 1, ao: 'AO1', spec: '4.2.2.2' }
        ]
      },
      {
        n: '04.3', type: 'text', marks: 2, lines: 4,
        ask: 'Suggest why a person with weak valves in their leg veins is told not to stand still for long periods of time.',
        scheme: [
          { answer: 'blood can flow backwards / collect / pool in the leg veins', extra: 'allow less blood returns to the heart', marks: 1, ao: 'AO2', spec: '4.2.2.2' },
          { answer: 'because blood in veins is at low pressure, or because blood has to flow upwards (against gravity) from the legs', extra: 'allow moving the legs helps push blood back towards the heart; ignore “blood stops flowing”', marks: 1, ao: 'AO2', spec: '4.2.2.2' }
        ]
      },
      {
        n: '04.4', type: 'text', marks: 2, lines: 4,
        lead: ['Blood from the legs reaches the heart in the vena cava.'],
        ask: 'Describe the route the blood takes from the vena cava to the lungs.',
        scheme: [
          { answer: '(into the) right atrium, then (the) right ventricle', extra: 'must be in the correct order', marks: 1, ao: 'AO1', spec: '4.2.2.2' },
          { answer: 'then (into the) pulmonary artery (to the lungs)', extra: 'do not accept the pulmonary vein; do not accept any route through the left side of the heart; allow 1 mark for “right atrium → right ventricle → pulmonary artery” with one name wrong', marks: 1, ao: 'AO1', spec: '4.2.2.2' }
        ]
      }
    ]
  },
  {
    n: '05',
    stem: ['A patient has coronary heart disease. One of the patient’s coronary arteries is narrowed.', 'A doctor fitted a stent inside the narrowed coronary artery.', '**Figure 5** shows a stent.'],
    figure: {
      label: 'Figure 5', img: './media/exam/stent.webp', width: 800, height: 300,
      alt: 'Photograph of a stent: a short tube made of fine metal mesh.'
    },
    parts: [
      {
        n: '05.1', type: 'text', marks: 2, lines: 4,
        ask: 'Explain how a stent helps a person with coronary heart disease.',
        scheme: [
          { answer: '(the stent) keeps the (coronary) artery open / widens the artery', extra: 'allow stops the artery narrowing (again)', marks: 1, ao: 'AO1', spec: '4.2.2.4' },
          { answer: 'so more blood (flow) reaches the heart muscle, carrying (more) oxygen', extra: 'allow so the heart muscle gets more oxygen / is not short of oxygen; ignore “more blood to the heart” unqualified; do not accept removes fatty material', marks: 1, ao: 'AO1', spec: '4.2.2.4' }
        ]
      },
      {
        n: '05.2', type: 'calc', marks: 2,
        lead: ['The doctor measured the volume of blood flowing through the coronary artery in 3 minutes, before and after the stent was fitted.', '**Table 2** shows the results.'],
        table: {
          label: 'Table 2',
          head: ['', 'Volume of blood flowing through the coronary artery in 3 minutes in cm³'],
          rows: [['Before the stent was fitted', '45'], ['After the stent was fitted', '120']]
        },
        ask: 'Calculate the rate of blood flow through the coronary artery **after** the stent was fitted.',
        equation: 'rate of blood flow = volume of blood ÷ time',
        use: 'Use **Table 2**.',
        answerLabel: 'Rate of blood flow =', unit: 'cm³ per minute', answer: 40,
        scheme: [
          { answer: '120 ÷ 3', extra: '', marks: 1, ao: 'AO2', spec: '4.2.2.2', method: true },
          { answer: '= 40 (cm³ per minute)', extra: 'allow 40 with no working for 2 marks', marks: 1, ao: 'AO2', spec: '4.2.2.2' }
        ]
      },
      {
        n: '05.3', type: 'calc', marks: 2,
        lead: ['The rate of blood flow **before** the stent was fitted was 15 cm³ per minute.'],
        ask: 'Calculate the percentage increase in the rate of blood flow after the stent was fitted.',
        use: 'Give your answer to the nearest whole number.',
        answerLabel: 'Percentage increase =', unit: '%', answer: 167,
        partial: [{ values: [166.7, 166.67, 166.6, 166.66], marks: 1, note: 'Correct working, but not given to the nearest whole number: 1 mark.' }],
        scheme: [
          { answer: '((40 − 15) ÷ 15) × 100 or (25 ÷ 15) × 100 or 166.7', extra: 'allow ecf from 05.2', marks: 1, ao: 'AO2', spec: '4.2.2.4', method: true },
          { answer: '= 167 (%)', extra: 'allow 167 with no working for 2 marks; 166.7 or 166.67 scores 1 mark only (not to the nearest whole number); 267 (40 ÷ 15 × 100) scores 0', marks: 1, ao: 'AO2', spec: '4.2.2.4' }
        ]
      },
      {
        n: '05.4', type: 'text', marks: 2, lines: 4,
        lead: ['The doctor also told the patient to take statins every day.'],
        ask: 'Suggest why.',
        scheme: [
          { answer: 'statins lower (blood) cholesterol (levels)', extra: '', marks: 1, ao: 'AO2', spec: '4.2.2.4' },
          { answer: '(which) slows down the build-up of fatty material (in the coronary arteries), so the artery (or other coronary arteries) is less likely to narrow again', extra: 'allow stops more fatty material building up; ignore “unblocks the artery”; do not accept “removes the fatty material”', marks: 1, ao: 'AO2', spec: '4.2.2.4' }
        ]
      }
    ]
  },
  {
    n: '06',
    stem: ['A patient has a heart valve that leaks.'],
    parts: [
      {
        n: '06.1', type: 'text', marks: 2, lines: 4,
        ask: 'Explain why a leaking heart valve means that less oxygen reaches the body’s cells.',
        scheme: [
          { answer: '(some) blood flows backwards (through the valve)', extra: 'allow blood leaks back into the atrium / the chamber it came from', marks: 1, ao: 'AO2', spec: '4.2.2.4, 4.2.2.2' },
          { answer: 'so less blood is pumped (out of the heart) to the body (each beat)', extra: 'allow so the heart pumps less blood round the body; ignore “the heart works harder” unqualified; do not accept “less oxygen gets into the blood in the lungs”', marks: 1, ao: 'AO2', spec: '4.2.2.4, 4.2.2.2' }
        ]
      },
      {
        n: '06.2', type: 'extended', marks: 6, lines: 12,
        lead: ['The patient is 35 years old.', 'Doctors can replace the faulty valve with a mechanical valve or a biological valve.', '**Table 3** shows information about the two types of valve.'],
        table: {
          label: 'Table 3',
          head: ['', 'Mechanical valve', 'Biological valve'],
          rows: [
            ['What it is made from', 'Strong man-made materials', 'Tissue from an animal, such as a pig or a cow, or from a human donor'],
            ['How long it usually lasts', '20 years or more', '10 to 15 years'],
            ['Medicine to stop blood clots', 'Must be taken every day for the rest of the patient’s life', 'Usually needed for only a few months after the operation'],
            ['Another operation later', 'Not usually needed', 'Often needed to replace the valve when it wears out']
          ]
        },
        ask: 'Evaluate the use of a mechanical valve and a biological valve for this patient.',
        use: 'Use **Table 3** and your own knowledge.',
        ao: 'AO3', spec: '4.2.2.4',
        levels: [
          { level: 3, marks: '5–6', text: 'The answer decides which valve suits this patient best and backs the decision up. It uses several correct advantages and disadvantages of both valves, and joins them together in a logical way.' },
          { level: 2, marks: '3–4', text: 'The answer gives some advantages or disadvantages of both valves, and links some of them. Any decision is simple and only partly backed up.' },
          { level: 1, marks: '1–2', text: 'The answer gives one or more correct points about one or both valves, but as separate facts with no links between them.' },
          { level: 0, marks: '0', text: 'Nothing worth crediting.' }
        ],
        indicative: [
          { head: 'Mechanical valve: for', points: ['lasts 20 years or more, so it may last much of the patient’s life', 'the patient is only 35, so fewer (or no) further operations are likely', 'each operation has risks, so fewer operations is safer', 'made from man-made materials, so no objections about using animal or human tissue'] },
          { head: 'Mechanical valve: against', points: ['medicine to stop blood clots must be taken every day for life', 'the patient may forget to take the medicine', 'the medicine may have side effects', '(if the medicine is not taken) a blood clot could form'] },
          { head: 'Biological valve: for', points: ['medicine is only needed for a few months', 'no lifelong daily medicine to remember'] },
          { head: 'Biological valve: against', points: ['lasts only 10–15 years, so a 35-year-old will probably need another operation (or more than one)', 'the risks of another operation', 'some people may object to using tissue from animals (for example for religious or ethical reasons) or from a human donor', 'a human donor valve may not be available'] },
          { head: 'Judgement (examples)', points: ['a mechanical valve is better because the patient is young, and it avoids repeated operations even though medicine is needed every day', 'or a biological valve is better because the patient avoids lifelong medicine, accepting a likely second operation', 'either judgement can reach Level 3 if it is supported by reasons'] }
        ],
        levelNotes: [
          'For Level 3, a judgement must be given, supported by points about both valves that link the information to this patient (for example the patient’s age).',
          'For Level 2, points about both valves must be given.'
        ]
      }
    ]
  }
];
