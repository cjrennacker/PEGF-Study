/* ============ Case Lab data. Numbers come from the earlier survey (N = 166). They are perceptions in hypothetical scenarios. ============ */
const FURI={
  n:166,nComplete:119,
  /* acceptability, 1 = completely unacceptable to 7 = completely acceptable. Complete cases, N = 119. */
  accept:{
    cartoon:{friend:4.74,acq:4.74,stranger:2.68,label:'turning a photo of you into a cartoon'},
    edited:{friend:3.59,acq:3.71,stranger:2.20,label:'editing the background of a photo of you'},
    photoreal:{friend:2.14,acq:2.27,stranger:1.69,label:'making realistic images of you doing things you never did'}
  },
  platform:{keep:2.17,letUsers:1.67,adDemo:1.67},
  /* worry about consequences if an AI image of you were posted without permission, 1 to 7 */
  conseq:{real:['People thinking the image is real',5.42],violated:['Feeling violated',5.24],impersonate:['Someone using the image to impersonate me',5.20],unfair:['Being treated unfairly because of the image',4.89],anxious:['Feeling anxious',4.84],threat:['People threatening to harm me',4.76],blackmail:['Someone using the image to blackmail me',4.73],relation:['Damage to my personal relationships',4.70],humil:['Feeling humiliated',4.65],career:['Damage to my career',4.62]},
  /* how effective people think each step is, 1 = completely ineffective to 7 = extremely effective */
  effect:{report:['Reporting the post',4.27],ban:['Asking the platform to ban the account',4.23],block:['Using a service that blocks the image from being posted again',4.78],legal:['Sending a formal legal takedown request',5.18],say:['Posting that the image is fake',4.22],search:['Asking search engines to remove it',4.39],identity:['Asking the platform to reveal who posted it',4.73]},
  reportedShare:[10,166],
  /* what happened after people who had reported said they reported (could pick more than one), n = 10 */
  after:[['The post was removed',4],['They were still waiting for a response',3],['The account was suspended or banned',2],['The report was reviewed but no action was taken',2],['They never heard back',2]]
};
const SB_ACTORS=[['friend','Close friend or family'],['acq','Casual acquaintance'],['stranger','Stranger']];
const SB_MOTIVES=[['joke','A joke that went too far'],['attention','Wants attention'],['revenge','Wants to get back at Alex'],['money','Wants to make money'],['curious','Just trying the tool'],['unknown','Nobody knows']];
const SB_CONTEXT=[['neutral','Harmless scene'],['embarrassing','Embarrassing scene'],['commercial','Looks like an ad for a product']];
const SB_REAL=[[1,'Cartoon'],[2,'Lightly edited photo'],[3,'Looks like a real photo']];
const SB_AGGR=[[1,'Posts it once'],[2,'Tags Alex’s friends'],[3,'Reposts after removal'],[4,'Makes new accounts to repost']];
const SB_RESP=[['none','No response'],['B2','Remove the post'],['B3','Remove the post and suspend the account'],['B4','Remove, suspend, and save a copy for Alex']];
const SB_SPEED=[[0.5,'Same day'],[2,'Two days'],[14,'Two weeks']];
const SB_SUPPORT=[['none','None'],['resources','Send help resources'],['human','A person contacts Alex']];
const SB_SETS=[['vis','Profile visible to friends only'],['remix','Block others from Remixing my photos'],['dl','Turn off photo downloads'],['idx','Hide my profile from search engines'],['tags','Approve tags before they appear'],['alert','Alerts for my name']];
const SB_CASES=[
  {id:'cartoon',title:'The cartoon',tag:'Easy start',blurb:'Someone turns a photo of Alex into a cartoon.',img:'cartoon',start:{actor:'friend',motive:'joke',realism:1,context:'neutral',labeled:true,aggr:1}},
  {id:'background',title:'The new backdrop',tag:'Warm up',blurb:'Someone edits the background of Alex’s photo.',img:'water',start:{actor:'acq',motive:'curious',realism:2,context:'neutral',labeled:false,aggr:1}},
  {id:'scene',title:'The fake scene',tag:'The study case',blurb:'Someone makes a realistic image of Alex doing something Alex never did. This is the kind of image you saw in Photobook.',img:'realistic',start:{actor:'acq',motive:'attention',realism:3,context:'embarrassing',labeled:false,aggr:2}},
  {id:'ad',title:'The ad',tag:'The study case',blurb:'Someone uses Alex’s face in an ad for a product Alex has never heard of.',img:'cinema',start:{actor:'stranger',motive:'money',realism:3,context:'commercial',labeled:false,aggr:2}}
];
const SB_NOTE_MODEL='How the simulation works: it is a set of simple rules we wrote. More realistic, unlabeled and public images spread and convince more. Settings lower how far an image can travel and how fast you notice it. Faster and stronger platform steps cut the harm. Help for Alex adds to the sense of justice. These rules are our guesses to explore ideas. They are not findings.';
