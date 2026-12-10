export type TrackingMode = 'camera' | 'camera-beta' | 'manual' | 'gps';
export type Exercise = {
  id: string; name: string; tracking: TrackingMode; unit: 'reps' | 'seconds' | 'km';
  hardness: number; feedsStats: Partial<Record<'strength'|'speed'|'stamina'|'defense'|'agility'|'health', number>>;
  cameraView: 'side' | 'front' | null; weighted: boolean;
};

export const EXERCISES = [
  { id:'pushup', name:'Push-ups', tracking:'camera', unit:'reps', hardness:1.5, feedsStats:{strength:1}, cameraView:'side', weighted:false },
  { id:'squat', name:'Squats', tracking:'camera', unit:'reps', hardness:1.2, feedsStats:{strength:0.6,stamina:0.4}, cameraView:'side', weighted:false },
  { id:'burpee', name:'Burpees', tracking:'camera-beta', unit:'reps', hardness:2.5, feedsStats:{stamina:0.5,strength:0.5}, cameraView:'side', weighted:false },
  { id:'pullup', name:'Pull-ups', tracking:'camera-beta', unit:'reps', hardness:3, feedsStats:{strength:1}, cameraView:'front', weighted:false },
  { id:'plank', name:'Plank', tracking:'camera', unit:'seconds', hardness:1.3, feedsStats:{defense:1}, cameraView:'side', weighted:false },
  { id:'lunge', name:'Lunges', tracking:'camera', unit:'reps', hardness:1.3, feedsStats:{agility:0.5,strength:0.5}, cameraView:'side', weighted:false },
  { id:'curl', name:'Dumbbell bicep curl', tracking:'camera', unit:'reps', hardness:1.4, feedsStats:{strength:1}, cameraView:'front', weighted:true },
  { id:'shoulder_press', name:'Dumbbell shoulder press', tracking:'camera', unit:'reps', hardness:1.8, feedsStats:{strength:0.6,defense:0.4}, cameraView:'front', weighted:true },
  { id:'lateral_raise', name:'Lateral raise', tracking:'camera-beta', unit:'reps', hardness:1.3, feedsStats:{agility:0.5,defense:0.5}, cameraView:'front', weighted:true },
  { id:'triceps_ext', name:'Overhead triceps extension', tracking:'camera-beta', unit:'reps', hardness:1.4, feedsStats:{strength:1}, cameraView:'side', weighted:true },
  { id:'rdl', name:'Romanian deadlift', tracking:'camera-beta', unit:'reps', hardness:2.5, feedsStats:{strength:0.6,defense:0.4}, cameraView:'side', weighted:true },
  { id:'bench', name:'Bench press', tracking:'manual', unit:'reps', hardness:2.2, feedsStats:{strength:1}, cameraView:null, weighted:true },
  { id:'run', name:'Running', tracking:'gps', unit:'km', hardness:2, feedsStats:{speed:0.6,stamina:0.4}, cameraView:null, weighted:false },
  { id:'cycle', name:'Cycling', tracking:'gps', unit:'km', hardness:1.2, feedsStats:{stamina:1}, cameraView:null, weighted:false },
  { id:'walk', name:'Walking', tracking:'gps', unit:'km', hardness:0.5, feedsStats:{health:1}, cameraView:null, weighted:false },
] satisfies Exercise[];
