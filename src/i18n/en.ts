import { play } from './play';
/** Every word shown inside the interactive blocks. A translation is a copy of this file; anything missing falls back to English. */
export const en = {
  play,
  ui: {
    skip: 'Skip to the content', copy: 'Copy a link to this part', copied: 'Link copied',
    tagline: 'Learn to build robots with BrickBot', searchLabel: 'Search BrickDocs', searchHint: 'What do you want to learn?', searchShort: 'Search', results: 'Results', nothing: 'Nothing about “{q}” yet.', nothingTip: 'Try one word, like “belt” or “servo”.', searchDown: 'Search didn’t load. Check your connection and try again.',
    courses: 'Courses', home: 'BrickDocs home', plan: 'The whole plan', website: 'BrickBot website', madeBy: 'Made by BrickBot, FTC team 15996, for everyone who joins us.',
    lessons: '{n} lessons', stages: '{n} stages', start: 'Start the course', carryOn: 'Carry on:', done: 'Done', demo: 'Working demo', finish: 'At the end', next: 'Next', prev: 'Back', courseEnd: 'Back to the course', deeper: 'Go deeper', deep: 'Deep dives',
    outline: 'This lesson is still an outline. The text says what each part will explain, and the boxes describe the visuals to come.', outlineLink: 'See the whole plan', toFinish: 'Needed to finish this', toBuild: 'Needs nothing from the team. Still to be built.', tryNow: 'This one already works.',
    lost: 'This page fell off the robot.', lostText: 'The link is old or has a typing mistake. Search for what you need, or start from the home page.', goHome: 'Go to the home page',
  },
  home: {
    title: ['Everything', 'BrickBot knows.'], lead: 'Learn to design, build, program and present an FTC robot with BrickBot: real parts, things to play with and very little to read.',
    start: 'Start learning',
    asks: [['How do mecanum wheels work?', 'robot/mecanum-drivetrain'], ['Which material do I pick?', 'robot/materials'], ['Why did my robot freeze?', 'programming/never-wait'], ['What will judges ask?', 'judging/practise']] as [string, string][],
    courses: ['Pick where', 'to start'], coursesLead: 'New on the team? Start with the robot. You can jump between courses whenever you like.',
    judges: ['“Why mecanum wheels?”', '“What broke first?”', '“How do you know that?”', '“Who had this idea?”', '“What would you change?”'],
  },
  kinds: { play: 'Play with it', explore: 'Look inside', watch: 'Watch', compare: 'Compare', fix: 'Find the problem', code: 'Code that moves' },
  build: {
    alt: 'The BrickBot robot, built step by step in CAD', bar: 'Build step', hint: 'Drag the line to build it or go back.', pockets: 'pockets',
    steps: ['Sketch', 'Extrude', 'Pockets', 'Drivetrain', 'Intake', 'Turret and shooter', 'Finished robot'],
  },
  path: { film: 'The robot drives a curved path, picks up three balls and drives back', label: 'A robot seen from above, following a curved path on the field', hint: 'Drag the yellow points', x: 'x', y: 'y', heading: 'heading', go: 'Drive it again', point: 'Point {n} of the path. Move it with the arrow keys.', status: 'The curve pulls towards the two middle points but never has to touch them.' },
  gearTrain: {
    label: 'A row of gears. Drag any of them, or use the arrow keys.', hint: 'Drag any gear', count: 'Gears in the row',
    same: '{n} gears: the last one turns the same way as the first.', opposite: '{n} gears: the last one turns the opposite way to the first.',
  },
  lift: {
    label: 'A motor lifting a brick with a string', weight: 'What are you lifting?', kg3: '3 kg', kg9: '9 kg', kg15: '15 kg', kg3n: 'a slide', kg9n: 'a loaded arm', kg15n: 'the whole robot',
    ratio: 'Gear ratio', fast: 'Fast', strong: 'Strong', go: 'Lift it', motor: 'Motor', teeth: '{a} teeth turn {b}',
    curve: 'How much power the motor gives', easy: 'easy', sweet: 'best', jam: 'stuck', tries: 'Your times', noTries: 'Lift something to get a time.', secs: '{s} s', never: 'stalled',
    readyEasy: 'Easy work. The motor could take on more.', readyGood: 'The motor is close to its best here.', readyHard: 'This is going to be a struggle.', readyStall: 'Uh oh. Try it anyway.',
    going: 'Lifting, using {a} amps.', straining: 'It’s pushing as hard as it can…', done: 'Up in {s} seconds, using {a} amps.', stalled: 'Stalled. {a} amps going in and nothing moves. Keep this up and the motor burns out.',
    small: 'Numbers from a goBILDA 312 RPM motor and a 4 cm spool, ignoring friction.',
  },
  match: {
    label: 'Two gears side by side', a: 'Left gear, 24 teeth', b: 'Right gear, 36 teeth', left: 'Left gear', right: 'Right gear', apart: 'Between shafts',
    same: 'Same tooth size, so they run smoothly.', close: 'MOD 0.8 and 32 DP are less than 1% apart, so they run together.', clash: 'Different tooth sizes. The teeth hit each other instead of sliding into the gaps.',
  },
  far: {
    label: 'Two shafts that you can pull apart', kind: 'Connect them with', k_gears: 'Gears', k_chain: 'Chain', k_belt: 'Belt', dist: 'Distance between shafts', near: 'Close', far: 'Far',
    gearsOk: 'Touching, so it works.', gearsGap1: 'A {mm} mm gap. You’d need another gear in between.', gearsGap: 'A {mm} mm gap. You’d need about {n} more gears in between.',
    chain: '{n} links. Need more reach? Add two links.', belt: 'A {mm} mm belt. Belts come in fixed lengths, so the shaft jumps to where one fits.',
  },
  tension: {
    label: 'A belt running over two pulleys', slider: 'Belt tension', loose: 'Too loose. Go on, hit it.', tight: 'Too tight. The motor is fighting the belt.', right: 'Just right.', slack: 'Slack', stiff: 'Tight', hit: 'Hit it', fix: 'Line it up again', waste: 'Power wasted', little: 'a little', some: 'some', lots: 'a lot',
    held: 'Took the hit without skipping.', heldTight: 'It didn’t skip, but the motor is fighting the belt all the time.',
    skipped1: 'Skipped a tooth! The right side is now {deg}° off, and the robot doesn’t know.', skipped: 'Skipped {n} teeth so far. The right side is now {deg}° off, and the robot doesn’t know.',
  },
  profile: {
    label: 'Close-up of a belt sitting on a pulley', belt: 'Belt', pulley: 'Pulley',
    fits: 'A match. Every tooth fills its groove.', shape: 'Same spacing, different shape. It may even run for a while, but it wears out and skips.', pitch: '{a} mm spacing on a {b} mm pulley. It can’t sit down.',
  },
  name: {
    label: 'A belt, with the measured part highlighted', legend: 'Tap each part of the name', length: 'Length: 225 mm, once around the belt. Divide by the pitch to get the teeth: 225 ÷ 5 = 45.', pitch: 'Profile and pitch: HTD, with 5 mm from one tooth to the next. The pulley has to say the same.', width: 'Width: 15 mm. Wider belts take more force.',
  },
  apart: {
    label: 'A belt drive that comes apart', slider: 'Take it apart', together: 'Together', open: 'Apart', pick: 'Tap a part to see what it does.', parts: 'Parts',
    n_plate: 'Plates', n_bearing: 'Bearings', n_shaft: 'Shafts', n_spacer: 'Spacers', n_pulley: 'Pulleys', n_belt: 'Belt',
    plate: 'Plates hold the two shafts at exactly the right distance. That distance is what sets the belt tension.', bearing: 'Bearings let the shafts spin freely. Two per shaft: one can wobble, three fight each other.', shaft: 'Shafts carry the turning force. They’re hexagonal, so nothing slips on them.', spacer: 'Spacers stop the pulleys from sliding sideways.', pulley: 'Pulleys grip the belt’s teeth. The rims on the sides keep it from walking off.', belt: 'The belt carries the motion from one shaft to the other.',
  },
  deep: { title: 'Deep dives', lead: 'Numbers, formulas and details to look up when you need them. Nothing here is part of a course.', from: 'Used in:', soon: 'Not written yet' },
  match10: {
    label: 'A film of a whole match: two red and two blue robots on the field, seen from the audience', red: 'Red', blue: 'Blue', go: 'Play the match', stop: 'Pause', again: 'Play it again', slider: 'Time in the match',
    p_auto: 'autonomous', p_pause: 'pick up controllers', p_drive: 'drivers in control', p_flowers: 'last minute', p_over: 'finished',
    s_auto: 'Nobody touches a controller. The robots follow the program they were given.', s_pause: 'Eight seconds for the drivers to pick up their controllers. The robots stand still.', s_drive: 'Collect, drive, shoot, repeat. Every trip that takes less time leaves room for another one.', s_flowers: 'The flowers are open now, but only for the big red and blue balls. These robots carry the yellow ones, so they keep shooting.',
    leave2: '{who}: both robots leave the wall, {n} points.', tipAuto: '{who} tips its hive without a driver: {n} points.', tip: '{who} tips its hive: {n} points.', park: '{who} parks before the drivers start: {n} points.',
    over: 'Red {red}, blue {blue}. Parking and the balls that are still in place are counted at the very end.', small: 'An example we made up, with four fast robots and the real points of the 2026–27 game, BIOBUZZ. Tipping a hive is worth {tip}. The manual doesn’t say how many balls that takes, so the film uses our guess of about eight.',
  },
  fit: {
    label: 'A robot from the side, inside a box', when: 'The match', before: 'Before the start', beforeN: 'a cube', after: 'After the start', afterN: 'a taller, longer box', arm: 'Intake', down: 'Down', up: 'Folded', lift: 'Slides', low: 'In', high: 'Out', cm: '{n} cm',
    okBefore: 'It fits. The robot may start the match like this.', okAfter: 'Bigger than the starting cube, and still allowed.', okSmall: 'It fits, but there’s room left. Unfold it.',
    wide: '{w} cm too long.', tall: '{h} cm too tall.', both: '{w} cm too long and {h} cm too tall.',
  },
  ten: {
    simple: 'The simple robot', simpleIs: '40 points, every time', clever: 'The clever robot', cleverIs: '100 points, when it works', works: 'The clever robot works in', outOf: '{n} matches out of 10', rarely: 'Rarely', always: 'Always', go: 'Play ten matches',
    ready: 'Who scores more over a whole day?', playing: 'Playing…', simpleWins: 'The simple robot wins the day.', cleverWins: 'The clever robot wins the day.', draw: 'A draw.', tally: 'Days won so far: simple {s}, clever {c}.',
  },
  itd: {
    go: 'Play', stop: 'Pause', again: 'Play it again', slider: 'Move through the film',
    films: {
      sample: { label: 'Our Into The Deep robot takes a sample from the pile, puts it in the high basket and hangs from a bar', stops: [
        ['Tilt', 'The robot drives up to the pile. A motor turns a linkage, and the linkage lays the slides down flat.'],
        ['Reach', 'A string pulls the slides out over the pile, while the wheels stay outside.'],
        ['Grab', 'The arm goes down, the claw turns to match the sample and closes.'],
        ['Fold', 'The slides come back in and stand up. Now the robot is small again, and quick to drive.'],
        ['Lift', 'The same slides now go up instead of out, past a basket that’s more than a metre high.'],
        ['Drop', 'The arm swings over the back, and the claw opens above the basket.'],
        ['Hang', 'In the last seconds, two hooks spring up onto a bar. Strings pull them down again, and that lifts the whole robot.'],
      ] },
      up: { label: 'The slides of our robot going up, one stage after another, pulled by a string', stops: [
        ['Down', 'Follow the yellow string: over the top of one rail, under the foot of the next.'],
        ['1', 'The string gets shorter, and the stage with the least to carry goes first: the last one.'],
        ['2', 'That one has hit its stop, so now the next one goes, and carries it along.'],
        ['3', 'The third one. Each stage has more to lift than the one before.'],
        ['4', 'And the last one, with everything on top of it.'],
        ['Up', 'All the way up, with a single string on each side.'],
      ] },
      out: { label: 'The slides of our robot lying flat and reaching out, with a yellow string and a purple one', stops: [
        ['In', 'Yellow pulls it out. Purple will pull it back in.'],
        ['On the way', 'As one string winds up, the other one unwinds from the same spool.'],
        ['Out', 'Fully out. Drag back, and the purple string does the work.'],
      ] },
    } as Record<'sample' | 'up' | 'out', { label: string; stops: [string, string][] }>,
  },
  ball: {
    label: 'The inside of our robot, with a ball you can drag through it', slider: 'Move the ball through the robot',
    stops: [['Floor', 'Drag the ball into the robot.'], ['Intake', 'The intake. Spinning rollers grab the ball the moment they touch it, so the driver doesn’t have to aim.'], ['Transfer', 'The transfer. More rollers carry the ball up through the robot and hold it until it’s time to shoot.'], ['Turret', 'The turret. It turns towards the goal by itself, so the robot can shoot while it’s driving.'], ['Flywheel', 'The flywheel. A heavy wheel that’s already spinning fast. The ball touches it for an instant and leaves with its speed.'], ['Out', 'And it’s gone. The next ball is already on its way up.']] as [string, string][],
  },
  season: {
    slider: 'Step of the season', link: 'Go to the lesson about this',
    steps: [
      ['Read the game', 'Kickoff day', 'Before anyone draws a robot: what earns points, how long does it take, and what is it worth to us?', 'robot/read-the-game'],
      ['Sketch', 'The first days', 'Flat lines that decide where everything goes. Moving a line now takes seconds. Moving a finished part takes days.', 'robot/master-sketch'],
      ['Model', 'The first weeks', 'The lines turn into solid parts. The whole robot exists on a screen before we cut anything.', 'robot/part-studios'],
      ['Cut and print', 'When the model is ready', 'Plates get cut and brackets get printed. Heavy plates get pockets first.', 'robot/pockets'],
      ['Assemble', 'When the parts arrive', 'Everything gets bolted together, from the drivetrain up. This is where wrong holes show up.', 'robot/fasteners'],
      ['Wire', 'Right after', 'Motors, servos and sensors get connected to the hubs, with cables that can’t get caught in anything.', 'robot/the-electrical-system'],
      ['Program', 'From the first day it can move', 'The robot wakes up. Programmers don’t wait for this day: they start long before the robot is ready.', 'programming/life-of-an-opmode'],
      ['Test', 'As much as we can', 'Drive it, crash it, time it, and write down what broke.', 'robot/find-the-weak-spot'],
      ['Repeat', 'Until the last competition', 'Fix the weakest thing and go again. The robot that wins is never the first one.', 'robot/iterate'],
    ] as [string, string, string, string][],
  },
  beltCalc: {
    label: 'Belt calculator', pitch: 'Belt pitch', a: 'Teeth on pulley 1', b: 'Teeth on pulley 2', want: 'Shaft distance you want', teeth: 'Belt', length: 'Length', dist: 'Drill the shafts at', off: 'Away from your wish', mm: '{n} mm', t: '{n} teeth', best: 'closest', bad: 'These pulleys would touch at that distance.', grip: 'Teeth in mesh on the small pulley: {n}.', few: 'Fewer than 6 is risky: move the shafts apart or use a bigger pulley.',
  },
  cad: { find: 'Find it in Onshape' },
  where: {
    label: 'The Onshape window, with a small bracket in it', zones: 'Parts of the window', ask: 'Tap any part of the window to see what it’s for.',
    n_doc: 'Document', n_tools: 'Tools', n_list: 'Feature list', n_roll: 'Rollback bar', n_panel: 'Panel', n_view: 'The part', n_cube: 'View cube', n_tabs: 'Tabs',
    z_doc: 'The name of the document you’re in. Share, on the right, lets a teammate in.', z_tools: 'The tools. They change with what you’re doing: a sketch has other tools than a part.', z_list: 'Every step that made this part, in order. Double-click a step to change it.', z_roll: 'The rollback bar. Drag it up to see the part the way it was a few steps ago.', z_panel: 'The settings of the tool you’re using. Green check to keep it, red cross to drop it.', z_view: 'Your part. Everything you click here can go into the open panel.', z_cube: 'The view cube shows which side you’re looking at. Click one of its faces to turn there.', z_tabs: 'Part studios hold parts, assemblies put them together. The plus makes a new tab.',
    small: 'This is our own drawing of Onshape, with only the parts you need at first. The real window has more buttons.',
  },
  view: {
    label: 'A part you can turn, and its shadow', hint: 'Drag the part', views: 'Views to find', names: ['Front', 'Right', 'Top', 'Corner'], find: 'Turn the part until it covers the {view} shadow.', warm: 'Close. A little more.',
    found: ['That’s the front view. Lengths and heights are true here.', 'That’s the view from the right. Now you see how thick it is.', 'That’s the top view, from straight above.', 'That’s the corner view, the best one to understand a shape.'], all: 'You found all four.',
  },
  undo: {
    label: 'A plate, as it looks at the chosen step', history: 'Versions and history', where: 'It’s the top icon at the far left of the window.', ruin: 'Ruin the part', steps: ['Drew the plate', 'Added the holes', 'Cut the pockets', 'Rounded the corners', 'Deleted half of it by accident'],
    ready: 'Every change is on the list. Go on, ruin it.', ruined: 'Ouch. Now tap a step from before the accident.', saved: 'It’s back, as if nothing happened.',
  },
  tame: {
    label: 'A shape with four corners you can drag', hint: 'Drag a corner', rules: 'Rules', corner: 'Pin a corner', level: 'Horizontal', upright: 'Vertical', width: '180 wide', height: '100 tall',
    wild: 'No rules, so it can become anything.', left: 'It can still move in {n} ways. Drag a corner to find them.', left1: 'One way left to move. Can you find it?', done: 'Fully defined. Drag all you want: there’s only one shape it can be.',
  },
  number: {
    label: 'A plate with two holes and its dimensions', width: 'Width of the plate', short: 'Short', long: 'Long', mm: '{n} mm', from: 'Measure the right hole from', left: 'The left edge', leftN: '88 mm', edge: 'The right edge', edgeN: '12 mm',
    fine: 'It looks fine. Now change the width.', odd: 'The hole stayed where it was, so it’s no longer 12 mm from the edge.', gone: 'The hole falls off the plate.', follows: 'The hole follows its edge, whatever the width is.',
  },
  loose: {
    label: 'A sketch of a stepped plate', hint: 'Drag the lines', fixes: 'How do you fix it?', ask: 'It looks finished, but one line can still move. Pull on them.', firm: 'That one is firm. Try another.', found: 'Found it. Nothing says how high this line is. What would you add?',
    fix: [['Its height', 'Right. Now every line knows where it belongs, and none of them is blue anymore.'], ['Horizontal', 'It’s already horizontal. That doesn’t say how high it is.'], ['Draw it again', 'The new line would be just as loose. It needs a rule, not a redraw.']] as [string, string][],
  },
  pull: { label: 'A flat sketch that you can pull into a plate', hint: 'Drag the arrow', op: 'What the extrude does', where: 'New, Add and Remove are at the top of its panel.', nothing: 'There’s nothing to remove yet. Go back to New and pull the plate up.', ready: 'Now push the arrow down into the plate.', flat: 'Flat', thick: 'Thick', none: 'Nothing', through: 'All the way', mm: '{n} mm', start: 'Only a drawing so far. Pull it.', solid: 'A solid plate. Now choose Remove and cut into the middle.', pocket: 'A pocket: lighter, with a floor left at the bottom.', hole: 'All the way through. Now it’s a window.' },
  round: { label: 'A bracket with a load on its arm. Colour shows where the metal is under the most stress.', sharp: 'Sharp', rounded: 'Rounded', load: 'load', mm: '{n} mm', crack: 'The load tries to pull this corner apart, and all of it lands on one sharp point. That’s where it cracks.', better: 'Better. The force has some room to go round the corner.', good: 'The force spreads out along the curve. Same bracket, much stronger.', small: 'The colours show the idea, not exact numbers.' },
  pattern: { label: 'A goBILDA strip above, and our strip below', where: 'The panel starts on Part pattern. For holes, change it to Feature pattern.', mm: '{n} mm', ours: 'our strip', one: 'One hole. Let Onshape make the rest.', off: 'Some holes are off the end of the strip.', some: '{n} of {all} holes line up. Try another distance.', all: 'All {n} line up, so a screw goes through every one.' },
  dropIn: { label: 'Two plates, two bearings and a shaft', hint: 'Drag to look around', where: 'Parts from another document are under Other documents, and screws and nuts under Standard content.', slider: 'Put it together', library: 'Parts', assembly: 'Assembly', s0: 'Five parts, straight from the library.', s1: 'First the two plates.', s2: 'A bearing goes into each plate.', s3: 'The shaft slides through both bearings.', s4: 'Done, and nobody had to model a bearing.' },
  mate: {
    label: 'Two parts to connect', hint: 'Drag the light part', job: 'What are you building?', mate: 'Mate', hinge: 'A hinge', slide: 'A slide', bracket: 'A bracket', m_none: 'None', m_fastened: 'Fastened', m_revolute: 'Revolute', m_slider: 'Slider',
    none: 'Without a mate, the part floats around freely. Pick one, then drag.', ok_hinge: 'Right. It only turns around the pin.', ok_slide: 'Right. It only moves along the rail.', ok_bracket: 'Right. It’s stuck, like two parts held by screws.', no_fastened: 'Now it can’t move at all. This part has to.', no_revolute: 'It turns, but this part shouldn’t.', no_slider: 'It slides, but this part shouldn’t.',
  },
  arm: { label: 'An arm that can swing into a plate', where: 'Open the mate and tick Limits in its panel.', angle: 'Turn the arm', front: 'Front', back: 'Back', set: 'Put the limit here', clear: 'Remove the limit', free: 'Swing it to the front and see what happens.', crash: 'Crash. On a screen nobody hears it. On the robot, something bends.', badLimit: 'The limit is too late: the arm already hits the plate there.', waste: 'Safe, but you gave away reach. Remove the limit and get closer to the plate.', safe: 'Safe, and the arm still reaches as far as it can.' },
  bracket: {
    label: 'The bracket at this step', hint: 'Drag to turn it', step: 'Step {n} of {all}', next: 'Mine looks the same', back: 'Back',
use: 'Tools for this step',
    steps: ['Start a sketch on the Top plane. Draw a center point rectangle from the origin, 52 by 24 mm.', 'Extrude it 4 mm. Thick enough to be stiff, thin enough to print fast.', 'Start a sketch on the top face and press N to look straight at it. Put two points level with the origin, 8 and 16 mm to its left.', 'Select that sketch and open Hole. A clearance hole for M4 is a little wider than the screw, so it slides in.', 'Another sketch on the top face: a rectangle of 26 by 17 mm, with its centre 10 mm to the right of the origin.', 'Extrude it 3 mm. Onshape picks Add by itself, so it joins the plate.', 'Sketch the sensor’s window on top of that block, 18 by 9 mm here, with the same centre. Measure your real sensor and leave a little room.', 'Extrude it with Remove, Through all. What stays is a rim that holds the sensor in place.', 'Fillet the four upright corner edges, 5 mm. Nicer to hold, and less likely to lift off the printer.'],
  },
  layers: { label: 'One layer of the bracket, seen from above', layer: 'Layer', bed: 'On the bed', top: 'The top', of: '{n} of {all}', first: 'The first layer. If this one doesn’t stick, nothing after it will.', floor: 'The bottom layers are filled completely.', middle: 'In the middle, walls outside and a grid inside. Most of the part is air.', roof: 'The top layers close it up again.', small: 'A 4 mm plate printed in layers of 0.2 mm.' },
  wrong: {
    label: 'Three brackets that came out wrong', causes: 'What went wrong?', ask: 'Pick a bracket, then its cause.', no: 'That would look different. Look at the bracket again.', all: 'All three solved.',
    prints: ['The screws don’t go in', 'Only the middle screw goes in', 'It rocks on the table'],
    cause: [['Printed holes come out small', 'Right. Plastic squeezes into the hole a little. Draw it 0.2 to 0.4 mm wider, or run a drill through it.'], ['The holes aren’t 8 mm apart', 'Right. No printer setting fixes this one. Correct the distance in the sketch and print it again.'], ['A corner lifted while printing', 'Right. It cooled and curled up. Clean the bed, add a brim and round the corners.']] as [string, string][],
  },
  slide: { label: 'A plate on top of a channel full of holes', hint: 'Drag the light plate', none: 'No hole lines up. A screw can’t go through.', some: '{n} holes line up. Good enough for {n} screws.', all: 'Every hole lines up. Eight millimetres further, it does again.' },
  bend: { label: 'Two channels held at their ends, with a weight in the middle', weight: 'Weight in the middle', kg0: 'Nothing', kg1: '20 kg', kilos: '{n} kg', way: 'Push on', onFlat: 'The flat face', onEdge: 'The edge', low: 'Low-side', normal: 'Normal', mm: '{n} mm', start: 'Hang something from the middle.', little: 'Hardly anything yet. Add more.', flat: 'Pushed on its flat face, low-side channel is the weak one.', edge: 'On its edge, low-side is stiff too. Turn it so the load comes this way.', small: 'Calculated for 432 mm of channel, without the holes. The bend is drawn 19 times bigger than it is.' },
  screw: { label: 'A screw through two plates and a spacer, with a lock nut and a wheel behind it', gap: 'Spacers', len: 'Screw length in mm', mm: '{n} mm', wheel: 'wheel', none: 'Too short. It doesn’t even reach the nut.', short: 'The nut is on, but the screw doesn’t reach through it. It will come off. You need {n} mm.', good: 'Right. It goes all the way through the nut and stops there.', long: 'It holds, but there’s a shorter screw that does the same job.', hit: 'Too long. It scrapes the wheel.' },
  shake: { label: 'Three screws on a shaking plate', go: 'Shake the robot', hits: 'impacts', plain: 'plain nut', spring: 'spring washer', lock: 'lock nut', start: 'Three joints, equally tight. Which one stays?', busy: 'Keep an eye on the nuts.', done: 'The lock nut stayed. Its nylon ring grips the thread, even when nothing is tight anymore.', small: 'An example of what happens, not a measured test.' },
  heads: { label: 'Three screw heads under a moving plate, seen from the side', room: 'Room above the plate', tight: 'None', wide: 'Plenty', mm: '{n} mm', moving: 'moving part', button: 'Button', socket: 'Socket', sunk: 'Countersunk', and: ' and ', all: 'Plenty of room. Any head works.', some: 'What still fits: {list}.', none: 'No room at all. Even a flat screw gets scraped.' },
  hold: { label: 'A wheel on a shaft that wobbles in its bearings', dist: 'Distance between the bearings', one: 'One bearing', apart: 'Far apart', mm: '{n} mm', single: 'One bearing can’t keep a shaft straight. The rim moves about {n} mm.', close: 'Two bearings, but too close. The rim still moves {n} mm.', far: 'Now it runs true. The rim moves {n} mm.', small: 'For a 96 mm wheel and bearings with 0.1 mm of play. The wobble is drawn 6 times bigger.' },
  wheelApart: {
    label: 'A wheel, its shaft and everything that holds them together', hint: 'Drag to look around', slider: 'Pull it apart', shut: 'Together', open: 'Apart', parts: 'Parts', ask: 'Pull it apart, then tap a name.', n_wheel: 'Wheel', n_hub: 'Hub', n_shaft: 'Shaft', n_spacer: 'Spacer', n_bearing: 'Bearing', n_collar: 'Collar', n_plate: 'Plate',
    why_wheel: 'The wheel has a round hole. On its own, it would slip on the shaft.', why_hub: 'The hub grips the shaft and is screwed to the wheel. This is what makes the wheel turn.', why_shaft: 'REX shaft: a hexagon with rounded corners. The flats can’t slip, the corners fit a round bearing.', why_spacer: 'Keeps the wheel away from the plate, so it doesn’t rub.', why_bearing: 'Lets the shaft spin in the plate. A second one belongs in another plate, further back.', why_collar: 'Clamps onto the shaft, so it can’t slide out.', why_plate: 'The robot. It stands still while everything else turns.',
  },
  axle: { label: 'The same wheel on a turning shaft and on a fixed one. What spins is yellow.', live: 'live axle', dead: 'dead axle', text: 'Yellow parts spin. On the left the shaft turns with the wheel, on the right it stands still.' },
  flange: { label: 'A bearing in a plate, with a shaft pushing outwards', kind: 'Bearing', plain: 'No flange', outside: 'Flange outside', inside: 'Flange inside', push: 'Push on the shaft', soft: 'Nothing', hard: 'Hard', in: 'inside', out: 'outside', start: 'Now push the shaft outwards.', holds: 'The flange leans on the plate. It can’t go anywhere.', slips: 'It’s starting to slide.', gone: 'The bearing walked out of the plate, and the shaft went with it.' },
  push: {
    label: 'A wheel seen from above', hint: 'Push the wheel around', wheel: 'Wheel', normal: 'Normal', mecanum: 'Mecanum', odo: 'Odometry', start: 'Push it forwards, then sideways.', count: 'It counted {n} mm forwards',
    normal_ahead: 'Forwards, it rolls.', normal_side: 'Sideways, it can only scrape over the floor.', mecanum_ahead: 'Forwards, it rolls like any wheel.', mecanum_side: 'Sideways, the rollers turn, and the whole wheel turns with them.', odo_ahead: 'It rolls, and counts how far you went.', odo_side: 'It slips along on its rollers and counts nothing. That’s why you need a second one, turned sideways.',
  },
  squeeze: {
    label: 'A roller pressing on a ball', squeeze: 'Squeeze', none: 'Just touching', lots: 'A lot', mm: '{n} mm', roller: 'Roller', compliant: 'Compliant', gecko: 'Gecko', tubing: 'Tubing', silicone: 'Silicone', grip: 'grip', load: 'motor load',
    touch: 'It only touches the ball. Press it on.', slips: 'It still slips.', holds: 'It holds the ball.', jam: 'It can’t give in any further. The ball jams and the motor stalls.', about_compliant: 'Its soft ribs fold, so small mistakes don’t matter.', about_gecko: 'Firm with a grippy skin. It needs an exact distance.', about_tubing: 'It reaches far and forgives a lot, but grips weakly.', about_silicone: 'Grips best. We cast these ourselves, in any shape.', small: 'A rough comparison, not a measurement. Always test with the real ball.',
  },
  fly: { label: 'The speed of a flywheel while it shoots four balls. The other wheel is drawn as a faint line.', pick: 'Flywheel', w_light: 'Light', w_heavy: 'Heavy', go: 'Shoot four', speed: 'speed', time: 'time', busy: 'First it spins up, then four balls go.', light: 'The last ball leaves at {n}% of full speed, so it lands shorter than the first.', heavy: 'The last ball still leaves at {n}% of full speed. But spinning up took longer.', small: 'A simple model with the same motor on both wheels.' },
  jobs: {
    label: 'A mechanism moved by the muscle you picked', job: 'Job', muscle: 'Muscle', lift: 'Lift a slide', claw: 'Open a claw', intake: 'Spin an intake', motor: 'Motor', servo: 'Servo', crservo: 'Continuous servo',
    lift_motor: 'Right. Strong, and it can keep turning for as long as the slide is.', lift_servo: 'A servo stops after less than one turn. The slide barely leaves the floor.', lift_crservo: 'It turns far enough, but it’s too weak for a slide.', claw_servo: 'Right. You ask for an angle, it goes there and holds it.', claw_motor: 'Strong enough, but it doesn’t know when to stop. And you only have eight motors.', claw_crservo: 'You can only tell it how fast to turn, not where to stop.', intake_motor: 'Right. Fast and strong, for the whole match.', intake_servo: 'It only swings back and forth. An intake has to keep spinning.', intake_crservo: 'It works, but slowly. Fine for a small roller when you’re out of motors.',
  },
  sees: { label: 'A robot with three sensors, seen from the side, and a ball', hint: 'Drag the ball', pick: 'Ball', pollen: 'Pollen', red: 'Red nectar', blue: 'Blue nectar', distance: 'Distance sensor', beam: 'Break beam', color: 'Colour sensor', cm: '{n} cm', floor: 'the floor', broken: 'broken', whole: 'not broken', nothing: 'nothing near', s0: 'Push the ball into the robot.', s1: 'The distance sensor sees it coming.', s15: 'It’s inside. Which sensor notices next?', s2: 'It blocks the light, so the robot knows a ball just passed.', s3: 'Now it’s close enough to tell which kind of ball it is.' },
  hub: {
    label: 'The ports of a Control Hub', ask: 'Tap a port.', small: 'Grouped by what they do. On the real hub they sit all around the edge.', g_power: 'Power', g_move: 'Things that move', g_sense: 'Things that sense', g_link: 'Between hubs', n_battery: 'Battery', n_five: '5 V', n_motor: 'Motor', n_encoder: 'Encoder', n_servo: 'Servo', n_digital: 'Digital', n_analog: 'Analog', n_i2c: 'I2C', n_rs485: 'RS485',
    p_battery: 'The yellow XT30 plugs. One takes the 12 V battery, the other passes power on to the Expansion Hub.', p_five: 'Extra 5 V power, for something small that needs it.', p_motor: 'One plug per motor. Four here and four on the Expansion Hub: exactly the eight you’re allowed.', p_encoder: 'Right next to each motor port. Tells the robot how far that motor turned. Odometry wheels plug in here too.', p_servo: 'Six servos, numbered 0 to 5. Every two neighbours share their power, so don’t put two hungry servos side by side.', p_digital: 'For yes or no: a switch, a break beam. Each plug carries two signals.', p_analog: 'For a value that slides, like the angle from a servo. Each plug carries two signals.', p_i2c: 'For clever sensors that send numbers: colour, distance, an odometry computer.', p_rs485: 'The cable that lets the Control Hub talk to the Expansion Hub.',
  },
  drive: { label: 'Four metal gears in a row. They turn as you scroll.' },
  cards: {
    next: 'Next', back: 'Back', again: 'Start again', of: 'of', score: 'You got {n} of {of} at the first try.', first: 'Tap what comes first.', left: 'Right. {n} to go.', place: 'Place', tap: 'Tap a number.', find: 'Tap whatever looks wrong.', show: 'Show me one',
    print: 'Print the list', clear: 'Clear the ticks', ticked: '{n} of {of} done.', ready: 'Everything is ticked. You’re ready.', fine: 'This line is fine.', look: 'Show me the page', nextPage: 'Next page', hurry: 'Read!',
  },
  deck: {
    start: 'Start the clock', stop: 'Stop', draw: 'Another question', topic: 'Topic', all: 'All', talk: 'Talk! Press stop when you’ve finished.', wpm: 'Pace', slow: 'Calm', fast: 'Rushed', perMin: '{n} words a minute', aloud: 'Say it out loud, and stay with the yellow word.', fewer: 'Take some words away', back: 'Bring them all back', again: 'Say it again, with the missing words.',
  },
  holdBack: { label: 'A motor turning a gear, with two pads squeezing it', grip: 'Squeeze the gear', low: 'Let it spin', high: 'Hold it still', speedL: 'Speed, RPM', forceL: 'Torque, kg·cm', ampsL: 'Current, A', free: 'Nothing holds it back. Full speed, almost no current.', some: 'It slows down a little, and pushes back.', half: 'Half speed, half its strength. The motor does the most work here.', hard: 'Slow, strong and hungry. Most of the current now turns into heat.', stall: 'Stalled. All its strength, no movement, 9 amps.', burn: 'Still stalled. In a match this is where it starts to smell.', small: 'A goBILDA 312 RPM motor at 12 V. The gear turns at its real speed.' },
  sweet: { label: 'The speed and power of a motor, and a weight it lifts', load: 'How hard the motor has to pull', low: 'Not at all', high: 'As hard as it can', speed: 'speed', power: 'power', free: 'spins freely', stuck: 'stalls', outL: 'Of its best power', best: 'The sweet spot: half speed, half strength, and the weight flies up.', light: 'It spins fast but hardly pulls. Give it more to do.', heavy: 'It pulls hard but slowly. Take some load off.', none: 'It can’t move at all, so the weight stays where it is.' },
  brown: { label: 'A battery feeding the hub while eight motors stall', limit: 'Limit to 5 A', ampsL: 'Current from the battery, A', voltsL: 'Battery, V', drive: 'Limit the drivetrain', drive_n: '4 motors', intake: 'Limit the intake', intake_n: '1 motor', lift: 'Limit the slides', lift_n: '2 motors', fly: 'Limit the flywheel', fly_n: '1 motor', dead: 'Everything pushes at once. The battery sags below 8 V and the hub restarts. Limit something.', more: 'Better, but still too low. What else doesn’t need full strength against a wall?', fine: 'The hub stays on. The wheels and the intake only waste current when they’re stuck, so they can live with less.', no_lift: 'Now the slides can’t hold their load. Find something that only wastes current when it’s stuck.', no_fly: 'Now the flywheel takes too long to get its speed back. Find something else.', small: 'Rough numbers: 9.2 A for a stalled motor, and 0.09 V lost for each amp. A real battery also has a 20 A fuse, which blows if this goes on.' },
  calc: { label: 'A calculator for a slide', kg: 'Weight it lifts', cm: 'How far', mm: 'Spool diameter', n: 'Motors', motor: 'Motor', time: 'Time', load: 'Of its strength', amps: 'Each draws', stuck: 'can’t', s: '{n} s', use: 'Take the {rpm} RPM motor. About {s} s, and never more than half of its strength.', none: 'None of them can do it with room to spare. Use a smaller spool, or two motors.', small: 'goBILDA Yellow Jacket motors, wound straight onto the spool. A quarter of the pull is taken off for friction.' },
  flycalc: { label: 'A calculator for a flywheel', v: 'How fast should the ball leave?', wheel: 'Flywheel diameter', rpmL: 'Flywheel speed, RPM', ratioL: 'Ratio from a 6000 RPM motor', fast: 'Too close to the motor’s top speed. It would never get there with a ball in it. Take a bigger wheel.', direct: 'Good. The motor keeps some speed in reserve.', slow: 'Good, and slow enough to gear the motor down, so it recovers faster after each ball.', small: 'With one wheel and a fixed hood, the ball leaves at about half the speed of the wheel’s rim.' },
  paper: { label: 'Two equal weights going up: the calculated one and the real one', paper: 'On paper', real: 'On the robot', loss: 'Lost to friction', low: 'None', high: 'Half', go: 'Lift both', s: '{n} s', slower: 'The real one takes {n}% longer.', small: 'A 312 RPM motor lifting 4 kg over 60 cm. The real one also gets less than 12 V, and needs a moment to start.' },
  servos: { label: 'A position servo and a continuous servo getting the same number', v: 'The number both get', goes: 'Position servo', spins: 'Continuous servo', zero: 'Zero: the first one stands in the middle, the second one stands still.', at: 'The first goes to {deg}° and waits. The second keeps turning {way} at {pc}% speed.', left: 'left', right: 'right', small: 'In code we use numbers from 0 to 1 for a position servo, but the idea is the same.' },
  save: { label: 'A robot with a claw driving into a wall', how: 'What protects the servo?', none: 'Nothing', soft: 'A spring', slip: 'A slipping clutch', fold: 'Folding it in', go: 'Drive into the wall', about_none: 'The arm sits right on the servo. Try it.', about_soft: 'The arm hangs on the servo with a spring or a rubber band.', about_slip: 'The arm is clamped just tight enough to work, so it slips when hit.', about_fold: 'The code lifts the arm whenever the robot drives fast.', hit_none: 'The whole hit goes into teeth smaller than a grain of rice. They strip.', hit_soft: 'The spring takes the hit, then pulls the arm back to where it was.', hit_slip: 'It slipped and nothing broke, but now the arm sits at the wrong angle.', hit_fold: 'The claw is out of the way, so it can’t get hit. The cheapest protection there is.' },
};
export type Strings = typeof en;
