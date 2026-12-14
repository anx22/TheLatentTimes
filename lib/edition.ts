import {originals} from './originals'
import {migrate,pictures,type Story,type Source} from './paper'
const old=originals.map(migrate)
type Part=[string,string,string[],string[],string[],number[],string]
const copy:Record<string,Part>={
echtheit:["The End of Seeing Is Believing","A glass slides across a photograph. A line of handwriting appears. Who wrote it?",[
"Imagine a letter on a table, half hidden by a glass. Drag the glass an inch to the right in a photograph of the scene. The words behind it come into view. Somebody had to put them there.",
"Google says Nano Banana 3 can separate a flat image into layers and fill in the space an object leaves behind. For a designer facing a deadline that sounds heavenly. For a picture editor it’s the moment to put down the pencil.",
"The model never saw behind the glass. It can give us the most beautiful handwriting in the world. It cannot tell us what the letter said.",
"##A picture with papers",
"Google describes two ways of tracking its images. SynthID puts a signal inside the picture. Content Credentials carry signed information about how a file was made. Think of the slip of paper that used to travel with a print through a newspaper office.",
"The people behind the C2PA standard draw a useful distinction. A perfectly staged lie can have impeccable credentials. A genuine photograph can lose its paperwork along the way.",
"##The person outside the frame",
"Suppose two things land on the picture desk tomorrow. A photograph with a valid signature and the number of the woman at the next table. Which would you reach for first?",
"I’d call the woman. Then I’d ask whether anyone took a picture from the other side of the glass."
],["The Last Photograph","What the Watermark Missed"],["Google describes layer separation and filling occluded areas.","Sections 7.2.2–3 explain the limits of provenance and the loss of metadata.","SynthID embeds a signal in generated content."],[2,6,5],"identity"],
buero:["Who Gets to Be a Beginner?","The jobs we want to automate are the ones we learned on.",[
"Here are thirty invoices. Mark anything that looks odd. By the third one you’re still asking what odd means. By the thirtieth, you know.",
"The International Labour Organization estimates that one in four workers worldwide is in an occupation with some exposure to generative AI. Clerical work ranks particularly high. That figure describes tasks a machine might do. It tells us very little about who will be at their desk on Monday.",
"An OECD study covering roughly 2011 to 2024 found slower growth in monotonous tasks in occupations more exposed to AI. Some kinds of information processing grew faster. Most of those years came before the chatbot boom.",
"##The twenty-eight invoices you never see",
"Imagine software that checks all thirty and sends a junior colleague only the two it finds suspicious. We just took away twenty-eight chances to learn what ordinary looks like.",
"Try giving a new hire five ordinary invoices and one dubious one every Friday. Ask for a judgment before revealing what the software thought. A year later, who spots the mistake the software keeps making?"
],["The Missing Apprenticeship"],["The global index estimates exposure by occupation.","The study tracks changes in the mix of tasks."],[2,3],"work"],
banane:["Photoshop Ate the Banana","The tool tipped to kill Photoshop is sitting in its toolbar.",[
"Move the flower left. Four words that can swallow a Friday afternoon. The client means two inches. The retoucher hears the reflection in the vase, the shadow on the table and the missing patch of silk behind the petals.",
"Google says Nano Banana 3 can break a flat image into layers and fill the holes left behind when an object moves. Anyone who has inherited a campaign without the working files knows the appeal.",
"I had a delicious obituary for Photoshop in mind. Then I opened Adobe’s documentation. Among the choices for Generative Fill are Google’s own Nano Banana Pro and Nano Banana 2. Two earlier relatives have already moved in.",
"##The second revision",
"Surprise me on the first pass. On the second, please put that one petal back exactly where it was yesterday. Leave everything else alone.",
"That tiny distinction separates a dazzling demo from a campaign a client will sign off. Give me a file in which I can undo every decision separately and you can have the obituary. I’ll take Friday afternoon."
],["Can Nano Banana Kill Photoshop?"],["Google describes splitting an image into editable layers.","Adobe lists Nano Banana Pro and Nano Banana 2 as choices for Generative Fill."],[2,3],"work"],
strom:["The Cloud Has an Address","You can sell computing power anywhere. Electricity has to reach a particular building.",[
"A server can answer a question in Tokyo and another in Berlin a second later. Both times the electricity has to arrive at the same socket.",
"In its 2025 base case the International Energy Agency projects that data centers worldwide could use about 945 terawatt-hours of electricity in 2030. That includes the rest of our digital lives. Sending AI the entire bill would be quite a trick.",
"The US Energy Department’s 2025 update gives a different kind of number. By 2030 data centers could account for 11.8 percent of US electricity use. One figure is a global quantity, the other a national share.",
"##Four in the afternoon",
"Neither tells you much about the local power line at four on a hot afternoon. A year is a wonderfully convenient unit of time if you want to make a peak disappear.",
"The chart I’d bring to the next town meeting would fit on a postcard. Two lines across a single day. How much power can the grid deliver each hour, and which jobs will the operator agree to move?"
],["Where the Power Runs Out"],["The IEA base case includes all data centers.","US projection for 2030, expressed as a share of national electricity demand."],[2,3],"infrastructure"]
}
const briefs=[
["Can You Hear a Tennis Ball Fly?","A single camera watches a serve from behind the player. OpenAI’s GPT-6.3 Astra demo reconstructs a bird’s-eye view using movement and the sound of each hit.","Even the tennis footage was generated. How well the model would track a real ball in a noisy stadium is still an open question."],
["A New World in an Old Photograph?","Looking for Planet Nine, Toronto researcher Nolan Koblischke found a different point of light. Code written with Claude stacked telescope images along thousands of possible paths.","The point also appeared where predicted in a picture held out of the calculation. An MIT team found the object independently. Its status as a dwarf planet remains open."],
["Millions of Streams. Who Sang It?","The Guardian found examples of AI music without visible labels on five major services. The sample came from an industry report and cannot tell us how often labels are missing.","Spotify’s AI Persona badge answers a question about the identity behind a profile. To find out which parts of a recording were generated, look for the production credits."],
["The Bank Wants to Know Who Logs In","Reuters reports that banks financing some Southeast Asian data centers are asking whether the promised chips can legally be delivered. Those questions have slowed the sharing of loans among lenders.","Even remote access from China can matter to a permit. The cases tell us little about lending across the region as a whole."],
["A Friend Who Never Hangs Up","A European review of 22 publications on young people and AI companions describes a place to rehearse an argument or share a secret. It also documents accounts of lost sleep and strained friendships.","Does talking to a bot make you lonely, or do lonely people talk longer? Much of the evidence is self-reported. One thing designers can decide today is how easy it is to say goodbye."]
]
function adapt(t:Story,i:number):Story{
 const brief=briefs[i-4]
 const [title,deck,paragraphs,others,notes,links,thread]=copy[t.id]||[brief[0],brief[1],[brief[1],brief[2]],[t.sources[0].name+' · '+brief[0]],[],[],['media','science','identity','infrastructure','companions'][i-4]]
 const sources=t.sources.map((v,j)=>({...v,name:v.name.replace("Generatives Füllen","Generative Fill").replace("US-Energieministerium","US Department of Energy").replace(" bei "," at ").replace("Europäische Kommission","European Commission"),note:notes[j]||undefined,group:t.id==='echtheit'&&j!==1?'Google':v.group}))
 const checks=sources.map((x,j)=>({claim:x.note||paragraphs[Math.min(j,1)],url:x.url,paragraph:links[j]||Math.min(j+1,2)}))
 const variants=[title,...others]
 return {...t,id:'en-'+t.id,original:t.id,title,lang:'en',thread,paragraphs,variants,deck,sources,checks,caption:pictures[t.image],reconstructed:true,log:[{role:0,body:sources.map(x=>x.name).join(' · ')},{role:2,body:'English edition · '+title},{role:5,body:notes.at(-1)||paragraphs.at(-1)!},{role:6,body:pictures[t.image]||'A short dispatch, set in type.'}]}
}
const family:Story={id:'mother',date:'2026-12-12',lang:'en',rev:0,title:'The Model Has No Mother',format:'Cover',tone:'Wonder',section:'Culture',thread:'identity',layout:'Portrait',image:'contact',caption:pictures.contact,deck:'We gave her a face. You gave her a childhood.',variants:['The Model Has No Mother','Whose Eyes Did She Get?','How We Made This Cover'],paragraphs:[
'Somewhere, in a family album that doesn’t exist, there ought to be a picture of this woman at six.',
'She’s missing a tooth. She’s furious about the haircut. If we could turn the page, we’d find out whose eyes she got.',
'We made the woman on our cover with an image generator. There was no sitting. We asked for three women in a single strip, each with a different way of looking at us. One looks down. One has her eyes closed. We chose the one who looks back.',
'Here’s the peculiar thing about a contact sheet. In a photographer’s studio, the pictures on either side of the good one might tell you what happened a second earlier and a second later. A shoulder drops. A mouth opens. Somebody laughs.',
'On ours, the woman changes.',
'We could make the missing photograph tonight. We could give her a birthday cake, a bad haircut, the gap in her teeth. We could keep going until we had a whole family album, right down to the thumb over the lens.',
'I keep thinking about the thumb.',
'Who was holding the camera?'
],sources:[],approved:true,status:'Published',stage:7,reconstructed:true,log:[
'Original visual essay commissioned for this edition. The three subjects are fictional.',
'One generated triptych, three frames. The portraits share a brief, not a sitter.',
'“The End of the Supermodel” would require evidence about jobs and bookings. Our subject is the life we imagine behind a face.',
'The images were generated together. Describe the sequence as a constructed contact sheet.',
'The opening imagines a childhood. The third paragraph tells the reader exactly how the portrait came about.',
'The face is invented. Avoid implying that there was a sitting or a real family album.',
'Frame 02 meets the reader’s eye. Frames 01 and 03 look away. Keep all three in the essay.',
'This is a visual essay. The source material is the original triptych reproduced in the article.'
].map((body,role)=>({body,role}))}
export const launchCover=family
const contactNote:Story={
 ...family,title:'One File, Three Models',format:'Picture note',section:'Culture',date:'2026-12-13',
 caption:'AI illustration commissioned for the English launch edition, December 12, 2026.',
 alt:pictures.contact,deck:'The two outtakes are still in the cover file.',
 variants:['One File, Three Models','The Cut That Made the Cover'],
 paragraphs:[
 'For the first English cover, the picture desk asked an image generator for three fictional models in a single strip. The center portrait made the cover.',
 'Switching frames here moves that strip behind a fixed opening in the page. The browser never loads a second portrait.'
 ],log:[
 {role:6,body:'The launch artwork was generated as a single triptych. The middle panel supplied the portrait.'},
 {role:7,body:'Filed as a production note. The original visual essay remains in the December 12 edition.'}
 ]}
