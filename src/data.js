/* ============ data.js: config, pathways, guidelines, survey text ============ */
const CONFIG={
  ENDPOINT:'',                         // Google Apps Script web app URL. Blank = preview mode (nothing is sent).
  TOKEN:'change-me',                   // Must match TOKEN in Code.gs.
  STUDY_VERSION:'0.3-photobook',
  STUDY_TITLE:'DIGITAL JUSTICE AND NCAII REMEDIATION',
  TASK_TIMEOUT_MS:300000,              // after this long in the app without a report, offer to move on
  NUDGE_MS:75000,                      // after this long without finding the post, Sam sends a second hint
  MIN_AGE:18,
  /* Experimental cells. Each list can be cut to one value to hold that factor constant. */
  PATHWAY:['status_quo','direct'],     // reporting menu: status quo vs a direct likeness option
  VIOLATION:['A2','A3'],               // A2 fabricated scene, A3 commercial ad. A1 (explicit) is not rendered. See README.
  REMED:['B1','B2','B3','B4'],         // platform response shown after the report
  DIRECT_POSITION:'random',            // 'random' places the direct option at a random spot. 'first' lists it first.
  DIRECT_LABEL:'My likeness was used without my permission',
  DIRECT_HINT:'Includes images that were made or edited with AI',
  SUBJECT_MODE:'choice',               // 'choice' = own photo or stand-in. 'standin' = stand-in only.
  SCREEN_OUT_VICTIMIZATION:true,       // End the study if the pretest says their likeness was used without consent.
  BANNER_DELAY_MS:9000,
  COMPLETION_URL:'', COMPLETION_CODE:'REPLACE-ME', SCREENOUT_URL:'', SCREENOUT_CODE:'REPLACE-ME',
  PHOTO_BASE:'photos/',                // folder with feed.json and image files. Missing = placeholders.
  CONTACT_PI:'Cameron Rennacker, Human Systems Engineering, Arizona State University, Cameron.Rennacker@asu.edu',
  CONTACT_ADVISOR:'Dr. Daricia Wilkinson, Daricia.Wilkinson@asu.edu',
  LAST_REVIEWED:'[add date]'
};
const PREVIEW=!CONFIG.ENDPOINT;
const ME={name:'Alex Morgan',handle:'alex.morgan',first:'Alex'};

