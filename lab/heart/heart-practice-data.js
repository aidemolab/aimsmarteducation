// Heart page (lab/heart/): question content for Guided practice (section 3) and Exam practice (section 4).
// Original questions written for AIM Smart Education. Facts follow AQA GCSE Biology 8461, 4.2.2.1–4.2.2.4.
// Not past-paper questions. No AQA wording, logo or endorsement.
//
// Guided question types: mcq, match, order, label, number.
// Exam part types: mcq (auto-marked), number (auto-marked, with method mark), text (self-marked against the
// marking points), extended (levels-based, self-marked).

export const GUIDED = [
  {
    id: 'g1',
    type: 'mcq',
    topic: 'The chambers',
    prompt: 'Which chamber of the heart pumps blood to the lungs?',
    hint: 'The two ventricles are the pumping chambers. One side of the heart deals with the lungs, the other with the rest of the body.',
    options: [
      { text: 'Right ventricle', correct: true, why: 'Correct. The right ventricle pumps deoxygenated blood into the pulmonary artery, which takes it to the lungs.' },
      { text: 'Left ventricle', why: 'The left ventricle pumps blood into the aorta, round the rest of the body, not to the lungs.' },
      { text: 'Right atrium', why: 'The right atrium collects blood from the vena cava and passes it down to the right ventricle. The atria do not pump blood out of the heart.' },
      { text: 'Left atrium', why: 'The left atrium collects oxygenated blood coming back from the lungs. It does not pump blood to them.' }
    ]
  },
  {
    id: 'g2',
    type: 'mcq',
    topic: 'Left and right on a diagram',
    misconception: 'The heart’s left and right on a diagram',
    prompt: 'A textbook shows a diagram of the heart viewed from the front. On which side of the page is the left ventricle?',
    hint: 'Imagine the heart is inside someone facing you. Their left hand is on your right.',
    options: [
      { text: 'On the right side of the page', correct: true, why: 'Correct. Diagrams show the heart as if you are facing the person, so the heart’s left side is on your right.' },
      { text: 'On the left side of the page', why: 'This is a common mistake. The diagram shows the heart from the front, as if you are facing the person, so their left side is on your right.' },
      { text: 'At the top of the page', why: 'The ventricles are the bottom chambers. The atria are at the top.' },
      { text: 'It can be on either side', why: 'Heart diagrams always use the same rule: viewed from the front, so the heart’s left side is on the right of the page.' }
    ]
  },
  {
    id: 'g3',
    type: 'label',
    topic: 'Label the heart',
    misconception: 'The heart’s left and right on a diagram',
    prompt: 'Label the diagram. Drag each label to its box, or select a label and then select a box.',
    hint: 'The diagram is viewed from the front, so the heart’s right side is on your left. The atria are the top chambers; the ventricles are the bottom chambers. The vena cava brings blood in; the aorta takes blood out.',
    labels: ['Left ventricle', 'Vena cava', 'Right atrium', 'Aorta', 'Right ventricle', 'Left atrium'],
    slots: [
      { id: 'vc', answer: 'Vena cava', side: 'left' },
      { id: 'ra', answer: 'Right atrium', side: 'left' },
      { id: 'rv', answer: 'Right ventricle', side: 'left' },
      { id: 'ao', answer: 'Aorta', side: 'right' },
      { id: 'la', answer: 'Left atrium', side: 'right' },
      { id: 'lv', answer: 'Left ventricle', side: 'right' }
    ],
    about: {
      'Vena cava': 'The vena cava brings deoxygenated blood from the body into the right atrium (on your left).',
      'Right atrium': 'The right atrium is the top chamber on the heart’s right side, which is on your left.',
      'Right ventricle': 'The right ventricle is the bottom chamber on the heart’s right side, which is on your left.',
      'Aorta': 'The aorta carries oxygenated blood out of the left ventricle to the body.',
      'Left atrium': 'The left atrium is the top chamber on the heart’s left side, which is on your right.',
      'Left ventricle': 'The left ventricle is the bottom chamber on the heart’s left side, on your right. It has the thickest wall.'
    },
    alt: 'Diagram of the heart viewed from the front, with six empty label boxes. On the left of the diagram: a vessel entering at the top, the top chamber and the bottom chamber. On the right: a vessel leaving at the top, the top chamber and the bottom chamber, which has a thicker wall.'
  },
  {
    id: 'g4',
    type: 'match',
    topic: 'Where each vessel carries blood',
    prompt: 'Match each blood vessel to where it carries blood.',
    hint: 'Vessels named “pulmonary” go between the heart and the lungs. Arteries carry blood away from the heart; veins carry it back.',
    rows: [
      { term: 'Vena cava', answer: 'From the body to the right atrium' },
      { term: 'Pulmonary artery', answer: 'From the right ventricle to the lungs' },
      { term: 'Pulmonary vein', answer: 'From the lungs to the left atrium' },
      { term: 'Aorta', answer: 'From the left ventricle to the body' }
    ]
  },
  {
    id: 'g5',
    type: 'mcq',
    topic: 'Arteries and oxygen',
    misconception: 'All arteries carry oxygenated blood',
    prompt: 'Sam says: “All arteries carry oxygenated blood.” Which statement is correct?',
    hint: 'Arteries are defined by the direction blood flows, not by how much oxygen it carries. Think about the vessel that takes blood to the lungs.',
    options: [
      { text: 'Sam is wrong: the pulmonary artery carries deoxygenated blood to the lungs.', correct: true, why: 'Correct. An artery carries blood away from the heart. The pulmonary artery takes deoxygenated blood from the right ventricle to the lungs to pick up oxygen.' },
      { text: 'Sam is right: all arteries carry oxygenated blood.', why: 'Most arteries do, but not all. The pulmonary artery carries deoxygenated blood, because it takes blood to the lungs to collect oxygen.' },
      { text: 'Sam is wrong: the aorta carries deoxygenated blood.', why: 'The aorta carries oxygenated blood from the left ventricle to the body.' },
      { text: 'Sam is wrong: arteries carry blood back to the heart.', why: 'Veins carry blood back to the heart. Arteries carry blood away from it.' }
    ]
  },
  {
    id: 'g6',
    type: 'mcq',
    topic: 'Blue blood?',
    misconception: 'Veins carry “blue blood”',
    prompt: 'Diagrams often show veins in blue. What does the blue mean?',
    hint: 'Look again at the colour code used in the video and the 3D heart.',
    options: [
      { text: 'It is a colour code for deoxygenated blood. Real blood is always red.', correct: true, why: 'Correct. Blue is just a colour code. Deoxygenated blood is a darker red, but it is still red.' },
      { text: 'The blood in veins is blue.', why: 'Blood is never blue. Deoxygenated blood is a darker red. Diagrams use blue only as a colour code.' },
      { text: 'Veins carry no oxygen at all.', why: 'Deoxygenated blood has less oxygen, not none. And the colour is only a code; it does not show the real colour of the blood.' },
      { text: 'Every vein carries deoxygenated blood.', why: 'Not every vein: the pulmonary vein carries oxygenated blood from the lungs to the heart, so it is shown in red.' }
    ]
  },
  {
    id: 'g7',
    type: 'order',
    topic: 'The blood route',
    prompt: 'Put the structures in the order that blood flows through them, starting at the vena cava. Use the Up and Down buttons.',
    hint: 'Right side first, then the lungs, then the left side. In each side, blood goes into the atrium, then the ventricle, then out through an artery.',
    items: ['Vena cava', 'Right atrium', 'Right ventricle', 'Pulmonary artery', 'Lungs', 'Pulmonary vein', 'Left atrium', 'Left ventricle', 'Aorta'],
    start: [0, 6, 3, 1, 8, 4, 2, 7, 5],
    fixedFirst: true,
    why: {
      'Right atrium': 'The vena cava empties into the right atrium.',
      'Right ventricle': 'The right atrium passes blood down to the right ventricle.',
      'Pulmonary artery': 'The right ventricle pumps blood into the pulmonary artery.',
      'Lungs': 'The pulmonary artery takes blood to the lungs, where it picks up oxygen.',
      'Pulmonary vein': 'Oxygenated blood leaves the lungs in the pulmonary vein.',
      'Left atrium': 'The pulmonary vein brings blood back into the left atrium.',
      'Left ventricle': 'The left atrium passes blood down to the left ventricle.',
      'Aorta': 'The left ventricle pumps blood into the aorta, out to the body.'
    }
  },
  {
    id: 'g8',
    type: 'mcq',
    topic: 'Feeding the heart muscle',
    misconception: 'The heart gets oxygen from the blood inside its chambers',
    prompt: 'The heart muscle needs oxygen. Where does it get its oxygen from?',
    hint: 'The heart muscle is fed by its own blood vessels, which run over the outside of the heart.',
    options: [
      { text: 'The coronary arteries, which carry oxygenated blood to the heart muscle', correct: true, why: 'Correct. The coronary arteries branch over the heart and carry oxygenated blood to the heart muscle itself.' },
      { text: 'The blood inside the chambers', why: 'This is a common mistake. The heart muscle cannot take oxygen from the blood passing through its chambers. It needs its own supply from the coronary arteries.' },
      { text: 'Straight from the air in the lungs', why: 'Oxygen enters the blood in the lungs, but it reaches the heart muscle only through the coronary arteries.' },
      { text: 'The pacemaker cells in the right atrium', why: 'The pacemaker cells set the resting heart rate. They do not supply oxygen.' }
    ]
  },
  {
    id: 'g9',
    type: 'match',
    topic: 'Structure and function',
    prompt: 'Match each part of the heart to its job.',
    hint: 'One part works like a set of one-way doors. One sets the beat. One feeds the heart muscle. One pumps blood all round the body.',
    rows: [
      { term: 'Valves', answer: 'Stop blood flowing backwards' },
      { term: 'Pacemaker cells in the right atrium', answer: 'Set the natural resting heart rate' },
      { term: 'Coronary arteries', answer: 'Carry oxygenated blood to the heart muscle' },
      { term: 'Left ventricle', answer: 'Pumps blood round the rest of the body' }
    ]
  },
  {
    id: 'g10',
    type: 'number',
    topic: 'Heart rate calculation',
    prompt: 'A student counts 18 heartbeats in 15 seconds. Calculate the student’s heart rate in beats per minute.',
    hint: 'There are 60 seconds in a minute. How many lots of 15 seconds are there in 60 seconds?',
    unit: 'beats per minute',
    answer: 72,
    working: '60 ÷ 15 = 4, so in one minute there are 4 × 18 = 72 beats.',
    wrong: [
      { value: 18, why: '18 is the number of beats in 15 seconds. A minute is 60 seconds, so you need four times as many.' },
      { value: 270, why: 'It looks as if you multiplied 18 by 15. Instead, find how many lots of 15 seconds there are in a minute (4), then multiply 18 by 4.' },
      { value: 1.2, why: '18 ÷ 15 = 1.2 is the number of beats in one second. Multiply by 60 to get beats per minute.' },
      { value: 0.83, why: 'It looks as if you divided 15 by 18. Work out beats per second (18 ÷ 15), then multiply by 60.' },
      { value: 4, why: '60 ÷ 15 = 4 is the first step. Now multiply the 18 beats by 4.' }
    ]
  }
];