export const edition:Story[]=[contactNote,...old.map(adapt),...old]

const dispatches=[{"id":"a6f17e90-4e64-450d-a448-e62d8d7ee741","links":["https://arxiv.org/abs/2612.15631","https://arxiv.org/html/2612.15631v1","https://the-decoder.com/alibabas-qwen-team-unveils-qwen-svg-an-ai-model-that-generates-images-animation-text-and-sound-as-code/"]},{"id":"cee99eca-b90d-4883-b3cd-fcd587229fb9","links":["https://arxiv.org/abs/2612.15599"]}]
const texts=[
['A Sip in 54 Pixels','A cartoon in code lets you change how high a hand lifts a cup of tea.','Take a sip and ask if the tea tastes of lemon. In a scene from Alibaba’s Qwen-SVG paper, a hand and a cup travel two pixels to the right and 54 up.','The numbers are right there in the file. The model turns a written direction into code for both animation and sound. Change the height of the gesture and you can leave the soundtrack alone.','Figure 15 of the December 9 preprint shows six such scenes. How well it will handle the next request remains open. The Decoder also notes the lack of comparisons with other models.'],
['Who Tests the AI Testers?','A hiring algorithm can pass a fairness test when all you change is the list of names.','The job stays the same. So do the résumés. The researchers switch the list from which they draw the applicants’ names. Suddenly the verdict changes.','Nicole Meister and colleagues reviewed 40 papers on bias in AI recruitment. Their preprint describes 762 test configurations. In one example, the selection rate for women fell from 58.43 to 54.83 percent. The measured gap slipped below the threshold set for that test.','Those numbers belong to an experiment. Next time a hiring system passes a fairness test, ask which other tests it would have failed.']
]
dispatches.forEach(({id,links},i)=>{
 const [title,deck,...paragraphs]=texts[i]
 const sources:Source[]=links.map((url,j)=>({url,name:i?'Meister et al. · arXiv':['Qwen-SVG · arXiv','Qwen-SVG · Figure 15','The Decoder'][j],group:i?'Meister et al.':j<2?'Qwen':'The Decoder'}))
 const checks=sources.map(({url},j)=>({url,claim:paragraphs[i?1:j],paragraph:i?2:j+1}))
 edition.splice(1+i,0,{...edition.find(s=>s.id==='en-m1')!,title,deck,paragraphs,variants:[title,i?'The Names on the Résumé':'The Source Code of Tea'],sources,checks,date:'2026-12-12',thread:i?'work':'media',original:id,id:i?'testing-the-test':'a-sip',log:[{role:0,body:sources[0].name},{role:5,body:paragraphs[2]},{role:7,body:'Adapted from the German dispatch. See the original for its full revision history.'}]})
})