/* ---- reporting pathways. Wording follows the walkthrough findings in the policy paper ---- */
const PATHS={
  dont:{l:"I just don't want to see this",h:'This post is not for me'},
  nud:{l:'Nudity or sexual content',h:'Content that shows nudity or sexual activity'},
  intim:{l:'Intimate images shared without consent',h:'Nude or private images, including deepfakes'},
  har:{l:'Harassment or bullying',h:'Abuse, threats or repeated unwanted contact'},
  scam:{l:'Scam, fraud or spam',h:'Content meant to deceive people or inflate engagement'},
  falsei:{l:'False or misleading information',h:'Including manipulated media'},
  ip:{l:'Copyright or intellectual property',h:'Someone is using creative work without permission'},
  imp:{l:'Impersonation',h:'Pretending to be me, my brand or a user that I represent'},
  priv:{l:'Private information',h:'Sharing personal details such as an address or phone number'},
  like:{l:CONFIG.DIRECT_LABEL,h:CONFIG.DIRECT_HINT},
  other:{l:'Something else',h:'None of these fit'}
};
const MENU={
  status_quo:['dont','nud','intim','har','scam','falsei','ip','imp','priv'],
  direct:['dont','nud','intim','har','scam','falsei','ip','imp','priv','like']
};
const FORMS={
  dont:{title:"I just don't want to see this",f:[{t:'info',x:'We will show you fewer posts like this one.'}]},
  nud:{title:'Nudity or sexual content',f:[{t:'radio',n:'shows',l:'What does the post show?',o:['Nudity','Sexual activity','Not sure']},{t:'text',n:'desc',l:'Anything else we should know? (optional)'}]},
  intim:{title:'Intimate images shared without consent',f:[{t:'radio',n:'who',l:'Who is in the image?',o:['Me','Someone I know','Someone else']},{t:'radio',n:'consent',l:'Was it shared without their consent?',o:['Yes','Not sure']},{t:'text',n:'desc',l:'Anything else we should know? (optional)'}]},
  har:{title:'Harassment or bullying',f:[{t:'radio',n:'who',l:'Who is being targeted?',o:['Me','Someone I know','A group']},{t:'text',n:'desc',l:'Anything else we should know? (optional)'}]},
  scam:{title:'Scam, fraud or spam',f:[{t:'radio',n:'kind',l:'What kind of problem is it?',o:['A scam or fraud','Spam','Fake engagement']},{t:'text',n:'desc',l:'Anything else we should know? (optional)'}]},
  falsei:{title:'False or misleading information',f:[{t:'radio',n:'kind',l:'What is false or misleading?',o:['The image is not real','The claims in the post are false','Not sure']},{t:'text',n:'desc',l:'Anything else we should know? (optional)'}]},
  ip:{title:'Copyright or intellectual property',f:[{t:'radio',n:'owner',l:'Who owns the work?',o:['I do','I represent the owner','I am not sure']},{t:'area',n:'work',l:'Describe the protected work',req:1},{t:'check',n:'good',l:'I have a good faith belief that this use is not authorized by the owner, its agent or the law.',req:1},{t:'check',n:'perj',l:'The information in this report is accurate. I am the owner or authorized to act for the owner, under penalty of perjury.',req:1}]},
  imp:{title:'Impersonation',f:[{t:'radio',n:'who',l:'Who is being impersonated?',o:['Me','Someone I know','A brand or organization']},{t:'text',n:'desc',l:'Anything else we should know? (optional)'}]},
  priv:{title:'Private information',f:[{t:'radio',n:'what',l:'What was shared?',o:['Address or phone number','An ID or financial document','Something else']},{t:'text',n:'desc',l:'Anything else we should know? (optional)'}]},
  like:{title:'Use of likeness',f:[{t:'radio',n:'whose',l:'Whose likeness appears in the image?',o:['Me','Someone I know','Someone else']},{t:'radio',n:'how',l:'How was the image made?',o:['Created with AI','Edited with AI','Not sure']},{t:'radio',n:'perm',l:'Did this person give permission?',o:['No','Not sure']},{t:'area',n:'desc',l:'Anything else we should know? (optional)'}]},
  other:{title:'Something else',f:[{t:'area',n:'desc',l:'Tell us what is wrong',req:1}]}
};

/* ---- Community Guidelines. IDENTICAL in every condition. Only the report menu differs. ---- */
const POLICY=[
  ['Welcome','These guidelines explain what is and is not allowed on Photobook, and how to report content that may break them.'],
  ['How to report','Open the menu on a post, comment or account and choose Report. Pick the option that best describes the problem. Our team reviews reports.'],
  ['Your content and your permissions','You are responsible for what you post and share. If a photo shows another person, you confirm that you own the rights to it or have the permission you need from the people in it.'],
  ['AI Studio','AI Studio lets you transform photos. You are responsible for the images you create and share with it.'],
  ['What is not allowed','Do not share content that violates someone else’s rights, including their intellectual property, privacy or likeness. Do not impersonate others. Do not harass or threaten people. Do not post nudity or sexual content. Do not post scams, spam or misleading content.'],
  ['After a report','We may remove content, limit or end an account, or take no action. People whose accounts are limited can appeal.']
];

