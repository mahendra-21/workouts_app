import type { Template } from '../types';
export const TCATS = ['All','Strength','Circuit','HIIT','Home','Mobility'] as const;
export const TEMPLATES: Template[] = [
{n:'Push (chest, shoulders, triceps)',c:'Strength',d:'45 min',x:['Push-up','Dumbbell Shoulder Press','Incline Dumbbell Press','Lateral Raise','Triceps Pushdown']},
{n:'Pull (back, biceps)',c:'Strength',d:'45 min',x:['Pull-up','Dumbbell Row','Lat Pulldown','Face Pull','Dumbbell Curl']},
{n:'Legs',c:'Strength',d:'50 min',x:['Goblet Squat','Dumbbell RDL','Walking Lunge','Glute Bridge','Standing Calf Raise']},
{n:'Upper body',c:'Strength',d:'50 min',x:['Barbell Bench Press','Barbell Row','Overhead Press','Lat Pulldown','Dumbbell Curl','Triceps Pushdown']},
{n:'Lower body',c:'Strength',d:'50 min',x:['Back Squat','Romanian Deadlift','Leg Press','Hip Thrust','Seated Calf Raise']},
{n:'Full body (3x/week)',c:'Strength',d:'55 min',x:['Back Squat','Barbell Bench Press','Barbell Row','Overhead Press','Romanian Deadlift','Plank']},
{n:'Full body (no equipment)',c:'Home',d:'30 min',x:['Push-up','Bodyweight Squat','Inverted Row','Glute Bridge','Plank']},
{n:'Dumbbell-only home workout',c:'Home',d:'40 min',x:['Dumbbell Bench Press','Dumbbell Row','Goblet Squat','Dumbbell Shoulder Press','Dumbbell RDL','Dumbbell Curl']},
{n:'Core 15',c:'Strength',d:'15 min',x:['Plank','Dead Bug','Russian Twist','Mountain Climber','Side Plank']},
{n:'Full-body circuit',c:'Circuit',d:'24 min',cf:{work:40,rest:20,rr:60,rounds:3},x:['Goblet Squat','Push-up','Dumbbell Row','Reverse Lunge','Plank','Kettlebell Swing']},
{n:'Upper-body circuit',c:'Circuit',d:'22 min',cf:{work:45,rest:15,rr:60,rounds:3},x:['Push-up','Dumbbell Row','Dumbbell Shoulder Press','Dumbbell Curl','Bench Dip','Face Pull']},
{n:'Lower-body circuit',c:'Circuit',d:'22 min',cf:{work:45,rest:15,rr:60,rounds:3},x:['Bodyweight Squat','Reverse Lunge','Glute Bridge','Lateral Lunge','Wall Sit','Single-leg Calf Raise']},
{n:'Core crusher circuit',c:'Circuit',d:'14 min',cf:{work:30,rest:15,rr:45,rounds:3},x:['Bicycle Crunch','Plank','V-up','Bird Dog','Flutter Kick','Mountain Climber']},
{n:'Kettlebell circuit',c:'Circuit',d:'20 min',cf:{work:40,rest:20,rr:60,rounds:3},x:['Kettlebell Swing','Goblet Squat','Kettlebell Thruster','Dumbbell Row','Plank']},
{n:'Beginner home circuit',c:'Circuit',d:'15 min',cf:{work:30,rest:30,rr:60,rounds:3},x:['Bodyweight Squat','Incline Push-up','Glute Bridge','Bird Dog','Jumping Jack']},
{n:'Tabata burn',c:'HIIT',d:'16 min',cf:{work:20,rest:10,rr:60,rounds:4},x:['Burpee','High Knees','Jump Squat','Mountain Climber']},
{n:'20-min HIIT (no equipment)',c:'HIIT',d:'20 min',cf:{work:40,rest:20,rr:60,rounds:4},x:['Jumping Jack','Burpee','Skater Jump','Push-up','Mountain Climber']},
{n:'Cardio blast',c:'HIIT',d:'18 min',cf:{work:30,rest:30,rr:60,rounds:4},x:['High Knees','Butt Kicks','Jump Rope','Shadow Boxing','Box Jump']},
{n:'Morning mobility flow',c:'Mobility',d:'10 min',cf:{work:40,rest:5,rr:5,rounds:1},x:['Cat-Cow','Child\'s Pose','World\'s Greatest Stretch','Downward Dog','Cobra Stretch','Thoracic Rotation']},
{n:'Post-workout stretch',c:'Mobility',d:'10 min',cf:{work:45,rest:5,rr:5,rounds:1},x:['Hip Flexor Stretch','Hamstring Stretch','Pigeon Pose','Child\'s Pose','Band Shoulder Dislocate']}];
