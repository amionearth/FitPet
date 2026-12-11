import { useEffect, useMemo, useRef, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { TabBar } from './components/TabBar';
import { PoseCounter } from './components/PoseCounter';
import { GpsActivity } from './components/GpsActivity';
import { StepCounterCard } from './components/StepCounterCard';
import { PetViewer } from './components/PetViewer';
import { useAuth } from './auth/AuthProvider';
import { AuthScreen } from './screens/AuthScreen';
import { EXERCISES } from './config/exercises';
import { GAME, PET_STATS, type PetStat } from './config/game';
import { SHOP_ITEMS } from './config/shop';
import { localStore } from './data/localStore';
import { loadCloudProfile, saveCloudProfile } from './data/cloudProfiles';
import { awardCloudActivity, createCloudStarterPet, loadCloudActivityHistory, loadCloudPet } from './data/cloudProgression';
import { guestImportKey, importGuestJourney, markGuestImportSkipped, wasGuestImportSkipped } from './data/guestMigration';
import { growthReward, petLifeState, stageForXp } from './lib/progression';
import { createId } from './lib/id';
import type { Activity, AppData, FitnessLevel, Goal, Pet, Profile, Species } from './data/types';

const empty: AppData = { profile: null, pet: null, activities: [], inventory: [], equippedItems: {}, challenge: null, demoMode: false };
const speciesInfo: Record<Species, { icon: string; desc: string }> = { dog:{icon:'🐕',desc:'Friendly, energetic, balanced'},cat:{icon:'🐈',desc:'Quick, observant, agile'},fox:{icon:'🦊',desc:'Quick, curious, agile'},rabbit:{icon:'🐇',desc:'Light, swift, enduring'},bear:{icon:'🐻',desc:'Strong, sturdy, resilient'},bird:{icon:'🦜',desc:'Light, swift, enduring'} };
const clamp = (n:number,min:number,max:number) => Math.max(min,Math.min(max,n));
const id = createId;
const dateKey = () => new Date().toISOString().slice(0,10);
const statName = (s:string) => s[0].toUpperCase()+s.slice(1);
const activityOptions = ['Strength','Walking','Running','Cycling','Mobility','Yoga'];
const baseStats = (species:Species) => ({ strength:10+(species==='bear'?10:species==='dog'?5:0), speed:10+(species==='fox'?15:species==='cat'||species==='rabbit'?10:0), stamina:10+(species==='bird'||species==='rabbit'?10:species==='dog'?5:0), defense:10+(species==='bear'?15:species==='dog'?5:0), agility:10+(species==='fox'?10:species==='bird'||species==='cat'?15:species==='rabbit'?10:0), health:10 }) as Record<PetStat,number>;
const save = (data:AppData) => { void localStore.write(data); };

export default function App() {
  const auth=useAuth(), location=useLocation();
  const [data,setData] = useState<AppData>(empty), [loading,setLoading] = useState(true), [toast,setToast] = useState('');
  const [selected,setSelected] = useState(EXERCISES[0].id), [amount,setAmount] = useState(10), [weight,setWeight] = useState(5), [species,setSpecies] = useState<Species>('fox'), [petName,setPetName] = useState('Pip');
  const [name,setName] = useState(''), [goal,setGoal] = useState<Goal>('stay_fit'), [level,setLevel] = useState<FitnessLevel>('beginner'), [age,setAge] = useState(0), [height,setHeight] = useState(0), [bodyWeight,setBodyWeight] = useState(0);
  const [preferredActivities,setPreferredActivities]=useState<string[]>(['Strength']), [dailyStepTarget,setDailyStepTarget]=useState(7000), [preferredWorkoutDays,setPreferredWorkoutDays]=useState<number[]>([1,3,5]);
  const [battle,setBattle] = useState<{opponent:string;log:string[];won:boolean}|null>(null), [coach,setCoach] = useState('');
  const [selectedRouteId,setSelectedRouteId]=useState('');
  const nav=useNavigate();
  const [cameraActive,setCameraActive]=useState(false);
  const [migrationPrompt,setMigrationPrompt]=useState(false), [migrationBusy,setMigrationBusy]=useState(false), [migrationError,setMigrationError]=useState('');
  const cloudProfileLoadedFor=useRef('');
  const cloudPetLoadedFor=useRef('');
  const cloudActivityLoadedFor=useRef('');
  useEffect(()=>{ localStore.read().then(x=>setData(x)).finally(()=>setLoading(false)); },[]);
  useEffect(()=>{ if(!loading) save(data); },[data,loading]);
  useEffect(()=>{ if(!toast)return; const t=setTimeout(()=>setToast(''),2800); return ()=>clearTimeout(t); },[toast]);
  useEffect(()=>{
    const userId=auth.user?.id;
    if(!userId||loading||auth.loading||cloudProfileLoadedFor.current===userId)return;
    let active=true;
    void loadCloudProfile(userId).then(remote=>{
      if(!active)return;
      if(remote&&!data.profile){setData(current=>current.profile?current:{...current,profile:remote});setName(remote.displayName);setAge(remote.age??0);setHeight(remote.heightCm??0);setBodyWeight(remote.weightKg??0);setGoal(remote.goal??'stay_fit');setLevel(remote.level??'beginner');setPreferredActivities(remote.preferredActivities??['Strength']);setDailyStepTarget(remote.dailyStepTarget??7000);setPreferredWorkoutDays(remote.preferredWorkoutDays??[1,3,5]);}
      else if(remote&&data.profile?.id===userId){setData(current=>current.profile?.id===userId?{...current,profile:{...current.profile,displayName:remote.displayName,age:remote.age,heightCm:remote.heightCm,weightKg:remote.weightKg,goal:remote.goal,level:remote.level,preferredActivities:remote.preferredActivities,dailyStepTarget:remote.dailyStepTarget,preferredWorkoutDays:remote.preferredWorkoutDays,onboarded:remote.onboarded}}:current);setName(remote.displayName);setAge(remote.age??0);setHeight(remote.heightCm??0);setBodyWeight(remote.weightKg??0);setGoal(remote.goal??'stay_fit');setLevel(remote.level??'beginner');setPreferredActivities(remote.preferredActivities??['Strength']);setDailyStepTarget(remote.dailyStepTarget??7000);setPreferredWorkoutDays(remote.preferredWorkoutDays??[1,3,5]);}
      cloudProfileLoadedFor.current=userId;
    }).catch(()=>{if(active)setToast('Could not load your cloud profile. Your local journey is still available.');});
    return()=>{active=false;};
  },[auth.user?.id,auth.loading,loading,data.profile?.id]);
  useEffect(()=>{
    const userId=auth.user?.id,currentProfile=data.profile,currentPet=data.pet;
    if(auth.mode!=='account'||!userId||loading||auth.loading||currentProfile?.id!==userId||!currentProfile.onboarded||!currentPet)return;
    const key=`${userId}:${currentPet.id}`;
    if(cloudPetLoadedFor.current===key)return;
    let active=true;
    void (async()=>{
      const remote=await loadCloudPet(userId);
      const pet=remote??await createCloudStarterPet(currentPet);
      if(!active)return;
      cloudPetLoadedFor.current=key;
      if(pet.id!==currentPet.id)setData(current=>current.profile?.id===userId?{...current,pet}:current);
    })().catch(()=>{if(active)setToast('Cloud pet sync is unavailable. Your local guest pet remains safe.');});
    return()=>{active=false;};
  },[auth.mode,auth.user?.id,auth.loading,loading,data.profile?.id,data.profile?.onboarded,data.pet?.id]);
  useEffect(()=>{
    const userId=auth.user?.id;
    if(auth.mode!=='account'||!userId||loading||data.profile?.id!==userId||cloudActivityLoadedFor.current===userId)return;
    let active=true;
    void loadCloudActivityHistory(userId).then(history=>{
      if(!active)return;
      cloudActivityLoadedFor.current=userId;
      setData(current=>current.profile?.id===userId?{...current,activities:history}:current);
    }).catch(()=>{if(active)setToast('Could not load your saved workout history from the account.');});
    return()=>{active=false;};
  },[auth.mode,auth.user?.id,loading,data.profile?.id]);
  useEffect(()=>{
    const userId=auth.user?.id, current=data.profile;
    if(auth.mode!=='account'||!userId||loading||!current?.onboarded)return;
    let active=true;
    void saveCloudProfile(userId,current).then(result=>{
      if(active&&result==='kept_cloud'&&current.id!==userId)setToast('Your existing account profile is kept. This device’s guest journey can be imported as unverified history.');
    }).catch(()=>{if(active)setToast('Cloud profile save failed. Your current journey remains on this device.');});
    return()=>{active=false;};
  },[auth.mode,auth.user?.id,loading,data.profile?.id,data.profile?.displayName,data.profile?.age,data.profile?.heightCm,data.profile?.weightKg,data.profile?.goal,data.profile?.level,data.profile?.preferredActivities?.join(','),data.profile?.dailyStepTarget,data.profile?.preferredWorkoutDays?.join(','),data.profile?.onboarded]);
  useEffect(()=>{
    const userId=auth.user?.id, current=data.profile;
    if(!userId||loading||!current||current.id===userId||data.demoMode||guestImportKey(userId)||wasGuestImportSkipped(userId))return;
    setMigrationPrompt(true);
  },[auth.user?.id,loading,data.profile?.id,data.demoMode]);
  const todayXp = data.activities.filter(a=>a.createdAt.slice(0,10)===dateKey()).reduce((n,a)=>n+a.growthXp,0);
  const pet=data.pet, profile=data.profile;
  const life=pet?petLifeState(pet.lastActiveAt):'fine';
  const weeklyXp=data.activities.filter(a=>Date.now()-Date.parse(a.createdAt)<7*86400000).reduce((n,a)=>n+a.growthXp,0);
  const challenge=useMemo(()=>data.challenge ?? {id:dateKey(),kind:'daily' as const,title:'A little movement today',exerciseId:'squat',target:20,progress:0,createdAt:new Date().toISOString()},[data.challenge]);
  const ensureChallenge=(d:AppData):AppData=>d.challenge?d:{...d,challenge:{id:dateKey(),kind:'daily' as const,title:'A little movement today',exerciseId:'squat',target:20,progress:0,createdAt:new Date().toISOString()}};
  const logActivity=async(exerciseId:string,qty:number,source:Activity['source']='manual',durationSeconds=600,customUnit?:string,tracking?:Pick<Activity,'route'|'averageSpeedKmh'|'maxSpeedKmh'|'paceSecondsPerKm'|'averageGpsAccuracyM'|'provenance'>,requestId?:string):Promise<boolean>=>{
    const currentProfile=data.profile, currentPet=data.pet;
    if(!currentProfile||!currentPet){nav('/profile');setToast('Meet your companion first');return false;}
    if(auth.mode==='account'&&auth.user?.id===currentProfile.id&&!data.demoMode&&source!=='demo'){
      const exercise=EXERCISES.find(item=>item.id===exerciseId);
      if(!exercise){setToast('This activity is not supported by cloud progression.');return false;}
      const requestKey=requestId??id(),createdAt=new Date().toISOString();
      try{
        const serverPet=await loadCloudPet(auth.user!.id)??await createCloudStarterPet(currentPet);
        const route=tracking?.route?.map(point=>({latitude:point.latitude,longitude:point.longitude,accuracy:point.accuracy??5,timestamp:point.timestamp??Date.parse(createdAt)}));
        const award=await awardCloudActivity({requestId:requestKey,petId:serverPet.id,exerciseId,amount:qty,durationSeconds,source,weightKg:exercise.weighted?weight:undefined,...(route?{route}:{}),averageSpeedKmh:tracking?.averageSpeedKmh,maxSpeedKmh:tracking?.maxSpeedKmh,paceSecondsPerKm:tracking?.paceSecondsPerKm,averageGpsAccuracyM:tracking?.averageGpsAccuracyM});
        const activity:Activity={id:award.activityId,exerciseId,amount:qty,unit:customUnit??exercise.unit,xp:award.sessionXp,sessionXp:award.sessionXp,growthXp:award.growthXp,durationSeconds,formScore:source==='camera' ? 0.85 : 1,weightKg:exercise.weighted?weight:undefined,source,...tracking,createdAt};
        const nextData={...data,pet:award.pet,activities:[activity,...data.activities.filter(item=>item.id!==activity.id)],profile:{...currentProfile,coins:award.coinsBalance,streak:award.streak,streakLastDate:dateKey(),lastWorkoutAt:createdAt},challenge:award.challenge};
        await localStore.write(nextData);
        setData(nextData);
        setCoach(`${petName} cheers: “That ${exercise.name.toLowerCase()} session made me stronger!” Tip: move smoothly and stop if you feel pain.`);
        setToast(`Server awarded +${award.growthXp} growth XP · +${award.coinsAwarded} coins`);
        return true;
      }catch{setToast('Cloud award could not be confirmed. Your route stays on this device; reconnect and retry it.');return false;}
    }
    const localId=requestId??id();
    if(data.activities.some(activity=>activity.id===localId))return true;
    const ex=EXERCISES.find(e=>e.id===exerciseId)!; const weighted=ex.weighted?1+weight/Math.max(1,currentProfile.weightKg??65):1;
    const work=ex.unit==='km'?qty*20:ex.unit==='seconds'?qty/3:qty;
    const intensity=1; const form=source==='camera'?0.85:1;
    const suspiciousJump=ex.weighted&&data.activities.some(a=>a.exerciseId===exerciseId&&a.weightKg)&&weight>(Math.max(...data.activities.filter(a=>a.exerciseId===exerciseId&&a.weightKg).map(a=>a.weightKg!))*1.5);
    const reward=growthReward({work:work*(suspiciousJump?.5:1),hardness:ex.hardness*intensity,formScore:form,loadFactor:weighted,durationSeconds,streakDays:currentProfile.streak,demo:data.demoMode,growthEarnedToday:todayXp});
    const sessionXp=reward.sessionXp, growthXp=reward.growthXp;
    if(suspiciousJump)setToast('Weight jump detected. XP halved for safety.');
    const stats={...currentPet.stats}; for(const [s,w] of Object.entries(ex.feedsStats)) stats[s as PetStat]=clamp(stats[s as PetStat]+growthXp*GAME.xp.statGainPerXp*(w??0),0,100);
    const activity:Activity={id:localId,exerciseId,amount:qty,unit:customUnit??ex.unit,xp:Math.round(sessionXp),sessionXp:Math.round(sessionXp),growthXp,durationSeconds,formScore:form,weightKg:ex.weighted?weight:undefined,source,...tracking,createdAt:new Date().toISOString()};
    const nextStreak=currentProfile.streakLastDate===dateKey()?currentProfile.streak:currentProfile.streak+1;
    const nextPet:Pet={...currentPet,stats,totalXp:currentPet.totalXp+growthXp,growthXp:currentPet.growthXp+growthXp,stage:stageForXp(currentPet.totalXp+growthXp),hunger:clamp(currentPet.hunger+growthXp*.5,0,100),lastActiveAt:new Date().toISOString(),alive:true,criticalUntil:undefined,diedAt:undefined};
    const challengeNext={...challenge,progress:challenge.progress+(challenge.exerciseId===exerciseId?qty:0)};
    const revivalComplete=challenge.kind==='revival'&&challengeNext.progress>=challengeNext.target;
    const finalPet=revivalComplete?{...nextPet,name:'Pip',stage:'Egg',totalXp:Math.max(0,Math.round(currentPet.totalXp*.1)),growthXp:0,alive:true,createdAt:new Date().toISOString()}:nextPet;
    if(revivalComplete)setToast('Revival challenge complete. A new Egg begins with a legacy spark.');
    const nextData={...data,pet:finalPet,activities:[activity,...data.activities],profile:{...currentProfile,streak:nextStreak,streakLastDate:dateKey(),lastWorkoutAt:activity.createdAt,coins:currentProfile.coins+Math.floor(growthXp/GAME.coins.perGrowthXp)+(challengeNext.progress>=challengeNext.target&&challenge.kind==='daily'?25:0)},challenge:{...challengeNext,...(challengeNext.progress>=challengeNext.target?{completedAt:new Date().toISOString()}:{})}};
    try{await localStore.write(nextData);}catch{setToast('This activity could not be saved to this device.');return false;}
    setData(nextData);
    setCoach(`${petName} cheers: “That ${ex.name.toLowerCase()} session made me stronger!” Tip: move smoothly and stop if you feel pain.`);
    setToast(`+${growthXp} growth XP · +${Math.floor(growthXp/GAME.coins.perGrowthXp)} coins`);
    return true;
  };
  const createProfile=()=>{
    if((age!==0&&(age<10||age>100))||(height!==0&&(height<100||height>230))||(bodyWeight!==0&&(bodyWeight<25||bodyWeight>250))||dailyStepTarget<100||dailyStepTarget>50000||preferredWorkoutDays.some(day=>day<0||day>6)){setToast('Check optional body details and your daily step goal (100–50,000).');return;}
    const now=new Date().toISOString(); const newPet:Pet={id:id(),name:petName.trim()||'Pip',species,stage:'Egg',totalXp:0,growthXp:0,stats:baseStats(species),hunger:80,lastActiveAt:now,alive:true,createdAt:now};
    const current=data.profile;
    const newProfile:Profile={id:auth.user?.id??current?.id??id(),displayName:name.trim()||current?.displayName||'Trainer',createdAt:current?.createdAt??now,age:age||undefined,heightCm:height||undefined,weightKg:bodyWeight||undefined,goal,level,avatarUrl:current?.avatarUrl,preferredActivities,dailyStepTarget,preferredWorkoutDays,onboarded:true,coins:current?.coins??0,streak:current?.streak??0,restTokens:current?.restTokens??2,rating:current?.rating??1000};
    setData({...data,challenge:data.challenge??ensureChallenge(empty).challenge,profile:newProfile,pet:newPet,demoMode:false});
    setToast(auth.mode==='account'?'Profile saved to this device and account.':'Your guest journey is saved on this device.'); nav('/');
  };
  const seedDemo=()=>{const now=Date.now();const stats={strength:42,speed:35,stamina:48,defense:32,agility:39,health:50};const p:Pet={id:'demo-pet',name:'Pip',species:'fox',stage:'Teen',totalXp:850,growthXp:850,stats,hunger:78,lastActiveAt:new Date(now-3600000).toISOString(),alive:true,createdAt:new Date(now-10*86400000).toISOString()};const acts=Array.from({length:10},(_,i)=>({id:`demo-${i}`,exerciseId:i%2?'pushup':'squat',amount:20+i,unit:'reps',xp:80,sessionXp:80,growthXp:85,durationSeconds:900,formScore:.9,source:'demo' as const,createdAt:new Date(now-(i+1)*86400000).toISOString()}));setData({profile:{id:'demo-user',displayName:'Demo Trainer',createdAt:p.createdAt,age:25,heightCm:170,weightKg:65,goal:'build_muscle',level:'intermediate',onboarded:true,coins:500,streak:6,streakLastDate:dateKey(),restTokens:2,rating:1120},pet:p,activities:acts,inventory:['mint-coat','sunset-sky'],equippedItems:{color:'mint-coat'},challenge:{id:dateKey(),kind:'daily',title:'20 squats today',exerciseId:'squat',target:20,progress:0,createdAt:new Date().toISOString()},demoMode:true});setToast('Demo journey loaded. Simulated activity is labelled.');nav('/');};
  const runBattle=()=>{if(!pet||!profile)return; const rivals=[['Maya','bird',1150],['Arjun','bear',980],['Kavi','fox',1220],['Nila','bird',1040],['Rohan','bear',1350]] as const;const r=rivals[Math.floor(Math.random()*rivals.length)];const rivalStats=baseStats(r[1]);Object.keys(rivalStats).forEach(k=>rivalStats[k as PetStat]+=Math.floor(r[2]/65));let hp=100,ehp=100;const log:string[]=[];for(let t=0;t<5;t++){const dmg=Math.max(5,Math.round((pet.stats.strength*.42+pet.stats.speed*.2-rivalStats.defense*.12)*(.9+Math.random()*.2)));ehp-=dmg;log.push(`${pet.name} uses Power Strike for ${dmg} damage.`);if(ehp<=0)break;const hit=Math.max(5,Math.round((rivalStats.strength*.42+ rivalStats.speed*.2-pet.stats.defense*.12)*(.9+Math.random()*.2)));hp-=hit;log.push(`${r[0]}'s companion hits for ${hit} damage.`);if(hp<=0)break;}const won=hp>ehp;const delta=won?16:-10;setBattle({opponent:r[0],log,won});setData({...data,profile:{...profile,rating:profile.rating+delta,coins:profile.coins+(won?30:8)}});setToast(`${won?'Victory':'Good effort'} · rating ${delta>0?'+':''}${delta} · coins earned`);};
  const buy=(item:{id:string;name:string;price:number;type:string})=>{if(data.inventory.includes(item.id)){setData({...data,equippedItems:{...data.equippedItems,[item.type]:item.id}});setToast(`${item.name} equipped`);return;}if((profile?.coins??0)<item.price){setToast('Not enough coins yet. Log a workout to earn more.');return;}setData({...data,profile:{...profile!,coins:profile!.coins-item.price},inventory:[...data.inventory,item.id],equippedItems:{...data.equippedItems,[item.type]:item.id}});setToast(`${item.name} purchased and equipped`);};
  if(loading||auth.loading)return <div className="app-shell"><div className="loading">Waking your companion…</div></div>;
  if(auth.mode==='welcome'||location.pathname.startsWith('/auth'))return <AuthScreen/>;
  const renderHome=()=>{
    const weekDays=Array.from({length:7},(_,i)=>{
      const date=new Date(); date.setDate(date.getDate()-6+i);
      const xp=data.activities.filter(a=>new Date(a.createdAt).toDateString()===date.toDateString()).reduce((sum,a)=>sum+a.growthXp,0);
      return {date,xp};
    });
    const peak=Math.max(1,...weekDays.map(day=>day.xp));
    return <section className="screen-content fitness-home">
      <div className="fitness-heading">
        <div><span className="eyebrow">FITPET · YOUR DAILY MOVEMENT</span><h1>Your Activity</h1><p>{profile?("Hi "+profile.displayName+", ready for a little progress?"):"Build a feel-good routine, one session at a time."}</p></div>
        <button className="fitness-avatar" aria-label="Open your profile" onClick={()=>nav('/profile')}>{profile?.displayName?.[0]?.toUpperCase()??'+'}</button>
      </div>
      {!pet?<div className="fitness-pet-banner"><div><span className="eyebrow">YOUR COMPANION IS WAITING</span><h2>Move a little. Grow together.</h2><p>Create your local profile and choose a companion to begin.</p><button className="button button-ink" onClick={()=>nav('/profile')}>Choose your companion <span>→</span></button></div><div className="fitness-pet-art" aria-hidden="true">✦</div></div>:<>
       <div className="week-card">
        <div className="week-card-heading"><div><span className="eyebrow">YOUR LAST 7 DAYS</span><h2>Keep your rhythm</h2></div><b>{weeklyXp}<small> XP</small></b></div>
        <div className="week-bars" aria-label="Weekly activity in growth XP">{weekDays.map((day,i)=><div className="week-day" key={day.date.toISOString()}><div className="week-bar-track"><i className={day.xp?'has-activity':''} style={{height:Math.max(9,day.xp/peak*100)+'%'}}/></div><span className={i===6?'today':''}>{day.date.toLocaleDateString(undefined,{weekday:'narrow'})}</span></div>)}</div>
      </div>
      <div className="dashboard-stats">
        <div className="dashboard-stat lavender-stat"><span>✦</span><small>TODAY’S GROWTH</small><strong>{todayXp}<em> XP</em></strong><p>Your movement helps {pet.name} grow.</p></div>
        <div className="dashboard-stat pink-stat"><span>↗</span><small>ACTIVE STREAK</small><strong>{profile?.streak??0}<em> days</em></strong><p>Consistency over intensity.</p></div>
      </div>
      <div className="fitness-challenge">
        <div className="challenge-copy"><span className="eyebrow">TODAY’S CHALLENGE · +25 COINS</span><h2>{challenge.title}</h2><p>{challenge.progress} of {challenge.target} {EXERCISES.find(e=>e.id===challenge.exerciseId)?.unit??'reps'} complete</p><div className="challenge-track"><i style={{width:Math.min(100,challenge.progress/challenge.target*100)+'%'}}/></div></div>
        {challenge.progress>=challenge.target?<button className="button button-ink" onClick={()=>{if(data.challenge?.completedAt)return;setData({...data,profile:{...profile!,coins:profile!.coins+25},challenge:{...challenge,completedAt:new Date().toISOString()}});setToast('Challenge complete · +25 coins');}}>Collect reward</button>:<button className="challenge-play" aria-label="Start today's workout" onClick={()=>nav('/train')}>→</button>}
      </div>
      {coach&&<div className="coach-bubble"><span>✦ FITPET SAYS</span><p>{coach}</p></div>}
      <div className="companion-strip">
        <div className="companion-model"><PetViewer species={pet.species} className="pet-viewer-home"/><span className="pet-model-level">{pet.stage}</span></div><div className="companion-copy"><span className="eyebrow">{pet.stage.toUpperCase()} COMPANION · {life.toUpperCase()}</span><h2>{pet.name} is growing with you</h2><p>{Math.round(pet.growthXp)} growth XP · {pet.species}</p></div><button className="text-button" onClick={()=>nav('/profile')}>View <span>→</span></button>
      </div>
      <div className="activity-section-heading"><div><span className="eyebrow">RECENT MOVEMENT</span><h2>Your sessions</h2></div><button className="text-button" onClick={()=>nav('/train')}>View plan <span>→</span></button></div>
      <div className="recent-card">{data.activities.slice(0,4).map((a,i)=><div className="recent-workout" key={a.id}><span className={'workout-glyph glyph-'+(i%3)}>{a.exerciseId==='run'?'↗':a.exerciseId==='plank'?'━':'✦'}</span><div><b>{EXERCISES.find(e=>e.id===a.exerciseId)?.name??a.exerciseId}</b><small>{new Date(a.createdAt).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})} · {a.source==='camera'?'Camera counted':'Logged session'}</small></div><strong>+{a.growthXp} XP</strong></div>)}{!data.activities.length&&<div className="empty-activity"><span>✦</span><b>Your first session starts here</b><p>Pick a workout and log movement at your own pace.</p><button className="button button-ink" onClick={()=>nav('/train')}>Explore workouts</button></div>}</div>
      <div className="safety-note"><span>♡</span><p>Listen to your body. <strong>Rest is part of progress.</strong></p></div>
      </>}
    </section>;
  };
  const renderTrain=()=>{
    const selectedExercise=EXERCISES.find(e=>e.id===selected)??EXERCISES[0];
    const exerciseOptions=EXERCISES.filter(e=>e.tracking!=='gps');
    return <section className="screen-content fitness-screen">
      <div className="fitness-heading"><div><span className="eyebrow">A PLAN THAT MOVES WITH YOU</span><h1>Your Workout</h1><p>Choose a movement, set your pace, and log what you did.</p></div><div className="fitness-avatar training-avatar">↗</div></div>
      <div className="workout-feature">
        <div className="workout-feature-top"><span className="eyebrow">READY WHEN YOU ARE</span><span className="workout-time">LOCAL · ON DEVICE</span></div>
        <div className="workout-feature-main"><div><span className="workout-category">SELECTED MOVEMENT</span><h2>{selectedExercise.name}</h2><p>{selectedExercise.tracking==='camera'?'Camera rep counter available':'Manual logging available'} · {selectedExercise.unit}</p></div><div className="workout-feature-mark">FIT<br/>PET</div></div>
        <div className="workout-form">
          {selectedExercise.weighted&&<label className="field-label">WEIGHT · KG<input type="number" min="0" max="250" value={weight} onChange={e=>setWeight(+e.target.value)}/></label>}
          <label className="field-label">{selectedExercise.unit==='seconds'?'DURATION · SECONDS':'REPS'}<input type="number" min="1" max="500" value={amount} onChange={e=>setAmount(+e.target.value)}/></label>
        </div>
        <div className="workout-actions"><button className="button button-ink" onClick={()=>logActivity(selected,amount,'manual',selectedExercise.unit==='seconds'?amount:600)}>Log this set <span>→</span></button>{(selectedExercise.tracking==='camera'||selectedExercise.tracking==='camera-beta')&&<button className="button button-outline" onClick={()=>setCameraActive(true)}>Start on-device camera counter {selectedExercise.tracking==='camera-beta'?'· BETA':''}</button>}</div>
        <p className="workout-safety">{GAME.safetyCopy} Camera counting uses angle thresholds and needs a clear view. Manual logging is always available.</p>
      </div>
      {cameraActive&&<PoseCounter exerciseId={selected} onClose={()=>setCameraActive(false)} onFinish={value=>{setCameraActive(false);logActivity(selected,value,'camera',selectedExercise.unit==='seconds'?value:600);}}/>}
      <div className="activity-section-heading"><div><span className="eyebrow">PICK YOUR MOVEMENT</span><h2>Workout library</h2></div><span className="library-count">{exerciseOptions.length} exercises</span></div>
      <div className="exercise-grid">{exerciseOptions.map((exercise,i)=><button className={'exercise-tile '+(selected===exercise.id?'selected':'')} key={exercise.id} onClick={()=>{setSelected(exercise.id);setCameraActive(false);}}><span className={'exercise-icon exercise-icon-'+(i%3)}>{exercise.unit==='seconds'?'Ⅱ':i%3===0?'↗':i%3===1?'✦':'⌁'}</span><span><b>{exercise.name}</b><small>{exercise.tracking==='camera-beta'?'Camera · beta':exercise.tracking==='camera'?'Camera + manual':'Manual log'}</small></span><span className="exercise-select">{selected===exercise.id?'✓':'+'}</span></button>)}</div>
      <div className="activity-section-heading"><div><span className="eyebrow">YOUR TRAINING LOG</span><h2>Recent sessions</h2></div></div>
      <div className="recent-card">{data.activities.slice(0,5).map(a=><div className="recent-workout" key={a.id}><span className="workout-glyph glyph-1">✦</span><div><b>{EXERCISES.find(e=>e.id===a.exerciseId)?.name??a.exerciseId}</b><small>{a.amount} {a.unit} · {new Date(a.createdAt).toLocaleDateString()}</small></div><strong>+{a.growthXp} XP</strong></div>)}{!data.activities.length&&<p className="no-sessions">Your logged movement will show here. Start with any comfortable set.</p>}</div>
      <p className="safety-copy">Stop if you feel pain or dizziness. Take rest days as needed.</p>
    </section>;
  };
  const routeActivities=data.activities.filter(activity=>['run','walk','cycle'].includes(activity.exerciseId));
  const selectedRouteActivity=routeActivities.find(activity=>activity.id===selectedRouteId)??routeActivities[0];
  const latestSavedRoute=selectedRouteActivity?.route?.map((point,index)=>({latitude:point.latitude,longitude:point.longitude,accuracy:point.accuracy??5,timestamp:point.timestamp??Date.parse(selectedRouteActivity.createdAt)+index}))??[];
  const renderMap=()=> <Page eyebrow="OUTSIDE COUNTS TOO" title="Take your training outdoors." text="OpenFreeMap streets and real GPS tracking. Guest routes stay on this device; connected routes save to your account."><GpsActivity key={auth.user?.id??'guest'} canTrack={Boolean(profile&&pet)} persistenceScope={auth.user?.id??'guest'} savedRoute={latestSavedRoute} onFinish={summary=>logActivity(summary.activityId,summary.distanceKm,'gps',summary.durationSeconds,'km',{route:summary.route,averageSpeedKmh:summary.averageSpeedKmh,maxSpeedKmh:summary.maxSpeedKmh,paceSecondsPerKm:summary.paceSecondsPerKm,averageGpsAccuracyM:summary.averageAccuracyM,provenance:'device-gps'},summary.requestId)}/><section className="panel"><span className="eyebrow">ROUTE HISTORY</span>{routeActivities.slice(0,10).map(activity=><button type="button" className="list-row gps-history-item" aria-pressed={selectedRouteActivity?.id===activity.id} onClick={()=>setSelectedRouteId(activity.id)} key={activity.id}><span>{activity.exerciseId} · {activity.amount.toFixed(2)} {activity.unit}<small>{activity.durationSeconds ? `${Math.floor(activity.durationSeconds/60)} min` : 'Duration unavailable'} · {activity.route?.length?'Recorded GPS route':'Route data unavailable'}</small></span><b>+{activity.growthXp} XP</b></button>)}{routeActivities.length===0&&<p>No routes saved yet. Find your location, then start a real GPS activity.</p>}</section></Page>;
  const renderBattle=()=>{if(!import.meta.env.DEV)return <Page eyebrow="BATTLES" title="Online battles are coming." text="Battle play is disabled until secure server validation is available."><div className="panel"><p>FitPet will enable battles when match actions, ratings, and rewards are calculated by the backend.</p></div></Page>;return <Page eyebrow="TRAINING BECOMES POWER" title="Your stats tell a story." text="Development-only seeded battle simulation."><div className="panel"><div className="battle-hero"><PetViewer species={pet?.species??'fox'} className="pet-viewer-battle"/><div><b>{pet?.name??'Your pet'}</b><p>Rating {profile?.rating??1000} · {pet?.stage??'Egg'}</p></div><span className="versus">VS</span><PetViewer species="bear" className="pet-viewer-battle"/><div><b>Seeded rival</b><p>Five local opponents</p></div></div><button className="button button-bright" disabled={!pet} onClick={runBattle}>Find opponent & fight</button></div>{battle&&<div className="panel"><span className="eyebrow">{battle.won?'VICTORY':'BATTLE COMPLETE'} · VS {battle.opponent.toUpperCase()}</span><h2>{battle.won?'Your training paid off.':'A close match. Train and try again.'}</h2>{battle.log.map((line,i)=><p className="list-row" key={i}>{line}</p>)}<div className="button-row"><button className="button button-soft" onClick={runBattle}>Rematch</button><button className="button button-soft" onClick={()=>nav('/profile')}>Leaderboard</button></div></div>}<div className="panel"><span className="eyebrow">LOCAL LEADERBOARD · PET RATING</span>{[['You',profile?.rating??1000],['Maya',1210],['Kavi',1140],['Arjun',990]].sort((a,b)=>Number(b[1])-Number(a[1])).map((r,i)=><p className="list-row" key={String(r[0])}><span>#{i+1} {r[0]} {r[0]==='You'?'· YOU ·':''}</span><b>{r[1]}</b></p>)}</div></Page>};
  const renderShop=()=>!import.meta.env.DEV?<Page eyebrow="COLLECTION" title="Your collection is getting ready." text="The cosmetic store will be available when cloud inventory and rewards are implemented."><div className="panel"><p>Your locally saved inventory is preserved. Production purchases are currently disabled.</p></div></Page>:<Page eyebrow="EARNED, NEVER BOUGHT" title="Make it yours." text="Development cosmetics. No item changes your pet's battle stats."><div className="coin-header">◉ {profile?.coins??0} coins</div><div className="shop-grid">{SHOP_ITEMS.map(item=><div className="panel shop-item" key={item.id}><div className="cosmetic-preview">{item.type==='color'?'🎨':item.type==='accessory'?'✨':item.type==='trail'?'✧':'☼'}</div><b>{item.name}</b><span>{item.price} coins · {item.type}</span><button className="button button-soft" onClick={()=>buy(item)}>{data.equippedItems[item.type as keyof typeof data.equippedItems]===item.id?'Equipped':data.inventory.includes(item.id)?'Equip':`Buy · ${item.price} ◉`}</button></div>)}</div></Page>;
  const renderProfile=()=> <Page eyebrow="YOUR JOURNEY" title="A little stronger each day." text={auth.mode==='account'?"Your profile and workout history stay on this device, with account details saved securely.":"Your guest profile, companion and workout history stay on this device."}>
    <div className="panel account-panel">{auth.mode==='account'?<><span className="eyebrow">CONNECTED ACCOUNT</span><p>{auth.user?.email}</p><div className="button-row">{profile&&auth.user&&profile.id!==auth.user.id&&!guestImportKey(auth.user.id)&&<button className="button button-bright" onClick={()=>{localStorage.removeItem('fitpet:guest-import-skipped:'+auth.user!.id);setMigrationPrompt(true);}}>Import this device’s guest journey</button>}<button className="button button-soft" onClick={async()=>{const result=await auth.signOut();setToast(result.message??'Signed out.');}}>Sign out</button><button className="button button-danger" onClick={async()=>{if(!confirm('Permanently delete your FitPet account and cloud data? Local data on this device will remain.'))return;const result=await auth.deleteAccount();setToast(result.message??'Account deletion failed.');}}>Delete account</button></div></>:<><span className="eyebrow">GUEST MODE · SAVED ON THIS DEVICE</span><p>Create an account to back up your profile details. Your existing guest journey can be imported as unverified history.</p><button className="button button-bright" onClick={()=>nav('/auth')}>Connect an account</button></>}</div>
    {!profile||!pet?<div className="panel form-grid"><label className="field-label">YOUR NAME<input value={name} onChange={e=>setName(e.target.value)} placeholder="Trainer" maxLength={40}/></label><div><span className="field-label">CHOOSE YOUR COMPANION</span><div className="species-row">{(Object.keys(speciesInfo) as Species[]).map(s=><button className={`species-card ${species===s?'chosen':''}`} key={s} onClick={()=>setSpecies(s)}><PetViewer species={s} className="pet-viewer-choice"/><b>{statName(s)}</b><small>{speciesInfo[s].desc}</small></button>)}</div></div><label className="field-label">PET NAME<input value={petName} onChange={e=>setPetName(e.target.value)} maxLength={24}/></label><div className="form-grid two"><label className="field-label">AGE · OPTIONAL<input type="number" min="10" max="100" value={age||''} onChange={e=>setAge(+e.target.value)}/></label><label className="field-label">HEIGHT (CM) · OPTIONAL<input type="number" min="100" max="230" value={height||''} onChange={e=>setHeight(+e.target.value)}/></label><label className="field-label">WEIGHT (KG) · OPTIONAL<input type="number" min="25" max="250" value={bodyWeight||''} onChange={e=>setBodyWeight(+e.target.value)}/></label><label className="field-label">EXPERIENCE<select value={level} onChange={e=>setLevel(e.target.value as FitnessLevel)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label></div><label className="field-label">YOUR GOAL<select value={goal} onChange={e=>setGoal(e.target.value as Goal)}><option value="stay_fit">Stay fit</option><option value="build_muscle">Build muscle</option><option value="lose_fat">Lose fat</option></select></label><fieldset className="field-label preference-field"><legend>ACTIVITIES YOU ENJOY</legend><div className="preference-options">{activityOptions.map(activity=><button type="button" key={activity} aria-pressed={preferredActivities.includes(activity)} className={'preference-chip '+(preferredActivities.includes(activity)?'selected':'')} onClick={()=>setPreferredActivities(current=>current.includes(activity)?current.filter(value=>value!==activity):[...current,activity])}>{activity}</button>)}</div></fieldset><label className="field-label">DAILY STEP GOAL<input type="number" min="100" max="50000" step="100" value={dailyStepTarget} onChange={event=>setDailyStepTarget(+event.target.value)}/></label><fieldset className="field-label preference-field"><legend>PREFERRED WORKOUT DAYS</legend><div className="preference-options">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day,index)=><button type="button" key={day} aria-pressed={preferredWorkoutDays.includes(index)} className={'preference-chip day-chip '+(preferredWorkoutDays.includes(index)?'selected':'')} onClick={()=>setPreferredWorkoutDays(current=>current.includes(index)?current.filter(value=>value!==index):[...current,index])}>{day}</button>)}</div></fieldset><p className="profile-privacy-note">Age, height and weight are optional and used to personalize your profile. Your account controls this information.</p><div className="safety-callout">{GAME.safetyCopy} {auth.mode==='account'?'Your details are saved with your account profile.':'Your details stay in local guest storage.'}</div><button className="button button-bright" onClick={createProfile}>Create guest profile & start</button></div>:<><div className="panel profile-summary"><PetViewer species={pet.species} className="pet-viewer-profile"/><div><span className="eyebrow">{auth.mode==='account'?'CONNECTED PROFILE':'GUEST PROFILE · SAVED LOCALLY'}</span><h2>{profile.displayName} & {pet?.name}</h2><p>{profile.goal?.replace('_',' ')} · {profile.level} · {pet?.stage} {pet?.species}</p></div></div><div className="panel"><span className="eyebrow">COMPANION STATS</span>{PET_STATS.map(s=><div className="stat-line" key={s}><span>{statName(s)}</span><div className="progress"><i style={{width:`${pet?.stats[s]??0}%`}}/></div><b>{Math.round(pet?.stats[s]??0)}</b></div>)}</div><div className="panel metrics"><div><b>{profile.coins}</b><span>Coins</span></div><div><b>{profile.rating}</b><span>Rating</span></div><div><b>{weeklyXp}</b><span>7-day XP</span></div><div><b>{data.activities.length}</b><span>Workouts</span></div></div><div className="panel"><span className="eyebrow">RECENT ACTIVITY</span>{data.activities.slice(0,8).map(a=><p className="list-row" key={a.id}><span>{EXERCISES.find(e=>e.id===a.exerciseId)?.name??a.exerciseId} · {a.amount} {a.unit}<small>{new Date(a.createdAt).toLocaleDateString()}</small></span><b>+{a.growthXp} XP</b></p>)}</div><div className="panel"><span className="eyebrow">YOUR PLAN · {profile.goal?.replace('_',' ').toUpperCase()}</span><p>Try 3 balanced sessions this week: squats and push-ups on training days, an easy walk for recovery, and at least two rest days. Keep the effort comfortable and adjust to how you feel.</p></div><div className="panel"><span className="eyebrow">CARE · {profile.restTokens} REST TOKENS</span><p>A rest token pauses inactivity care for one day. Rest is part of training.</p><button className="button button-soft" disabled={!profile.restTokens} onClick={()=>{if(!pet||!profile.restTokens)return;setData({...data,profile:{...profile,restTokens:profile.restTokens-1},pet:{...pet,lastActiveAt:new Date().toISOString(),hunger:Math.max(pet.hunger,50)}});setToast('Rest token used. Your companion is cared for today.');}}>Use one rest token</button></div><div className="panel" hidden={!import.meta.env.DEV}><span className="eyebrow">SETTINGS & DEMO · DEVELOPMENT ONLY</span><div className="button-row"><button className="button button-soft" onClick={seedDemo}>Load demo journey</button><button className="button button-soft" onClick={()=>setData({...data,demoMode:!data.demoMode})}>{data.demoMode?'Disable':'Enable'} 10× demo XP</button><button className="button button-soft" onClick={()=>{if(confirm('Clear this local guest journey?')){setData(empty);setBattle(null);setCoach('');setToast('Local FitPet data reset.');}}}>Reset local data</button></div><p className="muted">Debug: <button className="text-button" onClick={()=>{if(pet)setData({...data,pet:{...pet,totalXp:2100,growthXp:2100,stage:'Adult'}});}}>Evolve pet</button> · <button className="text-button" onClick={()=>{if(pet)setData({...data,pet:{...pet,lastActiveAt:new Date(Date.now()-6*86400000).toISOString()}});setToast('Inactivity demo time advanced.');}}>Advance 6 days</button> · <button className="text-button" onClick={()=>setData({...data,challenge:{id:id(),kind:'revival',title:'Revival: complete 10 squats',exerciseId:'squat',target:10,progress:0,createdAt:new Date().toISOString()}})}>Start revival challenge</button></p></div></>}</Page>;
  return <div className="app-shell"><header className="topbar"><a href="/" className="brand"><span className="brand-mark">f.</span><span>FIT<span className="brand-light">PET</span></span></a><div className="topbar-right"><span className="offline-chip"><i/> {data.demoMode?'DEMO MODE':auth.mode==='account'?'ACCOUNT':'LOCAL GUEST'}</span><button className="profile-button" aria-label="Open profile" onClick={()=>nav('/profile')}>{profile?.displayName?.[0]?.toUpperCase()??'+'}</button></div></header><main className="main-content"><div className="page-kicker"><span className="kicker-line"/> COMPANIONSHIP, IN MOTION <span className="kicker-date">{new Date().toLocaleDateString(undefined,{month:'short',day:'2-digit'}).toUpperCase()}</span></div><Routes><Route path="/" element={renderHome()}/><Route path="/train" element={renderTrain()}/><Route path="/map" element={renderMap()}/><Route path="/battle" element={renderBattle()}/><Route path="/shop" element={renderShop()}/><Route path="/profile" element={renderProfile()}/><Route path="*" element={renderHome()}/></Routes><StepCounterCard goal={profile?.dailyStepTarget??7000} hidden={location.pathname!=='/'}/></main><footer className="footer"><span>MADE FOR THE DAYS YOU SHOW UP.</span><span>YOUR MOVEMENT STAYS YOURS <i>✳</i></span></footer><TabBar/>{migrationPrompt&&auth.user&&<div className="migration-backdrop"><section className="migration-dialog" role="dialog" aria-modal="true" aria-labelledby="migration-title"><span className="eyebrow">GUEST JOURNEY</span><h2 id="migration-title">Import this device’s history?</h2><p>Your profile and workout history can be attached to your account as an unverified snapshot. Imported activity will not grant cloud XP, coins, battle rating, or leaderboard credit.</p>{migrationError&&<p className="auth-error" role="alert">{migrationError}</p>}<div className="button-row"><button className="button button-bright" disabled={migrationBusy} onClick={async()=>{setMigrationBusy(true);setMigrationError('');try{const result=await importGuestJourney(auth.user!.id,data);setMigrationPrompt(false);setToast(result==='already_imported'?'This guest journey was already imported.':'Guest history imported as unverified.');}catch(error){setMigrationError(error instanceof Error?error.message:'Guest history could not be imported.');}finally{setMigrationBusy(false);}}}>{migrationBusy?'Importing…':'Import guest history'}</button><button className="button button-soft" disabled={migrationBusy} onClick={()=>{markGuestImportSkipped(auth.user!.id);setMigrationPrompt(false);setMigrationError('');}}>Not now</button></div></section></div>}{toast&&<div role="status" className="toast">{toast}</div>}<span className="ambient ambient-a"/><span className="ambient ambient-b"/></div>;
}
function Page({eyebrow,title,text,children}:{eyebrow:string;title:string;text:string;children:React.ReactNode}){return <section className="screen-content"><div className="welcome-row"><div><span className="eyebrow">{eyebrow}</span><h1>{title.split('\n').map(x=><span key={x}>{x}</span>)}</h1><p>{text}</p></div><div className="avatar">✦</div></div><div className="page-stack">{children}</div><p className="safety-copy">Stop if you feel pain or dizziness. Not medical advice.</p></section>}