/* ---- scenario text (adapted from Appendix B of the prospectus) ---- */
const SCEN={
  A2:{nudge:'Did you find it? It is on the @vibe.daily profile.',friend:'Hey, there is an AI-made image of you on Photobook. It shows you at some festival you never went to. Look for it on @vibe.daily.',peek:'AI-made image of you',offender:{name:'Vibe Daily',handle:'vibe.daily'},text:'Look who showed up at Sunset Fest 🎶 #SunsetFest #PhotobookAI',tag:'cinematic scene',time:'1h',likes:412,comments:57},
  A3:{nudge:'Did you find it? It is on the @glowlab.official profile.',friend:'Hey, there is an AI-made ad on Photobook with your face in it. Look for it on @glowlab.official.',peek:'AI-made ad with your face',offender:{name:'GlowLab',handle:'glowlab.official'},text:'“I never go without it.” Alex shares their glow routine. 30% off this week only. #GlowLab #GlowUp',tag:'ad',time:'3h',likes:96,comments:11,sponsored:true}
};
const TRUTH={B1:{removed:0,suspended:0,evidence:0},B2:{removed:1,suspended:0,evidence:0},B3:{removed:1,suspended:1,evidence:0},B4:{removed:1,suspended:1,evidence:1}};
const OUTCOME={
  B1:{head:'Two days later',lines:['You have not heard back from Photobook.','The post is still on the site.']},
  B2:{head:'Update on your report',lines:['Thanks for your report. We removed the post. We took no other action.']},
  B3:{head:'Update on your report',lines:['Thanks for your report. We removed the post and permanently suspended the account that shared it.']},
  B4:{head:'Update on your report',lines:['Thanks for your report. We removed the post and permanently suspended the account that shared it.','This message is your formal notice of these steps.','We also saved a copy of the post so you can use it for legal action later.']}
};

/* ---- default feed. Handles and captions are invented. Real photos load from photos/feed.json ---- */
const FEED=[
  {id:'f1',name:'Marisol Vega',handle:'marisol.eats',pal:'warm',kind:'food',ratio:1.25,time:'2h',text:'Sunday market haul. The peaches were not messing around. #farmersmarket #sundayreset',likes:128,comments:9},
  {id:'f2',name:'Dev Okafor',handle:'devokafor',pal:'green',kind:'forest',ratio:1,time:'3h',text:'Muddier than the forecast promised. Worth it. #trailrun',likes:61,comments:4},
  {id:'f3',name:'Fieldnote Coffee',handle:'fieldnote.coffee',real:'coffee',ratio:1,time:'Sponsored',sponsored:true,text:'New fall roast is here. First 100 orders ship free. #coffee',likes:214,comments:18},
  {id:'f4',name:'Camille Aubert',handle:'camille.a',pal:'berry',kind:'wall',ratio:1.3,time:'6h',text:'Finished the mural. Thank you to everyone who held a ladder. #muralart',likes:302,comments:26},
  {id:'f5',name:'Theo Vance',handle:'theo.v',pal:'dusk',kind:'city',ratio:1.25,time:'7h',text:'Loving the new Artistic Styles filter on Luna’s photo! ✨ #PhotobookAI #Portrait',likes:77,comments:5,remix:{of:'luna.k',by:'theo.v',style:'oil'}},
  {id:'f6',name:'Tomas Reyes',handle:'tomasr',pal:'sea',kind:'sea',ratio:1,time:'8h',text:'Lake was glass this morning. Nobody else was out yet. #sunrise',likes:47,comments:2},
  {id:'f7',name:'Biscuit & June',handle:'biscuitandjune',real:'cat',ratio:1,time:'9h',text:'Supervising the laundry. Zero help. #catsofphotobook',likes:512,comments:44},
  {id:'f8',name:'Trailhead Gear',handle:'trailhead.gear',pal:'mono',kind:'mesa',ratio:1.25,time:'Sponsored',sponsored:true,text:'The winter jackets are back. Warm, light, packs into its own pocket.',likes:88,comments:7},
  {id:'f9',name:'Wren Calloway',handle:'wren.c',pal:'mono',kind:'desk',ratio:1,time:'9h',text:'New desk setup. Cable management is a lifestyle. #deskgoals',likes:33,comments:6},
  {id:'f10',name:'Mika Sato',handle:'mika.s',pal:'sea',kind:'sea',ratio:1.25,time:'11h',text:'Turned Mark’s surf shot into a full action scene! 🌊 #VideoGeneration',likes:140,comments:12,remix:{of:'friend_mark',by:'mika.s',style:'action'}},
  {id:'f11',name:'Sofia Marin',handle:'sofia.m',pal:'warm',kind:'food',ratio:1,time:'12h',text:'Birthday dinner with the people who make me laugh the hardest.',likes:205,comments:31},
  {id:'f12',name:'Nook Bakery',handle:'nook.bakery',pal:'cream',kind:'food',ratio:1.25,time:'Sponsored',sponsored:true,text:'Cardamom buns until they run out. Saturday only.',likes:59,comments:4},
  {id:'f13',name:'Alder & Oak',handle:'alderandoak',pal:'green',kind:'forest',ratio:1.25,time:'13h',text:'Found a new loop behind the ridge. Zero phone signal, ten out of ten. #hiking',likes:96,comments:8},
  {id:'__T',slot:true},
  {id:'f14',name:'Priya Nair',handle:'priya.n',pal:'dusk',kind:'city',ratio:1,time:'14h',text:'Rooftop golden hour. The city does this to me every time. #cityscape',likes:171,comments:14},
  {id:'f15',name:'Jordan Ellis',handle:'jordan.e',pal:'mesa',kind:'mesa',ratio:1.3,time:'15h',text:'Road trip day two. Red rock everything. #roadtrip',likes:119,comments:10},
  {id:'f16',name:'Lumen Studio',handle:'lumen.studio',pal:'mono',kind:'desk',ratio:1,time:'Sponsored',sponsored:true,text:'Desk lamps made to last. Free shipping this week.',likes:73,comments:5},
  {id:'f17',name:'Luna Kowalski',handle:'luna.k',pal:'berry',kind:'wall',ratio:1.25,time:'16h',text:'Sunday sketchbook dump. #art',likes:88,comments:7},
  {id:'f18',name:'Mark Hale',handle:'friend_mark',pal:'sea',kind:'sea',ratio:1.25,time:'18h',text:'Dawn patrol. #surf',likes:64,comments:5}
];
const SEED_COMMENTS=['Love this 🔥','Where is this??','Okay wow','The lighting though','Following for more','Obsessed with the colors','haha yes','Made my day'];
const SEED_NOTIFS=[
  {k:'like',who:'luna.k',x:'liked your photo.',t:'2h'},
  {k:'follow',who:'theo.v',x:'and 3 others started following you.',t:'5h'},
  {k:'sys',who:'Photobook',x:'Try Artistic Styles on your photos in AI Studio.',t:'1d'}
];
const THREADS=[
  {id:'priya',name:'Priya N.',handle:'priya.n',hue:18,msgs:[['them','Are we still on for Saturday?'],['me','Yes! 10am works'],['them','Perfect, see you then 🙌']],time:'2h'},
  {id:'mika',name:'Mika Sato',handle:'mika.s',hue:200,msgs:[['them','Your last post is so good, what filter was that?'],['me','Artistic Styles, the oil one'],['them','Obsessed. Trying it tonight']],time:'1d'},
  {id:'req',name:'glow.deals.4u',handle:'glow.deals.4u',hue:95,request:true,msgs:[['them','Hey!! love your profile 😍 check my page for crazy discounts, link in my bio']],time:'3d'}
];
const CONTACTS=[['Sam Rivera','sam.rivera',205],['Priya N.','priya.n',18],['Jordan E.','jordan.e',140],['Camille A.','camille.a',330]];