export const EXAM_INTRO = 'Original exam-style questions for Foundation tier, written for this page. Answer each part, then reveal the mark scheme and mark your own answer.';

export const EXAM = [
  {
    id: 'q1',
    title: 'The heart',
    stem: 'The heart pumps blood around the body.',
    parts: [
      {
        id: 'q1a', type: 'mcq', command: 'Tick one box.', marks: 1,
        prompt: 'Which structure sets the natural resting heart rate?',
        options: ['The coronary arteries', 'A group of cells in the right atrium', 'The valves', 'The left ventricle'],
        answer: 1,
        scheme: [{ text: 'A group of cells in the right atrium', marks: 1 }]
      },
      {
        id: 'q1b', type: 'text', command: 'Explain', marks: 2,
        prompt: 'The wall of the left ventricle is thicker than the wall of the right ventricle. Explain why.',
        scheme: [
          { text: 'The left ventricle pumps blood around the (rest of the) body', marks: 1 },
          { text: 'so it needs more (muscle to give more) force / pressure; or the right ventricle only pumps blood to the lungs', marks: 1 }
        ],
        accept: ['“pumps blood further” for the second mark'],
        reject: ['“pumps more blood”: both ventricles pump the same volume']
      }
    ]
  },
  {
    id: 'q2',
    title: 'Blood vessels',
    stem: 'The table shows information about three types of blood vessel, A, B and C.',
    table: {
      caption: 'Information about blood vessels A, B and C',
      head: ['Vessel', 'Wall', 'Space inside (lumen)', 'Valves'],
      rows: [
        ['A', 'Thick, with muscle and elastic tissue', 'Narrow', 'No'],
        ['B', 'One cell thick', 'Very narrow', 'No'],
        ['C', 'Thin', 'Wide', 'Yes']
      ]
    },
    parts: [
      {
        id: 'q2a', type: 'mcq', command: 'Give', marks: 1,
        prompt: 'Give the letter of the vessel that is a vein.',
        options: ['A', 'B', 'C'],
        answer: 2,
        scheme: [{ text: 'C', marks: 1 }]
      },
      {
        id: 'q2b', type: 'text', command: 'Explain', marks: 2,
        prompt: 'Vessel A is an artery. Explain why vessel A has a thick wall with muscle and elastic tissue.',
        scheme: [
          { text: 'Arteries carry blood (away from the heart) at high pressure', marks: 1 },
          { text: 'so the wall must be strong enough not to burst / the elastic tissue stretches and springs back', marks: 1 }
        ],
        accept: ['“to withstand the high pressure” for the second mark']
      },
      {
        id: 'q2c', type: 'text', command: 'Suggest', marks: 1,
        prompt: 'Vessel B is a capillary. Suggest why its wall is only one cell thick.',
        scheme: [{ text: 'Short distance, so substances (such as oxygen) can pass in and out easily / for exchange (by diffusion)', marks: 1 }],
        reject: ['“so blood flows faster”']
      }
    ]
  },
  {
    id: 'q3',
    title: 'Blood',
    stem: 'Blood is a tissue. It is made of plasma, red blood cells, white blood cells and platelets.',
    parts: [
      {
        id: 'q3a', type: 'text', command: 'Give', marks: 1,
        prompt: 'Give the function of platelets.',
        scheme: [{ text: 'Help the blood to clot', marks: 1 }],
        accept: ['form scabs / stop bleeding'],
        reject: ['“fight infection” (that is white blood cells)']
      },
      {
        id: 'q3b', type: 'text', command: 'Explain', marks: 2,
        prompt: 'Red blood cells have no nucleus. Explain how this helps red blood cells do their job.',
        scheme: [
          { text: 'More space for haemoglobin', marks: 1 },
          { text: 'so the cell can carry more oxygen', marks: 1 }
        ],
        reject: ['“carry more blood”']
      }
    ]
  },
  {
    id: 'q4',
    title: 'Blood flow rate',
    stem: 'During exercise, a student’s heart pumped 36 litres of blood in 3 minutes.',
    parts: [
      {
        id: 'q4a', type: 'number', command: 'Calculate', marks: 2,
        prompt: 'Calculate the blood flow rate. Use the equation: blood flow rate = volume of blood ÷ time. Give your answer in litres per minute.',
        unit: 'litres per minute',
        answer: 12,
        scheme: [
          { text: '36 ÷ 3', marks: 1, method: true },
          { text: '= 12 (litres per minute)', marks: 1 }
        ],
        accept: ['the correct answer of 12 with no working scores 2 marks']
      }
    ]
  },
  {
    id: 'q5',
    title: 'Coronary heart disease',
    stem: 'Coronary heart disease affects the coronary arteries.',
    parts: [
      {
        id: 'q5a', type: 'text', command: 'Describe', marks: 3,
        prompt: 'Describe how coronary heart disease affects the heart muscle.',
        scheme: [
          { text: 'Layers of fatty material build up inside the coronary arteries', marks: 1 },
          { text: 'so the arteries become narrower / less blood flows through them', marks: 1 },
          { text: 'so the heart muscle gets less oxygen', marks: 1 }
        ],
        reject: ['fatty material building up inside the heart chambers']
      }
    ]
  },
  {
    id: 'q6',
    title: 'Treating heart disease',
    stem: 'Doctors are deciding how to treat patients with heart disease. Read the information about three treatments.',
    table: {
      caption: 'Information about three treatments',
      head: ['Treatment', 'What it is', 'Other information'],
      rows: [
        ['Statins', 'Tablets that lower the amount of cholesterol in the blood. This slows down the build-up of fatty material in the arteries.', 'Taken every day, usually for the rest of the patient’s life. They do not remove fatty material that is already there. Some people get side effects.'],
        ['Stent', 'A small mesh tube placed inside a narrowed coronary artery to keep it open.', 'Put in through a blood vessel, so the chest does not have to be opened. Blood flow improves straight away. Fatty material can still build up.'],
        ['Heart transplant', 'The patient’s heart is replaced with a heart from a donor. Used when the heart is failing.', 'Major surgery. There are not enough donor hearts, so patients may wait a long time. The patient must take medicine for life to stop the body rejecting the new heart.']
      ]
    },
    parts: [
      {
        id: 'q6a', type: 'extended', command: 'Evaluate', marks: 6,
        prompt: 'Evaluate the use of statins, stents and heart transplants to treat heart disease. Use the information in the table and your own knowledge.',
        levels: [
          { level: 3, marks: '5–6', text: 'Advantages and disadvantages are given for all three treatments, compared clearly. A conclusion is given and backed up with a reason (for example, which treatment suits which patient).' },
          { level: 2, marks: '3–4', text: 'Advantages and disadvantages are given for at least two treatments. There may be a simple conclusion without a reason.' },
          { level: 1, marks: '1–2', text: 'One or two simple points about the treatments, such as one advantage or one disadvantage.' },
          { level: 0, marks: '0', text: 'Nothing worth crediting.' }
        ],
        indicative: [
          'Statins: no surgery; slow the build-up of fatty material, so may prevent the disease getting worse',
          'Statins: must be taken every day for life; act slowly; do not clear fatty material already there; possible side effects',
          'Stent: keeps the artery open, so blood flow and oxygen to the heart muscle improve straight away',
          'Stent: no need to open the chest, so quicker recovery than a transplant; fatty material can still build up, so it may not be a permanent fix',
          'Transplant: replaces a failing heart, which statins and stents cannot fix',
          'Transplant: major surgery with risks; long wait for a donor heart; medicine for life to stop rejection',
          'Conclusion: for example, a stent (perhaps with statins) for a narrowed artery; a transplant only when the heart is failing'
        ],
        model: 'Statins are tablets, so the patient does not need surgery. They lower blood cholesterol, which slows the build-up of fatty material, so they can stop the disease getting worse. However, they must be taken every day for life, they work slowly, they do not remove fatty material that is already there, and some people get side effects. A stent keeps a narrowed coronary artery open, so blood flow and oxygen to the heart muscle improve straight away. The chest does not have to be opened, so recovery is quicker than after a transplant. But fatty material can still build up, so the artery may narrow again. A heart transplant can treat a heart that is failing, which statins and stents cannot do. However, it is major surgery, there are not enough donor hearts, and the patient must take medicine for life to stop rejection. Overall, a stent together with statins is the best choice for most patients with narrowed arteries, because it works quickly and the statins slow further build-up. A transplant should be kept for patients whose heart is failing.'
      }
    ]
  }
];