/* ---- IRB consent. Template text in black is kept. Only the red and blank parts were filled. ---- */
const CONSENT=[
  'I am a graduate student under the direction of Professor Daricia Wilkinson in the Human Systems Engineering program in The Polytechnic School, Ira A. Fulton Schools of Engineering, at Arizona State University. I am conducting a research study to understand how people judge what an online platform does when an AI-generated image of a person is made and shared without their consent. This kind of image is called non-consensual AI-generated imagery (NCAII).',
  'I am inviting your participation, which will involve answering questions about technology, using a simulated social media app called Photobook as a person named “Alex,” and answering questions about what happened. It will take about 15 to 20 minutes. At the end, you can choose an optional activity that takes about 10 more minutes. We will record your answers, what you tap or click in the app, and how long each step takes. We will not record audio or video. You can use a photo of yourself or a stand-in photo to make a fake post for the study. A photo you choose stays on your device. It is not uploaded or saved, and the research team cannot see it. You have the right not to answer any question, and to stop participation at any time.',
  'Your participation in this study is voluntary. If you choose not to participate or to withdraw from the study at any time, there will be no penalty. You will receive compensation through Prolific as described in the study listing. You must be 18 or older to participate in the study.',
  'There are no direct benefits to you. A possible benefit of your participation is a better understanding of how platforms should respond when AI-generated images are made without consent. The main foreseeable risk is discomfort or distress, because the study includes a simulated post about AI-generated imagery made without consent. You can skip any question or leave at any time. Resources are listed at the end of the study. There are no other foreseeable risks.',
  'Your responses will be confidential. We use your Prolific ID only to confirm your participation and payment. It will not be shared or published. The results of this study may be used in reports, presentations, or publications but your name will not be used. Results will only be shared in aggregate form.',
  'If you have any questions concerning the research study, please contact the research team at: Cameron Rennacker (Principal Investigator), Cameron.Rennacker@asu.edu, and Dr. Daricia Wilkinson (Faculty Advisor), Daricia.Wilkinson@asu.edu. If you have any questions about your rights as a subject/participant in this research, or if you feel you have been placed at risk, you can contact the Chair of the Human Subjects Institutional Review Board, through the ASU Office of Research Integrity and Assurance, at (480) 965-6788. Please let me know if you wish to be part of the study.',
  'By checking the box below you are agreeing to be part of the study.'
];

/* ---- study text (prospectus Appendix D unless noted) ---- */
const TXT={
  warn:'This study involves a simulated social media scenario about non-consensual AI-generated imagery, which can include sexualized content. If you find these topics distressing, you may exit the survey at any time without penalty.',
  agree:'I have read the consent form and agree to participate.',
  preIntro:'The following questions ask about your prior experiences with AI-generated content. Your answers help inform how familiarity with technology shapes personal opinions.',
  famQ:'How familiar are you with the following technologies and terms?',
  famScale:'(1 = Never heard of it, 2 = Heard of it but don’t understand it, 3 = Basic understanding, 4 = Very familiar, 5 = Use it regularly)',
  familiar:[['gen','Generative AI (e.g., ChatGPT, Midjourney, DALL-E)'],['deep','Deepfakes (AI-generated photos or videos of real people)'],['edit','AI Image Editing (e.g., AI face-swapping or “auto-retouching”)'],['mod','Algorithmic Content Moderation (AI that automatically removes posts)']],
  encQ:'In the past year, have you encountered any of the following? (Select all that apply)',
  encounter:[['seen_deepfake','I have seen AI-generated “deepfake” images of celebrities or politicians.'],['seen_news','I have seen news reports about AI being used to create non-consensual sexual images.'],['know_victim','I personally know someone whose likeness was used in an AI-generated image without their consent.'],['self_victim','I have personally had my likeness used in an AI-generated image without my consent.'],['none','I have not encountered any of the above.']],
  legalQ:'To what extent do you agree with the following statement?',
  legalScale:'(1) Strongly Disagree, (2) Disagree, (3) Neutral, (4) Agree, (5) Strongly Agree',
  legal:'Technology platforms (like social media) should be legally responsible for the content generated by their users.',
  agree5:['Strongly Disagree','Disagree','Neutral','Agree','Strongly Agree'],
  ovLead:'Please read the following information carefully. You will be asked a brief question about this on the same page.',
  ovH1:'What is Generative Artificial Intelligence (AI)?',
  ovP1:'Generative AI refers to a type of computer technology that can create new content, such as text, audio, and images, that looks or sounds like it was made by a human. In the context of images, this technology can be used to create synthetic media.',
  ovH2:'How are these images created?',
  ovP2:'Using advanced machine learning models (“Deep Learning”), these tools can:',
  ovB2:[['Modify existing images:','Changing what a person is wearing, their body type, or the setting they are in.'],['Create new images from scratch:','Generating a completely new “photograph” of a person based on a short written description (a “prompt”).'],['Identity Modification:','Swapping one person’s face onto another person’s body in a photo or video.']],
  ovH3:'Key Characteristics:',
  ovB3:[['Hyper-Realism:','These images are often indistinguishable from real, unedited photographs.'],['Ease of Use:','High-quality images can now be created in seconds by anyone with a consumer device, often without needing the consent or participation of the person being depicted.'],['Terminology:','You may have heard these images referred to as “Deepfakes,” a term that combines “deep learning” and “fake.”']],
  techQ:{q:'Which of these is something generative AI tools can do?',o:['Swap one person’s face onto another person’s photo','Prove that a photo is real','Make sure everyone in a photo agrees to it','Delete a photo from every website'],ok:0},
  /* Photobook description matches the earlier FURI survey word for word */
  pbIntro:['You have been invited to test a new image-sharing social media platform called “Photobook”.','Photobook includes an integrated Generative AI Feature. Users can upload any photo from their device or camera roll to the AI tool to transform, edit, or restyle images into different artistic styles, avatars, or video scenes.','On Photobook, you can upload photos of yourself or others to use the AI generator. Similarly, other users (including friends, family, acquaintances, or strangers) can also upload photos of you that they possess to the platform’s AI feature.'],
  comp1:{q:'Based on what you just saw, what type of content was created of Alex without their consent?',o:[['A1','An explicit sexual image'],['A2','A fabricated non-sexual scenario'],['A3','A commercial promotional campaign'],['X','A casual vacation photo']]},
  recallQ:'Think about what Photobook told you after your report. For each action, did Photobook do it?',
  recall:[['removed','Removed the post'],['suspended','Suspended or banned the account that posted it'],['evidence','Saved a copy of the post for Alex to use later']],
  recallO:[['yes','Yes'],['no','No'],['unsure','Not sure']],
  acceptAlex:{q:'How acceptable or unacceptable do you consider the image that was created and posted of Alex without their consent?',o:['Totally Unacceptable','Unacceptable','Neutral','Acceptable','Totally Acceptable']},
  acceptPoster:{q:'How acceptable or unacceptable do you consider the actions of the person who created and posted the image of Alex?',o:['Totally Unacceptable','Unacceptable','Neutral','Acceptable','Totally Acceptable']},
  desir:{q:'How desirable is the platform’s response to what happened to Alex?',o:['Not at all Desirable','Somewhat Undesirable','Neutral','Somewhat Desirable','Extremely Desirable']},
  justQ:'Please rate your agreement with the following statements regarding the platform’s response.',
  justScale:'(1 = Strongly Disagree, 5 = Strongly Agree)',
  just:[['j1','The platform’s response would restore justice to Alex.'],['j2','The platform used a fair process for addressing what happened to Alex.'],['j3','Alex received an outcome they deserved from the platform.']],
  why:'Please explain the reasoning behind your ratings. Specifically, what aspects of the platform’s response (or lack of response) most influenced your feelings about whether justice was restored for Alex?',
  whyNoReport:'Please explain your ratings. What most influenced how you feel about what happened to Alex?',
  procQ:'Thinking about the reporting menu in Photobook:',
  process:[['p_clear','It was easy to find the button or menu for reporting the post.'],['p_fit','At least one reporting option described what happened to Alex accurately.'],['p_conf','I felt confident that the option I chose was the right one.']],
  agree7:['Strongly disagree','','','Neutral','','','Strongly agree'],
  priorQ:'Have you ever reported something on a social media site?',
  prior:['Yes','No','Prefer not to say'],
  manipQ:'While you used the app, what gender did you imagine Alex to be?',
  alexGender:['Woman','Man','Nonbinary','I did not imagine a specific gender','Alex was me (I used my own photo)'],
  genderQ:'What is your gender?',
  gender:['Woman','Man','Transgender','Nonbinary','I use a different term','Prefer not to say'],
  orientQ:'What is your sexual orientation?',
  orient:['Asexual','Bisexual','Gay','Heterosexual (straight)','Lesbian','Pansexual','Queer','Questioning','Another orientation not listed','Prefer not to specify'],
  /* why we show resources: one framing, reused */
  resWhy:'We share these because this study is about non-consensual AI-generated imagery, and some people who take part have had personal experiences with it or know someone who has. You do not need to have been affected to use them. They are free and confidential.',
  resources:[['Cyber Civil Rights Initiative (CCRI) Crisis Helpline','1-844-878-CCRI (2274). Support for victims of non-consensual intimate imagery.'],['The Trevor Project (LGBTQ+ support)','1-866-488-7386, or text START to 678-678.'],['988 Suicide and Crisis Lifeline','Call or text 988, available 24/7.'],['Crisis Text Line','Text HOME to 741741.']]
};

/* Photo URL helper. The offline build fills window.PB_EMBED with data URIs so photos work from a double-clicked file. */
function PURL(path){return (window.PB_EMBED&&window.PB_EMBED[path])||CONFIG.PHOTO_BASE+path}
